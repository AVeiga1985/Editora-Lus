// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockPush, mockRefresh, mockCriarConversa } = vi.hoisted(() => ({
  mockPush: vi.fn(),
  mockRefresh: vi.fn(),
  mockCriarConversa: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

vi.mock("@/app/(chrome)/suporte/acoes", () => ({
  criarConversaAction: mockCriarConversa,
}));

import { CHAVES_DO_SUPORTE, chavesDoEcra } from "@/lib/i18n";
import SuporteCliente from "./suporte-cliente";

const textos = chavesDoEcra("pt", CHAVES_DO_SUPORTE).textos;

describe("SuporteCliente", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("mostra estado vazio e botão Nova conversa", () => {
    render(
      <SuporteCliente conversas={[]} pedidos={[]} textos={textos} erroLeitura={false} />,
    );
    expect(screen.getByText(textos["suporte.vazio"])).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: textos["suporte.nova"] }).length).toBeGreaterThan(0);
  });

  it("valida campos ao submeter vazio e desabilita select quando sem pedidos", async () => {
    const user = userEvent.setup();
    render(
      <SuporteCliente conversas={[]} pedidos={[]} textos={textos} erroLeitura={false} />,
    );

    await user.click(screen.getAllByRole("button", { name: textos["suporte.nova"] })[0]);
    const select = screen.getByLabelText(textos["suporte.pedido_referencia"]);
    expect(select).toBeDisabled();

    await user.click(screen.getByRole("button", { name: textos["suporte.enviar"] }));
    expect(screen.getByText(textos["suporte.assunto_erro"])).toBeInTheDocument();
    expect(screen.getByText(textos["suporte.tipo_erro"])).toBeInTheDocument();
    expect(screen.getByText(textos["suporte.mensagem_erro"])).toBeInTheDocument();
    expect(mockCriarConversa).not.toHaveBeenCalled();
  });

  it("renderiza selo resposta nova, etiqueta reclamação e número do pedido", () => {
    render(
      <SuporteCliente
        conversas={[
          {
            conversa_id: "c1",
            assunto: "Pedido atrasado",
            tipo: "reclamacao",
            estado: "aberta",
            cliente_user_id: "u1",
            cliente_nome: "Ana",
            pedido_id: "p1",
            pedido_numero: 12,
            ultima_mensagem_texto: "Ainda não chegou",
            ultima_mensagem_em: "2026-12-24T10:00:00Z",
            ultima_mensagem_de: "admin",
            nova_para_cliente: true,
            nova_para_admin: false,
            encerrada_em: null,
            criado_em: "2026-12-24T09:00:00Z",
          },
        ]}
        pedidos={[{ id: "p1", numero: 12 }]}
        textos={textos}
        erroLeitura={false}
      />,
    );

    expect(screen.getByText(textos["suporte.selo_nova"])).toBeInTheDocument();
    expect(screen.getByText(textos["suporte.tipo_reclamacao"])).toBeInTheDocument();
    expect(screen.getByText("pedido 12")).toBeInTheDocument();
  });
});
