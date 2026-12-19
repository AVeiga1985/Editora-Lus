import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const updateEqMock = vi.fn().mockResolvedValue({ error: null });
const updateMock = vi.fn((dados?: unknown) => {
  void dados;
  return { eq: updateEqMock };
});
const notifMaybeSingleMock = vi.fn();
const pedidoMaybeSingleMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({
    from: (tabela: string) => {
      if (tabela === "notificacoes") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: () => notifMaybeSingleMock(),
            }),
          }),
          update: (dados: unknown) => updateMock(dados),
        };
      }
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: () => pedidoMaybeSingleMock(),
          }),
        }),
      };
    },
  }),
}));

import { enviar } from "./dispatcher";

describe("lib/n8n/dispatcher", () => {
  const envOriginal = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO = "https://n8n.exemplo/webhook";
    process.env.N8N_HEADER_AUTH = "segredo-teste";
    process.env.APP_URL = "https://app.editoralus.com/";
    notifMaybeSingleMock.mockResolvedValue({
      data: {
        id: "n-1",
        pedido_id: "p-1",
        evento: "N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO",
        estado: "pendente",
      },
      error: null,
    });
    pedidoMaybeSingleMock.mockResolvedValue({
      data: {
        pedido_id: "p-1",
        numero: 42,
        cliente_nome: "Ana Silva",
        cliente_email: "ana@exemplo.com",
        cliente_telefone: "+5511999999999",
      },
      error: null,
    });
  });

  afterEach(() => {
    process.env = { ...envOriginal };
    vi.unstubAllGlobals();
  });

  it("envia payload fixo com Header-Auth-Editora-Lus e marca enviada em 2xx", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("ignorado", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await enviar("n-1");

    expect(res).toEqual({ estado: "enviada", erro: null });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://n8n.exemplo/webhook");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({
      "Content-Type": "application/json",
      "Header-Auth-Editora-Lus": "segredo-teste",
    });
    expect(JSON.parse(String(init.body))).toEqual({
      fluxo: "N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO",
      pedido: { id: "p-1", numero: 42 },
      cliente: {
        nome: "Ana Silva",
        email: "ana@exemplo.com",
        telefone: "+5511999999999",
      },
      link: "https://app.editoralus.com/pedido/42",
    });
    expect(updateMock).toHaveBeenCalledWith(expect.objectContaining({ estado: "enviada", erro: null }));
  });

  it("marca falhou com webhook_5xx quando o n8n devolve 500", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("erro", { status: 502 })));

    const res = await enviar("n-1");

    expect(res).toEqual({ estado: "falhou", erro: "webhook_5xx" });
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({ estado: "falhou", erro: "webhook_5xx" }),
    );
  });

  it("marca falhou com webhook_timeout em AbortError/TimeoutError", async () => {
    const erroTimeout = new Error("timeout");
    erroTimeout.name = "TimeoutError";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(erroTimeout));

    const res = await enviar("n-1");

    expect(res).toEqual({ estado: "falhou", erro: "webhook_timeout" });
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({ estado: "falhou", erro: "webhook_timeout" }),
    );
  });

  it("marca falhou com webhook_nao_configurado sem variáveis n8n", async () => {
    delete process.env.N8N_HEADER_AUTH;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await enviar("n-1");

    expect(res).toEqual({ estado: "falhou", erro: "webhook_nao_configurado" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("normaliza telefone brasileiro de 11 dígitos (incl. DDD 11), formatado com + e null", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(new Response("ok", { status: 200 })));
    vi.stubGlobal("fetch", fetchMock);

    pedidoMaybeSingleMock.mockResolvedValueOnce({
      data: { pedido_id: "p-1", numero: 42, cliente_nome: "Ana", cliente_email: null, cliente_telefone: "(11) 98765-4321" },
      error: null,
    });
    await enviar("n-1");
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body)).cliente.telefone).toBe("+5511987654321");

    pedidoMaybeSingleMock.mockResolvedValueOnce({
      data: { pedido_id: "p-1", numero: 42, cliente_nome: "Ana", cliente_email: null, cliente_telefone: "+55 (11) 98765-4321" },
      error: null,
    });
    await enviar("n-1");
    expect(JSON.parse(String(fetchMock.mock.calls[1][1].body)).cliente.telefone).toBe("+5511987654321");

    pedidoMaybeSingleMock.mockResolvedValueOnce({
      data: { pedido_id: "p-1", numero: 42, cliente_nome: "Ana", cliente_email: null, cliente_telefone: null },
      error: null,
    });
    await enviar("n-1");
    expect(JSON.parse(String(fetchMock.mock.calls[2][1].body)).cliente.telefone).toBe("");
  });
});
