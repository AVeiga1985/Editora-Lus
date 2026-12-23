import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockLerLivroPublico = vi.fn();
const mockCreateSignedUrl = vi.fn();
const mockDownload = vi.fn();

vi.mock("@/lib/livro/publico", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/livro/publico")>();
  return {
    ...actual,
    lerLivroPublico: (...args: unknown[]) => mockLerLivroPublico(...args),
  };
});

vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: vi.fn(() => ({
    storage: {
      from: () => ({
        createSignedUrl: mockCreateSignedUrl,
        download: mockDownload,
      }),
    },
  })),
}));

import { GET } from "./route";

function makeReq(url: string) {
  return new NextRequest(url);
}

const LIVRO_PUBLICO = {
  token: "tok-pub-123",
  titulo: null,
  publicado_em: "2026-12-20T12:00:00Z",
  formatos: {
    pdf: {
      id: "pdf-1",
      formato: "pdf" as const,
      caminho_storage: "pedido-1/livro/v1.pdf",
      nome_original: "minha-obra.pdf",
      tamanho_bytes: 1024,
      criado_em: "2026-12-20T12:00:00Z",
    },
    epub: {
      id: "epub-1",
      formato: "epub" as const,
      caminho_storage: "pedido-1/livro/v1.epub",
      nome_original: "livro — edição.epub",
      tamanho_bytes: 2048,
      criado_em: "2026-12-20T12:00:00Z",
    },
  },
};

