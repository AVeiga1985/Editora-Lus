/**
 * Semeia o primeiro administrador (AD-7) a partir de `ADMIN_INITIAL_EMAIL` e
 * `ADMIN_INITIAL_PASSWORD`, a configuração do dinheiro e do Pix
 * (`PRECO_CENTAVOS`, `PIX_KEY`, `PIX_NOME`, `PIX_BANCO`) e garante o catálogo
 * semeado pela migração.
 *
 * Idempotente: correr duas vezes não duplica utilizador, linha em `app.admins`,
 * configuração nem serviços. A conta é criada com o e-mail já confirmado,
 * porque o projeto não tem confirmação por e-mail ligada e o admin tem de
 * entrar logo.
 *
 * A configuração (`app.configuracao`) é semeada **uma vez** (decisão 1 do
 * party mode): a partir daí a base é a fonte canónica e mudar o `.env.local`
 * não muda o que o cliente paga. A escrita passa pela porta
 * `public.configuracao_semear`, que é só da service role.
 *
 * Uso:
 *   npm run seed           # semeia (ou confirma que já está semeado)
 *   npm run seed -- --check  # só reporta o estado, sem escrever
 *
 * Requer `SUPABASE_*` do `.env.local`; nunca é importado pela aplicação — é um
 * script de operação, como `supabase db push`.
 */
import { createClient } from "@supabase/supabase-js";

import { carregarEnvLocal } from "./_env.mjs";

const CONTAGEM_CATALOGO = { catalogo: 11, consulta: 8 };

/** O preço da criação do livro quando `PRECO_CENTAVOS` não está no `.env.local`. */
const PRECO_POR_OMISSAO_CENTAVOS = 14790;
/** Erro do PostgREST quando a migração (funções/vistas) ainda não chegou. */
const SCHEMA_NAO_RESPONDE =
  /PGRST20[25]|does not exist|find the function|Invalid schema|schema cache/i;

async function contarServicos(admin) {
  // A vista `public.servicos` é a mesma que o browser lê: o schema `app` não
  // está exposto no PostgREST (as escritas de serviço vivem em public.*).
  const { data, error } = await admin.from("servicos").select("secao");
  if (error) throw new Error(`Ler public.servicos falhou: ${error.message}`);
  const contagem = { catalogo: 0, consulta: 0 };
  for (const linha of data ?? []) contagem[linha.secao] += 1;
  return contagem;
}

/**
 * O estado da configuração, lido pela porta `public.configuracao_pix` (só a
 * service role a executa). Devolve `{ semeada, chave }` — a chave é a que está
 * gravada na base, não a do `.env.local`.
 */
async function estadoDoPix(admin) {
  const { data, error } = await admin.rpc("configuracao_pix");
  if (error) throw new Error(`Ler app.configuracao falhou: ${error.message}`);
  const chave = typeof data?.pix_chave === "string" && data.pix_chave ? data.pix_chave : null;
  const nome = typeof data?.pix_nome === "string" && data.pix_nome ? data.pix_nome : null;
  return { semeada: Boolean(chave && nome), chave };
}

/** Mascara a chave: nem no terminal de quem semeia ela aparece inteira. */
function mascarar(chave) {
  if (!chave) return "(vazia)";
  if (chave.length <= 4) return `${chave[0]}***`;
  return `${chave.slice(0, 3)}…${chave.slice(-2)}`;
}

/**
 * Semeia `app.configuracao` uma vez (decisão 1). Nunca reescreve o que já está:
 * a porta responde `ja_semeada` e só o que falta — uma configuração sem Pix —
 * é preenchido.
 */
async function semearConfiguracao(admin, env, soVerificar) {
  const preco = Number(env.PRECO_CENTAVOS ?? PRECO_POR_OMISSAO_CENTAVOS);
  const pix = {
    chave: env.PIX_KEY?.trim(),
    nome: env.PIX_NOME?.trim(),
    banco: env.PIX_BANCO?.trim(),
  };

  let estado;
  try {
    estado = await estadoDoPix(admin);
  } catch (erro) {
    // Sem a migração aplicada a porta não existe. Em `--check` é só um aviso
    // (o script reporta e sai com 0); a semear a sério é uma falha: o Pix de
    // `app.configuracao` não ficou gravado, e um "tudo pronto" seria mentira.
    if (!SCHEMA_NAO_RESPONDE.test(erro.message)) throw erro;
    const aviso = "Configuração: a porta public.configuracao_pix não responde (migração pendente).";
    if (soVerificar) {
      console.warn(aviso);
      return;
    }
    throw new Error(
      `${aviso} O Pix e o preço NÃO foram semeados: aplique a migração (npx supabase db push) e repita.`,
    );
  }

  if (estado.semeada) {
    console.log(
      `Configuração: já semeada — o Pix gravado na base é ${mascarar(estado.chave)}. O .env.local já não a altera.`,
    );
    return;
  }

  if (!pix.chave || !pix.nome || !pix.banco) {
    const aviso =
      "Configuração: falta PIX_KEY, PIX_NOME ou PIX_BANCO no .env.local — o Pix não pode ser semeado.";
    if (soVerificar) {
      console.warn(aviso);
      return;
    }
    throw new Error(aviso);
  }

  if (!Number.isInteger(preco) || preco <= 0) {
    throw new Error(`PRECO_CENTAVOS inválido (${env.PRECO_CENTAVOS}): tem de ser um inteiro positivo.`);
  }

  if (soVerificar) {
    console.log(
      `Configuração: o Pix ainda não foi semeado (semearia ${mascarar(pix.chave)} a ${preco} centavos).`,
    );
    return;
  }

  const { data: resultado, error } = await admin.rpc("configuracao_semear", {
    p_preco_centavos: preco,
    p_pix_chave: pix.chave,
    p_pix_nome: pix.nome,
    p_pix_banco: pix.banco,
  });
  if (error) throw new Error(`Semear app.configuracao falhou: ${error.message}`);
  if (resultado !== "ok" && resultado !== "ja_semeada") {
    throw new Error(`Semear app.configuracao falhou: ${resultado}`);
  }
  console.log(
    resultado === "ok"
      ? `Configuração: Pix semeado (${mascarar(pix.chave)}) e o preço a ${preco} centavos.`
      : "Configuração: já estava semeada por outra corrida — nada reescrito.",
  );
}

