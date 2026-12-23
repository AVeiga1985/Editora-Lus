// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockNotFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});
const mockLerLivroPublico = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound: () => mockNotFound(),
}));
vi.mock("@/lib/i18n/sessao", () => ({
  idiomaSeguro: async () => "pt",
}));
vi.mock("@/lib/livro/publico", () => ({
  lerLivroPublico: (...args: unknown[]) => mockLerLivroPublico(...args),
}));
vi.mock("@/components/chrome/chrome", () => ({
  default: ({ publica, perfil }: { publica?: boolean; perfil: unknown }) => (
    <div data-testid="chrome" data-publica={String(Boolean(publica))} data-perfil={String(perfil)} />
  ),
}));
vi.mock("@/components/livro/leitor-publico", () => ({
  default: ({
    token,
    formatosDisponiveis,
  }: {
    token: string;
    formatosDisponiveis: string[];
  }) => (
    <div
      data-testid="leitor-publico"
      data-token={token}
      data-formatos={formatosDisponiveis.join(",")}
    />
  ),
}));

import PaginaLivroPublico from "./page";

describe("/l/[token] página pública", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("chama notFound() para token inexistente ou livro não publicado (E04-REQ-11)", async () => {
    mockLerLivroPublico.mockResolvedValueOnce(null);

    await expect(
      PaginaLivroPublico({ params: Promise.resolve({ token: "tok-ausente" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalledTimes(1);
  });

  it("renderiza Chrome em modo publica e LeitorPublico com pdf e epub sem sessão (E04-REQ-06)", async () => {
    mockLerLivroPublico.mockResolvedValueOnce({
      token: "tok-pub-123",
      titulo: null,
      publicado_em: "2026-12-20T12:00:00Z",
      formatos: {
        pdf: {
          id: "pdf-1",
          formato: "pdf",
          caminho_storage: "pedido-1/livro/v1.pdf",
          nome_original: "livro.pdf",
          tamanho_bytes: 1024,
          criado_em: "2026-12-20T12:00:00Z",
        },
        epub: {
          id: "epub-1",
          formato: "epub",
          caminho_storage: "pedido-1/livro/v1.epub",
          nome_original: "livro.epub",
          tamanho_bytes: 2048,
          criado_em: "2026-12-20T12:00:00Z",
        },
      },
    });

    const ui = await PaginaLivroPublico({
      params: Promise.resolve({ token: "tok-pub-123" }),
    });
    render(ui);

    const chrome = screen.getByTestId("chrome");
    expect(chrome.getAttribute("data-publica")).toBe("true");
    expect(chrome.getAttribute("data-perfil")).toBe("null");

    const leitor = screen.getByTestId("leitor-publico");
    expect(leitor.getAttribute("data-token")).toBe("tok-pub-123");
    expect(leitor.getAttribute("data-formatos")).toBe("pdf,epub");
  });

  it("exibe alerta acessível quando lerLivroPublico falha (E04-REQ-13)", async () => {
    mockLerLivroPublico.mockRejectedValueOnce(new Error("db error"));

    const ui = await PaginaLivroPublico({
      params: Promise.resolve({ token: "tok-pub-123" }),
    });
    render(ui);

    expect(screen.getByRole("alert")).toBeTruthy();
  });
});
