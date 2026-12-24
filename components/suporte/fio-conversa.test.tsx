// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockMarcarLida, mockEnviarMensagem } = vi.hoisted(() => ({
  mockMarcarLida: vi.fn(),
  mockEnviarMensagem: vi.fn(),
}));

vi.mock("@/app/(chrome)/suporte/acoes", () => ({
  marcarConversaLidaAction: mockMarcarLida,
  enviarMensagemAction: mockEnviarMensagem,
}));

import { CHAVES_DO_SUPORTE, chavesDoEcra } from "@/lib/i18n";
import FioConversa from "./fio-conversa";

const textos = chavesDoEcra("pt", CHAVES_DO_SUPORTE).textos;

const conversaBase = {
  conversa_id: "00000000-0000-0000-0000-000000000001",
  assunto: "Dúvida sobre pagamento",
  tipo: "duvida" as const,
  estado: "aberta" as const,
  cliente_user_id: "u1",
  cliente_nome: "Ana",
  pedido_id: null,
  pedido_numero: null,
  ultima_mensagem_de: "admin" as const,
  ultima_mensagem_em: "2026-12-24T10:00:00Z",
  encerrada_em: null,
  criado_em: "2026-12-24T09:00:00Z",
};

const mensagensBase = [
  {
    id: "m1",
    conversa_id: conversaBase.conversa_id,
    autor_de: "admin" as const,
    autor_id: "a1",
    autor_nome: "Equipa LUS",
    texto: "Olá, em que podemos ajudar?",
    criado_em: "2026-12-24T10:00:00Z",
  },
];

describe("FioConversa", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockMarcarLida.mockResolvedValue({ ok: true });
  });

  it("chama marcarConversaLidaAction no mount e ao mudar de conversa_id", async () => {
    const { rerender } = render(
      <FioConversa
        conversa={conversaBase}
        mensagensIniciais={mensagensBase}
        textos={textos}
        nomeUsuario="Ana"
      />,
    );

    await waitFor(() => {
      expect(mockMarcarLida).toHaveBeenCalledTimes(1);
      expect(mockMarcarLida).toHaveBeenCalledWith(conversaBase.conversa_id);
    });

    const outraConversa = {
      ...conversaBase,
      conversa_id: "00000000-0000-0000-0000-000000000002",
    };
    rerender(
      <FioConversa
        conversa={outraConversa}
        mensagensIniciais={[]}
        textos={textos}
        nomeUsuario="Ana"
      />,
    );

    await waitFor(() => {
      expect(mockMarcarLida).toHaveBeenCalledTimes(2);
      expect(mockMarcarLida).toHaveBeenLastCalledWith(outraConversa.conversa_id);
    });
  });

  it("preserva o rascunho em erro e acrescenta mensagem em sucesso", async () => {
    const user = userEvent.setup();
    mockEnviarMensagem.mockResolvedValueOnce({
      ok: false,
      codigo: "erro_desconhecido",
      chaveI18n: "suporte.erro_resposta",
    });

    render(
      <FioConversa
        conversa={conversaBase}
        mensagensIniciais={mensagensBase}
        textos={textos}
        nomeUsuario="Ana"
      />,
    );

    const textarea = screen.getByLabelText(textos["suporte.mensagem_resposta"]);
    await user.type(textarea, "Posso pagar só o blueprint?");
    await user.click(screen.getByRole("button", { name: textos["suporte.responder"] }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(textos["suporte.erro_resposta"]);
    });
    expect(textarea).toHaveValue("Posso pagar só o blueprint?");

    mockEnviarMensagem.mockResolvedValueOnce({
      ok: true,
      mensagemId: "m2",
      criadoEm: "2026-12-24T10:05:00Z",
    });
    await user.click(screen.getByRole("button", { name: textos["suporte.responder"] }));

    await waitFor(() => {
      expect(screen.getByText("Posso pagar só o blueprint?")).toBeInTheDocument();
    });
    expect(textarea).toHaveValue("");
  });
});
