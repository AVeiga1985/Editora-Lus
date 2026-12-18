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

/**
 * TLS do driver `pg`, decidido pelo anfitrião e **sempre verificado**.
 *
 * Local (localhost/127.0.0.1) corre sem TLS. Um anfitrião remoto — o *session
 * pooler* do Supabase incluído — só é aceite com o certificado verificado:
 * sem isto, quem estivesse na rede podia apresentar-se como a base e ler a
 * senha do `SUPABASE_DB_URL` (o `rejectUnauthorized: false` que aqui estava).
 *
 * A cadeia do pooler não vem de uma CA pública: termina na raiz **própria** da
 * Supabase (`Supabase Root 2021 CA`, marcada `ca: true`), por isso verificar
 * contra o armazém do Node dá `SELF_SIGNED_CERT_IN_CHAIN`. A raiz está no
 * repositório (`supabase/ca-supabase-2021.pem`, impressão digital
 * `80:70:25:AD:…:FA`) e é **só ela** que se aceita — uma CA privada a mais
 * continua recusada. `PGSSLROOTCERT` sobrepõe-se, para outro alojamento.
 *
 * A verificação do nome do anfitrião também fica ligada: com `ca` definida, o
 * `pg` compara o `servername` com o `*.pooler.supabase.com` do certificado.
 */
export function opcoesTls(databaseUrl) {
  if (/localhost|127\.0\.0\.1/.test(databaseUrl) && !/sslmode=require/i.test(databaseUrl)) {
    return false;
  }
  const ca = process.env.PGSSLROOTCERT
    ? readFileSync(process.env.PGSSLROOTCERT, "utf8")
    : readFileSync(path.join(RAIZ, "supabase", "ca-supabase-2021.pem"), "utf8");
  return { rejectUnauthorized: true, ca };
}
