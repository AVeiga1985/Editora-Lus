import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockComSessao, mockRevalidatePath } = vi.hoisted(() => ({
  mockComSessao: vi.fn(),
  mockRevalidatePath: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  comSessao: mockComSessao,
}));

vi.mock("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

import {
  criarConversaAction,
  enviarMensagemAction,
  marcarConversaLidaAction,
} from "./acoes";

describe("acoes de suporte", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("valida assunto, tipo e texto antes de chamar a sessão", async () => {
    const semAssunto = await criarConversaAction({
      assunto: "   ",
      tipo: "duvida",
      pedidoId: null,
      texto: "Olá",
    });
    expect(semAssunto).toEqual({
      ok: false,
      codigo: "assunto_obrigatorio",
      chaveI18n: "erros.assunto_obrigatorio",
    });

    const semTipo = await criarConversaAction({
      assunto: "Assunto",
      tipo: "invalido",
      pedidoId: null,
      texto: "Olá",
    });
    expect(semTipo).toEqual({
      ok: false,
      codigo: "campos_obrigatorios",
      chaveI18n: "erros.campos_obrigatorios",
    });

    const semTexto = await enviarMensagemAction({
      conversaId: "c1",
      texto: "  ",
    });
    expect(semTexto).toEqual({
      ok: false,
      codigo: "texto_obrigatorio",
      chaveI18n: "erros.texto_obrigatorio",
    });
    expect(mockComSessao).not.toHaveBeenCalled();
  });

  it("devolve acesso_negado quando comSessao retorna null", async () => {
    mockComSessao.mockResolvedValue(null);
    const resp = await criarConversaAction({
      assunto: "Dúvida",
      tipo: "duvida",
      pedidoId: null,
      texto: "Texto",
    });
    expect(resp).toEqual({
      ok: false,
      codigo: "acesso_negado",
      chaveI18n: "erros.acesso_negado",
    });
  });

  it("revalida /suporte ao marcar conversa como lida com sucesso", async () => {
    mockComSessao.mockImplementation(async (fn: (s: unknown) => Promise<unknown>) =>
      fn({
        rpc: vi.fn().mockResolvedValue({ data: { ok: true }, error: null }),
      }),
    );

    const resp = await marcarConversaLidaAction("c1");
    expect(resp).toEqual({ ok: true });
    expect(mockRevalidatePath).toHaveBeenCalledWith("/suporte");
  });
});
