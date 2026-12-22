#!/usr/bin/env node
/**
 * A ligação dos scripts de verificação à base — e a forma de a exercitar.
 *
 * Duas coisas vivem aqui, e vivem juntas de propósito:
 *
 *   1. **O cliente `pg`** de `test-sql.mjs` e `verificar-migracao.mjs`: local
 *      sem TLS, remoto com o certificado verificado (`opcoesTls`).
 *   2. **O arnês `verificar:sql`** (F9/F35, code review): aplica as migrações
 *      dentro de uma transação que termina sempre em `rollback` e corre um
 *      bloco SQL de teste no meio. É o que fecha a lacuna de verificação que o
 *      `verificar-migracao.mjs` deixava para o fim — o seu `finally` desfazia a
 *      transação, mas um bloco de teste a meio não tinha como perguntar «e
 *      agora?» nem como falhar com um número de linha.
 *
 * Uso (o bloco é lido de um ficheiro; o resultado é o do `raise exception`):
 *
 *   npm run verificar:sql -- <ficheiro.sql> [parte]
 *
 *   · `parte` é o trecho do nome da migração onde o bloco entra, ou `fim`
 *     (a omissão) para depois de todas.
 *
 * O bloco escreve o que precisa entre `begin;`/`rollback;`? **Não**: a
 * transação é do arnês. O bloco é só `select` que dá `raise exception`
 * quando a verificação falha; a mensagem é o relatório.
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

import { carregarEnvLocal, opcoesTls } from "./_env.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MIGRACOES = path.join(RAIZ, "supabase", "migrations");

/** As migrações por ordem, com o nome do ficheiro. */
export function migracoesPorOrdem() {
  return readdirSync(MIGRACOES)
    .filter((f) => f.endsWith(".sql"))
    .sort();
}

/** Um cliente `pg` ligado com a TLS que `opcoesTls` decide. */
export async function ligarAoPg(applicationName) {
  const env = carregarEnvLocal();
  const databaseUrl = env.SUPABASE_DB_URL ?? env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("falta SUPABASE_DB_URL (ou DATABASE_URL) no ambiente ou no .env.local");
  }
  let pg;
  try {
    pg = await import("pg");
  } catch {
    throw new Error("falta o driver `pg`: npm install --no-save pg");
  }
  const client = new pg.default.Client({
    connectionString: databaseUrl,
    ssl: opcoesTls(databaseUrl),
    application_name: applicationName,
  });
  await client.connect();
  return client;
}

/**
 * Aplica as migrações dentro de uma transação e corre `sqlDoBloco` no ponto
 * pedido. Devolve `{ ok: true, valor }` com o que o bloco devolver, ou
 * `{ ok: false, erro }` com a mensagem do `raise exception` (ou do erro real).
 */
export async function correrBloco({ ficheiro, parte = "fim" }) {
  const sqlDoBloco = readFileSync(path.resolve(RAIZ, ficheiro), "utf8");
  const client = await ligarAoPg("verificar-sql");
  const migracoes = migracoesPorOrdem();
  const indice = parte === "fim" ? migracoes.length : migracoes.findIndex((n) => n.includes(parte));
  if (indice < 0) throw new Error(`nenhuma migração com "${parte}"`);

  try {
    await client.query("create extension if not exists pgtap");
    await client.query("begin");
    try {
      // Remove a sobrecarga de 8 args (criada em 20261225) dentro da transação
      // para que 20261215_fundacao.sql possa reaplicar sem ambiguidade.
      await client.query(
        "drop function if exists public.servico_criar(text, text, text, text, integer, integer, integer, jsonb); " +
          "drop function if exists app.servico_criar(text, text, text, text, integer, integer, integer, jsonb);",
      );
      // `begin` é no-op dentro de uma transação: as migrações correm na mesma.
      for (const nome of migracoes.slice(0, indice)) {
        await client.query(readFileSync(path.join(MIGRACOES, nome), "utf8"));
      }
      // A suíte pode mexer em `auth` e em `app` como quiser; o `rollback` no
      // fim desfaz tudo, inclusive os `select` do bloco.
      const resultado = await client.query(sqlDoBloco);
      return { ok: true, valor: resultado.rows?.[0] ?? null };
    } finally {
      await client.query("rollback").catch(() => undefined);
    }
  } catch (erro) {
    return { ok: false, erro: erro.message, posicao: erro.position ?? null };
  } finally {
    await client.end().catch(() => undefined);
  }
}

// Entrar só quando é este ficheiro que foi chamado (e não quando outro script
// o importa): `process.argv[1]` não existe em `node -e`.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [ficheiro, parte] = process.argv.slice(2);
  if (!ficheiro) {
    console.error("uso: npm run verificar:sql -- <ficheiro.sql> [parte]");
    process.exit(2);
  }
  const resposta = await correrBloco({ ficheiro, parte });
  if (!resposta.ok) {
    console.error(`\n✗ ${resposta.erro}\n`);
    process.exit(1);
  }
  console.log(JSON.stringify(resposta.valor, null, 2));
}
