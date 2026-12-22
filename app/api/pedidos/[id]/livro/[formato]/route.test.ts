import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const PEDIDO_ID = "11111111-1111-4111-8111-111111111111";

const mockGetUser = vi.fn();
const mockMaybeSingle = vi.fn();
const mockCreateSignedUrl = vi.fn();
const mockDownload = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    schema: () => ({
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              eq: () => ({
                order: () => ({
                  limit: () => ({
                    maybeSingle: mockMaybeSingle,
                  }),
                }),
              }),
            }),
          }),
        }),
      }),
    }),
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

describe("GET /api/pedidos/[id]/livro/[formato]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  });

  it("devolve JSON com URL assinada de 300s para PDF em modo=ler", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: "arq-1",
        caminho_storage: `${PEDIDO_ID}/livro/v1.pdf`,
        nome_original: "meu-livro.pdf",
        formato: "pdf",
      },
      error: null,
    });
    mockCreateSignedUrl.mockResolvedValue({
      data: { signedUrl: "https://storage.local/signed/v1.pdf" },
      error: null,
    });

    const resp = await GET(
      makeReq(`http://localhost/api/pedidos/${PEDIDO_ID}/livro/pdf?modo=ler`),
      { params: Promise.resolve({ id: PEDIDO_ID, formato: "pdf" }) },
    );

    expect(resp.status).toBe(200);
    const json = await resp.json();
    expect(json.ok).toBe(true);
    expect(json.url).toBe("https://storage.local/signed/v1.pdf");
    expect(json.formato).toBe("pdf");
    expect(mockCreateSignedUrl).toHaveBeenCalledWith(`${PEDIDO_ID}/livro/v1.pdf`, 300, undefined);
  });

  it("devolve JSON com URL assinada e download filename em modo=download", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: "arq-2",
        caminho_storage: `${PEDIDO_ID}/livro/v1.docx`,
        nome_original: "meu-livro.docx",
        formato: "docx",
      },
      error: null,
    });
    mockCreateSignedUrl.mockResolvedValue({
      data: { signedUrl: "https://storage.local/signed/v1.docx?download=1" },
      error: null,
    });

    const resp = await GET(
      makeReq(`http://localhost/api/pedidos/${PEDIDO_ID}/livro/docx?modo=download`),
      { params: Promise.resolve({ id: PEDIDO_ID, formato: "docx" }) },
    );

    expect(resp.status).toBe(200);
    const json = await resp.json();
    expect(json.ok).toBe(true);
    expect(mockCreateSignedUrl).toHaveBeenCalledWith(`${PEDIDO_ID}/livro/v1.docx`, 300, {
      download: "meu-livro.docx",
    });
  });

  it("faz proxy dos bytes para EPUB em modo=ler", async () => {
    const bytes = new Uint8Array([80, 75, 3, 4]);
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: "arq-3",
        caminho_storage: `${PEDIDO_ID}/livro/v1.epub`,
        nome_original: "meu-livro.epub",
        formato: "epub",
      },
      error: null,
    });
    mockDownload.mockResolvedValue({
      data: new Blob([bytes], { type: "application/epub+zip" }),
      error: null,
    });

    const resp = await GET(
      makeReq(`http://localhost/api/pedidos/${PEDIDO_ID}/livro/epub?modo=ler`),
      { params: Promise.resolve({ id: PEDIDO_ID, formato: "epub" }) },
    );

    expect(resp.status).toBe(200);
    expect(resp.headers.get("Content-Type")).toBe("application/epub+zip");
    expect(mockCreateSignedUrl).not.toHaveBeenCalled();
  });

  it("devolve 404 formato_ausente quando formato não existe", async () => {
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });

    const resp = await GET(
      makeReq(`http://localhost/api/pedidos/${PEDIDO_ID}/livro/docx?modo=download`),
      { params: Promise.resolve({ id: PEDIDO_ID, formato: "docx" }) },
    );

    expect(resp.status).toBe(404);
    const json = await resp.json();
    expect(json.codigo).toBe("formato_ausente");
  });

  it("devolve 503 storage_indisponivel quando Storage falha", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: "arq-4",
        caminho_storage: `${PEDIDO_ID}/livro/v1.pdf`,
        nome_original: "meu-livro.pdf",
        formato: "pdf",
      },
      error: null,
    });
    mockCreateSignedUrl.mockResolvedValue({
      data: null,
      error: { message: "Storage offline" },
    });

    const resp = await GET(
      makeReq(`http://localhost/api/pedidos/${PEDIDO_ID}/livro/pdf?modo=ler`),
      { params: Promise.resolve({ id: PEDIDO_ID, formato: "pdf" }) },
    );

    expect(resp.status).toBe(503);
    const json = await resp.json();
    expect(json.codigo).toBe("storage_indisponivel");
    expect(json.chave_i18n).toBe("erros.storage_indisponivel");
  });

  it("devolve 401 sessao_invalida quando não há utilizador autenticado", async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });

    const resp = await GET(
      makeReq(`http://localhost/api/pedidos/${PEDIDO_ID}/livro/pdf?modo=ler`),
      { params: Promise.resolve({ id: PEDIDO_ID, formato: "pdf" }) },
    );

    expect(resp.status).toBe(401);
    const json = await resp.json();
    expect(json.codigo).toBe("sessao_invalida");
  });

  it("devolve 404 pedido_inexistente quando id não é UUID válido", async () => {
    const resp = await GET(
      makeReq("http://localhost/api/pedidos/nao-e-uuid/livro/pdf?modo=ler"),
      { params: Promise.resolve({ id: "nao-e-uuid", formato: "pdf" }) },
    );

    expect(resp.status).toBe(404);
    const json = await resp.json();
    expect(json.codigo).toBe("pedido_inexistente");
  });

  it("devolve 404 formato_ausente quando formato não é suportado", async () => {
    const resp = await GET(
      makeReq(`http://localhost/api/pedidos/${PEDIDO_ID}/livro/txt?modo=ler`),
      { params: Promise.resolve({ id: PEDIDO_ID, formato: "txt" }) },
    );

    expect(resp.status).toBe(404);
    const json = await resp.json();
    expect(json.codigo).toBe("formato_ausente");
  });

  it("devolve 503 storage_indisponivel quando download de EPUB falha", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: "arq-5",
        caminho_storage: `${PEDIDO_ID}/livro/v1.epub`,
        nome_original: "meu-livro.epub",
        formato: "epub",
      },
      error: null,
    });
    mockDownload.mockResolvedValue({
      data: null,
      error: { message: "Download failed" },
    });

    const resp = await GET(
      makeReq(`http://localhost/api/pedidos/${PEDIDO_ID}/livro/epub?modo=ler`),
      { params: Promise.resolve({ id: PEDIDO_ID, formato: "epub" }) },
    );

    expect(resp.status).toBe(503);
    const json = await resp.json();
    expect(json.codigo).toBe("storage_indisponivel");
  });

  it("sanitiza caracteres não-ASCII em Content-Disposition no proxy EPUB", async () => {
    const bytes = new Uint8Array([80, 75, 3, 4]);
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: "arq-6",
        caminho_storage: `${PEDIDO_ID}/livro/v1.epub`,
        nome_original: "livro — edição.epub",
        formato: "epub",
      },
      error: null,
    });
    mockDownload.mockResolvedValue({
      data: new Blob([bytes], { type: "application/epub+zip" }),
      error: null,
    });

    const resp = await GET(
      makeReq(`http://localhost/api/pedidos/${PEDIDO_ID}/livro/epub?modo=ler`),
      { params: Promise.resolve({ id: PEDIDO_ID, formato: "epub" }) },
    );

    expect(resp.status).toBe(200);
    expect(resp.headers.get("Content-Disposition")).toBe(
      'inline; filename="livro _ edi__o.epub"',
    );
  });
});
