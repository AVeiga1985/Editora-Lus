"use server";

import { revalidatePath } from "next/cache";

import { reduzirResposta, type RespostaDaConsulta } from "@/lib/dominio/consulta";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * A consulta de serviços (E01-REQ-36..40): a única escrita de `/consultar`.
 *
 * Nada aqui decide: a função chama `public.consulta_criar` (wrapper
 * `security invoker` de `app.consulta_criar`, `security definer`), que exige
 * sessão, recusa serviço da secção `catalogo` (REQ-37) e grava a consulta, os
 * itens e a linha da outbox aos administradores na **mesma transação**
 * (REQ-36, AD-11). A tela só pinta o que a resposta diz.
 *
 * A consulta não tem preço, total nem Pix (REQ-38): não há nada para somar
 * aqui, e o browser nunca manda números — só ids.
 */

/** Um UUID vindo do browser, ou lixo que a base não deve receber. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Pedir o orçamento dos serviços escolhidos.
 *
 * Os ids são filtrados antes da RPC (só UUIDs, sem repetidos): a base valida
 * outra vez contra o catálogo, e é ela que recusa. Uma falha de rede ou uma
 * resposta vazia vira `consulta.erro.sistema` — a tela mostra a frase e a
 * escolha continua onde está (EXPERIENCE §`erro_envio`).
 */
export async function criarConsulta(ids: readonly string[]): Promise<RespostaDaConsulta> {
  const servicos = Array.isArray(ids)
    ? [...new Set(ids.filter((id) => typeof id === "string" && UUID.test(id)).map((id) => id.toLowerCase()))]
    : [];

  // Nada de barato a dizer à base: uma lista sem um UUID é `consulta_vazia`,
  // e a resposta é a mesma que a RPC daria.
  if (servicos.length === 0) {
    return {
      ok: false,
      codigo: "consulta_vazia",
      chave: "consulta.erro.vazia",
      nome: null,
      servicoId: null,
    };
  }

  let data: unknown = null;
  let error: unknown = null;
  try {
    const supabase = await criarClienteServidor();
    ({ data, error } = await supabase.rpc("consulta_criar", { p_servicos: servicos } as never));
  } catch {
    return {
      ok: false,
      codigo: "sistema",
      chave: "consulta.erro.sistema",
      nome: null,
      servicoId: null,
    };
  }

  if (error || !data) {
    return {
      ok: false,
      codigo: "sistema",
      chave: "consulta.erro.sistema",
      nome: null,
      servicoId: null,
    };
  }

  const resposta = reduzirResposta(data);
  // A consulta nasceu: a nota de `com_aberta` passa a existir na próxima
  // visita, e a consulta nova é a mais recente da lista.
  if (resposta.ok) revalidatePath("/consultar");
  return resposta;
}
