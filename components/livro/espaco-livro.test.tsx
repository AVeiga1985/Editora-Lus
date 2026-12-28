// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { FichaDoPedido } from "@/lib/dominio/pedido";
import { CHAVES_DO_LIVRO, chavesDaTela } from "@/lib/i18n";

const mockMarcarLivroAberto = vi.fn();

vi.mock("@/actions/livro", () => ({
  marcarLivroAberto: (...args: unknown[]) => mockMarcarLivroAberto(...args),
}));

vi.mock("./leitor-epub", () => ({
  default: (props: { onDownload?: () => void }) => (
    <div
      data-testid="mock-leitor-epub"
      data-has-on-download={String(Boolean(props.onDownload))}
    >
      EPUB Viewer
    </div>
  ),
}));

import { EspacoDoLivro } from "./espaco-livro";

function criarFicha(overrides: Partial<FichaDoPedido> = {}): FichaDoPedido {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    numero: 14,
    estado: "aprovado",
    inclui_criacao: true,
    valor_base_centavos: 10000,
    valor_total_centavos: 10000,
    pix_codigo: null,
    criado_em: "2026-12-20T10:00:00Z",
    pagamento_solicitado_em: "2026-12-20T10:05:00Z",
    pagamento_confirmado_em: "2026-12-20T10:10:00Z",
    cancelado_em: null,
    livro_publicado_em: "2026-12-21T12:00:00Z",
    livro_aberto_em: null,
    link_token: "token-abc123",
    itens: [],
    ...overrides,
  };
}

