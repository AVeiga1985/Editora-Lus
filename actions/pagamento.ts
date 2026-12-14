"use server";

import { revalidatePath } from "next/cache";

import {
  caminhoDoComprovante,
  extensaoDoComprovante,
  FORMATO_DO_ARQUIVO,
  validarComprovante,
  type FichaDoPedido,
} from "@/lib/dominio/pedido";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * O comprovante do pagamento (E01-REQ-51..53).
 *
 * O ficheiro **não passa pelo servidor do Next**: o servidor assina um caminho,
 * o browser envia o ficheiro direto ao Storage e depois avisa. Aqui decidem-se
 * três coisas, nesta ordem, e cada uma falha sem estragar a seguinte:
 *
 *   1. `prepararComprovante` — valida MIME/tamanho (REQ-53, antes de pousar um
 *      byte), confirma que o pedido é do cliente e está por pagar, e devolve a
 *      URL assinada do caminho `<uid>/<pedido_id>/comprovante/<uuid>.<ext>`,
 *      que é o prefixo das políticas de `storage.objects`.
 *   2. (no browser) o `PUT` do ficheiro para essa URL — `lib/pedido/upload.ts`.
 *   3. `registarComprovante` — depois do envio, grava a linha em
 *      `app.arquivos` (`tipo = comprovante`) pela porta
 *      `public.arquivos_registar` (service role; `app` não está exposto no
 *      PostgREST). Volta a validar o MIME e o tamanho: o que o browser declarou
 *      não é prova.
 *
 * O aviso de pagamento **não** depende do anexo (REQ-52) e vive em
 * `actions/compor.ts`: uma falha no upload não bloqueia o pedido, e a tela diz
 * que o comprovante não seguiu e que pode ser reenviado (decisão 3).
 */

const BUCKET_DO_COMPROVANTE = "comprovantes";

/** A URL assinada e o caminho a registar quando o upload terminar. */
export type PreparoDoComprovante =
  | { ok: true; caminho: string; token: string; url: string }
  | { ok: false; codigo: string; chave: string; pedido?: FichaDoPedido | null };

export type RespostaDoComprovante = { ok: true; chave: string } | { ok: false; codigo: string; chave: string };

/** A sessão deste pedido: `userId` ou `null`, numa leitura só. */
async function sessaoDoPedido(): Promise<{ userId: string; supabase: Awaited<ReturnType<typeof criarClienteServidor>> } | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || typeof sub !== "string") return null;
  return { userId: sub, supabase };
}

/**
 * O pedido do cliente, pela ficha: `public.pedido_resumo` filtra pelo dono
 * (INV-1), por isso a um id de outro cliente ela devolve `null` — e a resposta
 * é a mesma de um pedido que não existe (decisão 6).
 */
async function fichaPropria(
  supabase: Awaited<ReturnType<typeof criarClienteServidor>>,
  pedidoId: string,
): Promise<FichaDoPedido | null> {
  const { data, error } = await supabase.rpc("pedido_resumo", { p_pedido_id: pedidoId } as never);
  if (error) return null;
  return (data as FichaDoPedido | null) ?? null;
}

