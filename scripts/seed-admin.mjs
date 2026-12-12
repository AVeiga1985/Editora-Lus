/**
 * Semeia o primeiro administrador (AD-7) a partir de `ADMIN_INITIAL_EMAIL` e
 * `ADMIN_INITIAL_PASSWORD`, e garante o catálogo semeado pela migração.
 *
 * Idempotente: correr duas vezes não duplica utilizador, linha em `app.admins`
 * nem serviços. A conta é criada com o e-mail já confirmado, porque o projeto
 * não tem confirmação por e-mail ligada e o admin tem de entrar logo.
 *
 * Uso:
 *   npm run seed           # semeia (ou confirma que já está semeado)
 *   npm run seed -- --check  # só reporta o estado, sem escrever
 *
 * Requer `NEXT_PUBLIC_*`/`SUPABASE_*` do `.env.local`; nunca é importado pela
 * aplicação — é um script de operação, como `supabase db push`.
 */
import { createClient } from "@supabase/supabase-js";

import { carregarEnvLocal } from "./_env.mjs";

const CONTAGEM_CATALOGO = { catalogo: 11, consulta: 8 };

/** Erro do PostgREST quando uma tabela do schema `app` ainda não existe. */
const SCHEMA_NAO_RESPONDE = /PGRST205|Invalid schema/i;

async function contarServicos(admin) {
  const { data, error } = await admin
    .schema("app")
    .from("servicos")
    .select("secao");
  if (error) throw new Error(`Ler app.servicos falhou: ${error.message}`);
  const contagem = { catalogo: 0, consulta: 0 };
  for (const linha of data ?? []) contagem[linha.secao] += 1;
  return contagem;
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

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local — a semente do admin corre no servidor, com a service role.",
    );
  }
  if (!email || !password) {
    throw new Error("Faltam ADMIN_INITIAL_EMAIL e ADMIN_INITIAL_PASSWORD no .env.local.");
  }
  if (password.length < 8) {
    throw new Error("ADMIN_INITIAL_PASSWORD tem menos de 8 caracteres: o GoTrue recusa.");
  }

  const admin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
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
  if (conta) {
    console.log(`Admin: conta ${email} já existe (${conta.id}).`);
  } else if (so_verificar) {
    console.log(`Admin: conta ${email} ainda não existe.`);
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

  if (!conta) {
    console.log("Admin: sem conta, nada a promover. Corre outra vez sem --check.");
    return;
  }

  const { data: linha, error: erroLinha } = await admin
    .schema("app")
    .from("admins")
    .select("user_id, ativo")
    .eq("user_id", conta.id)
    .maybeSingle();
  if (erroLinha) throw new Error(`Ler app.admins falhou: ${erroLinha.message}`);

  if (linha?.ativo) {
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
  const { error: erroEscrita } = await admin
    .schema("app")
    .from("admins")
    .upsert({ user_id: conta.id, ativo: true }, { onConflict: "user_id" });
  if (erroEscrita) throw new Error(`Escrever app.admins falhou: ${erroEscrita.message}`);
  console.log("Admin: linha em app.admins gravada e ativa.");
}

main().catch((erro) => {
  console.error(`\n✗ ${erro.message}`);
  process.exitCode = 1;
});
