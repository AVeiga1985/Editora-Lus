"use server";

import { revalidatePath } from "next/cache";

import { chaveDeErro } from "@/lib/dominio/erros";
import { eTipoConversa, LIMITE_ASSUNTO, LIMITE_MENSAGEM } from "@/lib/dominio/suporte";
import { comSessao } from "@/lib/supabase/server";

export type ResultadoCriarConversa =
  | { ok: true; conversaId: string }
  | { ok: false; codigo: string; chaveI18n: string };

export type ResultadoMarcarLida =
  | { ok: true }
  | { ok: false; codigo: string };

export type ResultadoEnviarMensagem =
  | { ok: true; mensagemId: string; criadoEm: string }
  | { ok: false; codigo: string; chaveI18n: string };

export async function criarConversaAction(entrada: {
  assunto: string;
  tipo: string;
  pedidoId: string | null;
  texto: string;
}): Promise<ResultadoCriarConversa> {
  const assunto = typeof entrada?.assunto === "string" ? entrada.assunto.trim() : "";
  const texto = typeof entrada?.texto === "string" ? entrada.texto.trim() : "";

  if (assunto.length < 1 || assunto.length > LIMITE_ASSUNTO) {
    return {
      ok: false,
      codigo: "assunto_obrigatorio",
      chaveI18n: chaveDeErro("assunto_obrigatorio"),
    };
  }

  if (!eTipoConversa(entrada.tipo)) {
    return {
      ok: false,
      codigo: "campos_obrigatorios",
      chaveI18n: chaveDeErro("campos_obrigatorios"),
    };
  }

  if (texto.length < 1 || texto.length > LIMITE_MENSAGEM) {
    return {
      ok: false,
      codigo: "texto_obrigatorio",
      chaveI18n: chaveDeErro("texto_obrigatorio"),
    };
  }

  const resultado = await comSessao(async (supabase) => {
    const { data, error } = await supabase.rpc("suporte_conversa_criar", {
      p_assunto: assunto,
      p_tipo: entrada.tipo,
      p_pedido_id: entrada.pedidoId || null,
      p_texto: texto,
    });

    if (error || !data) {
      return {
        ok: false as const,
        codigo: "erro_desconhecido",
        chaveI18n: chaveDeErro("erro_desconhecido"),
      };
    }

    const resp = data as { ok: boolean; conversa_id?: string; codigo?: string };
    if (!resp.ok || !resp.conversa_id) {
      const codigo = resp.codigo ?? "erro_desconhecido";
      return {
        ok: false as const,
        codigo,
        chaveI18n: chaveDeErro(codigo),
      };
    }

    revalidatePath("/suporte");
    return { ok: true as const, conversaId: resp.conversa_id };
  });

  if (!resultado) {
    return {
      ok: false,
      codigo: "acesso_negado",
      chaveI18n: chaveDeErro("acesso_negado"),
    };
  }

  return resultado;
}

/**
 * Marca a conversa como lida para o cliente após o mount do fio.
 * Chamada explicitamente no cliente para evitar que o prefetch do Next.js
 * apague o selo «resposta nova» antes de o cliente abrir a conversa.
 */
export async function marcarConversaLidaAction(
  conversaId: string,
): Promise<ResultadoMarcarLida> {
  const resultado = await comSessao(async (supabase) => {
    const { data, error } = await supabase.rpc("suporte_conversa_abrir", {
      p_conversa_id: conversaId,
    });

    if (error || !data) {
      return { ok: false as const, codigo: "erro_desconhecido" };
    }

    const resp = data as { ok: boolean; codigo?: string };
    if (!resp.ok) {
      return { ok: false as const, codigo: resp.codigo ?? "acesso_negado" };
    }

    revalidatePath("/suporte");
    return { ok: true as const };
  });

  return resultado ?? { ok: false, codigo: "acesso_negado" };
}

export async function enviarMensagemAction(entrada: {
  conversaId: string;
  texto: string;
}): Promise<ResultadoEnviarMensagem> {
  const texto = typeof entrada?.texto === "string" ? entrada.texto.trim() : "";
  if (texto.length < 1 || texto.length > LIMITE_MENSAGEM) {
    return {
      ok: false,
      codigo: "texto_obrigatorio",
      chaveI18n: chaveDeErro("texto_obrigatorio"),
    };
  }

  const resultado = await comSessao(async (supabase) => {
    const { data, error } = await supabase.rpc("suporte_mensagem_enviar", {
      p_conversa_id: entrada.conversaId,
      p_texto: texto,
    });

    if (error || !data) {
      return {
        ok: false as const,
        codigo: "erro_desconhecido",
        chaveI18n: chaveDeErro("erro_desconhecido"),
      };
    }

    const resp = data as {
      ok: boolean;
      mensagem_id?: string;
      criado_em?: string;
      codigo?: string;
    };
    if (!resp.ok || !resp.mensagem_id) {
      const codigo = resp.codigo ?? "erro_desconhecido";
      return {
        ok: false as const,
        codigo,
        chaveI18n: chaveDeErro(codigo),
      };
    }

    revalidatePath("/suporte");
    revalidatePath(`/suporte/${entrada.conversaId}`);
    return {
      ok: true as const,
      mensagemId: resp.mensagem_id,
      criadoEm: resp.criado_em ?? new Date().toISOString(),
    };
  });

  if (!resultado) {
    return {
      ok: false,
      codigo: "acesso_negado",
      chaveI18n: chaveDeErro("acesso_negado"),
    };
  }

  return resultado;
}
