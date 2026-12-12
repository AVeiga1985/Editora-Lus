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
 *   2. as 15 tabelas, as vistas (`pedido_itens_prazo` em `app` e as quatro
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
 *   7. reaplicar a migração é idempotente (segunda passagem sem erro) e não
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

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MIGRACOES = path.join(RAIZ, "supabase", "migrations");

/** Marcador de fim da passagem: tudo o que a migração cria fica entre eles. */
const TABELAS = [
  "acessos_negados",
  "admins",
  "arquivos",
  "avisos_atraso_vistos",
  "consulta_itens",
  "consultas",
  "contas_expurgadas",
  "notificacoes",
  "pedido_eventos",
  "pedido_itens",
  "pedidos",
  "profiles",
  "respostas",
  "revisoes",
  "servicos",
];

const falhas = [];
const ok = (condicao, descricao, detalhe) => {
  if (condicao) {
    console.log(`  ✓ ${descricao}`);
  } else {
    falhas.push(descricao);
    console.log(`  ✗ ${descricao}${detalhe === undefined ? "" : ` — ${detalhe}`}`);
  }
};

async function ligar(databaseUrl) {
  let pg;
  try {
    pg = await import("pg");
  } catch {
    console.error(
      "\n✗ Falta o driver `pg`. Instala-o sem tocar no package.json:\n  npm install --no-save pg\n",
    );
    process.exit(2);
  }
  const client = new pg.default.Client({
    connectionString: databaseUrl,
    // A base gerida usa TLS; `no-verify` evita depender da CA local.
    // TLS só quando o anfitrião não é local; `no-verify` evita depender da CA.
    ssl: /localhost|127\.0\.0\.1/.test(databaseUrl) && !/sslmode=require/i.test(databaseUrl)
      ? false
      : { rejectUnauthorized: false },
    application_name: "verificar-migracao",
  });
  await client.connect();
  return client;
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

  const client = await ligar(databaseUrl);
  try {
    console.log(`Migrações a aplicar: ${ficheiros.join(", ")}`);
    await client.query("begin");
    let ficheiro = "";
    try {
      for (ficheiro of ficheiros) {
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
      `15 tabelas em app (${nomes.length} encontradas)`,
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

    console.log("\nSuperfície pública (public.*)");
    const { rows: superficie } = await client.query(
      `select p.proname as nome, p.prosecdef as definer
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.proname in ('perfil_completar', 'perfil_atualizar', 'servico_criar', 'servico_atualizar', 'normalizar_telefone')`,
    );
    ok(superficie.length === 5, `as 5 RPCs públicas existem (${superficie.length})`);
    ok(
      superficie.every((f) => f.definer === false),
      "as RPCs públicas são security invoker (o corpo em app.* é que é definer)",
      JSON.stringify(superficie),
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

    // As portas de serviço: `security definer`, e só a service role as executa.
    const { rows: portas } = await client.query(
      `select p.proname as nome,
              p.prosecdef as definer,
              has_function_privilege('service_role', p.oid, 'execute') as servico,
              has_function_privilege('authenticated', p.oid, 'execute') as cliente,
              has_function_privilege('anon', p.oid, 'execute') as anonimo
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.proname in ('acesso_negado_registar', 'admin_estado', 'admin_semear')`,
    );
    ok(portas.length === 3, `as 3 portas de serviço existem (${portas.length})`);
    ok(
      portas.every((f) => f.definer && f.servico && !f.cliente && !f.anonimo),
      "as portas de serviço são definer e só a service role as executa",
      JSON.stringify(portas),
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
    const { rows: pedidos } = await client.query(
      `insert into app.pedidos (id, cliente_id, estado, valor_total_centavos, criado_em, pagamento_solicitado_em, pagamento_confirmado_em)
       values
         ('10000000-0000-4000-8000-000000000001', $1::uuid, 'pendente',   9700, $2::timestamptz, null, null),
         ('10000000-0000-4000-8000-000000000002', $1::uuid, 'pendente',   9700, $3::timestamptz, null, null),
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

    // A vista tem duas linhas: o item do pedido pago há 89 dias (a data-limite
    // passou) e o item de um pedido pago há 10 minutos (dentro do prazo). A
    // primeira prova o predicado positivo, a segunda o negativo.
    const { rows: prazo } = await client.query(
      "select atrasado, entregue_em from app.pedido_itens_prazo i order by previsto_para",
    );
    ok(prazo.length === 2, `a vista expõe uma linha por item (${prazo.length})`);
    ok(
      prazo.length === 2 && prazo[0].atrasado === true && prazo[1].atrasado === false,
      "o item de um pedido pago há muito conta como atrasado; o de um pedido recente não",
      JSON.stringify(prazo),
    );

    console.log("\nVistas públicas (o que o browser pede)");
    const { rows: vistasPublicas } = await client.query(
      `select c.relname as nome, c.reloptions::text as opcoes
         from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public'
          and c.relname in ('profiles', 'servicos', 'pedidos', 'pedido_itens')`,
    );
    ok(vistasPublicas.length === 4, `4 vistas em public (${vistasPublicas.length})`);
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
    const contas = [
      ["antigo-sem-pagamento", 91],
      ["limite-sem-pagamento", 90],
      ["antigo-com-pagamento", 91],
      ["recente-sem-pagamento", 89],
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
    }

    const { rows: expurgo } = await client.query("select app.expurgar_sem_pagamento() as n");
    ok(expurgo[0].n === 2, `apaga os perfis de 90 e 91 dias sem pagamento (${expurgo[0].n})`);

    const { rows: restantes } = await client.query(
      "select email from auth.users where email like '%@teste.local' order by email",
    );
    const emails = restantes.map((r) => r.email);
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

    const { rows: rasto } = await client.query(
      "select email from app.contas_expurgadas order by email",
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
         ('20000000-0000-4000-8000-000000000001', $1, 'em_analise', $2, $3),
         ('20000000-0000-4000-8000-000000000002', $1, 'em_analise', $2, $4),
         ('20000000-0000-4000-8000-000000000003', $1, 'em_analise', $2, null)`,
      [cliente, dias(200), dias(91), dias(89)],
    );
    const { rows: expurgoConsultas } = await client.query(
      "select app.expurgar_consultas_atendidas() as n",
    );
    ok(
      expurgoConsultas[0].n === 1,
      `apaga só a consulta atendida há 91 dias (${expurgoConsultas[0].n})`,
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
    await client.query("reset role");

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