describe("GET /l/[token]/arquivo/[formato]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLerLivroPublico.mockResolvedValue(LIVRO_PUBLICO);
  });

  it("recusa docx com 404 JSON neutro", async () => {
    const resp = await GET(
      makeReq("http://localhost/l/tok-pub-123/arquivo/docx?modo=download"),
      { params: Promise.resolve({ token: "tok-pub-123", formato: "docx" }) },
    );

    expect(resp.status).toBe(404);
    expect(await resp.json()).toEqual({ erro: "nao_encontrado" });
    expect(mockLerLivroPublico).not.toHaveBeenCalled();
  });

  it("devolve 404 JSON neutro para token inexistente ou não publicado", async () => {
    mockLerLivroPublico.mockResolvedValueOnce(null);

    const resp = await GET(
      makeReq("http://localhost/l/tok-ausente/arquivo/pdf?modo=ler"),
      { params: Promise.resolve({ token: "tok-ausente", formato: "pdf" }) },
    );

    expect(resp.status).toBe(404);
    expect(await resp.json()).toEqual({ erro: "nao_encontrado" });
  });

  it("devolve 404 JSON neutro quando o formato pedido não existe", async () => {
    mockLerLivroPublico.mockResolvedValueOnce({
      ...LIVRO_PUBLICO,
      formatos: { pdf: LIVRO_PUBLICO.formatos.pdf },
    });

    const resp = await GET(
      makeReq("http://localhost/l/tok-pub-123/arquivo/epub?modo=ler"),
      { params: Promise.resolve({ token: "tok-pub-123", formato: "epub" }) },
    );

    expect(resp.status).toBe(404);
    expect(await resp.json()).toEqual({ erro: "nao_encontrado" });
  });

  it("redireciona (302) para URL assinada de 300s em PDF modo=ler", async () => {
    mockCreateSignedUrl.mockResolvedValueOnce({
      data: { signedUrl: "https://storage.local/signed/v1.pdf" },
      error: null,
    });

    const resp = await GET(
      makeReq("http://localhost/l/tok-pub-123/arquivo/pdf?modo=ler"),
      { params: Promise.resolve({ token: "tok-pub-123", formato: "pdf" }) },
    );

    expect(resp.status).toBe(302);
    expect(resp.headers.get("Location")).toBe("https://storage.local/signed/v1.pdf");
    expect(mockCreateSignedUrl).toHaveBeenCalledWith("pedido-1/livro/v1.pdf", 300, undefined);
  });

  it("redireciona (302) para URL assinada de 300s com download filename em modo=download", async () => {
    mockCreateSignedUrl.mockResolvedValueOnce({
      data: { signedUrl: "https://storage.local/signed/v1.epub?download=1" },
      error: null,
    });

    const resp = await GET(
      makeReq("http://localhost/l/tok-pub-123/arquivo/epub?modo=download"),
      { params: Promise.resolve({ token: "tok-pub-123", formato: "epub" }) },
    );

    expect(resp.status).toBe(302);
    expect(resp.headers.get("Location")).toBe("https://storage.local/signed/v1.epub?download=1");
    expect(mockCreateSignedUrl).toHaveBeenCalledWith("pedido-1/livro/v1.epub", 300, {
      download: "livro _ edi__o.epub",
    });
  });

  it("faz proxy dos bytes com Content-Disposition sanitizado em EPUB modo=ler", async () => {
    const bytes = new Uint8Array([80, 75, 3, 4]);
    mockDownload.mockResolvedValueOnce({
      data: new Blob([bytes], { type: "application/epub+zip" }),
      error: null,
    });

    const resp = await GET(
      makeReq("http://localhost/l/tok-pub-123/arquivo/epub?modo=ler"),
      { params: Promise.resolve({ token: "tok-pub-123", formato: "epub" }) },
    );

    expect(resp.status).toBe(200);
    expect(resp.headers.get("Content-Type")).toBe("application/epub+zip");
    expect(resp.headers.get("Content-Disposition")).toBe(
      'inline; filename="livro _ edi__o.epub"',
    );
    expect(mockCreateSignedUrl).not.toHaveBeenCalled();
  });

  it("devolve 503 com chave_i18n quando createSignedUrl falha", async () => {
    mockCreateSignedUrl.mockResolvedValueOnce({
      data: null,
      error: { message: "Storage offline" },
    });

    const resp = await GET(
      makeReq("http://localhost/l/tok-pub-123/arquivo/pdf?modo=ler"),
      { params: Promise.resolve({ token: "tok-pub-123", formato: "pdf" }) },
    );

    expect(resp.status).toBe(503);
    expect(await resp.json()).toEqual({ chave_i18n: "erros.storage_indisponivel" });
  });

  it("devolve 503 com chave_i18n quando download EPUB falha", async () => {
    mockDownload.mockResolvedValueOnce({
      data: null,
      error: { message: "Download failed" },
    });

    const resp = await GET(
      makeReq("http://localhost/l/tok-pub-123/arquivo/epub?modo=ler"),
      { params: Promise.resolve({ token: "tok-pub-123", formato: "epub" }) },
    );

    expect(resp.status).toBe(503);
    expect(await resp.json()).toEqual({ chave_i18n: "erros.storage_indisponivel" });
  });

  it("devolve 503 quando lerLivroPublico lança exceção", async () => {
    mockLerLivroPublico.mockRejectedValueOnce(new Error("db error"));

    const resp = await GET(
      makeReq("http://localhost/l/tok-pub-123/arquivo/pdf?modo=ler"),
      { params: Promise.resolve({ token: "tok-pub-123", formato: "pdf" }) },
    );

    expect(resp.status).toBe(503);
    expect(await resp.json()).toEqual({ chave_i18n: "erros.storage_indisponivel" });
  });

  it("devolve 503 quando createSignedUrl rejeita com exceção", async () => {
    mockCreateSignedUrl.mockRejectedValueOnce(new Error("network"));

    const resp = await GET(
      makeReq("http://localhost/l/tok-pub-123/arquivo/pdf?modo=ler"),
      { params: Promise.resolve({ token: "tok-pub-123", formato: "pdf" }) },
    );

    expect(resp.status).toBe(503);
    expect(await resp.json()).toEqual({ chave_i18n: "erros.storage_indisponivel" });
  });
});
