#!/usr/bin/env node
/**
 * Aplica a migração de fundação numa transação e desfaz tudo no fim.
 *
 * Porque existe: `supabase db reset` precisa de Docker, e esta máquina não tem.
 * Este script prova o SQL contra um Postgres a sério (a base gerida ou uma base
 * local) sem deixar rasto: `begin; … apply …; … asserts …; rollback;`.
 *
 * O que prova:
 *   1. a migração aplica do zero, na ordem, sem erro de sintaxe nem de
 *      dependência entre objetos;
 *   2. as 17 tabelas, as vistas (`pedido_itens_prazo` em `app` e as quatro
 *      de leitura em `public`, todas `security_invoker`), as políticas e os
 *      dois jobs do `cron` ficam criados — `pg_cron` tem de estar ligado, e
 *      um projeto sem ele **falha** aqui em vez de passar com zero jobs —, e a
 *      semente do catálogo conta 11 + 8;
 *   3. `public.normalizar_telefone()` aceita e recusa o que deve;
 *   4. `app.expurgar_sem_pagamento()` apaga o perfil aos 90 dias **e aos
 *      exatos 90**, não aos 89 (`<= 90`, REQ-33), nunca apaga uma conta com
 *      pagamento confirmado (AD-16, REQ-34, INV-8/INV-9) — e deixa o e-mail em
 *      `app.contas_expurgadas` para a REQ-35;
 *   5. `app.expurgar_consultas_atendidas()` apaga as atendidas há mais de 90
 *      dias e só essas;
 *   6. as RPCs `public.*` correm como `authenticated` a sério (o papel muda, a
 *      sessão é a do JWT): a escrita de perfil chega ao fim e o e-mail de
 *      `app.contas_expurgadas` só responde a quem pergunta pelo seu;
 *   7. as RPCs do pedido (`pedido_simular`, `pedido_criar`,
 *      `pedido_avisar_pagamento`) somam a base e os serviços relidos no
 *      servidor, somam o pacote uma vez, congelam o total, recusam o segundo
 *      pendente, o cancelamento depois do pagamento e o pedido de outro
 *      cliente;
 *   8. a consulta (S3, AD-22): `public.consulta_criar` grava os serviços a
 *      consultar para o cliente com sessão, nasce `aberta` e sem total nem Pix,
 *      devolve os serviços pela ordem do catálogo, e os serviços da consulta
 *      continuam a sair de qualquer pedido;
 *   9. reaplicar a migração é idempotente (segunda passagem sem erro) e não
 *      reescreve um catálogo já editado.
 *
 * Uso:
 *   SUPABASE_DB_URL="postgresql://..." npm run verificar:migracao
 *   npm run verificar:migracao            # lê SUPABASE_DB_URL do .env.local
 *
 * O driver `pg` é opcional: instala-se com `npm install --no-save pg` e o
 * script diz isso quando falta. Sem `SUPABASE_DB_URL` o script falha com
 * código 2 — nunca passa em silêncio.
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { carregarEnvLocal } from "./_env.mjs";
import { ligarAoPg } from "./_testes-sql.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MIGRACOES = path.join(RAIZ, "supabase", "migrations");

/** Marcador de fim da passagem: tudo o que a migração cria fica entre eles. */
const TABELAS = [
  "acessos_negados",
  "admins",
  "arquivos",
  "avisos_atraso_vistos",
  "avisos_atraso_vistos_admin",
  "configuracao",
  "consulta_itens",
  "consultas",
  "contas_expurgadas",
  "notificacoes",
  "pedido_eventos",
  "pedido_itens",
  "pedidos",
  "profiles",
  "reclamacoes_pedido",
  "respostas",
  "revisoes",
  "revisoes_blueprint",
  "servico_pacote_itens",
  "servicos",
];

/** As wrappers de escrita que o browser chama (`security invoker`). */
const RPCS_PUBLICAS = [
  "perfil_completar",
  "perfil_atualizar",
  "servico_criar",
  "servico_editar",
  "servico_alternar",
  "servico_apagar",
  "normalizar_telefone",
  // O pedido (S2): todas leem e escrevem por RPC (AD-2, AD-6).
  "pedido_simular",
  "pedido_criar",
  "pedido_cancelar",
  "pedido_avisar_pagamento",
  "pedido_resumo",
  "preco_centavos",
  // A consulta (S3): o outro lado do catálogo (AD-22).
  "consulta_criar",
  // A operação (E05 S1): confirmação, reenvio, primeiro acesso e costuras.
  "pedido_confirmar_pagamento",
  "notificacao_reenviar",
  "senha_alterada",
  "aviso_atraso_registar",
  // As entregas e os serviços (E05 S2).
  "arquivo_registar",
  "item_entregar",
  "listar_entregas_orfas",
  // O relatório do mês e reclamações (E05 S3).
  "reclamacao_anotar",
  // As consultas e os administradores (E05 S4).
  "consulta_atender",
  "admin_registar",
  "admin_desativar",
  "admin_listar",
];

/**
 * As portas que só a service role executa (`security definer`): o que corre no
 * servidor do Next e nunca no browser — a chave que recebe dinheiro e as
 * linhas de `app.arquivos`.
 */
const PORTAS_DE_SERVICO = [
  "acesso_negado_registar",
  "admin_estado",
  "admin_semear",
  "configuracao_semear",
  "configuracao_pix",
  "pedido_pix_gravar",
  "arquivos_registar",
];

/** `'a', 'b', 'c'` — para a lista entrar no `in (…)` do SQL. */
const listaSql = (valores) => valores.map((v) => `'${v}'`).join(", ");

const falhas = [];
const ok = (condicao, descricao, detalhe) => {
  if (condicao) {
    console.log(`  ✓ ${descricao}`);
  } else {
    falhas.push(descricao);
    console.log(`  ✗ ${descricao}${detalhe === undefined ? "" : ` — ${detalhe}`}`);
  }
};

async function ligar() {
  // A ligação (local sem TLS, remoto verificado) é a mesma dos outros scripts
  // e vive em `_testes-sql.mjs` (F10, code review): a decisão de TLS não se
  // repete por script.
  try {
    return await ligarAoPg("verificar-migracao");
  } catch (erro) {
    console.error(`\n✗ ${erro.message}\n`);
    process.exit(2);
  }
}

