// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ConversaDetalhe, ConversaResumo } from "@/lib/dominio/suporte";
import { textos } from "@/lib/i18n";

const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

vi.mock("./fio-conversa-admin", () => ({
  default: ({ conversaInicial }: { conversaInicial: ConversaDetalhe }) => (
    <section aria-label="fio selecionado">{conversaInicial.assunto}</section>
  ),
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
  it("mostra o fio selecionado e um caminho de volta à lista", () => {
    const conversaSelecionada: ConversaDetalhe = {
      conversa_id: CONVERSAS[0].conversa_id,
      cliente_user_id: CONVERSAS[0].cliente_user_id,
      cliente_nome: CONVERSAS[0].cliente_nome,
      assunto: CONVERSAS[0].assunto,
      tipo: CONVERSAS[0].tipo,
      pedido_id: CONVERSAS[0].pedido_id,
      pedido_numero: CONVERSAS[0].pedido_numero,
      estado: CONVERSAS[0].estado,
      encerrada_em: CONVERSAS[0].encerrada_em,
      ultima_mensagem_de: CONVERSAS[0].ultima_mensagem_de,
      ultima_mensagem_em: CONVERSAS[0].ultima_mensagem_em,
      criado_em: CONVERSAS[0].criado_em,
    };

    render(
      <SuporteInbox
        conversas={CONVERSAS}
        okLeitura={true}
        conversaSelecionada={conversaSelecionada}
        mensagensSelecionadas={[]}
        textos={textos("pt")}
        locale="pt"
      />,
    );

    const fio = screen.getByRole("region", { name: "fio selecionado" });
    expect(fio).toBeInTheDocument();
    expect(fio.parentElement).toHaveClass("block");
    expect(fio.parentElement).not.toHaveClass("hidden");

    const lista = screen.getByRole("list");
    expect(lista).toHaveClass("hidden", "min-[1080px]:flex");
    expect(lista).not.toHaveClass("flex");

    const barraFiltros = screen.getByRole("group", {
      name: textos("pt")["admin.suporte.filtro.rotulo"],
    }).parentElement;
    expect(barraFiltros).toHaveClass("hidden", "min-[1080px]:flex");
    expect(barraFiltros).not.toHaveClass("flex");

    expect(lista.parentElement).toHaveClass(
      "grid",
      "grid-cols-1",
      "min-[1080px]:grid-cols-[minmax(320px,420px)_1fr]",
    );
    expect(lista.parentElement).not.toContainElement(barraFiltros);

    const voltarLink = screen.getByRole("link", { name: textos("pt")["admin.suporte.voltar"] });
    expect(voltarLink).toHaveAttribute("href", "/admin/suporte");
    expect(voltarLink).toHaveClass("min-[1080px]:hidden");
  });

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

    const lista = screen.getByRole("list");
    expect(lista).toHaveClass("flex");
    expect(lista).not.toHaveClass("hidden");

    expect(
      screen.queryByRole("link", { name: textos("pt")["admin.suporte.voltar"] }),
    ).not.toBeInTheDocument();

    const painelVazio = screen
      .getByText(textos("pt")["admin.suporte.selecione"])
      .closest("div")?.parentElement;
    expect(painelVazio).toHaveClass("hidden", "min-[1080px]:block");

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
