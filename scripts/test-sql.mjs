#!/usr/bin/env node
/**
 * Corre a suíte SQL (pgTAP) contra uma base a sério, numa transação.
 *
 * `supabase test db` invariavelmente assume um stack local com Docker; aqui não
 * há Docker, por isso o runner aplica as migrações e o ficheiro de testes ele
 * próprio, numa única transação, e desfaz tudo no fim. A suíte começa com
 * `begin;` e acaba com `rollback;`, logo os dados de teste nunca ficam na base.
 *
 * Aplicar as migrações na mesma transação é o que permite correr a suíte contra
 * um projeto gerido ainda sem a migração (é o caso nesta máquina): a base fica
 * exatamente como estava, e um defeito de RLS ou da própria migração aparece
 * aqui em vez de esperar pelo `db push`.
 *
 * Uso:
 *   SUPABASE_DB_URL="postgresql://…" npm run test:sql
 *   npm run test:sql supabase/tests/rls.test.sql      # ficheiro à escolha
 *   npm run test:sql -- --sem-migracoes               # base já migrada
 *
 * Sai com 1 quando alguma verificação falha, 2 quando falta o ambiente (base ou
 * driver `pg`). Nunca passa em silêncio: sem `SUPABASE_DB_URL` recusa correr.
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { carregarEnvLocal } from "./_env.mjs";
import { ligarAoPg } from "./_testes-sql.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MIGRACOES = path.join(RAIZ, "supabase", "migrations");
const FICHEIROS_POR_OMISSAO = ["supabase/tests/rls.test.sql"];

async function carregarPg() {
  try {
    return (await import("pg")).default;
  } catch {
    console.error("\n✗ Falta o driver `pg`. Instala-o sem tocar no package.json:\n  npm install --no-save pg\n");
    return null;
  }
}

async function temPgTap(client) {
  const { rows } = await client.query(
    "select 1 from pg_extension where extname = 'pgtap'",
  );
  return rows.length > 0;
}

async function prepararExtensoes(client) {
  // Instalar a extensão é a **única** coisa que fica na base: `create extension`
  // não corre dentro de transação. Por isso só se tenta quando ela falta, e o
  // que fica é uma extensão de teste num projeto de desenvolvimento — nunca
  // dados. (Fica registado para quem ver o projeto: o pgTAP permanece.)
  if (await temPgTap(client)) return;
  try {
    await client.query("create extension if not exists pgtap");
    console.log("pgTAP instalado neste projeto (ficará instalado).");
  } catch (erro) {
    console.error(`\n✗ Não foi possível garantir a extensão pgTAP: ${erro.message}\n`);
    process.exit(2);
  }
}

async function main() {
  const env = carregarEnvLocal();
  if (!(env.SUPABASE_DB_URL ?? env.DATABASE_URL)) {
    console.error(
      "\n✗ Sem SUPABASE_DB_URL: a suíte RLS precisa de um Postgres com as migrações aplicadas.\n" +
        "  Exemplo: SUPABASE_DB_URL=\"postgresql://postgres.<ref>:<senha>@host:5432/postgres\" npm run test:sql\n",
    );
    process.exit(2);
  }

  const argumentos = process.argv.slice(2);
  const comMigracoes = !argumentos.includes("--sem-migracoes");
  const ficheiros = argumentos.filter((a) => !a.startsWith("--"));
  if (ficheiros.length === 0) ficheiros.push(...FICHEIROS_POR_OMISSAO);

  // A extensão pgTAP é pré-requisito das migrações (as políticas que a usam
  // em `supabase/tests/`), e o projeto tem de a ter. Recusar sem ela é o
  // mesmo que recusar sem `pg`.
  const pg = await carregarPg();
  if (!pg) process.exit(2);
  // A ligação (local sem TLS, remoto verificado) é a mesma dos outros scripts
  // e vive em `_testes-sql.mjs` (F10, code review).
  const client = await ligarAoPg("test-sql");

  let falhou = false;
  try {
    await prepararExtensoes(client);

    if (comMigracoes) {
      const migracoes = readdirSync(MIGRACOES)
        .filter((f) => f.endsWith(".sql"))
        .sort();
      console.log(`Migrações (na mesma transação): ${migracoes.join(", ")}`);
      await client.query("begin");
      try {
        for (const migracao of migracoes) {
          await client.query(readFileSync(path.join(MIGRACOES, migracao), "utf8"));
        }
      } catch (erro) {
        await client.query("rollback").catch(() => undefined);
        console.error(`\n✗ Aplicar as migrações falhou: ${erro.message}\n`);
        process.exitCode = 1;
        return;
      }
    }

    for (const ficheiro of ficheiros) {
      // O ficheiro é multi-statement: o resultado chega como uma lista de
      // resultados por comando. As linhas do pgTAP vêm como uma única coluna
      // JSON com uma chave por operador (`{"is":"ok 1 - …"}`,
      // `{"throws_ok":"not ok 2 - …"}`) e o `finish()` como `{"finish":"# …"}`.
      const sql = readFileSync(path.join(RAIZ, ficheiro), "utf8");
      console.log(`\n▸ ${ficheiro}`);
      let resultado;
      try {
        resultado = await client.query(sql);
      } catch (erro) {
        // O PostgreSQL diz o comando e a linha do ficheiro (`LINE 3: …`); sem
        // eles uma falha de permissão a meio de 800 linhas não se localiza.
        // O `position` é do comando que falhou dentro do blob multi-statement,
        // não do ficheiro inteiro: o `internalQuery` diz em que comando foi.
        const posicao = erro.position
          ? ` (linha ${sql.slice(0, Number(erro.position)).split("\n").length}, comando ${erro.internalQuery ?? "?"})`
          : "";
        console.error(`  ✗ A suíte parou: ${erro.message}${posicao}`);
        falhou = true;
        continue;
      }
      const linhas = [];
      for (const comando of Array.isArray(resultado) ? resultado : [resultado]) {
        for (const linha of comando.rows ?? []) {
          for (const [chave, valor] of Object.entries(linha)) {
            if (chave === "finish") {
              linhas.push({
                ok: !/Looks like you failed|Looks like you planned/.test(valor),
                description: valor,
                final: true,
              });
            } else if (typeof valor === "string") {
              if (/^\d+\.\.\d+$/.test(valor.trim())) {
                // A primeira linha do TAP é o plano (`{"plan":"1..52"}`):
                // declaração, não verificação.
                linhas.push({ ok: true, description: `plano ${valor}`, final: true });
                continue;
              }
              // Só o que tem a forma de TAP conta: a suíte também chama
              // `set_config(…)`, que devolve um texto que não é `ok N - …`.
              const tap = valor.match(/^(not )?ok (\d+) - /);
              if (!tap) continue;
              linhas.push({ ok: !tap[1], description: valor.slice(tap[0].length) });
            }
          }
        }
      }
      for (const linha of linhas) {
        console.log(`  ${linha.ok ? "✓" : "✗"} ${linha.description}`);
        if (!linha.ok) falhou = true;
      }
      // O `finish()` não é uma verificação: "Looks like you failed 1 test…" diz
      // que algo falhou mas não é, por si, uma falha própria.
      const total = linhas.filter((l) => !l.final).length;
      const passaram = linhas.filter((l) => !l.final && l.ok).length;
      console.log(`  ${passaram}/${total} verificações`);
      const plano = linhas.find((l) => l.final && /^plano /.test(l.description));
      if (plano && Number(plano.description.split(" ")[1].split("..")[1]) !== total) {
        console.error(`  ✗ O plano declara ${plano.description} mas correram ${total} verificações.`);
        falhou = true;
      }
      if (total === 0) {
        console.error("  ✗ A suíte não devolveu resultados: o plano pgTAP não correu.");
        falhou = true;
      }
    }

    // `rollback` incondicional nos dois modos. Com migrações, fecha a transação
    // aberta acima; sem elas, fecha a que a própria suíte abriu — e se o
    // ficheiro não trouxer `rollback;`, o runner desfaz na mesma em vez de
    // deixar os dados de teste gravados no projeto.
    await client.query("rollback").catch(() => undefined);
  } finally {
    await client.end();
  }

  if (falhou) {
    console.error("\n✗ Suíte SQL com falhas.");
    process.exitCode = 1;
    return;
  }
  console.log("\n✓ Suíte SQL verde — transação desfeita, base intacta.");
}

main().catch((erro) => {
  console.error(`\n✗ ${erro.message}`);
  process.exitCode = 1;
});