/**
 * Prepara o envio do comprovante (REQ-51, REQ-53): valida o ficheiro, confirma
 * o dono e o estado, e devolve a URL assinada do upload.
 *
 * Um pedido já com o pagamento confirmado continua a aceitar leitura mas não
 * escrita (REQ-54): a recusa é aqui, antes de o browser começar a enviar.
 */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function prepararComprovante(
  pedidoId: string,
  ficheiro: { name: string; type: string; size: number },
): Promise<PreparoDoComprovante> {
  if (!UUID_RE.test(pedidoId)) {
    return { ok: false, codigo: "pedido_ausente", chave: "pedido.semPermissao" };
  }
  const validacao = validarComprovante(ficheiro);
  if (!validacao.ok) {
    return { ok: false, codigo: validacao.erro, chave: `pedido.${validacao.erro}` };
  }

  const sessao = await sessaoDoPedido();
  if (!sessao) return { ok: false, codigo: "sem_sessao", chave: "entrar.erro.sessao" };

  const ficha = await fichaPropria(sessao.supabase, pedidoId);
  if (!ficha) return { ok: false, codigo: "pedido_ausente", chave: "pedido.semPermissao" };
  if (ficha.pagamento_confirmado_em !== null) {
    return {
      ok: false,
      codigo: "pedido_pagamento_confirmado",
      // A razão própria do comprovante: o texto fala do anexo que já não é
      // preciso, não do cancelamento.
      chave: "pedido.comprovante.confirmado",
      pedido: ficha,
    };
  }
  if (ficha.estado === "cancelado") {
    return {
      ok: false,
      codigo: "pedido_cancelado",
      chave: "pedido.aguardando.cancelado",
      pedido: ficha,
    };
  }

  const caminho = caminhoDoComprovante(
    sessao.userId,
    ficha.id,
    extensaoDoComprovante(validacao.formato),
  );

  // A URL assinada é criada com a sessão do cliente: a política de `insert` do
  // bucket (`<uid>/<pedido_id>/…`, antes do pagamento) é quem autoriza.
  const { data, error } = await sessao.supabase.storage
    .from(BUCKET_DO_COMPROVANTE)
    .createSignedUploadUrl(caminho, { upsert: false });

  if (error || !data) {
    console.error(`Falha a assinar o upload do comprovante: ${error?.message ?? "sem dados"}`);
    return { ok: false, codigo: "upload_falhou", chave: "pedido.comprovante.falhou" };
  }

  return { ok: true, caminho, token: data.token, url: data.signedUrl };
}

/**
 * Regista o comprovante já enviado (REQ-51): uma linha em `app.arquivos` com o
 * caminho do Storage, o formato, o tamanho e o nome original. A escrita é da
 * porta `public.arquivos_registar` (service role), que confirma que o objeto
 * existe no bucket e que o caminho é do dono e do pedido — não se confia no que
 * o browser devolve.
 */
export async function registarComprovante(
  pedidoId: string,
  ficheiro: { caminho: string; type: string; size: number; nome?: string },
): Promise<RespostaDoComprovante> {
  if (!UUID_RE.test(pedidoId)) {
    return { ok: false, codigo: "caminho_invalido", chave: "pedido.comprovante.falhou" };
  }
  const validacao = validarComprovante(ficheiro);
  if (!validacao.ok) {
    return { ok: false, codigo: validacao.erro, chave: `pedido.${validacao.erro}` };
  }

  const sessao = await sessaoDoPedido();
  if (!sessao) return { ok: false, codigo: "sem_sessao", chave: "entrar.erro.sessao" };

  // O caminho tem de ser o que a política escreveu para este cliente e pedido:
  // um caminho de outra pasta ou com segmentos de travessia não é registado.
  const prefixo = `${sessao.userId}/${pedidoId}/comprovante/`;
  const resto = ficheiro.caminho.slice(prefixo.length);
  if (!ficheiro.caminho.startsWith(prefixo) || !resto || /[/\\]|\.\./.test(resto)) {
    return { ok: false, codigo: "caminho_invalido", chave: "pedido.comprovante.falhou" };
  }

  // O nome original pode chegar vazio (alguns browsers não o mandam): a porta
  // exige um, e o fallback é o nome que o objeto tem no Storage.
  const nomeOriginal =
    (ficheiro.nome ?? "").trim() || ficheiro.caminho.slice(ficheiro.caminho.lastIndexOf("/") + 1);

  try {
    const admin = criarClienteAdmin();
    const { data, error } = await admin.rpc(
      "arquivos_registar",
      {
        p_pedido_id: pedidoId,
        p_caminho: ficheiro.caminho,
        p_formato: FORMATO_DO_ARQUIVO[validacao.formato],
        p_tamanho_bytes: ficheiro.size,
        p_nome_original: nomeOriginal,
      } as never,
    );
    if (error) throw new Error(error.message);

    if (data !== "ok" && data !== "ja_registado") {
      console.error(`Registar o comprovante do pedido ${pedidoId} foi recusado: ${String(data)}`);
      return { ok: false, codigo: String(data), chave: "pedido.comprovante.falhou" };
    }
  } catch (erro) {
    console.error(`Falha a registar o comprovante do pedido ${pedidoId}:`, erro);
    return { ok: false, codigo: "sistema", chave: "pedido.comprovante.falhou" };
  }

  revalidatePath(`/pedido/${pedidoId}`);
  revalidatePath("/entrar");
  return { ok: true, chave: "pedido.comprovante.enviado" };
}
