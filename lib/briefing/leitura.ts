import "server-only";

import type { RespostaDoBriefing } from "@/lib/dominio/briefing";
import { criarClienteServidor } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Lê as respostas já gravadas do briefing de um pedido do cliente autenticado.
 * Devolve lista vazia se o pedido não existir, não pertencer ao utilizador ou
 * não incluir criação (INV-1).
 */
export async function lerRespostasDoBriefing(
  pedidoId: string,
): Promise<RespostaDoBriefing[]> {
  if (!UUID_RE.test(pedidoId)) return [];
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("briefing_respostas_ler", {
    p_pedido_id: pedidoId,
  } as never);

  if (error) {
    throw new Error(`Ler briefing_respostas_ler falhou: ${error.message}`);
  }

  if (!Array.isArray(data)) return [];

  return data
    .filter(
      (item): item is { pergunta_numero: number; texto: string } =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as { pergunta_numero?: unknown }).pergunta_numero === "number" &&
        typeof (item as { texto?: unknown }).texto === "string",
    )
    .map((item) => ({
      pergunta_numero: item.pergunta_numero,
      texto: item.texto,
    }));
}
