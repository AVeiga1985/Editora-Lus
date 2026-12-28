// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CHAVES_DO_LIVRO_PUBLICO, chavesDaTela } from "@/lib/i18n";

import LeitorPublico from "./leitor-publico";

vi.mock("next/dynamic", () => ({
  default: () =>
    function MockLeitorEpub(props: { urlDownload?: string }) {
      return (
        <div data-testid="mock-epub-reader" data-url-download={props.urlDownload}>
          EPUB
        </div>
      );
    },
}));

describe("LeitorPublico", () => {
  const textosPt = chavesDaTela("pt", CHAVES_DO_LIVRO_PUBLICO);
  const textosEn = chavesDaTela("en", CHAVES_DO_LIVRO_PUBLICO);

  beforeEach(() => {
    vi.clearAllMocks();
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.open = false;
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renderiza downloads de PDF e EPUB sem DOCX e aponta para a rota do proxy", () => {
    render(
      <LeitorPublico
        token="tok-123"
        publicadoEmLabel="Publicado em 20 de dezembro de 2026"
        formatosDisponiveis={["pdf", "epub"]}
        textos={textosPt}
      />,
    );

    const linksPdf = screen.getAllByRole("link", { name: textosPt["livro.downloads.pdf"] });
    const linksEpub = screen.getAllByRole("link", { name: textosPt["livro.downloads.epub"] });
    expect(linksPdf[0].getAttribute("href")).toBe("/l/tok-123/arquivo/pdf?modo=download");
    expect(linksEpub[0].getAttribute("href")).toBe("/l/tok-123/arquivo/epub?modo=download");
    expect(screen.queryByText(/DOCX/i)).toBeNull();

    const iframe = screen.getByTitle(textosPt["livro.leitor.pdf_titulo"]);
    expect(iframe.getAttribute("src")).toBe("/l/tok-123/arquivo/pdf?modo=ler");
  });

  it("inicializa diretamente no único formato disponível (EPUB) e oculta PDF", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(new Uint8Array([80, 75, 3, 4]), {
        status: 200,
        headers: { "Content-Type": "application/epub+zip" },
      }),
    );

    render(
      <LeitorPublico
        token="tok-epub"
        publicadoEmLabel="Published on December 20, 2026"
        formatosDisponiveis={["epub"]}
        textos={textosEn}
      />,
    );

    expect(screen.queryByRole("link", { name: textosEn["livro.downloads.pdf"] })).toBeNull();
    await waitFor(() => {
      expect(screen.getByTestId("mock-epub-reader")).toHaveAttribute(
        "data-url-download",
        "/l/tok-epub/arquivo/epub?modo=download",
      );
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/l/tok-epub/arquivo/epub?modo=ler",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("exibe alerta role='alert' e permite retry quando Storage devolve 503", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ chave_i18n: "erros.storage_indisponivel" }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(new Uint8Array([80, 75, 3, 4]), {
          status: 200,
          headers: { "Content-Type": "application/epub+zip" },
        }),
      );

    render(
      <LeitorPublico
        token="tok-503"
        publicadoEmLabel="Publicado em 20 de dezembro de 2026"
        formatosDisponiveis={["epub"]}
        textos={textosPt}
      />,
    );

    await waitFor(() => {
      const alerta = screen.getByRole("alert");
      expect(alerta.textContent).toContain(textosPt["erros.storage_indisponivel"]);
      const linkEpub = alerta.parentElement?.querySelector(
        'a[href="/l/tok-503/arquivo/epub?modo=download"]',
      );
      expect(linkEpub).not.toBeNull();
    });

    fireEvent.click(screen.getByRole("button", { name: textosPt["livro.erro.tentar_de_novo"] }));

    await waitFor(() => {
      expect(screen.getByTestId("mock-epub-reader")).toHaveAttribute(
        "data-url-download",
        "/l/tok-503/arquivo/epub?modo=download",
      );
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
