// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ConversaResumo } from "@/lib/dominio/suporte";
import { textos } from "@/lib/i18n";

const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

import SuporteInbox from "./suporte-inbox";

afterEach(() => {
  cleanup();
  refreshMock.mockReset();
});

const CONVERSAS: ConversaResumo[] = [
  {
    conversa_id: "11111111-1111-4111-8111-111111111111",
    cliente_user_id: "u-1",
    cliente_nome: "Maria Silva",
    assunto: "Dúvida sobre prazo",
    tipo: "duvida",
    pedido_id: null,
    pedido_numero: 12,
    estado: "aberta",
    encerrada_em: null,
    ultima_mensagem_de: "cliente",
    ultima_mensagem_em: "2026-12-24T12:00:00Z",
    ultima_mensagem_texto: "Quando chega?",
    nova_para_cliente: false,
    nova_para_admin: true,
    criado_em: "2026-12-24T11:00:00Z",
  },
  {
    conversa_id: "22222222-2222-4222-8222-222222222222",
    cliente_user_id: "u-2",
    cliente_nome: "João Costa",
    assunto: "Pedido encerrado",
    tipo: "ajuda",
    pedido_id: null,
    pedido_numero: null,
    estado: "encerrada",
    encerrada_em: "2026-12-23T15:00:00Z",
    ultima_mensagem_de: "admin",
    ultima_mensagem_em: "2026-12-23T15:00:00Z",
    ultima_mensagem_texto: "Resolvido.",
    nova_para_cliente: false,
    nova_para_admin: false,
    criado_em: "2026-12-23T10:00:00Z",
  },
];

describe("SuporteInbox", () => {
  it("filtra conversas por estado e exibe estado vazio do filtro", () => {
    render(
      <SuporteInbox
        conversas={[CONVERSAS[0]]}
        okLeitura={true}
        conversaSelecionada={null}
        mensagensSelecionadas={[]}
        textos={textos("pt")}
        locale="pt"
      />,
    );

    expect(screen.getAllByText("Dúvida sobre prazo").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: textos("pt")["admin.suporte.filtro.encerradas"] }));
    expect(screen.getByText(textos("pt")["admin.suporte.vazio_filtro"])).toBeDefined();
  });

  it("chama router.refresh() ao clicar em tentar novamente quando okLeitura é false", () => {
    render(
      <SuporteInbox
        conversas={[]}
        okLeitura={false}
        conversaSelecionada={null}
        mensagensSelecionadas={[]}
        textos={textos("pt")}
        locale="pt"
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: textos("pt")["admin.suporte.tentar_novamente"] }),
    );
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });
});
