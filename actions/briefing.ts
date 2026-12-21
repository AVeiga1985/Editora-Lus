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

export type ResultadoEnviarBriefing =
  | {
      ok: true;
      estado: "aguardando_blueprint";
      respostas_enviadas_em: string | null;
      ja_enviado: boolean;
    }
  | {
      ok: false;
      codigo:
        | "sessao_invalida"
        | "pedido_nao_encontrado"
        | "estado_invalido"
        | "incompleto"
        | "rede";
      chave_i18n: string;
    };

/**
 * Envia as 22 respostas do briefing e trava o pedido em `aguardando_blueprint`
 * com `respostas_enviadas_em` em UTC (E02/S2). Sem chamadas a n8n.
 */
export async function enviarBriefingFinal(entrada: {
  pedidoId: string;
}): Promise<ResultadoEnviarBriefing> {
  const { pedidoId } = entrada;

  if (!UUID_RE.test(pedidoId)) {
    return {
      ok: false,
      codigo: "pedido_nao_encontrado",
      chave_i18n: "briefing.erro.naoEncontrado",
    };
  }

  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase.rpc("briefing_enviar", {
      p_pedido_id: pedidoId,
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
      respostas_enviadas_em?: unknown;
      ja_enviado?: unknown;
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
            "estado_invalido",
            "incompleto",
          ].includes(codigo)
            ? codigo
            : "rede"
        ) as Exclude<ResultadoEnviarBriefing, { ok: true }>["codigo"],
        chave_i18n: chave,
      };
    }

    revalidatePath(`/pedido/${pedidoId}`);

    return {
      ok: true,
      estado: "aguardando_blueprint",
      respostas_enviadas_em:
        typeof resposta.respostas_enviadas_em === "string"
          ? resposta.respostas_enviadas_em
          : null,
      ja_enviado: resposta.ja_enviado === true,
    };
  } catch {
    return {
      ok: false,
      codigo: "rede",
      chave_i18n: "briefing.erro.rede",
    };
  }
}
