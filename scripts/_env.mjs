/**
 * Lê o `.env.local` para os scripts de operação (`scripts/*.mjs`).
 *
 * A aplicação lê o ambiente por `lib/env.ts` (zod) em `process.env`; os scripts
 * correm fora do Next.js e por isso carregam o ficheiro eles próprios. As
 * variáveis já definidas no processo ganham, para que o CI possa sobrepor sem
 * tocar no ficheiro.
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Interpreta um `.env` simples: `CHAVE=valor`, aspas opcionais, `#` no início. */
export function lerEnvFile(caminho = path.join(RAIZ, ".env.local")) {
  if (!existsSync(caminho)) return {};
  const env = {};
  for (const linha of readFileSync(caminho, "utf8").split(/\r?\n/)) {
    const texto = linha.trim();
    if (!texto || texto.startsWith("#")) continue;
    const igual = texto.indexOf("=");
    if (igual < 0) continue;
    const chave = texto.slice(0, igual).trim();
    let valor = texto.slice(igual + 1).trim();
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }
    env[chave] = valor;
  }
  return env;
}

/** `.env.local` + `process.env` (o processo ganha). */
export function carregarEnvLocal() {
  return { ...lerEnvFile(), ...process.env };
}