async function encontrarUtilizadorPorEmail(admin, email) {
  // `listUsers` pagina; com uma instalação deste tamanho uma página chega,
  // mas percorre-se até ao fim para não ficar dependente da ordem.
  for (let pagina = 1; pagina <= 20; pagina += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page: pagina, perPage: 200 });
    if (error) throw new Error(`Listar utilizadores falhou: ${error.message}`);
    const encontrado = data.users.find((u) => u.email?.toLowerCase() === email);
    if (encontrado) return encontrado;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function main() {
  const env = carregarEnvLocal();
  const so_verificar = process.argv.includes("--check");
  const email = env.ADMIN_INITIAL_EMAIL?.trim().toLowerCase();
  const password = env.ADMIN_INITIAL_PASSWORD;

  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    throw new Error(
      "Faltam SUPABASE_URL e SUPABASE_SECRET_KEY no .env.local — a semente do admin corre no servidor, com a chave secreta.",
    );
  }
  if (!email || !password) {
    throw new Error("Faltam ADMIN_INITIAL_EMAIL e ADMIN_INITIAL_PASSWORD no .env.local.");
  }
  if (password.length < 8) {
    throw new Error("ADMIN_INITIAL_PASSWORD tem menos de 8 caracteres: o GoTrue recusa.");
  }

  const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  try {
    const antes = await contarServicos(admin);
    console.log(
      `Catálogo: ${antes.catalogo} vendáveis, ${antes.consulta} a consultar (esperado ${CONTAGEM_CATALOGO.catalogo} e ${CONTAGEM_CATALOGO.consulta}).`,
    );
    if (
      antes.catalogo !== CONTAGEM_CATALOGO.catalogo ||
      antes.consulta !== CONTAGEM_CATALOGO.consulta
    ) {
      console.warn(
        "  ⚠  O catálogo não tem o número esperado de linhas. A semente vive na migração e só corre num projeto sem catálogo; aplica-a com `supabase db push`.",
      );
    }
  } catch (erro) {
    // Um projeto ainda sem a migração não impede semear o utilizador; impede,
    // isso sim, escrever em `app.admins`. Diz-se o que fazer e segue-se.
    if (!SCHEMA_NAO_RESPONDE.test(erro.message)) throw erro;
    console.warn(
      "\n  ⚠  As migrações ainda não estão aplicadas: `supabase db push`.\n" +
        "     Sem elas, a conta do admin nasce mas a linha em `app.admins` não pode ser gravada.\n",
    );
    if (so_verificar) {
      console.log("--check: nada escrito. O catálogo não pôde ser contado.");
      return;
    }
  }

  let conta = await encontrarUtilizadorPorEmail(admin, email);

  // A configuração é semeada antes do admin: é o que o cliente paga, e uma
  // base semeada mas sem Pix não consegue cobrar nada.
  await semearConfiguracao(admin, env, so_verificar);

  if (conta) {
    console.log(`Admin: conta ${email} já existe (${conta.id}).`);
  } else if (so_verificar) {
    console.log(`Admin: conta ${email} ainda não existe.`);
    return;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nome: "Equipe", sobrenome: "Editora Lus" },
    });
    if (error) throw new Error(`Criar a conta ${email} falhou: ${error.message}`);
    console.log(`Admin: conta ${email} criada (${data.user.id}).`);
    conta = data.user;
  }

  const { data: estado, error: erroLinha } = await admin.rpc("admin_estado", {
    p_user_id: conta.id,
  });
  if (erroLinha) throw new Error(`Ler app.admins falhou: ${erroLinha.message}`);

  if (estado === true) {
    console.log("Admin: linha em app.admins já existe e está ativa.");
    return;
  }
  if (so_verificar) {
    console.log("Admin: falta a linha em app.admins.");
    return;
  }

  // `senha_trocada_em` fica de fora de propósito: se a linha já existe, é
  // porque alguém a criou — e uma data de troca já gravada não se reescreve
  // porque se voltou a correr a semente.
  const { data: resultado, error: erroEscrita } = await admin.rpc("admin_semear", {
    p_user_id: conta.id,
  });
  if (erroEscrita) throw new Error(`Escrever app.admins falhou: ${erroEscrita.message}`);
  if (resultado !== "ok") throw new Error(`Escrever app.admins falhou: ${resultado}`);
  console.log("Admin: linha em app.admins gravada e ativa.");
}

main().catch((erro) => {
  console.error(`\n✗ ${erro.message}`);
  process.exitCode = 1;
});
