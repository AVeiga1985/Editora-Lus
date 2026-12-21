import "server-only";

import type { TraducoesDeServico } from "@/lib/dominio/catalogo";
import { env } from "@/lib/env";

const IDIOMAS_ALVO = ["en", "es"] as const;
const TIMEOUT_PADRAO_MS = 8000;

export type EntradaTraducao = {
  nome: string;
  descricao: string | null;
};

export type OpcoesTraducao = {
  fetchImpl?: typeof fetch;
  url?: string;
  timeoutMs?: number;
};

function normalizarUrl(bruto: string | undefined): string | null {
  if (!bruto) return null;
  const limpo = bruto.trim();
  if (!limpo) return null;
  try {
    const parsed = new URL(limpo);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Traduz nome e descrição de um serviço a partir do português (`source: "pt"`)
 * usando LibreTranslate em paralelo para `en` e `es`.
 *
 * Nunca lança para o chamador e nunca grava o texto original em português como
 * tradução `en`/`es`. Falha total ou parcial omite apenas o idioma que falhou.
 */
export async function traduzirServico(
  entrada: EntradaTraducao,
  opcoes: OpcoesTraducao = {},
): Promise<TraducoesDeServico> {
  const nome = entrada.nome.trim();
  if (!nome) return {};

  const url = normalizarUrl(opcoes.url ?? env().LIBRETRANSLATE_URL);
  if (!url) return {};

  const fetchImpl = opcoes.fetchImpl ?? fetch;
  const timeoutMs = opcoes.timeoutMs ?? TIMEOUT_PADRAO_MS;
  const descricao = entrada.descricao?.trim() ?? "";

  const resultados = await Promise.allSettled(
    IDIOMAS_ALVO.map(async (target) => {
      const resposta = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          q: [nome, descricao],
          source: "pt",
          target,
          format: "text",
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!resposta.ok) {
        throw new Error(`HTTP ${resposta.status}`);
      }

      const corpo = (await resposta.json()) as { translatedText?: unknown };
      const lista = corpo?.translatedText;
      if (!Array.isArray(lista) || lista.length < 2) {
        throw new Error("Formato de resposta inválido");
      }

      const nomeTrad = typeof lista[0] === "string" ? lista[0].trim() : "";
      if (!nomeTrad) {
        throw new Error("Nome traduzido vazio");
      }

      const descTrad = typeof lista[1] === "string" ? lista[1].trim() : "";
      return {
        target,
        traducao: {
          nome: nomeTrad,
          descricao: descricao && descTrad ? descTrad : null,
        },
      };
    }),
  );

  const traducoes: TraducoesDeServico = {};
  for (const res of resultados) {
    if (res.status === "fulfilled") {
      traducoes[res.value.target] = res.value.traducao;
    }
  }
  return traducoes;
}