describe("EspacoDoLivro", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", vi.fn());
  });

  it("exibe badge «Entregue, não aberto» em PT/EN/ES e oculta formato DOCX ausente", () => {
    const ptTextos = chavesDaTela("pt", CHAVES_DO_LIVRO);
    const { rerender } = render(
      <EspacoDoLivro
        ficha={criarFicha()}
        formatosDisponiveis={["pdf", "epub"]}
        urlPublica="/l/token-abc123"
        locale="pt"
        textos={ptTextos}
      />,
    );

    expect(screen.getByText("Entregue, não aberto")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Descarregar PDF" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Descarregar EPUB" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Descarregar DOCX" })).not.toBeInTheDocument();

    rerender(
      <EspacoDoLivro
        ficha={criarFicha()}
        formatosDisponiveis={["pdf", "epub"]}
        urlPublica="/l/token-abc123"
        locale="en"
        textos={chavesDaTela("en", CHAVES_DO_LIVRO)}
      />,
    );
    expect(screen.getByText("Delivered, unopened")).toBeInTheDocument();

    rerender(
      <EspacoDoLivro
        ficha={criarFicha()}
        formatosDisponiveis={["pdf", "epub"]}
        urlPublica="/l/token-abc123"
        locale="es"
        textos={chavesDaTela("es", CHAVES_DO_LIVRO)}
      />,
    );
    expect(screen.getByText("Entregado, sin abrir")).toBeInTheDocument();
  });

  it("primeira abertura sem pendências exibe celebração e carimbo CONCLUÍDO", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, url: "https://storage.local/book.pdf" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    mockMarcarLivroAberto.mockResolvedValueOnce({
      ok: true,
      primeira_abertura: true,
      livro_aberto_em: "2026-12-22T15:00:00Z",
      estado: "concluido",
      concluido: true,
    });

    render(
      <EspacoDoLivro
        ficha={criarFicha()}
        formatosDisponiveis={["pdf"]}
        urlPublica="/l/token-abc123"
        locale="pt"
        textos={chavesDaTela("pt", CHAVES_DO_LIVRO)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Ler agora" }));

    await waitFor(() => {
      expect(mockMarcarLivroAberto).toHaveBeenCalledWith("11111111-1111-4111-8111-111111111111");
      expect(screen.getByText("Parabéns pelo seu livro!")).toBeInTheDocument();
      expect(screen.getAllByText("CONCLUÍDO").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("primeira abertura com itens pendentes exibe celebração mas NÃO mostra CONCLUÍDO", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, url: "https://storage.local/book.pdf" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    mockMarcarLivroAberto.mockResolvedValueOnce({
      ok: true,
      primeira_abertura: true,
      livro_aberto_em: "2026-12-22T15:00:00Z",
      estado: "aprovado",
      concluido: false,
    });

    render(
      <EspacoDoLivro
        ficha={criarFicha()}
        formatosDisponiveis={["pdf"]}
        urlPublica="/l/token-abc123"
        locale="pt"
        textos={chavesDaTela("pt", CHAVES_DO_LIVRO)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Ler agora" }));

    await waitFor(() => {
      expect(screen.getByText("Parabéns pelo seu livro!")).toBeInTheDocument();
      expect(screen.getAllByText("LIVRO PUBLICADO").length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.queryByText("CONCLUÍDO")).not.toBeInTheDocument();
  });

  it("erro 503 no Storage mostra role=alert e NÃO grava abertura nem dispara celebração", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: false,
          codigo: "storage_indisponivel",
          chave_i18n: "erros.storage_indisponivel",
        }),
        { status: 503, headers: { "Content-Type": "application/json" } },
      ),
    );

    render(
      <EspacoDoLivro
        ficha={criarFicha()}
        formatosDisponiveis={["pdf"]}
        urlPublica="/l/token-abc123"
        locale="pt"
        textos={chavesDaTela("pt", CHAVES_DO_LIVRO)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Ler agora" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Não conseguimos carregar o ficheiro agora",
      );
    });
    expect(mockMarcarLivroAberto).not.toHaveBeenCalled();
    expect(screen.queryByText("Parabéns pelo seu livro!")).not.toBeInTheDocument();
  });

  it("descarrega PDF ao clicar no botão e mostra role=alert quando download retorna 503", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ ok: true, url: "https://storage.local/book.pdf", nome: "livro.pdf" }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: false,
            codigo: "storage_indisponivel",
            chave_i18n: "erros.storage_indisponivel",
          }),
          { status: 503, headers: { "Content-Type": "application/json" } },
        ),
      );

    render(
      <EspacoDoLivro
        ficha={criarFicha({ livro_aberto_em: "2026-12-22T14:00:00Z", estado: "concluido" })}
        formatosDisponiveis={["pdf"]}
        urlPublica="/l/token-abc123"
        locale="pt"
        textos={chavesDaTela("pt", CHAVES_DO_LIVRO)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Descarregar PDF" }));
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/pedidos/11111111-1111-4111-8111-111111111111/livro/pdf?modo=download",
        expect.objectContaining({ method: "GET" }),
      );
    });

    await user.click(screen.getByRole("button", { name: "Descarregar PDF" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Não conseguimos carregar o ficheiro agora",
      );
    });
  });

  it("abre leitor EPUB embutido ao clicar em «Ler agora» quando EPUB está disponível", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(new Uint8Array([80, 75, 3, 4]), {
        status: 200,
        headers: { "Content-Type": "application/epub+zip" },
      }),
    );
    mockMarcarLivroAberto.mockResolvedValueOnce({
      ok: true,
      primeira_abertura: false,
      livro_aberto_em: "2026-12-22T14:00:00Z",
      estado: "concluido",
      concluido: true,
    });

    render(
      <EspacoDoLivro
        ficha={criarFicha({ livro_aberto_em: "2026-12-22T14:00:00Z", estado: "concluido" })}
        formatosDisponiveis={["epub"]}
        urlPublica="/l/token-abc123"
        locale="pt"
        textos={chavesDaTela("pt", CHAVES_DO_LIVRO)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Ler agora" }));

    await waitFor(() => {
      const leitor = screen.getByTestId("mock-leitor-epub");
      expect(leitor).toBeInTheDocument();
      expect(leitor).toHaveAttribute("data-has-on-download", "true");
    });
  });

  it("exibe mensagem de formato ausente na caixa de leitura quando só há DOCX", () => {
    render(
      <EspacoDoLivro
        ficha={criarFicha()}
        formatosDisponiveis={["docx"]}
        urlPublica="/l/token-abc123"
        locale="pt"
        textos={chavesDaTela("pt", CHAVES_DO_LIVRO)}
      />,
    );

    expect(
      screen.getByText("Este formato ainda não está disponível para este livro."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ler agora" })).not.toBeInTheDocument();
  });
});
