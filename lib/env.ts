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
  APP_URL: z.url().optional(),
  N8N_BASE_URL: z.url().optional(),
  N8N_HEADER_AUTH: z.string().min(1).optional(),
  N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO: z.url().optional(),
  N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO: z.url().optional(),
  N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO: z.url().optional(),
  LIBRETRANSLATE_URL: z.url().optional(),
  PRECO_CENTAVOS: z.coerce.number().int().positive().optional(),
  // O Pix do `.env.local`: a chave que recebe o dinheiro e o favorecido. Só o
  // `npm run seed` os lê, para semear `app.configuracao` uma vez — a partir daí
  // a base é a fonte canónica (decisão 1) e a aplicação lê-os da base.
  PIX_KEY: z.string().min(1).optional(),
  PIX_NOME: z.string().min(1).optional(),
  PIX_BANCO: z.string().min(1).optional(),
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

/**
 * O Pix do `.env.local`, para o `npm run seed` — e só para ele.
 *
 * Devolve `null` enquanto faltar um dos três valores: a semente recusa semear
 * uma configuração incompleta em vez de gravar meia chave. Depois da primeira
 * semente, mudar estas variáveis não muda nada: a base é a fonte canónica
 * (decisão 1 do party mode).
 */
export function pixDoAmbiente(): { chave: string; nome: string; banco: string } | null {
  const { PIX_KEY, PIX_NOME, PIX_BANCO } = env();
  const chave = PIX_KEY?.trim();
  const nome = PIX_NOME?.trim();
  const banco = PIX_BANCO?.trim();
  if (!chave || !nome || !banco) return null;
  return { chave, nome, banco };
}
