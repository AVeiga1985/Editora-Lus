"use server";

import { revalidatePath } from "next/cache";

import type { Criacao, FichaDoPedido, Simulacao } from "@/lib/dominio/pedido";
import { montarOGravarPix } from "@/lib/pedido/pix";
import { gerarQrDados, type QrDoPix } from "@/lib/pix/qr";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * A composição e a ficha do pedido (E01-REQ-11..23): as chamadas do cliente à
 * base, num sítio só.
 *
 * Nada aqui soma preços, decide totais nem escreve tabelas: cada função chama
 * uma wrapper `public.*` (que executa a RPC `app.*` `security definer`) e
 * devolve a resposta que veio. O estado só muda dentro da RPC, que também
 * escreve `pedido_eventos` (AD-2), e o total é o relido do catálogo (AD-6,
 * AD-19) — o browser não tem como o influenciar.
 *
 * O BR Code não é exceção: é montado aqui, **depois** de `pedido_criar`, com o
 * `valor_total_centavos` que a base gravou e o Pix de `app.configuracao`
 * (decisão 1). Se a montagem falhar, o pedido existe e o Pix é refeito na
 * próxima leitura — a falha nunca desfaz o pedido.
 *
 * É aqui que a chave secreta entra na história do pedido, e só aqui: as duas
 * portas `public.configuracao_pix` e `public.pedido_pix_gravar` são só da
 * service role, e o browser nunca vê a chave que recebe o dinheiro.
 */

/** O que o servidor devolve ao componente: a resposta da RPC, sem tratar. */
export type RespostaDaComposicao =
  | { ok: true; simulacao: Simulacao }
  | { ok: false; codigo: string; chave: string; pedido?: FichaDoPedido | null };

export type RespostaDaCriacao =
  | {
      ok: true;
      criacao: Extract<Criacao, { ok: true }>;
      ficha: FichaDoPedido;
      /** O QR do BR Code gravado, em dados; `null` quando o desenho falhou. */
      qrDados: QrDoPix | null;
    }
  | {
      ok: false;
      codigo: string;
      chave: string;
      pedido?: FichaDoPedido | null;
      /** `servico_indisponivel`: o nome do serviço que saiu (REQ-15). */
      nome?: string | null;
      /** `servico_indisponivel`: o id do serviço que saiu (REQ-15). */
      servicoId?: string | null;
      /** `servico_indisponivel`: o total recalculado, sem o serviço (REQ-15). */
      total?: number | null;
    };

export type RespostaDoPedido =
  | { ok: true; codigo: string; chave: string; ficha: FichaDoPedido }
  | { ok: false; codigo: string; chave: string; ficha?: FichaDoPedido | null };

type Json = Record<string, unknown> | null;

/** Um UUID vindo do browser, ou `null` (a RPC recebe `[]`, nunca lixo). */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function idsValidos(ids: readonly string[]): string[] {
  return ids.filter((id) => UUID.test(id));
}

/** O contrato `{ ok, codigo, chave_i18n }`, lido de forma tolerante. */
function ler(resposta: Json, chaveDeReserva: string) {
  const ok = resposta?.ok === true;
  return {
    ok,
    codigo: typeof resposta?.codigo === "string" ? resposta.codigo : ok ? "ok" : "erro",
    chave: typeof resposta?.chave_i18n === "string" ? resposta.chave_i18n : chaveDeReserva,
    ficha: (resposta?.pedido as FichaDoPedido | null | undefined) ?? null,
    nome: typeof resposta?.nome_chave === "string" ? resposta.nome_chave : null,
    servicoId: typeof resposta?.servico_id === "string" ? resposta.servico_id : null,
    total: typeof resposta?.total_centavos === "number" ? resposta.total_centavos : null,
  };
}

/**
 * O total parcial (REQ-12). Só lê: nunca grava uma linha, nem com sessão
 * (REQ-11). A resposta traz as linhas que entram, os ids que saíram
 * (`removidos`, REQ-14) e os que um pacote já cobre (`cobertos`, REQ-23).
 */
export async function simularComposicao(
  incluiCriacao: boolean,
  servicos: readonly string[],
): Promise<RespostaDaComposicao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("pedido_simular", {
    p_inclui_criacao: incluiCriacao,
    p_servicos: idsValidos(servicos),
  } as never);

  if (error || !data) {
    return { ok: false, codigo: "simulacao_falhou", chave: "compor.erro.recalcular" };
  }

  const resposta = data as Json;
  if (resposta?.ok !== true) {
    const recusa = ler(resposta, "compor.erro.recalcular");
    return { ok: false, codigo: recusa.codigo, chave: recusa.chave };
  }
  const simulacao = resposta as unknown as Simulacao;
  return {
    ok: true,
    simulacao: {
      ...simulacao,
      calculado_em: new Date().toISOString(),
      removidos: simulacao.removidos ?? [],
      cobertos: simulacao.cobertos ?? [],
      pedido_pendente: simulacao.pedido_pendente ?? null,
    },
  };
}

