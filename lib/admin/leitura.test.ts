import { describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const fromMock = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({
    rpc: (...args: unknown[]) => rpcMock(...args),
    from: (...args: unknown[]) => fromMock(...args),
  }),
}));

import {
  formatarHoras,
  lerRelatorioMensal,
  notificacaoPendenteHaMaisDe10Min,
  registarAvisosDeAtrasoDoPapel,
} from "./leitura";

describe("formatarHoras", () => {
  it("formata strings numéricas simples", () => {
    expect(formatarHoras("5")).toBe("5h");
    expect(formatarHoras("26")).toBe("1d 2h");
    expect(formatarHoras(null)).toBe("");
  });

  it("formata strings de interval do Postgres", () => {
    expect(formatarHoras("03:15:00")).toBe("3h");
    expect(formatarHoras("1 day 02:30:00")).toBe("1d 2h");
    expect(formatarHoras("2 days 00:00:00")).toBe("2d 0h");
  });
});

describe("notificacaoPendenteHaMaisDe10Min", () => {
  it("retorna true apenas quando pendente há mais de 10 minutos", () => {
    const agora = Date.now();
    const ha11Min = new Date(agora - 11 * 60_000).toISOString();
    const ha5Min = new Date(agora - 5 * 60_000).toISOString();

    expect(notificacaoPendenteHaMaisDe10Min(ha11Min)).toBe(true);
    expect(notificacaoPendenteHaMaisDe10Min(ha5Min)).toBe(false);
    expect(notificacaoPendenteHaMaisDe10Min(null)).toBe(false);
  });
});

describe("registarAvisosDeAtrasoDoPapel", () => {
  it("chama aviso_atraso_registar apenas para tipos em atraso", async () => {
    rpcMock.mockResolvedValue({ data: null, error: null });

    await registarAvisosDeAtrasoDoPapel({
      pedido_id: "p-1",
      blueprint_atraso_ha: "2h",
      livro_atraso_ha: null,
      servico_atraso_ha: "1h",
    });

    expect(rpcMock).toHaveBeenCalledTimes(2);
    expect(rpcMock).toHaveBeenCalledWith("aviso_atraso_registar", {
      p_pedido_id: "p-1",
      p_tipo: "blueprint",
    });
    expect(rpcMock).toHaveBeenCalledWith("aviso_atraso_registar", {
      p_pedido_id: "p-1",
      p_tipo: "servico",
    });
  });
});

describe("lerRelatorioMensal", () => {
  it("devolve ok:false quando alguma consulta falha", async () => {
    fromMock.mockImplementation(() => ({
      select: () => ({
        order: () => Promise.resolve({ data: null, error: { message: "boom" } }),
        or: () => ({
          order: () => Promise.resolve({ data: [], error: null }),
        }),
        eq: () => Promise.resolve({ data: [], error: null }),
      }),
    }));

    const res = await lerRelatorioMensal("2026-13");
    expect(res.ok).toBe(false);
    expect(res.mes).toMatch(/^\d{4}-\d{2}$/);
  });
});

describe("leituras de suporte do admin", () => {
  it("lerSuporteContagens devolve undefined quando a vista falha", async () => {
    const { lerSuporteContagens } = await import("./leitura");
    fromMock.mockImplementation(() => ({
      select: () => ({
        maybeSingle: () => Promise.resolve({ data: null, error: { message: "falhou" } }),
      }),
    }));

    expect(await lerSuporteContagens()).toBeUndefined();
  });

  it("lerConversasAdmin devolve ok:false quando a leitura falha", async () => {
    const { lerConversasAdmin } = await import("./leitura");
    fromMock.mockImplementation(() => ({
      select: () => ({
        order: () => Promise.resolve({ data: null, error: { message: "falhou" } }),
      }),
    }));

    const res = await lerConversasAdmin();
    expect(res).toEqual({ ok: false, conversas: [] });
  });

  it("lerConversaAdminPorId rejeita UUID inválido sem consultar o banco", async () => {
    const { lerConversaAdminPorId } = await import("./leitura");
    fromMock.mockClear();

    const res = await lerConversaAdminPorId("nao-e-uuid");
    expect(res).toEqual({ ok: false, conversa: null, mensagens: [] });
    expect(fromMock).not.toHaveBeenCalled();
  });
});
