import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const mockMaybeSingle = vi.fn();
const mockOrder = vi.fn();
const mockIn = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: vi.fn(() => ({
    schema: () => ({
      from: (table: string) => {
        if (table === "pedidos") {
          return {
            select: () => ({
              eq: () => ({
                not: () => ({
                  maybeSingle: mockMaybeSingle,
                }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              eq: () => ({
                in: (...args: unknown[]) => {
                  mockIn(...args);
                  return {
                    order: mockOrder,
                  };
                },
              }),
            }),
          }),
        };
      },
    }),
  })),
}));

import { lerLivroPublico } from "./publico";

describe("lerLivroPublico", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("devolve null para token vazio sem consultar o banco", async () => {
    const res = await lerLivroPublico("   ");
    expect(res).toBeNull();
    expect(mockMaybeSingle).not.toHaveBeenCalled();
  });

  it("devolve null quando token não existe ou livro não está publicado", async () => {
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });

    const res = await lerLivroPublico("tok-inexistente");
    expect(res).toBeNull();
  });

  it("devolve apenas a versão mais recente de pdf e epub e ignora docx", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: "pedido-1",
        livro_publicado_em: "2026-12-20T12:00:00Z",
      },
      error: null,
    });

    mockOrder.mockResolvedValue({
      data: [
        {
          id: "pdf-v2",
          formato: "pdf",
          caminho_storage: "pedido-1/livro/v2.pdf",
          nome_original: "obra-v2.pdf",
          tamanho_bytes: 2000,
          criado_em: "2026-12-21T12:00:00Z",
        },
        {
          id: "pdf-v1",
          formato: "pdf",
          caminho_storage: "pedido-1/livro/v1.pdf",
          nome_original: "obra-v1.pdf",
          tamanho_bytes: 1500,
          criado_em: "2026-12-20T12:00:00Z",
        },
        {
          id: "epub-v1",
          formato: "epub",
          caminho_storage: "pedido-1/livro/v1.epub",
          nome_original: "obra.epub",
          tamanho_bytes: 1200,
          criado_em: "2026-12-20T12:00:00Z",
        },
        {
          id: "docx-v1",
          formato: "docx",
          caminho_storage: "pedido-1/livro/v1.docx",
          nome_original: "obra.docx",
          tamanho_bytes: 1000,
          criado_em: "2026-12-20T12:00:00Z",
        },
      ],
      error: null,
    });

    const res = await lerLivroPublico("tok-valido");

    expect(mockIn).toHaveBeenCalledWith("formato", ["pdf", "epub"]);
    expect(res).not.toBeNull();
    expect(res?.token).toBe("tok-valido");
    expect(res?.formatos.pdf?.id).toBe("pdf-v2");
    expect(res?.formatos.epub?.id).toBe("epub-v1");
    expect((res?.formatos as Record<string, unknown>).docx).toBeUndefined();
  });
});