/**
 * Criar o pedido (REQ-16). A RPC relê os preços do catálogo e congela o total;
 * `totalPrevisto` é só o que o ecrã mostrava, para a tela saber que divergiu
 * (REQ-18) — a RPC nunca o grava.
 *
 * Depois de a linha existir, o servidor monta o BR Code com o total gravado e
 * grava-o (decisão 1), antes de responder, para que a ficha que a tela recebe
 * já traga o Pix do valor certo (REQ-17). A resposta leva também o **QR em
 * dados** (E01-REQ-59) — a matriz validada, nunca HTML —, desenhado do mesmo
 * `pix_codigo` que o copia e cola mostra. O desenho que falhar não desfaz o
 * pedido nem o Pix: a resposta segue `ok`, sem QR, e o bloco aponta o copia e
 * cola (a leitura do pedido refaz o desenho mais tarde).
 */
export async function criarPedido(
  incluiCriacao: boolean,
  servicos: readonly string[],
  totalPrevisto: number | null,
): Promise<RespostaDaCriacao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("pedido_criar", {
    p_inclui_criacao: incluiCriacao,
    p_servicos: idsValidos(servicos),
    p_total_previsto_centavos: Number.isInteger(totalPrevisto) ? totalPrevisto : null,
  } as never);

  if (error || !data) {
    return { ok: false, codigo: "sistema", chave: "compor.erro.sistema" };
  }

  const resposta = data as Json;
  if (resposta?.ok !== true) {
    const recusa = ler(resposta, "compor.erro.sistema");
    return {
      ok: false,
      codigo: recusa.codigo,
      chave: recusa.chave,
      pedido: recusa.ficha,
      nome: recusa.nome,
      servicoId: recusa.servicoId,
      total: recusa.total,
    };
  }

  const ficha = (resposta?.pedido as FichaDoPedido | null) ?? null;
  if (!ficha) return { ok: false, codigo: "sistema", chave: "compor.erro.sistema" };

  const comPix = await montarOGravarPix(ficha);

  // O QR dos dados que a base aceitou. Um leitor óptico que falhe não derruba
  // a resposta: sem QR, o bloco mostra a nota e o copia e cola serve.
  let qrDados: QrDoPix | null = null;
  if (comPix.pix_codigo) {
    try {
      qrDados = await gerarQrDados(comPix.pix_codigo);
    } catch (erro) {
      console.error(`Falha a desenhar o QR do pedido ${ficha.id}:`, erro);
    }
  }

  revalidatePath("/entrar");
  revalidatePath(`/pedido/${ficha.id}`);

  return {
    ok: true,
    criacao: resposta as unknown as Extract<Criacao, { ok: true }>,
    ficha: comPix,
    qrDados,
  };
}

/**
 * Cancelar (REQ-21, REQ-22). A RPC recusa se o pagamento já foi confirmado
 * (AD-20); a ficha que volta é a ficha inteira, com itens e total intactos.
 */
export async function cancelarPedido(pedidoId: string): Promise<RespostaDoPedido> {
  if (!UUID.test(pedidoId)) {
    return { ok: false, codigo: "pedido_ausente", chave: "pedido.semPermissao" };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("pedido_cancelar", {
    p_pedido_id: pedidoId,
  } as never);

  if (error || !data) {
    return { ok: false, codigo: "sistema", chave: "pedido.erro.cancelar" };
  }

  const lido = ler(data as Json, "pedido.erro.cancelar");
  revalidatePath("/entrar");
  revalidatePath(`/pedido/${pedidoId}`);

  return lido.ok
    ? { ok: true, codigo: lido.codigo, chave: lido.chave, ficha: lido.ficha as FichaDoPedido }
    : { ok: false, codigo: lido.codigo, chave: lido.chave, ficha: lido.ficha };
}

/**
 * "Já fiz o pagamento" (REQ-20). A RPC grava o estado, a data em UTC e o
 * evento — nada disto se faz aqui. Um pedido já avisado responde
 * `pedido_aviso_repetido` **sem** `ok`: a tela mostra a mesma frase de já
 * registado, sem fingir que registou outra vez.
 */
export async function avisarPagamento(pedidoId: string): Promise<RespostaDoPedido> {
  if (!UUID.test(pedidoId)) {
    return { ok: false, codigo: "pedido_ausente", chave: "pedido.semPermissao" };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("pedido_avisar_pagamento", {
    p_pedido_id: pedidoId,
  } as never);

  if (error || !data) {
    return { ok: false, codigo: "sistema", chave: "pedido.erro.sistema" };
  }

  const lido = ler(data as Json, "pedido.erro.sistema");
  revalidatePath("/entrar");
  revalidatePath(`/pedido/${pedidoId}`);

  // `pedido_aviso_repetido` chega com `ok: false` e a ficha atualizada: para a
  // tela é o mesmo desfecho do primeiro aviso, e por isso responde `ok` — só o
  // `codigo` diz que já estava.
  if (lido.codigo === "pedido_aviso_repetido") {
    return {
      ok: true,
      codigo: lido.codigo,
      chave: "pedido.aviso.jaRegistado",
      ficha: lido.ficha as FichaDoPedido,
    };
  }

  if (!lido.ok) {
    return { ok: false, codigo: lido.codigo, chave: lido.chave, ficha: lido.ficha };
  }
  if (!lido.ficha) {
    return { ok: false, codigo: "sistema", chave: "pedido.erro.sistema" };
  }
  return { ok: true, codigo: lido.codigo, chave: lido.chave, ficha: lido.ficha };
}
