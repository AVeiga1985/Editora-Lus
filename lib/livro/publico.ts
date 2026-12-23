import "server-only";

import { criarClienteAdmin } from "@/lib/supabase/admin";

export type FormatoLivroPublico = "pdf" | "epub";

export const FORMATOS_LIVRO_PUBLICO: readonly FormatoLivroPublico[] = ["pdf", "epub"] as const;

export type ArquivoLivroPublico = {
  id: string;
  formato: FormatoLivroPublico;
  caminho_storage: string;
  nome_original: string;
  tamanho_bytes: number;
  criado_em: string;
};

export type LivroPublico = {
  token: string;
  titulo: string | null;
  publicado_em: string;
  formatos: Partial<Record<FormatoLivroPublico, ArquivoLivroPublico>>;
};

export function ehFormatoPublico(valor: string): valor is FormatoLivroPublico {
  return valor === "pdf" || valor === "epub";
}

/**
 * Resolve o livro publicado associado a um `link_token` público (AD-10, AD-53).
 * Usa `service_role` exclusivamente no servidor (`server-only`).
 * Devolve `null` para token inválido, inexistente ou livro não publicado (`E04-REQ-11`),
 * nunca expondo `docx` nem dados privados do pedido ou do autor.
 */
export async function lerLivroPublico(token: string): Promise<LivroPublico | null> {
  const tokenLimpo = token.trim();
  if (!tokenLimpo || tokenLimpo.length > 128) {
    return null;
  }

  const admin = criarClienteAdmin();
  const { data: pedido, error: pedidoError } = await admin
    .schema("app" as never)
    .from("pedidos")
    .select("id, livro_publicado_em")
    .eq("link_token", tokenLimpo)
    .not("livro_publicado_em", "is", null)
    .maybeSingle();

  if (pedidoError || !pedido || !pedido.livro_publicado_em) {
    return null;
  }

  const pedidoId = pedido.id as string;

  // Apenas formatos de leitura pública (pdf, epub); docx nunca é consultado (AD-53).
  const { data: arquivos, error: arquivosError } = await admin
    .schema("app" as never)
    .from("arquivos")
    .select("id, formato, caminho_storage, nome_original, tamanho_bytes, criado_em")
    .eq("pedido_id", pedidoId)
    .eq("tipo", "livro")
    .in("formato", [...FORMATOS_LIVRO_PUBLICO])
    .order("criado_em", { ascending: false });

  if (arquivosError) {
    throw new Error(`Ler arquivos públicos do livro falhou: ${arquivosError.message}`);
  }

  const formatos: Partial<Record<FormatoLivroPublico, ArquivoLivroPublico>> = {};
  for (const row of arquivos ?? []) {
    const formato = String(row.formato ?? "").toLowerCase();
    if (!ehFormatoPublico(formato)) continue;
    // Já ordenado do mais recente para o mais antigo (AD-51)
    if (!formatos[formato]) {
      formatos[formato] = {
        id: row.id as string,
        formato,
        caminho_storage: row.caminho_storage as string,
        nome_original: (row.nome_original as string) || `livro.${formato}`,
        tamanho_bytes: Number(row.tamanho_bytes ?? 0),
        criado_em: row.criado_em as string,
      };
    }
  }

  return {
    token: tokenLimpo,
    titulo: null,
    publicado_em: pedido.livro_publicado_em as string,
    formatos,
  };
}
