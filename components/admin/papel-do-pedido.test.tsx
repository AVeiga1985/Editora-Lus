// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const confirmarPagamentoMock = vi.fn();
const reenviarAvisoMock = vi.fn();
const abrirComprovanteMock = vi.fn();
const entregarServicoMock = vi.fn();
const abrirArquivoEntregaMock = vi.fn();
const publicarBlueprintMarkdownMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("@/actions/admin", () => ({
  confirmarPagamento: (...args: unknown[]) => confirmarPagamentoMock(...args),
  reenviarAviso: (...args: unknown[]) => reenviarAvisoMock(...args),
  abrirComprovante: (...args: unknown[]) => abrirComprovanteMock(...args),
  entregarServico: (...args: unknown[]) => entregarServicoMock(...args),
  abrirArquivoEntrega: (...args: unknown[]) => abrirArquivoEntregaMock(...args),
}));

vi.mock("@/actions/blueprint", () => ({
  publicarBlueprintMarkdown: (...args: unknown[]) => publicarBlueprintMarkdownMock(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

import { textos } from "@/lib/i18n";

import { PapelDoPedido } from "./papel-do-pedido";

afterEach(cleanup);

describe("PapelDoPedido", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.open = false;
    });
  });

  const basePedido = {
    pedido_id: "p-1",
    numero: 42,
    estado: "em_analise",
    situacao: "pagamento_realizado",
    cliente_nome: "Ana",
    cliente_email: "ana@lus.pt",
    cliente_telefone: "+5511999999999",
    valor_total_centavos: 10000,
    comprovante_caminho: "u/p/comp.pdf",
    comprovante_nome: null,
    comprovante_enviado_em: null,
    pagamento_confirmado_em: null,
    inclui_criacao: false,
    notificacao_id: "n-1",
    notificacao_estado: "falhou",
    notificacao_enviada_em: null,
    notificacao_erro: "webhook_5xx",
    notificacao_atualizada_em: null,
    itens: [{ id: "i-1", nome_chave: "servico.diagramacao", estado: "pendente", prazo_horas: 24, entregue_em: null }],
    respostas: [],
    eventos: [],
  };

  it("traduz item.nome_chave e confirma pagamento exibindo aviso de falha quando envio falha", async () => {
    confirmarPagamentoMock.mockResolvedValue({
      ok: true,
      codigo: "pagamento_confirmado",
      chave: "admin.confirmacao.sucesso",
      aviso: "falhou",
    });

    const t = textos("pt") as Record<string, string>;
    render(
      <PapelDoPedido
        pedido={basePedido as never}
        itens={basePedido.itens as never}
        respostas={[] as never}
        textos={t}
        valorFormatado="R$ 100,00"
        notificacaoHora={null}
        comprovanteInfo={null}
        podeReenviar
        estadoAviso="falhou"
      />,
    );

    expect(screen.getByText(t["servico.diagramacao"] ?? "servico.diagramacao")).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: "Confirmar pagamento" })[0]!);
    fireEvent.click(screen.getAllByRole("button", { name: "Confirmar pagamento" })[1]!);

    await waitFor(() => {
      expect(confirmarPagamentoMock).toHaveBeenCalledWith("p-1");
      expect(screen.getByRole("alert").textContent).toContain(t["admin.confirmacao.sucesso_falha_aviso"]);
    });
  });

  it("exibe sem prazo declarado quando prazo_horas é null e marca serviço como entregue", async () => {
    entregarServicoMock.mockResolvedValue({
      ok: true,
      codigo: "item_entregue",
      chave: "admin.servicos.entregue_ok",
    });

    const t = textos("pt") as Record<string, string>;
    const pedidoAprovado = {
      ...basePedido,
      estado: "aprovado",
      situacao: "criacao_livro_pendente",
      livro_publicado_em: null,
      aprovado_em: "2026-12-10T10:00:00.000Z",
    };
    const itens = [
      { id: "i-sem-prazo", nome_chave: "servico.diagramacao", valor_centavos: 1000, prazo_horas: null, entregue_em: null, ordem: 1 },
    ];

    render(
      <PapelDoPedido
        pedido={pedidoAprovado as never}
        itens={itens as never}
        respostas={[] as never}
        textos={t}
        valorFormatado="R$ 100,00"
        notificacaoHora={null}
        comprovanteInfo={null}
        podeReenviar={false}
        estadoAviso={null}
      />,
    );

    expect(screen.getByText(t["admin.servicos.sem_prazo"]!)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: t["admin.servicos.marcar_entregue"] }));

    await waitFor(() => {
      expect(entregarServicoMock).toHaveBeenCalledWith("i-sem-prazo", "p-1");
      expect(refreshMock).toHaveBeenCalled();
    });
  });

  it("exibe selo de atraso apenas no item atrasado e não nos demais itens pendentes", () => {
    const t = textos("pt") as Record<string, string>;
    const pedidoAtrasado = {
      ...basePedido,
      estado: "aprovado",
      situacao: "servico_atrasado",
      aprovado_em: "2026-12-10T10:00:00.000Z",
      servico_atraso_item_id: "i-atrasado",
      servico_atraso_ha: "3d",
    };
    const itens = [
      { id: "i-atrasado", nome_chave: "servico.diagramacao", valor_centavos: 1000, prazo_horas: 24, entregue_em: null, ordem: 1 },
      { id: "i-no-prazo", nome_chave: "servico.capa", valor_centavos: 1000, prazo_horas: 48, entregue_em: null, ordem: 2 },
    ];

    render(
      <PapelDoPedido
        pedido={pedidoAtrasado as never}
        itens={itens as never}
        respostas={[] as never}
        textos={t}
        valorFormatado="R$ 100,00"
        notificacaoHora={null}
        comprovanteInfo={null}
        podeReenviar={false}
        estadoAviso={null}
      />,
    );

    const selos = screen.getAllByText(/Atrasado há 3d/);
    expect(selos).toHaveLength(1);
  });
});
