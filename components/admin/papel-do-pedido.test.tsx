// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const confirmarPagamentoMock = vi.fn();
const reenviarAvisoMock = vi.fn();
const abrirComprovanteMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("@/actions/admin", () => ({
  confirmarPagamento: (...args: unknown[]) => confirmarPagamentoMock(...args),
  reenviarAviso: (...args: unknown[]) => reenviarAvisoMock(...args),
  abrirComprovante: (...args: unknown[]) => abrirComprovanteMock(...args),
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
});