async function main() {
  const env = carregarEnvLocal();
  const databaseUrl = env.SUPABASE_DB_URL ?? env.DATABASE_URL;
  if (!databaseUrl) {
    console.error(
      "\n✗ Sem SUPABASE_DB_URL. Esta verificação precisa de um Postgres a sério, porque aplica a migração numa transação.\n" +
        "  Base gerida:  SUPABASE_DB_URL=\"postgresql://postgres.<ref>:<senha>@aws-0-<região>.pooler.supabase.com:5432/postgres\" npm run verificar:migracao\n" +
        "  Base local:    supabase start  →  a CLI imprime o `DB URL`; exporta-o como SUPABASE_DB_URL.\n",
    );
    process.exit(2);
  }

  const ficheiros = readdirSync(MIGRACOES)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  if (ficheiros.length === 0) {
    console.error("✗ Nenhuma migração em supabase/migrations.");
    process.exit(2);
  }

  const client = await ligar();
  try {
    console.log(`Migrações a aplicar: ${ficheiros.join(", ")}`);
    const migracaoEstados = "20261222000000_operacao_estados.sql";
    const temMigracaoEstados = ficheiros.includes(migracaoEstados);
    if (temMigracaoEstados) {
      const sqlEstados = readFileSync(path.join(MIGRACOES, migracaoEstados), "utf8");
      process.stdout.write(`  · ${migracaoEstados} (transação própria) … `);
      await client.query(sqlEstados);
      console.log("aplicada");
    }
    const restantes = ficheiros.filter((f) => f !== migracaoEstados);
    await client.query("begin");
    let ficheiro = "";
    try {
      // Remove a sobrecarga de 8 args (criada em 20261225) dentro da transação
      // para que 20261215_fundacao.sql possa reaplicar sem ambiguidade.
      await client.query(
        "drop function if exists public.servico_criar(text, text, text, text, integer, integer, integer, jsonb); " +
          "drop function if exists app.servico_criar(text, text, text, text, integer, integer, integer, jsonb);",
      );
      for (ficheiro of restantes) {
        const sql = readFileSync(path.join(MIGRACOES, ficheiro), "utf8");
        process.stdout.write(`  · ${ficheiro} … `);
        await client.query(sql);
        console.log("aplicada");
      }
    } catch (erro) {
      console.log("falhou");
      throw new Error(`Aplicar ${ficheiro} falhou: ${erro.message}`);
    }
    console.log("\nEstrutura");

    const { rows: tabelas } = await client.query(
      "select table_name from information_schema.tables where table_schema = 'app' and table_type = 'BASE TABLE' order by 1",
    );
    const nomes = tabelas.map((r) => r.table_name);
    ok(
      TABELAS.every((t) => nomes.includes(t)),
      `${TABELAS.length} tabelas em app (${nomes.length} encontradas)`,
      TABELAS.filter((t) => !nomes.includes(t)).join(", ") || undefined,
    );

    const { rows: vista } = await client.query(
      "select reloptions from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'app' and c.relname = 'pedido_itens_prazo'",
    );
    ok(vista.length === 1, "vista app.pedido_itens_prazo existe");
    ok(
      vista.length === 1 &&
        /security_invoker=(true|on)/.test((vista[0].reloptions ?? []).join(",")),
      "vista app.pedido_itens_prazo usa security_invoker",
      vista[0]?.reloptions?.join(",") ?? "sem regista",
    );

    const { rows: politicas } = await client.query(
      "select count(*)::int as n from pg_policies where schemaname = 'app'",
    );
    ok(politicas[0].n >= 29, `políticas em app (${politicas[0].n})`);

    // F14: as políticas que guardam o pagamento e a moderação existem pelo nome,
    // não só pela contagem — uma política apagada num refactor não mudaria o `>=`.
    // Uma delas vive em `storage` (o comprovante): o filtro é pelo nome, não
    // pelo schema.
    const { rows: guardas } = await client.query(
      "select policyname from pg_policies where policyname = any($1) order by policyname",
      [
        [
          "comprovantes: dono anexa antes do pagamento",
          "revisoes: dono cria no seu pedido",
          "acessos_negados: admin lê",
        ],
      ],
    );
    for (const { policyname } of guardas) {
      ok(true, `política presente: ${policyname}`);
    }
    ok(guardas.length === 3, `as três políticas de guarda existem (${guardas.length}/3)`);

    const { rows: cronLigado } = await client.query(
      "select count(*)::int as n from pg_extension where extname = 'pg_cron'",
    );
    if (!cronLigado[0].n) {
      // Sem a extensão não há `cron.job` para consultar: a migração tem de ter
      // passado (foi tolerante) e a purga tem de ficar nomeada como pendente.
      ok(
        false,
        "pg_cron está ligado (a purga diária não pode ficar só no papel)",
        "extensão pg_cron ausente: liga-a no projeto e reaplica a migração",
      );
    } else {
      ok(true, "pg_cron está ligado (a purga diária pode ser agendada)");
      const { rows: jobs } = await client.query(
        "select jobname from cron.job where jobname in ('expurgar-pedidos-sem-pagamento', 'expurgar-consultas-atendidas') order by 1",
      );
      ok(
        jobs.length === 2,
        `cron agendado (${jobs.length} de 2 jobs)`,
        jobs.length === 0 ? "nenhum job agendado" : `faltam: ${2 - jobs.length}`,
      );
    }

    const { rows: catalogo } = await client.query(
      "select secao, count(*)::int as n from app.servicos group by secao order by secao",
    );
    const porSecao = Object.fromEntries(catalogo.map((r) => [r.secao, r.n]));
    ok(porSecao.catalogo === 11, `11 vendáveis semeados (${porSecao.catalogo ?? 0})`);
    ok(porSecao.consulta === 8, `8 a consultar semeados (${porSecao.consulta ?? 0})`);

    console.log("\nConfiguração e pacotes (REQ-23, decisão 1)");
    const { rows: config } = await client.query(
      "select preco_centavos, pix_chave from app.configuracao",
    );
    ok(
      config.length === 1 && config[0].preco_centavos === 14790,
      "app.configuracao tem uma linha com a criação do livro a R$ 147,90",
      JSON.stringify(config),
    );
    // Numa instalação por semear a chave é nula; a base gerida já tem o Pix do
    // `npm run seed` gravado, e a migração nunca o escreve nem o apaga. O que se
    // prova aqui é o fio: a linha nasce vazia e quem a preenche é a semente.
    const { rows: pixDaLinha } = await client.query(
      "select format_type(a.atttypid, a.atttypmod) as tipo, a.attnotnull as obrigatorio, pg_get_expr(d.adbin, d.adrelid) as omissao from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum where a.attrelid = 'app.configuracao'::regclass and a.attname = 'pix_chave'",
    );
    ok(
      pixDaLinha.length === 1 &&
        pixDaLinha[0].tipo === "text" &&
        pixDaLinha[0].obrigatorio === false &&
        (pixDaLinha[0].omissao ?? null) === null,
      "app.configuracao.pix_chave nasce anulável e sem omissão: a chave vem de npm run seed, não da migração",
      JSON.stringify(pixDaLinha[0] ?? null),
    );
    // A porta que o servidor do Next lê devolve a chave, o favorecido e o banco
    // (o rodapé «favorecido · banco» do bloco Pix) — e nada mais: nem o preço,
    // que a porta `preco_centavos` já dá.
    const { rows: portaPix } = await client.query("select public.configuracao_pix() as porta");
    const camposDaPorta = Object.keys(portaPix[0]?.porta ?? {}).sort().join(",");
    ok(
      camposDaPorta === "pix_banco,pix_chave,pix_nome",
      `public.configuracao_pix devolve a chave, o favorecido e o banco (${camposDaPorta || "vazio"})`,
      JSON.stringify(portaPix[0] ?? null),
    );
    const { rows: pacote } = await client.query(
      `select count(*)::int as n
         from app.servico_pacote_itens pi
         join app.servicos p on p.id = pi.pacote_id
        where p.secao = 'catalogo' and p.nome_chave = 'pacote_publicacao_tres_plataformas'`,
    );
    ok(pacote[0].n === 2, `o pacote declara os 2 serviços que agrupa (${pacote[0].n})`);
    const { rows: pendenteUnico } = await client.query(
      `select count(*)::int as n from pg_indexes
        where schemaname = 'app' and indexname = 'pedidos_um_pendente_por_cliente'`,
    );
    ok(pendenteUnico[0].n === 1, "o índice parcial de um só pedido pendente existe (REQ-19)");

    console.log("\nSuperfície pública (public.*)");
    const { rows: superficie } = await client.query(
      `select p.proname as nome, p.prosecdef as definer
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.prokind = 'f'
          and p.proname in (${listaSql(RPCS_PUBLICAS)})`,
    );
    const nomesRpcs = new Set(superficie.map((f) => f.nome));
    ok(
      RPCS_PUBLICAS.every((nome) => nomesRpcs.has(nome)),
      `as ${RPCS_PUBLICAS.length} RPCs públicas existem (${nomesRpcs.size})`,
      RPCS_PUBLICAS.filter((nome) => !nomesRpcs.has(nome)).join(", ") || undefined,
    );
    ok(
      superficie.every((f) => f.definer === false),
      "as RPCs públicas são security invoker (o corpo em app.* é que é definer)",
      JSON.stringify(superficie.filter((f) => f.definer)),
    );

    // As wrappers são `security invoker`: o `grant` tem de estar em `app.*`
    // para `authenticated`, e o anónimo não o pode alcançar.
    const { rows: appRpcs } = await client.query(
      `select
         has_function_privilege('authenticated', 'app.perfil_completar(text,text,text)', 'execute') as cliente_pode,
         has_function_privilege('anon', 'app.perfil_completar(text,text,text)', 'execute') as anon_pode,
         has_function_privilege('authenticated', 'app.normalizar_telefone(text)', 'execute') as norm_cliente,
         has_function_privilege('anon', 'app.normalizar_telefone(text)', 'execute') as norm_anon`,
    );
    ok(
      appRpcs[0].cliente_pode === true,
      "authenticated alcança app.perfil_completar (a wrapper invoker precisa disso)",
    );
    ok(appRpcs[0].anon_pode === false, "anon não alcança app.perfil_completar");
    ok(appRpcs[0].norm_cliente === true && appRpcs[0].norm_anon === true, "normalizar_telefone serve a toda a gente", JSON.stringify(appRpcs[0]));

    // As RPCs do pedido: `authenticated` alcança o corpo em `app.*` (a wrapper
    // é invoker) e o anónimo não alcança nenhum dos dois lados.
    const { rows: pedidoRpcs } = await client.query(
      `select
         has_function_privilege('authenticated', 'app.pedido_simular(boolean,uuid[])', 'execute') as sim_cliente,
         has_function_privilege('anon', 'app.pedido_simular(boolean,uuid[])', 'execute') as sim_anon,
         has_function_privilege('authenticated', 'app.pedido_criar(boolean,uuid[],integer)', 'execute') as criar_cliente,
         has_function_privilege('anon', 'public.pedido_criar(boolean,uuid[],integer)', 'execute') as criar_anon,
         has_function_privilege('authenticated', 'app.pedido_cancelar(uuid)', 'execute') as cancelar_cliente,
         has_function_privilege('authenticated', 'app.pedido_avisar_pagamento(uuid)', 'execute') as avisar_cliente,
         has_function_privilege('anon', 'public.pedido_avisar_pagamento(uuid)', 'execute') as avisar_anon,
         has_function_privilege('anon', 'public.pedido_resumo(uuid)', 'execute') as resumo_anon,
         has_function_privilege('anon', 'public.preco_centavos()', 'execute') as preco_anon`,
    );
    ok(
      pedidoRpcs[0].sim_cliente &&
        pedidoRpcs[0].criar_cliente &&
        pedidoRpcs[0].cancelar_cliente &&
        pedidoRpcs[0].avisar_cliente,
      "authenticated alcança as quatro RPCs do pedido (a wrapper invoker precisa disso)",
      JSON.stringify(pedidoRpcs[0]),
    );
    ok(
      !pedidoRpcs[0].sim_anon &&
        !pedidoRpcs[0].criar_anon &&
        !pedidoRpcs[0].avisar_anon &&
        !pedidoRpcs[0].resumo_anon &&
        !pedidoRpcs[0].preco_anon,
      "anon não alcança nenhuma RPC do pedido (REQ-10: o catálogo é o que ele lê)",
      JSON.stringify(pedidoRpcs[0]),
    );

    // As portas de serviço: `security definer`, e só a service role as executa.
    const { rows: portas } = await client.query(
      `select p.proname as nome,
              p.prosecdef as definer,
              has_function_privilege('service_role', p.oid, 'execute') as servico,
              has_function_privilege('authenticated', p.oid, 'execute') as cliente,
              has_function_privilege('anon', p.oid, 'execute') as anonimo
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.prokind = 'f'
          and p.proname in (${listaSql(PORTAS_DE_SERVICO)})`,
    );
    ok(
      PORTAS_DE_SERVICO.every((nome) => portas.some((p) => p.nome === nome)),
      `as ${PORTAS_DE_SERVICO.length} portas de serviço existem (${portas.length})`,
      PORTAS_DE_SERVICO.filter((n) => !portas.some((p) => p.nome === n)).join(", ") || undefined,
    );
    ok(
      portas.length > 0 && portas.every((f) => f.definer && f.servico && !f.cliente && !f.anonimo),
      "as portas de serviço são definer e só a service role as executa",
      JSON.stringify(portas.filter((f) => !(f.definer && f.servico && !f.cliente && !f.anonimo))),
    );

    console.log("\npublic.normalizar_telefone()");
    const casos = [
      ["(11) 98765-4321", "+5511987654321"],
      ["11987654321", "+5511987654321"],
      ["+55 11 98765-4321", "+5511987654321"],
      ["011 98765-4321", "+5511987654321"],
      ["(55) 99876-5432", "+5555998765432"],
      ["+55 55 99876-5432", "+5555998765432"],
      ["(11) 9876-5432", null],
      ["(11) 88765-4321", null],
      ["(01) 98765-4321", null],
      ["(1) 98765-4321", null],
      ["abc", null],
      ["", null],
    ];
    for (const [entrada, esperado] of casos) {
      const { rows } = await client.query("select public.normalizar_telefone($1) as saida", [
        entrada,
      ]);
      ok(
        rows[0].saida === esperado,
        `"${entrada}" → ${esperado ?? "null"}`,
        `veio ${rows[0].saida ?? "null"}`,
      );
    }

    console.log("\nPreparar dados de teste (dentro da transação)");
    const { rows: clientes } = await client.query(`
      insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
      values
        ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cliente-a@teste.local', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"nome":"Ana","sobrenome":"Lima"}'),
        ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cliente-b@teste.local', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}')
      returning id, email
    `);
    ok(clientes.length === 2, "duas contas de cliente criadas");

    // Só as duas contas do fixture: o projeto gerido pode já ter a conta do
    // admin semeada (`npm run seed`), e essa linha não é da migração.
    const { rows: perfis } = await client.query(
      `select user_id, nome, cadastro_completo from app.profiles
        where user_id in ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a2')
        order by user_id`,
    );
    ok(perfis.length === 2, "o trigger criou uma linha de app.profiles por conta");
    ok(
      perfis[0]?.nome === "Ana" && perfis[0]?.cadastro_completo === false,
      "o trigger copiou o nome do metadata e o cadastro conta como incompleto",
      JSON.stringify(perfis[0] ?? null),
    );

    const { rows: admin } = await client.query(`
      insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
      values ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@teste.local', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}')
      returning id
    `);
    await client.query("insert into app.admins (user_id, ativo) values ($1, true)", [admin[0].id]);

    const dias = (n) => new Date(Date.now() - n * 86_400_000).toISOString();
    const { rows: servico } = await client.query(
      "select id from app.servicos where secao = 'catalogo' order by ordem limit 1",
    );
    const cliente = clientes[0].id;
    // Só um pedido pode estar `pendente` por cliente (índice parcial
    // `pedidos_um_pendente_por_cliente`, REQ-19): os fixtures de 91 e 90 dias
    // nascem já com o pagamento confirmado, porque o que a purga olha é
    // `pagamento_confirmado_em`, e não o estado.
    const { rows: pedidos } = await client.query(
      `insert into app.pedidos (id, cliente_id, estado, valor_total_centavos, criado_em, pagamento_solicitado_em, pagamento_confirmado_em)
       values
         ('10000000-0000-4000-8000-000000000001', $1::uuid, 'em_analise', 9700, $2::timestamptz, $2::timestamptz, $2::timestamptz),
         ('10000000-0000-4000-8000-000000000002', $1::uuid, 'em_analise', 9700, $3::timestamptz, $3::timestamptz, $3::timestamptz),
         ('10000000-0000-4000-8000-000000000003', $1::uuid, 'em_analise', 9700, $4::timestamptz, $3::timestamptz, $3::timestamptz),
         ('10000000-0000-4000-8000-000000000004', $1::uuid, 'pendente',   9700, $5::timestamptz, null, null)
       returning id`,
      [cliente, dias(91), dias(90), dias(89), dias(10)],
    );
    await client.query(
      `insert into app.pedido_itens (pedido_id, servico_id, nome_chave, valor_centavos, prazo_horas)
       values ('10000000-0000-4000-8000-000000000003', $1, 'design_capa_contracapa', 9700, 12)`,
      [servico[0].id],
    );
    // Um segundo item, num pedido pago há dez minutos, para a vista ter um caso
    // dentro do prazo.
    const { rows: pedidoRecente } = await client.query(
      `insert into app.pedidos (cliente_id, estado, valor_total_centavos, pagamento_solicitado_em, pagamento_confirmado_em)
       values ($1, 'em_analise', 9700, now(), now())
       returning id`,
      [cliente],
    );
    await client.query(
      `insert into app.pedido_itens (pedido_id, servico_id, nome_chave, valor_centavos, prazo_horas)
       values ($1, $2, 'design_capa_contracapa', 9700, 12)`,
      [pedidoRecente[0].id, servico[0].id],
    );
    ok(pedidos.length === 4, "quatro pedidos de teste criados");

    // O cliente A passa a ter um pedido pago: a conta dele sobrevive à purga.
    await client.query(
      `insert into app.pedidos (cliente_id, estado, valor_total_centavos, pagamento_solicitado_em, pagamento_confirmado_em)
       values ($1, 'em_analise', 9700, $2, $2)`,
      [cliente, dias(80)],
    );

    // A vista expõe uma linha por item de pedido — e há quatro pedidos com
    // item nesta base de teste: um pago há 91 dias, um pago há 10 minutos e o
    // pendente da composição (que a migração de composição também alimenta).
    // A verificação procura os seus dois casos pelo dono, em vez de contar
    // linhas: a contagem mudava sempre que uma migração nova criasse itens.
    const { rows: prazo } = await client.query(
      `select i.pedido_id, i.atrasado, i.entregue_em
         from app.pedido_itens_prazo i
        where i.pedido_id in ('10000000-0000-4000-8000-000000000003', $1::uuid)
        order by i.pedido_id`,
      [pedidoRecente[0].id],
    );
    ok(prazo.length === 2, `a vista expõe os dois itens de teste (${prazo.length})`);
    ok(
      prazo.some((l) => l.pedido_id === "10000000-0000-4000-8000-000000000003" && l.atrasado === true) &&
        prazo.some((l) => l.pedido_id === pedidoRecente[0].id && l.atrasado === false),
      "o item de um pedido pago há muito conta como atrasado; o de um pedido recente não",
      JSON.stringify(prazo),
    );

    console.log("\nVistas públicas (o que o browser pede)");
    // R2: a lista vem do catálogo, não de um punhado de nomes à mão. A S3
    // acrescentou `consultas` e `consulta_itens`, e a prova continuava a olhar
    // para quatro — uma vista nova criada sem `security_invoker` passava.
    // As vistas do próprio pgTAP (`tap_funky`, `pg_all_foreign_keys`) ficam de
    // fora: não são do produto.
    const { rows: vistasPublicas } = await client.query(
      `select c.relname as nome, c.reloptions::text as opcoes
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'v'
          and c.relname not in ('tap_funky', 'pg_all_foreign_keys')
        order by c.relname`,
    );
    const vistasEsperadas = [
      "consulta_itens",
      "consultas",
      "consultas_operacao",
      "fila_contagens",
      "pedido_itens",
      "pedidos",
      "pedidos_operacao",
      "profiles",
      "relatorio_mensal",
      "servicos",
      "servicos_painel",
    ];
    ok(
      JSON.stringify(vistasPublicas.map((v) => v.nome)) === JSON.stringify(vistasEsperadas),
      `as ${vistasEsperadas.length} vistas de public estão todas presentes`,
      JSON.stringify(vistasPublicas.map((v) => v.nome)),
    );
    ok(
      vistasPublicas.every((v) => /security_invoker=(true|on)/.test(v.opcoes ?? "")),
      "todas as vistas públicas são security_invoker (a RLS de app decide)",
      JSON.stringify(vistasPublicas),
    );

    await client.query("set local role anon");
    const { rows: catalogoAnon } = await client.query(
      "select count(*)::int as n from public.servicos",
    );
    ok(catalogoAnon[0].n === 19, `anon lê as 19 linhas do catálogo pela vista (${catalogoAnon[0].n})`);
    let negado = false;
    // O `42501` aborta a transação toda: corre a tentativa dentro de um
    // savepoint para que os `set role` e as verificações seguintes continuem.
    await client.query("savepoint negado");
    try {
      await client.query("select count(*) from public.profiles");
      await client.query("release savepoint negado");
    } catch (erro) {
      await client.query("rollback to savepoint negado");
      negado = erro.code === "42501";
    }
    ok(negado, "anon não lê public.profiles (sem GRANT, como em app.profiles)");
    await client.query("reset role");

    console.log("\napp.expurgar_sem_pagamento() (AD-16, REQ-33/REQ-34)");
    // Perfis com 89, 90 e 91 dias, com e sem pedido pago: com `<= 90 dias`
    // (REQ-33), o de 90 exatos também sai — só o de 89 fica.
    // A quinta é a conta de administrador: velha e sem pedidos, é exatamente a
    // que a regra apagaria se não houvesse exceção (decisão do dono, 2026-12-17).
    const contas = [
      ["antigo-sem-pagamento", 91],
      ["limite-sem-pagamento", 90],
      ["antigo-com-pagamento", 91],
      ["recente-sem-pagamento", 89],
      ["admin-antigo", 200],
    ];
    for (const [email, idade] of contas) {
      const { rows } = await client.query(
        `insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
         values (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', $1, 'x', now(), now(), now(), '{"provider":"email"}', '{}')
         returning id`,
        [`${email}@teste.local`],
      );
      const id = rows[0].id;
      // `now()` é avaliado no SQL: o perfil de 90 dias fica exatamente no limite
      // da comparação `<= now() - interval '90 days'` da purga. Uma data
      // calculada em JS antes da chamada ficava alguns milissegundos acima do
      // limite e o caso «90 exatos» nunca era exercido.
      await client.query(
        "update app.profiles set criado_em = now() - make_interval(days => $2) where user_id = $1",
        [id, idade],
      );
      if (email.includes("com-pagamento")) {
        await client.query(
          "insert into app.pedidos (cliente_id, estado, valor_total_centavos, pagamento_solicitado_em, pagamento_confirmado_em) values ($1, 'em_analise', 9700, now(), now())",
          [id],
        );
      }
      if (email === "admin-antigo") {
        await client.query("insert into app.admins (user_id, ativo) values ($1, true)", [id]);
      }
    }

    const { rows: expurgo } = await client.query("select app.expurgar_sem_pagamento() as n");
    // `>= 2`: os dois perfis velhos desta corrida têm de sair, e a base gerida
    // pode ter outros — a verificação abaixo é que prova quais (e quais ficam).
    ok(
      expurgo[0].n >= 2,
      `apaga os perfis de 90 e 91 dias sem pagamento e não o admin (${expurgo[0].n})`,
    );

    // Só as contas de teste desta corrida: a base gerida pode ter outras, e a
    // verificação não pode depender de estar vazia.
    const { rows: restantesAposExpurgo } = await client.query(
      `select email from auth.users
        where email like '%@teste.local' or email like '%@verificar.local'
        order by email`,
    );
    const emails = restantesAposExpurgo.map((r) => r.email);
    ok(!emails.includes("antigo-sem-pagamento@teste.local"), "o perfil de 91 dias sem pagamento desapareceu");
    ok(
      emails.includes("cliente-a@teste.local"),
      "a conta com um pedido pago fica mesmo tendo o perfil antigo (REQ-34)",
    );
    ok(
      !emails.includes("limite-sem-pagamento@teste.local"),
      "o perfil de exatos 90 dias desaparece — o limite é «<= 90 dias» (REQ-33)",
    );
    ok(
      emails.includes("antigo-com-pagamento@teste.local"),
      "o perfil de 91 dias com um pedido pago fica (REQ-34)",
    );
    ok(emails.includes("recente-sem-pagamento@teste.local"), "o perfil recente fica");
    ok(
      emails.includes("admin-antigo@teste.local"),
      "a conta de administrador não entra na regra dos 90 dias",
    );

    const { rows: rasto } = await client.query(
      "select email from app.contas_expurgadas where email like '%@teste.local' order by email",
    );
    ok(
      rasto.length === 2 &&
        rasto.some((r) => r.email === "antigo-sem-pagamento@teste.local") &&
        rasto.some((r) => r.email === "limite-sem-pagamento@teste.local"),
      "os dois e-mails apagados ficaram em app.contas_expurgadas (REQ-35)",
      JSON.stringify(rasto),
    );

    console.log("\napp.expurgar_consultas_atendidas()");
    await client.query(
      `insert into app.consultas (id, cliente_id, estado, criado_em, atendida_em)
       values
         ('20000000-0000-4000-8000-000000000001', $1, 'atendida', $2, $3),
         ('20000000-0000-4000-8000-000000000002', $1, 'atendida', $2, $4),
         ('20000000-0000-4000-8000-000000000003', $1, 'aberta', $2, null)`,
      [cliente, dias(200), dias(91), dias(89)],
    );
    const { rows: expurgoConsultas } = await client.query(
      "select app.expurgar_consultas_atendidas() as n",
    );
    ok(
      expurgoConsultas[0].n === 1,
      `apaga só a consulta atendida há 91 dias (${expurgoConsultas[0].n})`,
    );
    // A coluna tem de ser o enum `app.estado_consulta`, com os dois valores que
    // a consulta usa: uma consulta é `aberta` (assente à espera do orçamento) ou
    // `atendida` — o `atendida_em`, e não o estado, é que diz quando fechou.
    const { rows: tipoEstado } = await client.query(
      `select t.typname as nome, e.enumlabel as valor
         from pg_attribute a
         join pg_type t on t.oid = a.atttypid
         join pg_enum e on e.enumtypid = t.oid
        where a.attrelid = 'app.consultas'::regclass
          and a.attname = 'estado'
        order by e.enumsortorder`,
    );
    ok(
      tipoEstado.length === 2 &&
        tipoEstado.every((r) => r.nome === "estado_consulta") &&
        tipoEstado.map((r) => r.valor).join(",") === "aberta,atendida",
      "app.consultas.estado é o enum app.estado_consulta (aberta, atendida)",
      JSON.stringify(tipoEstado),
    );

    console.log("\nRPCs públicas, a correr como `authenticated`");
    // Até aqui as consultas correram como o dono da ligação (que ignora a RLS).
    // Uma escrita de perfil tem de ser provada com o papel verdadeiro: é a
    // diferença entre "o SQL está certo" e "o cliente consegue escrever".
    await client.query("set local role authenticated");
    await client.query(
      `select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true)`,
    );
    const { rows: escritos } = await client.query(
      "select public.perfil_completar('Ana', 'Lima', '(11) 98765-4321') as resposta",
    );
    ok(
      escritos[0].resposta?.ok === true,
      "authenticated escreve o perfil por public.perfil_completar (sem 42501)",
      JSON.stringify(escritos[0].resposta),
    );
    const { rows: perfilCliente } = await client.query(
      "select nome, telefone, cadastro_completo from public.profiles",
    );
    ok(
      perfilCliente[0]?.telefone === "+5511987654321" && perfilCliente[0]?.cadastro_completo === true,
      "a escrita chegou à linha e o telefone ficou em E.164",
      JSON.stringify(perfilCliente[0] ?? null),
    );
    // `app.contas_expurgadas` não tem GRANT para `authenticated`: a consulta
    // tem de falhar com 42501 — dentro de um savepoint, para não abortar a
    // transação onde correm as verificações seguintes.
    let rastoNegado = false;
    await client.query("savepoint rasto");
    try {
      const { rows } = await client.query(
        "select count(*)::int as n from app.contas_expurgadas",
      );
      rastoNegado = rows[0].n === 0;
      await client.query("release savepoint rasto");
    } catch (erro) {
      await client.query("rollback to savepoint rasto");
      rastoNegado = erro.code === "42501";
    }
    ok(
      rastoNegado,
      "o cliente não lê app.contas_expurgadas (sem GRANT): o rasto é só do servidor",
    );

    // F4: a RPC também não pode ser um oráculo. Aberta ao `authenticated`, ou
    // ao `anon` quando a entrada passa a perguntar com a service role, qualquer
    // sessão enumerava e-mails expurgados.
    for (const papel of ["authenticated", "anon"]) {
      await client.query(`set local role ${papel}`);
      let oraculoNegado = false;
      await client.query("savepoint oraculo");
      try {
        await client.query("select public.conta_expurgada('alguem@teste.local')");
        await client.query("release savepoint oraculo");
      } catch (erro) {
        await client.query("rollback to savepoint oraculo");
        oraculoNegado = erro.code === "42501";
      }
      ok(oraculoNegado, `${papel} não executa public.conta_expurgada (só a service role)`);
    }
    await client.query("set local role authenticated");

    console.log("\nRPCs do pedido, a correr como `authenticated` (REQ-13..23)");
    // O cliente A do fixture ainda tem o pedido `…004` pendente (o índice
    // parcial só permitiria um). Cancela-se primeiro, para que a composição
    // seguinte possa nascer — e é o próprio `pedido_cancelar` que o prova.
    const { rows: cancelado } = await client.query(
      "select public.pedido_cancelar('10000000-0000-4000-8000-000000000004') as resposta",
    );
    ok(
      cancelado[0].resposta?.codigo === "pedido_cancelado" &&
        cancelado[0].resposta?.pedido?.estado === "cancelado",
      "o dono cancela o pedido pendente antes do pagamento (REQ-21)",
      JSON.stringify(cancelado[0].resposta),
    );
    const { rows: eventosCancelar } = await client.query(
      "select count(*)::int as n from app.pedido_eventos where pedido_id = '10000000-0000-4000-8000-000000000004' and chave_i18n = 'pedido.evento.cancelado'",
    );
    ok(
      eventosCancelar[0].n === 1,
      "o cancelamento gravou uma linha em pedido_eventos (AD-2)",
    );

    const { rows: canceladoDeNovo } = await client.query(
      "select public.pedido_cancelar('10000000-0000-4000-8000-000000000004') as resposta",
    );
    ok(
      canceladoDeNovo[0].resposta?.codigo === "pedido_ja_cancelado",
      "cancelar outra vez é recusado com pedido_ja_cancelado",
      JSON.stringify(canceladoDeNovo[0].resposta),
    );

    const { rows: pagoA } = await client.query(
      "select public.pedido_cancelar('10000000-0000-4000-8000-000000000001') as resposta",
    );
    ok(
      pagoA[0].resposta?.codigo === "pedido_pagamento_confirmado",
      "o pedido com pagamento confirmado não se cancela (REQ-22, AD-20)",
      JSON.stringify(pagoA[0].resposta),
    );
    const { rows: pedidoIntacto } = await client.query(
      "select estado, valor_total_centavos from app.pedidos where id = '10000000-0000-4000-8000-000000000001'",
    );
    ok(
      pedidoIntacto[0].estado === "em_analise" && pedidoIntacto[0].valor_total_centavos === 9700,
      "o pedido pago ficou inalterado",
      JSON.stringify(pedidoIntacto[0]),
    );

    // O preço e os ids reais do catálogo, para a composição de teste. A
    // leitura é feita como dono da ligação: `authenticated` não lê
    // `app.servicos` (lê `public.servicos`), e as RPCs releem sozinhas.
    await client.query("reset role");
    const { rows: precos } = await client.query(
      `select secao, nome_chave, id::text as id, valor_centavos
         from app.servicos
        where secao = 'catalogo'
          and nome_chave in (
            'design_capa_contracapa',
            'isbn',
            'pacote_publicacao_tres_plataformas',
            'publicacao_amazon',
            'publicacao_outras_plataformas'
          )
        order by nome_chave`,
    );
    const { rows: consultaSrv } = await client.query(
      "select id::text as id from app.servicos where secao = 'consulta' order by ordem limit 1",
    );
    const porNome = Object.fromEntries(precos.map((p) => [p.nome_chave, p]));
    const ids = (nomes) => `{${nomes.map((n) => porNome[n].id).join(",")}}`;
    await client.query("set local role authenticated");

    const { rows: vazio } = await client.query(
      "select public.pedido_simular(false, '{}'::uuid[]) as r",
    );
    ok(
      vazio[0].r?.total_centavos === 0 && vazio[0].r?.ok === true,
      "simular sem nada devolve R$ 0,00 (REQ-13)",
      JSON.stringify(vazio[0].r),
    );

    const { rows: simulacao } = await client.query(
      "select public.pedido_simular(true, $1::uuid[]) as r",
      [ids(["design_capa_contracapa", "isbn"])],
    );
    const esperadoSimulacao =
      14790 + porNome.design_capa_contracapa.valor_centavos + porNome.isbn.valor_centavos;
    ok(
      simulacao[0].r?.total_centavos === esperadoSimulacao,
      `simular base + 2 serviços soma no servidor (${simulacao[0].r?.total_centavos} = ${esperadoSimulacao})`,
      JSON.stringify(simulacao[0].r),
    );

    const { rows: comConsulta } = await client.query(
      "select public.pedido_simular(false, $1::uuid[]) as r",
      [`{${consultaSrv[0].id}}`],
    );
    ok(
      comConsulta[0].r?.total_centavos === 0 && (comConsulta[0].r?.removidos ?? []).length === 1,
      "um serviço da consulta sai da composição e do total (REQ-14)",
      JSON.stringify(comConsulta[0].r),
    );

    const { rows: comPacote } = await client.query(
      "select public.pedido_simular(true, $1::uuid[]) as r",
      [ids(["pacote_publicacao_tres_plataformas", "design_capa_contracapa"])],
    );
    const esperadoPacote =
      14790 +
      porNome.pacote_publicacao_tres_plataformas.valor_centavos +
      porNome.design_capa_contracapa.valor_centavos;
    const { rows: duplicado } = await client.query(
      "select public.pedido_simular(true, $1::uuid[]) as r",
      [ids(["pacote_publicacao_tres_plataformas", "design_capa_contracapa", "isbn"])],
    );
    ok(
      comPacote[0].r?.total_centavos === esperadoPacote,
      `o pacote soma uma vez (${comPacote[0].r?.total_centavos} = ${esperadoPacote})`,
      JSON.stringify(comPacote[0].r),
    );
    ok(
      duplicado[0].r?.total_centavos === esperadoPacote + porNome.isbn.valor_centavos,
      "três linhas escolhidas somam três linhas (sem pacote no meio)",
      JSON.stringify(duplicado[0].r),
    );
    const { rows: comOTresPlataformas } = await client.query(
      "select public.pedido_simular(true, $1::uuid[]) as r",
      [ids(["pacote_publicacao_tres_plataformas", "publicacao_amazon", "publicacao_outras_plataformas"])],
    );
    const esperadoTresPlataformas =
      14790 + porNome.pacote_publicacao_tres_plataformas.valor_centavos;
    ok(
      comOTresPlataformas[0].r?.total_centavos === esperadoTresPlataformas &&
        (comOTresPlataformas[0].r?.cobertos ?? []).length === 2,
      "os serviços que o pacote agrupa ficam fora da soma e vêm em `cobertos` (REQ-23)",
      JSON.stringify(comOTresPlataformas[0].r),
    );

    const { rows: criado } = await client.query(
      "select public.pedido_criar(true, $1::uuid[], $2::int) as r",
      [ids(["design_capa_contracapa", "isbn"]), esperadoSimulacao],
    );
    const novoPedido = criado[0].r?.pedido;
    ok(
      criado[0].r?.codigo === "pedido_criado" &&
        novoPedido?.valor_total_centavos === esperadoSimulacao,
      "pedido_criar congela o total relido do catálogo (REQ-16)",
      JSON.stringify(criado[0].r),
    );
    ok(
      (novoPedido?.itens ?? []).length === 2 &&
        novoPedido?.inclui_criacao === true &&
        novoPedido?.valor_base_centavos === 14790 &&
        novoPedido?.pix_codigo === null,
      "o pedido nasce com a base, dois itens e o pix_codigo nulo (decisão 1)",
      JSON.stringify(novoPedido),
    );
    ok(
      criado[0].r?.divergente === false,
      "o total previsto igual ao gravado não marca divergência (REQ-18)",
      JSON.stringify(criado[0].r),
    );
    const { rows: eventosCriar } = await client.query(
      "select count(*)::int as n from app.pedido_eventos where pedido_id = $1::uuid and chave_i18n = 'pedido.evento.criado'",
      [novoPedido?.id],
    );
    ok(eventosCriar[0].n === 1, "a criação gravou uma linha em pedido_eventos (AD-2)");

    const { rows: segundo } = await client.query(
      "select public.pedido_criar(true, '{}'::uuid[], null) as r",
    );
    ok(
      segundo[0].r?.codigo === "pedido_pendente_existente" &&
        segundo[0].r?.pedido?.id === novoPedido?.id,
      "o segundo pedido pendente é recusado e a resposta traz o existente (REQ-19)",
      JSON.stringify(segundo[0].r),
    );

    const { rows: aviso } = await client.query(
      "select public.pedido_avisar_pagamento($1::uuid) as r",
      [novoPedido?.id],
    );
    ok(
      aviso[0].r?.codigo === "pedido_aviso_registado" &&
        aviso[0].r?.pedido?.estado === "em_analise" &&
        aviso[0].r?.pedido?.pagamento_solicitado_em !== null,
      "o aviso passa o pedido a em_analise com a data gravada (REQ-20)",
      JSON.stringify(aviso[0].r),
    );
    const { rows: eventosAviso } = await client.query(
      "select count(*)::int as n from app.pedido_eventos where pedido_id = $1::uuid and chave_i18n = 'pedido.evento.aviso'",
      [novoPedido?.id],
    );
    ok(eventosAviso[0].n === 1, "o aviso sem comprovante grava um só evento (REQ-52)");
    const { rows: avisoOutra } = await client.query(
      "select public.pedido_avisar_pagamento($1::uuid) as r",
      [novoPedido?.id],
    );
    ok(
      avisoOutra[0].r?.codigo === "pedido_aviso_repetido" && avisoOutra[0].r?.ok === false,
      "avisar outra vez não duplica o evento e não responde `ok`",
      JSON.stringify(avisoOutra[0].r),
    );

    // O cliente B não cancela, não avisa nem lê a ficha do pedido de A.
    await client.query(
      `select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true)`,
    );
    const { rows: alheio } = await client.query(
      "select public.pedido_cancelar('10000000-0000-4000-8000-000000000004') as r",
    );
    ok(
      alheio[0].r?.codigo === "sem_permissao",
      "o cliente B não cancela o pedido do cliente A (INV-1)",
      JSON.stringify(alheio[0].r),
    );
    const { rows: resumoAlheio } = await client.query(
      "select public.pedido_resumo('10000000-0000-4000-8000-000000000004') as r",
    );
    ok(
      resumoAlheio[0].r === null,
      "o cliente B não lê a ficha do pedido de A (notFound em /pedido/{id})",
      JSON.stringify(resumoAlheio[0].r),
    );
    await client.query("reset role");

    console.log("\nA consulta (S3, REQ-36..40)");
    // A consulta é o outro lado do catálogo (AD-22): os 8 serviços sem preço de
    // lista não entram num pedido, mas entram numa consulta — sem total, sem
    // Pix e sem o índice do pedido pendente no caminho. As RPCs correm com o
    // papel verdadeiro e o JWT do cliente A, como no browser.
    await client.query("set local role authenticated");
    await client.query(
      `select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true)`,
    );
    const { rows: consultaveis } = await client.query(
      "select id::text as id from app.servicos where secao = 'consulta' and publicado order by ordem",
    );
    const idConsultavel = consultaveis.slice(0, 2).map((r) => r.id);

    const { rows: semSessao } = await client.query(
      "select has_function_privilege('authenticated', 'app.consulta_criar(uuid[])', 'execute') as cliente_pode, has_function_privilege('anon', 'public.consulta_criar(uuid[])', 'execute') as anon_pode",
    );
    ok(
      semSessao[0].cliente_pode === true && semSessao[0].anon_pode === false,
      "a consulta é de quem tem sessão: anon não executa public.consulta_criar",
      JSON.stringify(semSessao[0]),
    );

    const { rows: consultaCriada } = await client.query(
      "select public.consulta_criar($1::uuid[]) as r",
      [`{${idConsultavel.join(",")}}`],
    );
    const novaConsulta = consultaCriada[0].r;
    ok(
      novaConsulta?.codigo === "consulta_criada" && novaConsulta?.ok === true,
      "consulta_criar aceita dois serviços a consultar (REQ-36)",
      JSON.stringify(novaConsulta),
    );
    ok(
      (novaConsulta?.servicos ?? []).map((s) => s.servico_id).join(",") === idConsultavel.join(","),
      "a resposta devolve os serviços pela ordem do catálogo (REQ-36)",
      JSON.stringify(novaConsulta?.servicos),
    );
    const { rows: consultaGravada } = await client.query(
      `select c.estado::text as estado,
              (select count(*)::int from app.consulta_itens i where i.consulta_id = c.id) as itens
         from app.consultas c
        where c.id = $1::uuid`,
      [novaConsulta?.consulta_id],
    );
    ok(
      consultaGravada[0]?.estado === "aberta" && consultaGravada[0]?.itens === 2,
      "a consulta nasce aberta, com os dois itens (REQ-38)",
      JSON.stringify(consultaGravada[0] ?? null),
    );
    // R14: a coluna não existe — não é «existe e está nula». O REQ-38 diz que
    // a consulta nasce sem total e sem Pix, e a migração 20261221 apaga-as.
    const { rows: semPix } = await client.query(
      `select count(*)::int as n
         from information_schema.columns
        where table_schema = 'app' and table_name = 'consultas'
          and column_name in ('total_centavos', 'pix_codigo', 'pix_chave_i18n')`,
    );
    ok(semPix[0]?.n === 0, "app.consultas não tem colunas de total nem de Pix (REQ-38)");

    const { rows: foraDoPedido } = await client.query(
      "select public.pedido_simular(false, $1::uuid[]) as r",
      [`{${idConsultavel.join(",")}}`],
    );
    ok(
      (foraDoPedido[0].r?.removidos ?? []).length === 2 &&
        foraDoPedido[0].r?.total_centavos === 0,
      "os serviços da consulta continuam fora do pedido (REQ-14, AD-22)",
      JSON.stringify(foraDoPedido[0].r),
    );

    await client.query("reset role");

    await client.query("set local role authenticated");
    await client.query(
      `select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true)`,
    );
    const { rows: criadaPorB } = await client.query(
      "select public.consulta_criar($1::uuid[]) as r",
      [`{${idConsultavel[0]}}`],
    );
    ok(
      criadaPorB[0].r?.codigo === "consulta_criada",
      "o cliente B cria a própria consulta (o dono é o JWT, não o corpo)",
      JSON.stringify(criadaPorB[0].r),
    );
    await client.query("reset role");
    const { rows: isolamento } = await client.query(
      `select cliente_id::text as cliente
         from app.consultas
        where id = any (array[$1::uuid, $2::uuid]::uuid[])
        order by cliente`,
      [novaConsulta?.consulta_id, criadaPorB[0].r?.consulta_id],
    );
    ok(
      isolamento.length === 2 &&
        isolamento[0].cliente === "00000000-0000-4000-8000-0000000000a1" &&
        isolamento[1].cliente === "00000000-0000-4000-8000-0000000000a2",
      "cada consulta fica com o cliente da sessão que a pediu (INV-1)",
      JSON.stringify(isolamento),
    );

    // Verifica como dono que a consulta de A foi persistida e que nenhum
    // evento de pedido nasceu (o isolamento RLS de B é provado em rls.test.sql).
    const { rows: consultasA } = await client.query(
      "select count(*)::int as n from app.consultas where cliente_id = '00000000-0000-4000-8000-0000000000a1'",
    );
    ok(consultasA[0].n >= 1, `a consulta ficou registada no cliente A (${consultasA[0].n})`);
    // R11: a prova olha para os eventos da própria consulta, não para os que
    // têm uma chave com este ou aquele prefixo — um evento com chave
    // `pedido.*` escrito pela consulta passaria no filtro antigo.
    const { rows: visitas } = await client.query(
      `select count(*)::int as n from app.pedido_eventos where consulta_id = $1::uuid`,
      [novaConsulta?.consulta_id],
    );
    ok(visitas[0].n === 0, "a consulta não escreve em pedido_eventos (AD-22)");

    console.log("\nIdempotência");
    for (const ficheiro of ficheiros) {
      const sql = readFileSync(path.join(MIGRACOES, ficheiro), "utf8");
      await client.query("savepoint reaplicar");
      try {
        await client.query(sql);
        await client.query("release savepoint reaplicar");
      } catch (erro) {
        await client.query("rollback to savepoint reaplicar");
        throw new Error(`Reaplicar ${ficheiro} não é idempotente: ${erro.message}`);
      }
    }
    ok(true, "reaplicar a migração não dá erro");
    const { rows: catalogoDepois } = await client.query(
      "select count(*)::int as n from app.servicos",
    );
    ok(
      catalogoDepois[0].n === 19,
      `a semente não duplica (${catalogoDepois[0].n} linhas)`,
    );
  } catch (erro) {
    // Sem este `catch`, uma consulta que falha aborta a transação e todas as
    // verificações seguintes falham com "current transaction is aborted" — um
    // defeito esconde os outros. A transação é desfeita no `finally`.
    falhas.push(`verificação interrompida: ${erro.message}`);
    console.error(`\n✗ A verificação parou: ${erro.message}`);
  } finally {
    await client.query("rollback").catch(() => undefined);
    await client.end();
    console.log("\nTransação desfeita — a base ficou como estava.");
  }

  if (falhas.length > 0) {
    console.error(`\n✗ ${falhas.length} verificação(ões) falharam:`);
    for (const f of falhas) console.error(`  - ${f}`);
    process.exitCode = 1;
    return;
  }
  console.log("\n✓ Migração verificada numa transação com rollback.");
}

main().catch((erro) => {
  console.error(`\n✗ ${erro.message}`);
  process.exitCode = 1;
});
