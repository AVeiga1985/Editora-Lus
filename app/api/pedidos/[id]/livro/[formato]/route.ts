import { NextRequest, NextResponse } from "next/server";

import { criarClienteServidor } from "@/lib/supabase/server";

const FORMATOS_VALIDOS = new Set(["pdf", "epub", "docx"]);
const MIME_POR_FORMATO: Record<string, string> = {
  pdf: "application/pdf",
  epub: "application/epub+zip",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/pedidos/[id]/livro/[formato]?modo=ler|download
 *
 * Transporte híbrido (Story 5.2):
 * - modo=download ou modo=ler em PDF: devolve JSON `{ ok: true, url, formato, nome }`
 *   com URL assinada de 300s (permite intercetar 404/503 antes de montar o <iframe>).
 * - modo=ler em EPUB: faz stream/proxy dos bytes para evitar CORS do Storage no `epubjs`.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string; formato: string }> },
) {
  const { id, formato } = await context.params;
  const formatoNorm = formato.toLowerCase();

  if (!UUID_RE.test(id)) {
    return NextResponse.json(
      { ok: false, codigo: "pedido_inexistente", chave_i18n: "erros.pedido_inexistente" },
      { status: 404 },
    );
  }

  if (!FORMATOS_VALIDOS.has(formatoNorm)) {
    return NextResponse.json(
      { ok: false, codigo: "formato_ausente", chave_i18n: "livro.erro.formato_ausente" },
      { status: 404 },
    );
  }

  const modo = request.nextUrl.searchParams.get("modo") === "download" ? "download" : "ler";

  const supabase = await criarClienteServidor();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { ok: false, codigo: "sessao_invalida", chave_i18n: "entrar.erro.sessao" },
      { status: 401 },
    );
  }

  // RLS garante que apenas o dono ou admin vê os arquivos deste pedido
  const { data: arquivo, error: dbError } = await supabase
    .schema("app")
    .from("arquivos")
    .select("id, caminho_storage, nome_original, formato")
    .eq("pedido_id", id)
    .eq("tipo", "livro")
    .eq("formato", formatoNorm)
    .order("criado_em", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (dbError) {
    return NextResponse.json(
      { ok: false, codigo: "storage_indisponivel", chave_i18n: "erros.storage_indisponivel" },
      { status: 503 },
    );
  }

  if (!arquivo) {
    return NextResponse.json(
      { ok: false, codigo: "formato_ausente", chave_i18n: "livro.erro.formato_ausente" },
      { status: 404 },
    );
  }

  const nomeOriginal = (arquivo.nome_original as string) || `livro.${formatoNorm}`;
  const caminho = arquivo.caminho_storage as string;

  // Para EPUB em modo=ler, fazemos proxy dos bytes para evitar CORS no epubjs
  if (modo === "ler" && formatoNorm === "epub") {
    const { data: blob, error: downloadError } = await supabase.storage
      .from("entregas")
      .download(caminho);

    if (downloadError || !blob) {
      return NextResponse.json(
        { ok: false, codigo: "storage_indisponivel", chave_i18n: "erros.storage_indisponivel" },
        { status: 503 },
      );
    }

    const safeFilename = nomeOriginal.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "");
    const buffer = await blob.arrayBuffer();
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": MIME_POR_FORMATO.epub,
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="${safeFilename || `livro.${formatoNorm}`}"`,
      },
    });
  }

  // Para modo=download ou PDF modo=ler: JSON com URL assinada de 300s
  const opcoes = modo === "download" ? { download: nomeOriginal } : undefined;
  const { data: signed, error: signError } = await supabase.storage
    .from("entregas")
    .createSignedUrl(caminho, 300, opcoes);

  if (signError || !signed?.signedUrl) {
    return NextResponse.json(
      { ok: false, codigo: "storage_indisponivel", chave_i18n: "erros.storage_indisponivel" },
      { status: 503 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      url: signed.signedUrl,
      formato: formatoNorm,
      nome: nomeOriginal,
      modo,
    },
    {
      status: 200,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
