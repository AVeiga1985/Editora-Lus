import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockCriarCliente, mockAdminRpc, mockRevalidate } = vi.hoisted(() => ({
  mockCriarCliente: vi.fn(),
  mockAdminRpc: vi.fn(),
  mockRevalidate: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ criarClienteServidor: mockCriarCliente }));
vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({ rpc: mockAdminRpc }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mockRevalidate }));

import { avisarPagamento, cancelarPedido, criarPedido, simularComposicao } from "@/actions/compor";
import { montarOGravarPix } from "@/lib/pedido/pix";
import type { FichaDoPedido } from "@/lib/dominio/pedido";

const UUID_PEDIDO = "10000000-0000-4000-8000-000000000001";
const UUID_SERVICO = "20000000-0000-4000-8000-000000000001";

const FICHA_BASE: FichaDoPedido = {
  id: UUID_PEDIDO,
  numero: 1,
  estado: "pendente",
  inclui_criacao: true,
  valor_base_centavos: 14790,
  valor_total_centavos: 14790,
  pix_codigo: null,
  criado_em: "2026-12-13T12:00:00Z",
  pagamento_solicitado_em: null,
  pagamento_confirmado_em: null,
  cancelado_em: null,
  itens: [],
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("actions/compor", () => {
  it("devolve a hora do servidor junto do total recalculado", async () => {
    const instante = "2026-12-27T12:35:00.000Z";
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(instante));
    try {
      const rpc = vi.fn().mockResolvedValue({
        data: { ok: true, codigo: "composicao", servicos: [], base_centavos: 15390, total_centavos: 15390 },
        error: null,
      });
      mockCriarCliente.mockResolvedValue({ rpc });
      await expect(simularComposicao(true, [])).resolves.toMatchObject({
        ok: true,
        simulacao: { total_centavos: 15390, calculado_em: instante },
      });
      expect(rpc).toHaveBeenCalledWith("pedido_simular", { p_inclui_criacao: true, p_servicos: [] });
    } finally {
      vi.useRealTimers();
    }
  });

  it("criarPedido devolve servico_indisponivel com nome e total recalculado", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: {
        ok: false,
        codigo: "servico_indisponivel",
        chave_i18n: "compor.erro.disponivel",
        servico_id: UUID_SERVICO,
        nome_chave: "revisao",
        total_centavos: 14790,
      },
      error: null,
    });
    mockCriarCliente.mockResolvedValue({ rpc });

    const res = await criarPedido(true, [UUID_SERVICO], 20000);
    expect(res).toEqual({
      ok: false,
      codigo: "servico_indisponivel",
      chave: "compor.erro.disponivel",
      servicoId: UUID_SERVICO,
      nome: "revisao",
      total: 14790,
      pedido: null,
    });
  });

  it("criarPedido grava Pix e revalida rotas ao criar com sucesso", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: { ok: true, codigo: "criado", chave_i18n: "pedido.criado", pedido: FICHA_BASE, divergente: false },
      error: null,
    });
    mockCriarCliente.mockResolvedValue({ rpc });
    mockAdminRpc
      .mockResolvedValueOnce({ data: { pix_chave: "11999990000", pix_nome: "Editora Lus" }, error: null })
      .mockResolvedValueOnce({ data: "ok", error: null });

    const res = await criarPedido(true, [], 14790);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.ficha.pix_codigo).toMatch(/^000201/);
      const { gerarQrDados } = await import("@/lib/pix/qr");
      expect(res.qrDados).toEqual(await gerarQrDados(res.ficha.pix_codigo!));
    }
    expect(mockRevalidate).toHaveBeenCalledWith("/entrar");
    expect(mockRevalidate).toHaveBeenCalledWith(`/pedido/${UUID_PEDIDO}`);
  });

  it("criarPedido devolve ok: true com qrDados: null se gerarQrDados falhar", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: { ok: true, codigo: "criado", chave_i18n: "pedido.criado", pedido: FICHA_BASE, divergente: false },
      error: null,
    });
    mockCriarCliente.mockResolvedValue({ rpc });
    mockAdminRpc
      .mockResolvedValueOnce({ data: { pix_chave: "11999990000", pix_nome: "Editora Lus" }, error: null })
      .mockResolvedValueOnce({ data: "ok", error: null });

    const qrModulo = await import("@/lib/pix/qr");
    const spy = vi.spyOn(qrModulo, "gerarQrDados").mockRejectedValueOnce(new Error("falha qr"));
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const res = await criarPedido(true, [], 14790);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.ficha.pix_codigo).toMatch(/^000201/);
        expect(res.qrDados).toBeNull();
      }
      expect(errSpy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
      errSpy.mockRestore();
    }
  });

  it("cancelarPedido recusa UUID inválido e pedido já pago", async () => {
    const invalido = await cancelarPedido("nao-e-uuid");
    expect(invalido).toEqual({ ok: false, codigo: "pedido_ausente", chave: "pedido.semPermissao" });

    const rpc = vi.fn().mockResolvedValue({
      data: {
        ok: false,
        codigo: "pedido_pagamento_confirmado",
        chave_i18n: "pedido.cancelar.recusado",
        pedido: { ...FICHA_BASE, pagamento_confirmado_em: "2026-12-13T12:05:00Z" },
      },
      error: null,
    });
    mockCriarCliente.mockResolvedValue({ rpc });
    const pago = await cancelarPedido(UUID_PEDIDO);
    expect(pago.ok).toBe(false);
    expect(pago.codigo).toBe("pedido_pagamento_confirmado");
  });

  it("avisarPagamento normaliza pedido_aviso_repetido para ok: true", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: {
        ok: false,
        codigo: "pedido_aviso_repetido",
        chave_i18n: "pedido.aviso.jaRegistado",
        pedido: { ...FICHA_BASE, estado: "em_analise" },
      },
      error: null,
    });
    mockCriarCliente.mockResolvedValue({ rpc });

    const res = await avisarPagamento(UUID_PEDIDO);
    expect(res.ok).toBe(true);
    expect(res.codigo).toBe("pedido_aviso_repetido");
  });
});

describe("montarOGravarPix", () => {
  it("devolve a ficha original se pedido_pix_gravar falhar com erro", async () => {
    mockAdminRpc
      .mockResolvedValueOnce({ data: { pix_chave: "11999990000", pix_nome: "Editora Lus" }, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: "db error" } });

    const res = await montarOGravarPix(FICHA_BASE);
    expect(res.pix_codigo).toBeNull();
  });
});
