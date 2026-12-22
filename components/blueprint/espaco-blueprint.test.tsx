// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ResumoDoBlueprint } from "@/lib/blueprint/leitura";
import { CHAVES_DO_BLUEPRINT, chavesDaTela } from "@/lib/i18n";

import { EspacoDoBlueprint } from "./espaco-blueprint";

const mockRefresh = vi.fn();
const mockEnviarRevisao = vi.fn();
const mockAprovar = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

vi.mock("@/actions/blueprint", () => ({
  enviarRevisaoBlueprint: (...args: unknown[]) => mockEnviarRevisao(...args),
  aprovarBlueprint: (...args: unknown[]) => mockAprovar(...args),
}));

beforeEach(() => {
  mockRefresh.mockReset();
  mockEnviarRevisao.mockReset();
  mockAprovar.mockReset();

  // jsdom doesn't implement dialog.showModal / close
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.setAttribute("open", "");
    };
  }
  if (!HTMLDialogElement.prototype.close) {
    HTMLDialogElement.prototype.close = function close() {
      this.removeAttribute("open");
    };
  }
});

afterEach(cleanup);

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
    arquivo: null,
    versao_atual: {
      id: "33333333-3333-4333-8333-333333333333",
      versao: 1,
      conteudo_md: "# Capítulo 1\n\nEste é o primeiro parágrafo do blueprint.",
      publicado_em: "2026-12-21T12:00:00Z",
    },
    revisoes: [],
    ...overrides,
  };
}

describe("EspacoDoBlueprint", () => {
  it("exibe 'Restam 2 revisões.' e o conteúdo Markdown", () => {
    render(<EspacoDoBlueprint resumo={criarResumo()} textos={textosPt} />);

    expect(screen.getByText("Restam 2 revisões.")).toBeInTheDocument();
    expect(screen.getByText("Capítulo 1")).toBeInTheDocument();
    expect(screen.getByText("Este é o primeiro parágrafo do blueprint.")).toBeInTheDocument();
  });

  it("exibe 'Resta 1 revisão.' quando há 1 revisão restante", () => {
    render(
      <EspacoDoBlueprint
        resumo={criarResumo({ revisoes_usadas: 1, revisoes_restantes: 1 })}
        textos={textosPt}
      />,
    );

    expect(screen.getByText("Resta 1 revisão.")).toBeInTheDocument();
  });

  it("exibe 'As 2 revisões foram usadas.' e desabilita edição mantendo aprovar (INV-10)", () => {
    render(
      <EspacoDoBlueprint
        resumo={criarResumo({ revisoes_usadas: 2, revisoes_restantes: 0 })}
        textos={textosPt}
      />,
    );

    expect(screen.getByText("As 2 revisões foram usadas.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Marcar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Comentário geral" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aprovar blueprint" })).toBeEnabled();
  });

  it("bloqueia aprovação e edição quando há revisão aberta (em_revisao)", () => {
    render(
      <EspacoDoBlueprint
        resumo={criarResumo({
          estado: "em_revisao",
          revisao_aberta: true,
          revisoes_usadas: 1,
          revisoes_restantes: 1,
        })}
        textos={textosPt}
      />,
    );

    expect(screen.getByText("Em revisão")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aprovar blueprint" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Marcar" })).not.toBeInTheDocument();
  });

  it("exibe o estado 'Aprovado' e a promessa de 48h", () => {
    render(
      <EspacoDoBlueprint
        resumo={criarResumo({
          estado: "aprovado",
          aprovado_em: "2026-12-22T12:00:00Z",
        })}
        textos={textosPt}
      />,
    );

    expect(screen.getByText("Aprovado")).toBeInTheDocument();
    expect(screen.getByText("Blueprint aprovado")).toBeInTheDocument();
    expect(
      screen.getByText("Seu livro completo será entregue em até 48 horas."),
    ).toBeInTheDocument();
  });

  it("abre diálogo nativo de aprovação ao clicar em 'Aprovar blueprint' e confirma", async () => {
    mockAprovar.mockResolvedValue({ ok: true, data: {} });
    render(<EspacoDoBlueprint resumo={criarResumo()} textos={textosPt} />);

    fireEvent.click(screen.getByRole("button", { name: "Aprovar blueprint" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Aprovar blueprint?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar aprovação" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Confirmar aprovação" }));
    expect(mockAprovar).toHaveBeenCalledWith("11111111-1111-4111-8111-111111111111");
  });

  it("preserva comentário geral quando envio retorna erro da RPC", async () => {
    mockEnviarRevisao.mockResolvedValue({
      ok: false,
      codigo: "revisao_ja_aberta",
      chave: "erros.revisao_ja_aberta",
    });
    render(<EspacoDoBlueprint resumo={criarResumo()} textos={textosPt} />);

    fireEvent.click(screen.getByRole("button", { name: "Comentário geral" }));
    const campo = screen.getByPlaceholderText("Escreva um comentário geral sobre o blueprint…");
    fireEvent.change(campo, { target: { value: "Ajustar tom do capítulo 2." } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar revisão" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Já existe uma revisão aberta aguardando resposta da equipe.",
    );
    expect(campo).toHaveValue("Ajustar tom do capítulo 2.");
  });
});
