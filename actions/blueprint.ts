"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { lerResumoDoBlueprint } from "@/lib/blueprint/leitura";
import { criarClienteServidor } from "@/lib/supabase/server";

export type ResultadoUrlBlueprint =
  | { ok: true; url: string; expiraEmSegundos: number }
  | { ok: false; codigo: "sem_permissao" | "sem_arquivo" | "erro_storage" };

export type ResultadoAcaoBlueprint =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; codigo: string; chave: string };

const EXPIRACAO_SEGUNDOS = 15 * 60; // 15 min (E03-REQ-11)

const schemaUuid = z.string().uuid();

const schemaAnotacao = z
  .object({
    bloco_indice: z.number().int().min(0),
    trecho: z.string().trim().min(1).max(500),
    offset_inicio: z.number().int().min(0),
    offset_fim: z.number().int().min(1),
    comentario: z.string().trim().min(1).max(2000),
  })
  .refine((a) => a.offset_fim > a.offset_inicio, {
    message: "offset_fim deve ser maior que offset_inicio",
  });

const schemaRevisao = z.object({
  pedidoId: schemaUuid,
  comentarioGeral: z.string().trim().max(2000).nullable().optional(),
  anotacoes: z.array(schemaAnotacao).default([]),
});

const schemaPublicarMd = z.object({
  pedidoId: schemaUuid,
  conteudoMd: z.string().trim().min(1),
});

/**
 * Gera uma URL assinada de 15 minutos para o último PDF de blueprint do pedido
 * no bucket privado `entregas`. Mantida apenas para compatibilidade legada.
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

/**
 * Publica ou atualiza a versão Markdown do blueprint (admin).
 */
export async function publicarBlueprintMarkdown(
  pedidoId: string,
  conteudoMd: string,
): Promise<ResultadoAcaoBlueprint> {
  const parsed = schemaPublicarMd.safeParse({ pedidoId, conteudoMd });
  if (!parsed.success) {
    return { ok: false, codigo: "comentario_invalido", chave: "erros.comentario_invalido" };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("blueprint_publicar_md", {
    p_pedido_id: parsed.data.pedidoId,
    p_conteudo_md: parsed.data.conteudoMd,
  } as never);

  if (error || !data || typeof data !== "object") {
    return { ok: false, codigo: "erro_desconhecido", chave: "erros.erro_desconhecido" };
  }

  const res = data as Record<string, unknown>;
  if (res.ok !== true) {
    return {
      ok: false,
      codigo: String(res.codigo ?? "erro_desconhecido"),
      chave: String(res.chave_i18n ?? "erros.erro_desconhecido"),
    };
  }

  revalidatePath(`/pedido/${parsed.data.pedidoId}`);
  revalidatePath(`/admin/pedido/${parsed.data.pedidoId}`);
  revalidatePath("/admin");
  return { ok: true, data: res };
}

/**
 * Envia uma rodada de revisão do blueprint com anotações ancoradas e/ou comentário geral.
 */
export async function enviarRevisaoBlueprint(
  pedidoId: string,
  comentarioGeral: string | null,
  anotacoes: Array<{
    bloco_indice: number;
    trecho: string;
    offset_inicio: number;
    offset_fim: number;
    comentario: string;
  }>,
): Promise<ResultadoAcaoBlueprint> {
  const parsed = schemaRevisao.safeParse({ pedidoId, comentarioGeral, anotacoes });
  if (!parsed.success) {
    return { ok: false, codigo: "comentario_invalido", chave: "erros.comentario_invalido" };
  }

  const comentarioLimpo = parsed.data.comentarioGeral || null;
  if (!comentarioLimpo && parsed.data.anotacoes.length === 0) {
    return { ok: false, codigo: "comentario_invalido", chave: "erros.comentario_invalido" };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("blueprint_revisao_enviar", {
    p_pedido_id: parsed.data.pedidoId,
    p_comentario_geral: comentarioLimpo,
    p_anotacoes: parsed.data.anotacoes,
  } as never);

  if (error || !data || typeof data !== "object") {
    return { ok: false, codigo: "erro_desconhecido", chave: "erros.erro_desconhecido" };
  }

  const res = data as Record<string, unknown>;
  if (res.ok !== true) {
    return {
      ok: false,
      codigo: String(res.codigo ?? "erro_desconhecido"),
      chave: String(res.chave_i18n ?? "erros.erro_desconhecido"),
    };
  }

  revalidatePath(`/pedido/${parsed.data.pedidoId}`);
  revalidatePath(`/admin/pedido/${parsed.data.pedidoId}`);
  revalidatePath("/admin");
  return { ok: true, data: res };
}

/**
 * Aprova o blueprint do pedido (cliente).
 */
export async function aprovarBlueprint(pedidoId: string): Promise<ResultadoAcaoBlueprint> {
  if (!schemaUuid.safeParse(pedidoId).success) {
    return { ok: false, codigo: "estado_invalido", chave: "erros.estado_invalido" };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("blueprint_aprovar", {
    p_pedido_id: pedidoId,
  } as never);

  if (error || !data || typeof data !== "object") {
    return { ok: false, codigo: "erro_desconhecido", chave: "erros.erro_desconhecido" };
  }

  const res = data as Record<string, unknown>;
  if (res.ok !== true) {
    return {
      ok: false,
      codigo: String(res.codigo ?? "erro_desconhecido"),
      chave: String(res.chave_i18n ?? "erros.erro_desconhecido"),
    };
  }

  revalidatePath(`/pedido/${pedidoId}`);
  revalidatePath(`/admin/pedido/${pedidoId}`);
  revalidatePath("/admin");
  return { ok: true, data: res };
}
