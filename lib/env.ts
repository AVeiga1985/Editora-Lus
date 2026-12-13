import { z } from "zod";

/**
 * Factos de ambiente lidos uma única vez, com falha rápida se faltarem.
 * `.env.local` é a fonte única e está fora do índice do git: os nomes aqui
 * são os que o projeto declara, nunca valores de credencial.
 *
 * Só entram chaves que o browser ou o servidor *podem* ver. A chave secreta
 * nunca passa por este módulo — vive em `lib/supabase/admin.ts`, que é
 * `server-only` e só o lê no momento em que precisa.
 */
const schema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  N8N_BASE_URL: z.url().optional(),
  PRECO_CENTAVOS: z.coerce.number().int().positive().optional(),
});

export type Env = z.infer<typeof schema>;

function read(): Env {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const missing = parsed.error.issues.map((issue) => issue.path.join("."));
    throw new Error(
      `Ambiente inválido. Ver .env.local (nomes: ${schema.keyof().options.join(", ")}). Campos: ${missing.join(", ")}`,
    );
  }
  return parsed.data;
}

let cached: Env | undefined;

/**
 * Ambiente do servidor. `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` são factos
 * públicos (a chave publishable é para o browser); a chave secreta nunca passa por aqui.
 */
export function env(): Env {
  cached ??= read();
  return cached;
}

/** Texto por omissão quando `N8N_*` ou `PRECO_CENTAVOS` ainda não existem. */
export const PRECO_POR_OMISSAO_CENTAVOS = 14790;
