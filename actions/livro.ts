"use server";

import { revalidatePath } from "next/cache";

import { criarClienteServidor } from "@/lib/supabase/server";

export type ResultadoMarcarLivroAberto =
  | {
      ok: true;
      primeira_abertura: boolean;
      livro_aberto_em: string;
      estado: string;
      concluido: boolean;
    }
  | {
      ok: false;
      codigo: string;
      chave_i18n: string;
    };

/**
 * Regista a primeira abertura do livro pelo autor via `public.livro_marcar_aberto`
 * (AD-50, E04-REQ-04). Deve ser invocada apenas após resposta 200 do ficheiro.
 */
export async function marcarLivroAberto(pedidoId: string): Promise<ResultadoMarcarLivroAberto> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("livro_marcar_aberto", {
    p_pedido_id: pedidoId,
  } as never);

  if (error || !data || typeof data !== "object") {
    return {
      ok: false,
      codigo: "erro_sistema",
      chave_i18n: "erros.erro_desconhecido",
    };
  }

  const res = data as Record<string, unknown>;
  if (res.ok !== true) {
    return {
      ok: false,
      codigo: typeof res.codigo === "string" ? res.codigo : "erro_sistema",
      chave_i18n: typeof res.chave_i18n === "string" ? res.chave_i18n : "erros.erro_desconhecido",
    };
  }

  revalidatePath(`/pedido/${pedidoId}`);

  return {
    ok: true,
    primeira_abertura: Boolean(res.primeira_abertura),
    livro_aberto_em: String(res.livro_aberto_em ?? ""),
    estado: String(res.estado ?? "concluido"),
    concluido: Boolean(res.concluido),
  };
}
