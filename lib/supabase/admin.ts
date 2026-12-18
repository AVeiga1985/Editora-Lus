import "server-only";

import { createClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";

/**
 * Cliente com a chave secreta: contorna a RLS.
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
 * A leitura do rasto do expurgo (`contaEstaExpurgada`) **usa** a chave desde o
 * code review de 2026-12-17 (F4): aberta ao `anon`, a RPC era um oráculo de
 * enumeração de e-mails expurgados. Vive aqui por ser a mesma consulta à
 * "linha de admin".
 */
function lerChaveSecreta() {
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!chave) {
    throw new Error("SUPABASE_SECRET_KEY ausente do ambiente do servidor.");
  }
  return chave;
}

let cached: ReturnType<typeof createClient> | undefined;

/** Cliente administrador. Memoizado: uma instância por processo do servidor. */
export function criarClienteAdmin() {
  cached ??= createClient(env().SUPABASE_URL, lerChaveSecreta(), {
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
 * legível por quem já não tem sessão.
 *
 * O `execute` é só da service role: o cliente anónimo **não** pode perguntar
 * (F4). A pergunta corre aqui, no servidor, porque é o servidor quem chama o
 * `signUp` na sequência. Uma falha responde `false` — quem volta depois do
 * expurgo perde a nota, mas nunca a entrada.
 */
export async function contaEstaExpurgada(email: string): Promise<boolean> {
  const cliente = criarClienteAdmin();
  const { data, error } = await cliente.rpc("conta_expurgada", { p_email: email } as never);
  if (error) {
    console.error(`Falha a consultar app.contas_expurgadas: ${error.message}`);
    return false;
  }
  return data === true;
}

/**
 * Nota de auditoria em `app.acessos_negados` (REQ-28).
 *
 * O schema `app` **não** está exposto no PostgREST: quem escreve é
 * `public.acesso_negado_registar`, uma função `security definer` cujo `execute`
 * só a service role tem. Do browser, o mesmo pedido dá `42501` — e a chave
 * nunca sai do servidor.
 */
export async function registarAcessoNegado(dados: {
  userId: string | null;
  email: string | null;
  caminho: string;
  userAgent: string | null;
  ip: string | null;
}) {
  try {
    const cliente = criarClienteAdmin();
    // Sem tipos gerados da base (`Database`), o cliente infere `rpc` sem
    // argumentos; o cast fica aqui, num só sítio, em vez de espalhar `any`.
    const { error } = await cliente.rpc(
      "acesso_negado_registar",
      {
        p_user_id: dados.userId,
        p_email: dados.email,
        p_caminho: dados.caminho,
        p_user_agent: dados.userAgent,
        p_ip: dados.ip,
      } as never,
    );

    if (error) {
      console.error(`Falha a registar o acesso negado: ${error.message}`);
    }
  } catch (err) {
    // A auditoria não pode derrubar a negação: o cliente já viu a resposta.
    console.error("Falha a registar o acesso negado:", err);
  }
}
