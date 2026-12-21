// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ResumoDoBlueprint } from "@/lib/blueprint/leitura";
import { CHAVES_DO_BLUEPRINT, chavesDaTela } from "@/lib/i18n";

import { EspacoDoBlueprint } from "./espaco-blueprint";

afterEach(cleanup);

vi.mock("./pdf-viewer", () => ({
  PdfBlueprintViewer: ({ urlInicial }: { urlInicial: string }) => (
    <div data-testid="pdf-viewer">{urlInicial}</div>
  ),
}));

const textosPt = chavesDaTela("pt", CHAVES_DO_BLUEPRINT);

function criarResumo(overrides: Partial<ResumoDoBlueprint> = {}): ResumoDoBlueprint {
  return {
    pedido_id: "11111111-1111-4111-8111-111111111111",
    estado: "aguardando_blueprint",
    blueprint_publicado_em: "2026-12-21T12:00:00Z",
    aprovado_em: null,
    revisoes_usadas: 0,
    revisoes_restantes: 2,
    revisao_aberta: false,
    arquivo: {
      id: "22222222-2222-4222-8222-222222222222",
      caminho_storage: "11111111-1111-4111-8111-111111111111/blueprint/v1.pdf",
      nome_original: "blueprint-v1.pdf",
      tamanho_bytes: 123456,
      criado_em: "2026-12-21T12:00:00Z",
    },
    ...overrides,
  };
}

describe("EspacoDoBlueprint", () => {
  it("exibe 'Restam 2 revisões.' e o visualizador quando há URL assinada", () => {
    render(
      <EspacoDoBlueprint
        resumo={criarResumo()}
        urlAssinada="https://storage.local/blueprint.pdf"
        textos={textosPt}
      />,
    );

    expect(screen.getByText("Restam 2 revisões.")).toBeInTheDocument();
    expect(screen.getByTestId("pdf-viewer")).toHaveTextContent(
      "https://storage.local/blueprint.pdf",
    );
  });

  it("exibe 'Resta 1 revisão.' quando há 1 revisão restante", () => {
    render(
      <EspacoDoBlueprint
        resumo={criarResumo({ revisoes_usadas: 1, revisoes_restantes: 1 })}
        urlAssinada="https://storage.local/blueprint.pdf"
        textos={textosPt}
      />,
    );

    expect(screen.getByText("Resta 1 revisão.")).toBeInTheDocument();
  });

  it("exibe 'As 2 revisões foram usadas.' quando não há revisões restantes", () => {
    render(
      <EspacoDoBlueprint
        resumo={criarResumo({ revisoes_usadas: 2, revisoes_restantes: 0 })}
        urlAssinada="https://storage.local/blueprint.pdf"
        textos={textosPt}
      />,
    );

    expect(screen.getByText("As 2 revisões foram usadas.")).toBeInTheDocument();
  });

  it("oculta o contador de revisões quando o blueprint já foi aprovado", () => {
    render(
      <EspacoDoBlueprint
        resumo={criarResumo({
          estado: "aprovado",
          aprovado_em: "2026-12-22T12:00:00Z",
        })}
        urlAssinada="https://storage.local/blueprint.pdf"
        textos={textosPt}
      />,
    );

    expect(screen.getByText("Aprovado")).toBeInTheDocument();
    expect(screen.queryByText(/revis/i)).not.toBeInTheDocument();
  });
});
