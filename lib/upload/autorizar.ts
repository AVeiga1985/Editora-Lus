import "server-only";

import { randomUUID } from "node:crypto";

import { estadoDoAdmin } from "@/lib/auth/painel";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

export const LIMITE_ENTREGA_BYTES = 50_000_000;

export type TipoEntrega = "blueprint" | "livro";
export type FormatoEntrega = "pdf" | "epub" | "docx";

export const FORMATOS_ACEITOS: Record<TipoEntrega, readonly FormatoEntrega[]> = {
  blueprint: ["pdf"],
  livro: ["pdf", "epub", "docx"],
};

export type ResultadoAutorizacao =
  | {
      ok: true;
      caminho: string;
      token: string;
      signedUrl: string;
      formato: FormatoEntrega;
    }
  | {
      ok: false;
      codigo:
        | "nao_admin"
        | "extensao"
        | "ficheiro_grande"
        | "estado_invalido"
        | "apos_aprovacao"
        | "entrega_falhou";
    };

export function extrairExtensao(nomeOriginal: string): string {
  const partes = nomeOriginal.trim().toLowerCase().split(".");
  if (partes.length < 2) return "";
  return partes[partes.length - 1] ?? "";
}

/**
 * Pré-filtro barato no servidor antes de emitir URL assinada no bucket `entregas` (AD-8, AD-9, INV-16, INV-17).
 * A fonte única de verdade (existência, tamanho autoritativo, estado e multi-versão) é `app.arquivo_registar`.
 */
export async function autorizarUpload(entrada: {
  pedidoId: string;
  tipo: TipoEntrega;
  formato: string;
  tamanhoBytes: number;
  nomeOriginal: string;
}): Promise<ResultadoAutorizacao> {
  const supabase = await criarClienteServidor();
  const { data: usuarioData } = await supabase.auth.getUser();
  const estadoAdmin = await estadoDoAdmin(usuarioData.user?.id);

  if (!estadoAdmin.eAdmin || !estadoAdmin.ativo) {
    return { ok: false, codigo: "nao_admin" };
  }

  const formatoLimpo = (entrada.formato || extrairExtensao(entrada.nomeOriginal))
    .trim()
    .toLowerCase();
  const aceitos = FORMATOS_ACEITOS[entrada.tipo];
  if (!aceitos || !aceitos.includes(formatoLimpo as FormatoEntrega)) {
    return { ok: false, codigo: "extensao" };
  }

  if (
    !Number.isFinite(entrada.tamanhoBytes) ||
    entrada.tamanhoBytes <= 0 ||
    entrada.tamanhoBytes > LIMITE_ENTREGA_BYTES
  ) {
    return { ok: false, codigo: "ficheiro_grande" };
  }

  const { data: pedido, error: erroPedido } = await supabase
    .from("pedidos_operacao" as never)
    .select("pedido_id, estado, inclui_criacao")
    .eq("pedido_id", entrada.pedidoId)
    .maybeSingle();

  if (erroPedido || !pedido) {
    return { ok: false, codigo: "estado_invalido" };
  }

  const { estado: estadoPedido, inclui_criacao: incluiCriacao } = pedido as {
    estado: string;
    inclui_criacao?: boolean;
  };
  if (estadoPedido === "cancelado") {
    return { ok: false, codigo: "estado_invalido" };
  }

  if (
    entrada.tipo === "blueprint" &&
    (estadoPedido === "pendente" || estadoPedido === "em_analise")
  ) {
    return { ok: false, codigo: "estado_invalido" };
  }

  if (
    entrada.tipo === "blueprint" &&
    (estadoPedido === "aprovado" || estadoPedido === "concluido")
  ) {
    return { ok: false, codigo: "apos_aprovacao" };
  }

  if (
    entrada.tipo === "livro" &&
    (!incluiCriacao || (estadoPedido !== "aprovado" && estadoPedido !== "concluido"))
  ) {
    return { ok: false, codigo: "estado_invalido" };
  }

  const formato = formatoLimpo as FormatoEntrega;
  const caminho = `${entrada.pedidoId}/${entrada.tipo}/${Date.now()}-${randomUUID()}.${formato}`;

  const admin = criarClienteAdmin();
  const { data: assinado, error: erroAssinado } = await admin.storage
    .from("entregas")
    .createSignedUploadUrl(caminho);

  if (erroAssinado || !assinado?.signedUrl || !assinado?.token) {
    return { ok: false, codigo: "entrega_falhou" };
  }

  return {
    ok: true,
    caminho,
    token: assinado.token,
    signedUrl: assinado.signedUrl,
    formato,
  };
}
