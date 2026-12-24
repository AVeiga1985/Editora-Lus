// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ConversaDetalhe, MensagemSuporte } from "@/lib/dominio/suporte";
import { textos } from "@/lib/i18n";

const refreshMock = vi.fn();
const responderMock = vi.fn();
const encerrarMock = vi.fn();
const marcarLidaMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

vi.mock("@/app/admin/suporte/acoes", () => ({
  responderConversaAdminAction: (...args: unknown[]) => responderMock(...args),
  encerrarConversaAdminAction: (...args: unknown[]) => encerrarMock(...args),
  marcarConversaLidaAdminAction: (...args: unknown[]) => marcarLidaMock(...args),
}));

import FioConversaAdmin from "./fio-conversa-admin";

afterEach(() => {
  cleanup();
  refreshMock.mockReset();
  responderMock.mockReset();
  encerrarMock.mockReset();
  marcarLidaMock.mockReset();
});

const CONVERSA: ConversaDetalhe = {
  conversa_id: "11111111-1111-4111-8111-111111111111",
  cliente_user_id: "u-1",
  cliente_nome: "Maria Silva",
  assunto: "Dúvida",
  tipo: "duvida",
  pedido_id: null,
  pedido_numero: null,
  estado: "aberta",
  encerrada_em: null,
  ultima_mensagem_de: "cliente",
  ultima_mensagem_em: "2026-12-24T12:00:00Z",
  criado_em: "2026-12-24T11:00:00Z",
};

const MENSAGENS: MensagemSuporte[] = [
  {
    id: "m-1",
    conversa_id: "11111111-1111-4111-8111-111111111111",
    autor_de: "cliente",
    autor_id: "c-1",
    autor_nome: "Maria Silva",
    texto: "Olá",
    criado_em: "2026-12-24T11:00:00Z",
  },
];

describe("FioConversaAdmin", () => {
  it("marca conversa como lida no mount quando nova_para_admin é true", async () => {
    marcarLidaMock.mockResolvedValue({
      ok: true,
      conversa: { ...CONVERSA, nova_para_admin: false },
      mensagens: MENSAGENS,
    });

    render(
      <FioConversaAdmin
        conversaInicial={CONVERSA}
        mensagensIniciais={MENSAGENS}
        textos={textos("pt")}
        locale="pt"
      />,
    );

    await waitFor(() => {
      expect(marcarLidaMock).toHaveBeenCalledWith(CONVERSA.conversa_id);
      expect(refreshMock).toHaveBeenCalled();
    });
  });

  it("não trava botão de responder se responderConversaAdminAction lançar exceção", async () => {
    responderMock.mockRejectedValue(new Error("network"));

    render(
      <FioConversaAdmin
        conversaInicial={{ ...CONVERSA, ultima_mensagem_de: "admin" }}
        mensagensIniciais={MENSAGENS}
        textos={textos("pt")}
        locale="pt"
      />,
    );

    const textarea = screen.getByLabelText(textos("pt")["admin.suporte.responder_label"]);
    fireEvent.change(textarea, { target: { value: "Teste" } });
    fireEvent.click(screen.getByRole("button", { name: textos("pt")["admin.suporte.responder"] }));

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toBe(textos("pt")["admin.suporte.erro_resposta"]);
      expect(
        (screen.getByRole("button", { name: textos("pt")["admin.suporte.responder"] }) as HTMLButtonElement)
          .disabled,
      ).toBe(false);
    });
  });
});
