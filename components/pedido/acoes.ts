"use client";

import { useCallback } from "react";

import { avisarPagamento, cancelarPedido, criarPedido, simularComposicao } from "@/actions/compor";
import { criarConsulta } from "@/actions/consultar";
import { prepararComprovante, registarComprovante } from "@/actions/pagamento";
import type { FormatoDoComprovante } from "@/lib/dominio/pedido";
import { uploadToSignedUrl, type CredenciaisDoStorage } from "@/lib/pedido/upload";

/**
 * As ações que a composição e o painel do pedido chamam, já ligadas às Server
 * Actions (`actions/compor.ts`, `actions/pagamento.ts`).
 *
 * Vive num módulo de cliente porque o envio do comprovante precisa do `File` do
 * browser e das credenciais do Storage. Os `useCallback` com expressão inline
 * mantêm a identidade das funções estável entre pinturas, para que os efeitos e
 * as dependências dos filhos não se invalidem a cada render.
 */
export function useAcoesDaComposicao() {
  const simular = useCallback(
    (incluiCriacao: boolean, servicos: readonly string[]) =>
      simularComposicao(incluiCriacao, servicos),
    [],
  );
  const criar = useCallback(
    (incluiCriacao: boolean, servicos: readonly string[], totalPrevisto: number | null) =>
      criarPedido(incluiCriacao, servicos, totalPrevisto),
    [],
  );
  return { simular, criar };
}

/** A única ação de `/consultar`: a consulta também é escrita por Server Action. */
export function useAcoesDaConsulta() {
  const enviar = useCallback((ids: readonly string[]) => criarConsulta(ids), []);
  return { enviar };
}

export function useAcoesDoPagamento(credenciais: CredenciaisDoStorage | null) {
  const url = credenciais?.url ?? "";
  const chave = credenciais?.chave ?? "";
  const bucket = credenciais?.bucket ?? "";

  const preparar = useCallback(
    (pedidoId: string, ficheiro: { name: string; type: string; size: number }) =>
      prepararComprovante(pedidoId, ficheiro),
    [],
  );
  const registar = useCallback(
    (pedidoId: string, ficheiro: { caminho: string; type: string; size: number; nome?: string }) =>
      registarComprovante(pedidoId, ficheiro),
    [],
  );
  const enviar = useCallback(
    async (caminho: string, token: string, ficheiro: File, formato: FormatoDoComprovante) => {
      if (!url || !chave || !bucket) return false;
      const resposta = await uploadToSignedUrl({ url, chave, bucket }, { caminho, token }, ficheiro, formato);
      return resposta.ok;
    },
    [url, chave, bucket],
  );
  const avisar = useCallback((pedidoId: string) => avisarPagamento(pedidoId), []);
  const cancelar = useCallback((pedidoId: string) => cancelarPedido(pedidoId), []);

  return { preparar, registar, enviar, avisar, cancelar };
}
