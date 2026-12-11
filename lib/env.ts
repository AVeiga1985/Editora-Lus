import { z } from "zod";

/**
 * Factos de ambiente lidos uma única vez, com falha rápida se faltarem.
 * `.env.local` é a fonte única e está fora do índice do git: os nomes aqui
 * são os que o projeto declara, nunca valores de credencial.
 */
const schema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(1),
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
 * Ambiente do servidor. `SUPABASE_URL` e `SUPABASE_ANON_KEY` são factos
 * públicos (a chave anon é para o browser); a service role nunca passa por aqui.
 */
export function env(): Env {
  cached ??= read();
  return cached;
}
