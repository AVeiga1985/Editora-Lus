import "server-only";

import { createClient } from "@supabase/supabase-js";

import { criarClienteServidor } from "@/lib/supabase/server";
import { env } from "@/lib/env";

/**
 * Cliente com a service role: contorna a RLS.
 *
 * Regra dura do projeto (AD-7): esta chave só existe no servidor e só é
 * importada nos pontos que a spine autoriza —
 *   · a semente do primeiro admin (`scripts/seed-admin.mjs`, fora da aplicação);
 *   · a negação de `/admin`, que escreve `app.acessos_negados` (AD-7);
 *   · o dispatcher de notificações e o link público, quando os épicos os
 *     trouxerem (AD-10, AD-11).
 * Nenhum componente de cliente pode importar este módulo: o `server-only`
 * abaixo transforma essa tentativa num erro de build, não num vazamento.
 *
 * A leitura do rasto do expurgo (`contaEstaExpurgada`) não precisa da chave:
 * é uma RPC `public.*` que qualquer sessão pode chamar e que só devolve um
 * booleano. Vive aqui por ser a mesma consulta à "linha de admin".
 */
function lerServiceRole() {
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!chave) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY ausente do ambiente do servidor.");
  }
  return chave;
}

let cached: ReturnType<typeof createClient> | undefined;

/** Cliente administrador. Memoizado: uma instância por processo do servidor. */
export function criarClienteAdmin() {
  cached ??= createClient(env().SUPABASE_URL, lerServiceRole(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  return cached;
}

/**
 * A conta deste e-mail foi apagada pela purga de 90 dias (AD-16, REQ-35)?
 *
 * A pergunta é feita por `public.conta_expurgada(text)`, uma função
 * `security definer` que devolve só um booleano: o rasto
 * (`app.contas_expurgadas`) guarda o e-mail antigo e o `user_id` e não é
 * legível por quem já não tem sessão. Uma falha aqui responde `false` — quem
 * volta depois do expurgo perde a nota, mas nunca a entrada.
 */
export async function contaEstaExpurgada(email: string): Promise<boolean> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("conta_expurgada", { p_email: email });
  if (error) {
    console.error(`Falha a consultar app.contas_expurgadas: ${error.message}`);
    return false;
  }
  return data === true;
}

/**
 * Nota de auditoria em `app.acessos_negados` (REQ-28).
 *
 * Não há vista pública de escrita, e não deve haver: a tabela é do admin. O
 * `insert` vai direto ao schema `app` pela API REST, que só o aceita porque a
 * chave usada é a service role — do browser, o mesmo pedido dá 401.
 */
export async function registarAcessoNegado(dados: {
  userId: string | null;
  email: string | null;
  caminho: string;
  userAgent: string | null;
  ip: string | null;
}) {
  const { SUPABASE_URL, SUPABASE_ANON_KEY } = env();
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/acessos_negados`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${lerServiceRole()}`,
      "Content-Type": "application/json",
      "Content-Profile": "app",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      user_id: dados.userId,
      email: dados.email,
      caminho: dados.caminho,
      user_agent: dados.userAgent,
      ip: dados.ip,
    }),
  });

  if (!resposta.ok) {
    // A auditoria não pode derrubar a negação: o cliente já viu a resposta.
    const detalhe = await resposta.text().catch(() => "");
    console.error(`Falha a registar o acesso negado: ${resposta.status} ${detalhe.slice(0, 200)}`);
  }
}
