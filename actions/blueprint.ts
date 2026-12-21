"use server";

import { lerResumoDoBlueprint } from "@/lib/blueprint/leitura";
import { criarClienteServidor } from "@/lib/supabase/server";

export type ResultadoUrlBlueprint =
  | { ok: true; url: string; expiraEmSegundos: number }
  | { ok: false; codigo: "sem_permissao" | "sem_arquivo" | "erro_storage" };

const EXPIRACAO_SEGUNDOS = 15 * 60; // 15 min (E03-REQ-11)

/**
 * Gera uma URL assinada de 15 minutos para o último PDF de blueprint do pedido
 * no bucket privado `entregas`. A autorização é imposta por `public.blueprint_resumo`
 * (dono ou admin) e pelas políticas RLS de `storage.objects`.
 */
export async function gerarUrlBlueprintAssinada(
  pedidoId: string,
): Promise<ResultadoUrlBlueprint> {
  const resumo = await lerResumoDoBlueprint(pedidoId);
  if (!resumo) {
    return { ok: false, codigo: "sem_permissao" };
  }

  if (!resumo.arquivo?.caminho_storage) {
    return { ok: false, codigo: "sem_arquivo" };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.storage
    .from("entregas")
    .createSignedUrl(resumo.arquivo.caminho_storage, EXPIRACAO_SEGUNDOS);

  if (error || !data?.signedUrl) {
    return { ok: false, codigo: "erro_storage" };
  }

  return {
    ok: true,
    url: data.signedUrl,
    expiraEmSegundos: EXPIRACAO_SEGUNDOS,
  };
}
