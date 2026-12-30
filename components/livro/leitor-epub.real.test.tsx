/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import ePub from "epubjs";
import JSZip from "jszip";
import { afterEach, describe, expect, it } from "vitest";

import { CHAVES_DO_LIVRO_PUBLICO, chavesDaTela } from "@/lib/i18n";

import LeitorEpub from "./leitor-epub";

async function criarEpubMinimoValido(): Promise<ArrayBuffer> {
  const zip = new JSZip();
  zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
  zip.file(
    "META-INF/container.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`,
  );
  zip.file(
    "OEBPS/content.opf",
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">urn:uuid:12345</dc:identifier>
    <dc:title>Livro Teste</dc:title>
    <dc:language>pt</dc:language>
    <meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>
  </metadata>
  <manifest>
    <item id="cap1" href="cap1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="cap1"/>
  </spine>
</package>`,
  );
  zip.file(
    "OEBPS/cap1.xhtml",
    `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
  <head><title>Cap 1</title></head>
  <body><p>Conteúdo</p></body>
</html>`,
  );
  return zip.generateAsync({ type: "arraybuffer" });
}

describe("LeitorEpub com epubjs real", () => {
  afterEach(() => cleanup());

  it("abre e faz parse de um EPUB válido com @xmldom/xmldom", async () => {
    const buffer = await criarEpubMinimoValido();
    const book = ePub(buffer as unknown as string);

    await book.opened;
    const metadata = await book.loaded.metadata;
    const spine = await book.loaded.spine;

    expect(metadata.title).toBe("Livro Teste");
    const spineItems = Array.isArray(spine)
      ? spine
      : ((spine as unknown as { items?: unknown[] }).items ?? []);
    expect(spineItems.length).toBeGreaterThan(0);

    book.destroy();
  });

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
