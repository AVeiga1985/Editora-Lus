import "server-only";

import { criarClienteServidor } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ArquivoDoBlueprint = {
  id: string;
  caminho_storage: string;
  nome_original: string;
  tamanho_bytes: number;
  criado_em: string;
};

export type ResumoDoBlueprint = {
  pedido_id: string;
  estado: string;
  blueprint_publicado_em: string | null;
  aprovado_em: string | null;
  revisoes_usadas: number;
  revisoes_restantes: number;
  revisao_aberta: boolean;
  arquivo: ArquivoDoBlueprint | null;
};

/**
 * Lê o resumo do blueprint de um pedido via RPC `public.blueprint_resumo`.
 * Devolve `null` se o pedido não existir ou se o utilizador não for dono/admin (INV-1).
 */
export async function lerResumoDoBlueprint(
  pedidoId: string,
): Promise<ResumoDoBlueprint | null> {
  if (!UUID_RE.test(pedidoId)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("blueprint_resumo", {
    p_pedido_id: pedidoId,
  } as never);

  if (error || !data || typeof data !== "object") {
    return null;
  }

  return data as ResumoDoBlueprint;
}
