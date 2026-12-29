/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CHAVES_DO_LIVRO_PUBLICO, chavesDaTela } from "@/lib/i18n";

import LeitorEpub from "./leitor-epub";

describe("LeitorEpub com epubjs real", () => {
  afterEach(() => cleanup());

  it("mostra recuperação quando o parser real rejeita bytes que não são um EPUB", async () => {
    Object.defineProperty(window, "requestAnimationFrame", {
      configurable: true,
      value: (callback: FrameRequestCallback) =>
        window.setTimeout(() => callback(window.performance.now()), 0),
    });

    render(
      <LeitorEpub
        buffer={new Uint8Array([1, 2, 3, 4]).buffer}
        textos={chavesDaTela("pt", CHAVES_DO_LIVRO_PUBLICO)}
        urlDownload="/livro.epub"
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("A carregar o livro");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível renderizar o EPUB neste dispositivo.",
    );
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Descarregar EPUB" })).toHaveAttribute(
      "href",
      "/livro.epub",
    );
  });
});
