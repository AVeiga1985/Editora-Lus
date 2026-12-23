import { NextRequest, NextResponse } from "next/server";

import { ehFormatoPublico, lerLivroPublico } from "@/lib/livro/publico";
import { criarClienteAdmin } from "@/lib/supabase/admin";

const MIME_POR_FORMATO = {
  pdf: "application/pdf",
  epub: "application/epub+zip",
} as const;

const URL_ASSINADA_TTL_SEGUNDOS = 300;

const HEADERS_ERRO = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
} as const;

function sanitizarNomeArquivo(nome: string, fallback: string): string {
  const limpo = nome.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "").trim();
  return limpo || fallback;
}

/**
 * GET /l/[token]/arquivo/[formato]?modo=ler|download
 *
 * Transporte híbrido público (AD-10, AD-53, E04-REQ-06, E04-REQ-11, E04-REQ-13):
 * - Aceita apenas `pdf` e `epub` (`docx` devolve 404 neutro).
 * - Token inexistente, livro não publicado ou formato ausente -> 404 JSON neutro `{ erro: 'nao_encontrado' }`.
 * - Falha de Storage -> 503 JSON `{ chave_i18n: 'erros.storage_indisponivel' }`.
 * - `modo=download` ou PDF `modo=ler` -> 302 para URL assinada de 300s.
 * - EPUB `modo=ler` -> proxy de bytes (`application/epub+zip` + `Content-Disposition` sanitizado).
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ token: string; formato: string }> },
) {
  const { token, formato } = await context.params;
  const formatoNorm = formato.toLowerCase();

  if (!ehFormatoPublico(formatoNorm)) {
    return NextResponse.json({ erro: "nao_encontrado" }, { status: 404, headers: HEADERS_ERRO });
  }

  let livro;
  try {
    livro = await lerLivroPublico(token);
  } catch {
    return NextResponse.json(
      { chave_i18n: "erros.storage_indisponivel" },
      { status: 503, headers: HEADERS_ERRO },
    );
  }

  if (!livro) {
    return NextResponse.json({ erro: "nao_encontrado" }, { status: 404, headers: HEADERS_ERRO });
  }

  const arquivo = livro.formatos[formatoNorm];
  if (!arquivo) {
    return NextResponse.json({ erro: "nao_encontrado" }, { status: 404, headers: HEADERS_ERRO });
  }

  const modo = request.nextUrl.searchParams.get("modo") === "download" ? "download" : "ler";
  const nomeOriginal = arquivo.nome_original || `livro.${formatoNorm}`;
  const safeFilename = sanitizarNomeArquivo(nomeOriginal, `livro.${formatoNorm}`);
  const admin = criarClienteAdmin();

  try {
    if (modo === "ler" && formatoNorm === "epub") {
      const { data: blob, error: downloadError } = await admin.storage
        .from("entregas")
        .download(arquivo.caminho_storage);

      if (downloadError || !blob) {
        return NextResponse.json(
          { chave_i18n: "erros.storage_indisponivel" },
          { status: 503, headers: HEADERS_ERRO },
        );
      }

      const buffer = await blob.arrayBuffer();
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": MIME_POR_FORMATO.epub,
          "Cache-Control": "private, no-store",
          "Content-Disposition": `inline; filename="${safeFilename}"`,
          "X-Content-Type-Options": "nosniff",
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
    }

    const opcoes = modo === "download" ? { download: safeFilename } : undefined;
    const { data: signed, error: signError } = await admin.storage
      .from("entregas")
      .createSignedUrl(arquivo.caminho_storage, URL_ASSINADA_TTL_SEGUNDOS, opcoes);

    if (signError || !signed?.signedUrl) {
      return NextResponse.json(
        { chave_i18n: "erros.storage_indisponivel" },
        { status: 503, headers: HEADERS_ERRO },
      );
    }

    return NextResponse.redirect(signed.signedUrl, {
      status: 302,
      headers: {
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return NextResponse.json(
      { chave_i18n: "erros.storage_indisponivel" },
      { status: 503, headers: HEADERS_ERRO },
    );
  }
}
