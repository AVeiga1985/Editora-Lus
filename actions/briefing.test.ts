import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const revalidatePathMock = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: vi.fn(async () => ({
    rpc: rpcMock,
  })),
}));

import { gravarRespostaDoBriefing } from "@/actions/briefing";

const PEDIDO_ID = "11111111-1111-4111-8111-111111111111";

describe("gravarRespostaDoBriefing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejeita resposta vazia ou só espaços sem chamar o servidor", async () => {
    const res = await gravarRespostaDoBriefing({
      pedidoId: PEDIDO_ID,
      perguntaNumero: 1,
      texto: "   \n\t  ",
    });

    expect(res).toEqual({
      ok: false,
      codigo: "resposta_vazia",
      chave_i18n: "briefing.erro.obrigatoria",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("rejeita resposta acima de 1000 caracteres após normalizar CRLF", async () => {
    const res = await gravarRespostaDoBriefing({
      pedidoId: PEDIDO_ID,
      perguntaNumero: 1,
      texto: "a".repeat(1001),
    });

    expect(res).toEqual({
      ok: false,
      codigo: "limite_excedido",
      chave_i18n: "briefing.erro.limite",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("aceita exatamente 1000 caracteres quando \\r\\n é normalizado para \\n", async () => {
    const textoCrlf = "a".repeat(998) + "\r\nb";
    rpcMock.mockResolvedValueOnce({
      data: {
        ok: true,
        pergunta_numero: 1,
        texto: "a".repeat(998) + "\nb",
        estado: "respondendo",
      },
      error: null,
    });

    const res = await gravarRespostaDoBriefing({
      pedidoId: PEDIDO_ID,
      perguntaNumero: 1,
      texto: textoCrlf,
    });

    expect(res).toEqual({
      ok: true,
      pergunta_numero: 1,
      texto: "a".repeat(998) + "\nb",
      estado: "respondendo",
    });
    expect(rpcMock).toHaveBeenCalledWith("briefing_resposta_gravar", {
      p_pedido_id: PEDIDO_ID,
      p_pergunta_numero: 1,
      p_texto: "a".repeat(998) + "\nb",
    });
    expect(revalidatePathMock).toHaveBeenCalledWith(`/pedido/${PEDIDO_ID}`);
  });

  it("rejeita briefing já enviado (estado aguardando_blueprint)", async () => {
    rpcMock.mockResolvedValueOnce({
      data: {
        ok: false,
        codigo: "ja_enviado",
        chave_i18n: "briefing.erro.jaEnviado",
      },
      error: null,
    });

    const res = await gravarRespostaDoBriefing({
      pedidoId: PEDIDO_ID,
      perguntaNumero: 2,
      texto: "Romance",
    });

    expect(res).toEqual({
      ok: false,
      codigo: "ja_enviado",
      chave_i18n: "briefing.erro.jaEnviado",
    });
  });

  it("rejeita pergunta fora da faixa 1..22", async () => {
    const res = await gravarRespostaDoBriefing({
      pedidoId: PEDIDO_ID,
      perguntaNumero: 23,
      texto: "Qualquer coisa",
    });

    expect(res).toEqual({
      ok: false,
      codigo: "pergunta_invalida",
      chave_i18n: "briefing.erro.perguntaInvalida",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("mapeia erro de rede ou exceção para codigo 'rede'", async () => {
    rpcMock.mockResolvedValueOnce({
      data: null,
      error: { message: "fetch failed" },
    });

    const res = await gravarRespostaDoBriefing({
      pedidoId: PEDIDO_ID,
      perguntaNumero: 1,
      texto: "Português-BR",
    });

    expect(res).toEqual({
      ok: false,
      codigo: "rede",
      chave_i18n: "briefing.erro.rede",
    });
  });
});
