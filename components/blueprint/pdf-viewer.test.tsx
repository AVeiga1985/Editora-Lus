// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CHAVES_DO_BLUEPRINT, chavesDaTela } from "@/lib/i18n";

import { PdfBlueprintViewer } from "./pdf-viewer";

afterEach(cleanup);

const getDocumentMock = vi.fn();

vi.mock("pdfjs-dist", () => ({
  GlobalWorkerOptions: { workerSrc: "" },
  getDocument: (...args: unknown[]) => getDocumentMock(...args),
}));

vi.mock("@/actions/blueprint", () => ({
  gerarUrlBlueprintAssinada: vi.fn(),
}));

const textosPt = chavesDaTela("pt", CHAVES_DO_BLUEPRINT);

function criarDocFalso(numPages = 3) {
  return {
    numPages,
    getPage: vi.fn().mockResolvedValue({
      getViewport: () => ({ width: 600, height: 800 }),
      render: () => ({ promise: Promise.resolve(), cancel: vi.fn() }),
    }),
    destroy: vi.fn().mockResolvedValue(undefined),
  };
}

describe("PdfBlueprintViewer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({}) as never;
  });

  it("carrega o PDF e permite navegar entre páginas", async () => {
    getDocumentMock.mockReturnValue({
      onProgress: null,
      promise: Promise.resolve(criarDocFalso(3)),
    });

    render(
      <PdfBlueprintViewer
        pedidoId="11111111-1111-4111-8111-111111111111"
        urlInicial="https://storage.local/blueprint-v1.pdf"
        textos={textosPt}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole("button", { name: "Próxima página" }));
    expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();
  });

  it("renova a URL assinada em falha inicial (1 retry silencioso) e preserva a página", async () => {
    const renovarUrl = vi
      .fn()
      .mockResolvedValue({ ok: true, url: "https://storage.local/blueprint-renovada.pdf" });

    getDocumentMock
      .mockReturnValueOnce({
        onProgress: null,
        promise: Promise.reject(new Error("403 expired")),
      })
      .mockReturnValueOnce({
        onProgress: null,
        promise: Promise.resolve(criarDocFalso(4)),
      });

    render(
      <PdfBlueprintViewer
        pedidoId="11111111-1111-4111-8111-111111111111"
        urlInicial="https://storage.local/blueprint-expirada.pdf"
        textos={textosPt}
        renovarUrl={renovarUrl}
      />,
    );

    await waitFor(() => {
      expect(renovarUrl).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
    });
  });

  it("exibe card role='alert' com botão Tentar novamente em falha persistente", async () => {
    const renovarUrl = vi
      .fn()
      .mockResolvedValue({ ok: false, codigo: "erro_storage" });

    getDocumentMock.mockReturnValue({
      onProgress: null,
      promise: Promise.reject(new Error("network failure")),
    });

    render(
      <PdfBlueprintViewer
        pedidoId="11111111-1111-4111-8111-111111111111"
        urlInicial="https://storage.local/blueprint-falha.pdf"
        textos={textosPt}
        renovarUrl={renovarUrl}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: "Tentar novamente" }),
    ).toBeInTheDocument();
  });
});
