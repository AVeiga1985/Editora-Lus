import "server-only";

import { criarClienteServidor } from "@/lib/supabase/server";

export type FormatoLivro = "pdf" | "epub" | "docx";

export const FORMATOS_LIVRO: readonly FormatoLivro[] = ["pdf", "epub", "docx"] as const;

export type ArquivoLivro = {
  id: string;
  formato: FormatoLivro;
  caminho_storage: string;
  nome_original: string;
  tamanho_bytes: number;
  criado_em: string;
};

/**
 * Lê a versão mais recente de cada formato disponível do livro (`tipo = 'livro'`)
 * para um pedido do utilizador autenticado (RLS em `app.arquivos`, AD-51).
 */
export async function lerFormatosDoLivro(pedidoId: string): Promise<Partial<Record<FormatoLivro, ArquivoLivro>>> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .schema("app")
    .from("arquivos")
    .select("id, formato, caminho_storage, nome_original, tamanho_bytes, criado_em")
    .eq("pedido_id", pedidoId)
    .eq("tipo", "livro")
    .order("criado_em", { ascending: false });

  if (error) {
    throw new Error(`Ler formatos do livro falhou: ${error.message}`);
  }

  const mapa: Partial<Record<FormatoLivro, ArquivoLivro>> = {};
  for (const row of data ?? []) {
    const formato = row.formato as FormatoLivro;
    if (!FORMATOS_LIVRO.includes(formato)) continue;
    // Já vem ordenado do mais recente para o mais antigo (AD-51)
    if (!mapa[formato]) {
      mapa[formato] = {
        id: row.id as string,
        formato,
        caminho_storage: row.caminho_storage as string,
        nome_original: (row.nome_original as string) ?? `livro.${formato}`,
        tamanho_bytes: Number(row.tamanho_bytes ?? 0),
        criado_em: row.criado_em as string,
      };
    }
  }

  return mapa;
}
