"use server";

import { revalidatePath } from "next/cache";

import { chaveDeErro } from "@/lib/dominio/erros";
import type { ConversaDetalhe, MensagemSuporte } from "@/lib/dominio/suporte";
import { criarClienteServidor } from "@/lib/supabase/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ResultadoResponderAdmin =
  | { ok: true; mensagemId: string; estadoConversa: "aberta"; criadoEm: string }
  | { ok: false; codigo: string; chaveI18n: string };

export async function responderConversaAdminAction(
  conversaId: string,
  texto: string,
): Promise<ResultadoResponderAdmin> {
  if (!UUID_REGEX.test(conversaId)) {
    return {
      ok: false,
      codigo: "acesso_negado",
      chaveI18n: chaveDeErro("acesso_negado"),
    };
  }
  const textoLimpo = texto.trim();
  if (textoLimpo.length < 1 || textoLimpo.length > 10_000) {
    return {
      ok: false,
      codigo: "texto_obrigatorio",
      chaveI18n: chaveDeErro("texto_obrigatorio"),
    };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "suporte_mensagem_admin_enviar" as never,
    { p_conversa_id: conversaId, p_texto: textoLimpo } as never,
  );

  if (error || !data || typeof data !== "object") {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chaveI18n: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as {
    ok?: boolean;
    codigo?: string;
    mensagem_id?: string;
    criado_em?: string;
  };

  if (resposta.ok !== true || !resposta.mensagem_id) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return {
      ok: false,
      codigo,
      chaveI18n: chaveDeErro(codigo),
    };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/suporte");
  revalidatePath(`/admin/suporte/${conversaId}`);
  return {
    ok: true,
    mensagemId: resposta.mensagem_id,
    estadoConversa: "aberta",
    criadoEm: resposta.criado_em ?? new Date().toISOString(),
  };
}

export type ResultadoEncerrarAdmin =
  | { ok: true; estado: "encerrada"; encerradaEm: string }
  | { ok: false; codigo: string; chaveI18n: string };

export async function encerrarConversaAdminAction(
  conversaId: string,
): Promise<ResultadoEncerrarAdmin> {
  if (!UUID_REGEX.test(conversaId)) {
    return {
      ok: false,
      codigo: "acesso_negado",
      chaveI18n: chaveDeErro("acesso_negado"),
    };
  }
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "suporte_conversa_encerrar" as never,
    { p_conversa_id: conversaId } as never,
  );

  if (error || !data || typeof data !== "object") {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chaveI18n: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as {
    ok?: boolean;
    codigo?: string;
    encerrada_em?: string;
  };

  if (resposta.ok !== true) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return {
      ok: false,
      codigo,
      chaveI18n: chaveDeErro(codigo),
    };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/suporte");
  revalidatePath(`/admin/suporte/${conversaId}`);
  return {
    ok: true,
    estado: "encerrada",
    encerradaEm: resposta.encerrada_em ?? new Date().toISOString(),
  };
}

export type ResultadoMarcarLidaAdmin =
  | { ok: true; conversa: ConversaDetalhe; mensagens: MensagemSuporte[] }
  | { ok: false; codigo: string; chaveI18n: string };

export async function marcarConversaLidaAdminAction(
  conversaId: string,
): Promise<ResultadoMarcarLidaAdmin> {
  if (!UUID_REGEX.test(conversaId)) {
    return {
      ok: false,
      codigo: "acesso_negado",
      chaveI18n: chaveDeErro("acesso_negado"),
    };
  }
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "suporte_conversa_abrir" as never,
    { p_conversa_id: conversaId } as never,
  );

  if (error || !data || typeof data !== "object") {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chaveI18n: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as {
    ok?: boolean;
    codigo?: string;
    conversa?: ConversaDetalhe;
    mensagens?: MensagemSuporte[];
  };

  if (resposta.ok !== true || !resposta.conversa) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return {
      ok: false,
      codigo,
      chaveI18n: chaveDeErro(codigo),
    };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/suporte");
  revalidatePath(`/admin/suporte/${conversaId}`);
  return {
    ok: true,
    conversa: resposta.conversa,
    mensagens: resposta.mensagens ?? [],
  };
}
