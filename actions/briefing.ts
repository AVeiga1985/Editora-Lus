"use server";

import { revalidatePath } from "next/cache";

import {
  LIMITE_CARACTERES_RESPOSTA,
  TOTAL_PERGUNTAS_BRIEFING,
  normalizarQuebrasDeLinha,
} from "@/lib/dominio/briefing";
import { criarClienteServidor } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ResultadoGravarBriefing =
  | {
      ok: true;
      pergunta_numero: number;
      texto: string;
      estado: "confirmado" | "respondendo";
    }
  | {
      ok: false;
      codigo:
        | "sessao_invalida"
        | "pedido_nao_encontrado"
        | "pergunta_invalida"
        | "resposta_vazia"
        | "limite_excedido"
        | "ja_enviado"
        | "estado_invalido"
        | "rede";
      chave_i18n: string;
    };

/**
 * Grava uma única resposta do briefing no servidor (INV-2).
 *
 * Nunca é chamada durante a digitação — apenas no envio explícito pelo
 * cliente. Normaliza `\r\n` → `\n` e impõe o limite de 1000 caracteres com
 * espaços.
 */
export async function gravarRespostaDoBriefing(entrada: {
  pedidoId: string;
  perguntaNumero: number;
  texto: string;
}): Promise<ResultadoGravarBriefing> {
  const { pedidoId, perguntaNumero } = entrada;

  if (!UUID_RE.test(pedidoId)) {
    return {
      ok: false,
      codigo: "pedido_nao_encontrado",
      chave_i18n: "briefing.erro.naoEncontrado",
    };
  }

  if (
    !Number.isInteger(perguntaNumero) ||
    perguntaNumero < 1 ||
    perguntaNumero > TOTAL_PERGUNTAS_BRIEFING
  ) {
    return {
      ok: false,
      codigo: "pergunta_invalida",
      chave_i18n: "briefing.erro.perguntaInvalida",
    };
  }

  if (typeof entrada.texto !== "string") {
    return {
      ok: false,
      codigo: "resposta_vazia",
      chave_i18n: "briefing.erro.obrigatoria",
    };
  }

  const textoNormalizado = normalizarQuebrasDeLinha(entrada.texto);

  if (textoNormalizado.trim().length === 0) {
    return {
      ok: false,
      codigo: "resposta_vazia",
      chave_i18n: "briefing.erro.obrigatoria",
    };
  }

  if (textoNormalizado.length > LIMITE_CARACTERES_RESPOSTA) {
    return {
      ok: false,
      codigo: "limite_excedido",
      chave_i18n: "briefing.erro.limite",
    };
  }

  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase.rpc("briefing_resposta_gravar", {
      p_pedido_id: pedidoId,
      p_pergunta_numero: perguntaNumero,
      p_texto: textoNormalizado,
    } as never);

    if (error || !data || typeof data !== "object") {
      return {
        ok: false,
        codigo: "rede",
        chave_i18n: "briefing.erro.rede",
      };
    }

    const resposta = data as {
      ok?: unknown;
      codigo?: unknown;
      chave_i18n?: unknown;
      pergunta_numero?: unknown;
      texto?: unknown;
      estado?: unknown;
    };

    if (resposta.ok !== true) {
      const codigo = typeof resposta.codigo === "string" ? resposta.codigo : "rede";
      const chave =
        typeof resposta.chave_i18n === "string"
          ? resposta.chave_i18n
          : "briefing.erro.rede";

      return {
        ok: false,
        codigo: (
          [
            "sessao_invalida",
            "pedido_nao_encontrado",
            "pergunta_invalida",
            "resposta_vazia",
            "limite_excedido",
            "ja_enviado",
            "estado_invalido",
          ].includes(codigo)
            ? codigo
            : "rede"
        ) as Exclude<ResultadoGravarBriefing, { ok: true }>["codigo"],
        chave_i18n: chave,
      };
    }

    revalidatePath(`/pedido/${pedidoId}`);

    return {
      ok: true,
      pergunta_numero: Number(resposta.pergunta_numero ?? perguntaNumero),
      texto: typeof resposta.texto === "string" ? resposta.texto : textoNormalizado,
      estado: resposta.estado === "confirmado" ? "confirmado" : "respondendo",
    };
  } catch {
    return {
      ok: false,
      codigo: "rede",
      chave_i18n: "briefing.erro.rede",
    };
  }
}
