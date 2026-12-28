// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CHAVES_DO_LIVRO_PUBLICO, chavesDaTela } from "@/lib/i18n";

import LeitorEpub from "./leitor-epub";

const mocks = vi.hoisted(() => ({
  display: vi.fn<() => Promise<void>>(),
  prev: vi.fn<() => Promise<void>>(),
  next: vi.fn<() => Promise<void>>(),
  destroy: vi.fn(),
}));

vi.mock("epubjs", () => ({
  default: () => ({
    renderTo: () => ({
      display: mocks.display,
      prev: mocks.prev,
      next: mocks.next,
      destroy: mocks.destroy,
    }),
    destroy: mocks.destroy,
  }),
}));

describe("LeitorEpub", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("mostra carregamento e mantém paginação desativada até a primeira página", async () => {
    let concluirDisplay!: () => void;
    mocks.display.mockImplementationOnce(
      () => new Promise<void>((resolve) => (concluirDisplay = resolve)),
    );

    render(
      <LeitorEpub
        buffer={new ArrayBuffer(4)}
        textos={chavesDaTela("pt", CHAVES_DO_LIVRO_PUBLICO)}
      />,
    );

    const anterior = await screen.findByRole("button", { name: "Página anterior" });
    const proxima = screen.getByRole("button", { name: "Próxima página" });
    expect(screen.getByRole("status")).toHaveTextContent("A carregar o livro");
    expect(anterior).toBeDisabled();
    expect(proxima).toBeDisabled();
    expect(mocks.prev).not.toHaveBeenCalled();

    concluirDisplay();

    await waitFor(() => {
      expect(anterior).toBeEnabled();
      expect(proxima).toBeEnabled();
    });
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("permite repetir a renderização e oferece download quando display falha", async () => {
    mocks.display
      .mockRejectedValueOnce(new Error("invalid epub"))
      .mockResolvedValueOnce(undefined);

    render(
      <LeitorEpub
        buffer={new ArrayBuffer(4)}
        textos={chavesDaTela("en", CHAVES_DO_LIVRO_PUBLICO)}
        urlDownload="/book.epub"
      />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not render the EPUB on this device.",
    );
    expect(screen.getByRole("link", { name: "Download EPUB" })).toHaveAttribute(
      "href",
      "/book.epub",
    );

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => expect(mocks.display).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole("button", { name: "Previous page" })).toBeEnabled();
  });

  it("volta ao estado de erro quando a paginação falha e aciona onDownload", async () => {
    mocks.display.mockResolvedValueOnce(undefined);
    mocks.next.mockRejectedValueOnce(new Error("nav fail"));
    const onDownload = vi.fn();

    render(
      <LeitorEpub
        buffer={new ArrayBuffer(4)}
        textos={chavesDaTela("pt", CHAVES_DO_LIVRO_PUBLICO)}
        onDownload={onDownload}
      />,
    );

    const proxima = await screen.findByRole("button", { name: "Próxima página" });
    await waitFor(() => expect(proxima).toBeEnabled());

    fireEvent.click(proxima);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível renderizar o EPUB neste dispositivo.",
    );
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Descarregar EPUB" }));
    expect(onDownload).toHaveBeenCalledTimes(1);
  });
});
