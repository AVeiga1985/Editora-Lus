import { afterEach, describe, expect, it, vi } from "vitest";

const redirectMock = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
const contaDoPedidoMock = vi.fn();
const eAdminMock = vi.fn();
const registarAcessoNegadoMock = vi.fn();
const maybeSingleMock = vi.fn().mockResolvedValue({ data: null });

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "user-agent": "Vitest", "x-forwarded-for": "1.2.3.4" }),
}));

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => maybeSingleMock(),
        }),
        maybeSingle: () => maybeSingleMock(),
      }),
    }),
  }),
}));

vi.mock("./guarda", () => ({
  contaDoPedido: (...args: unknown[]) => contaDoPedidoMock(...args),
  eAdmin: () => eAdminMock(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  registarAcessoNegado: (...args: unknown[]) => registarAcessoNegadoMock(...args),
}));

import { guardaDoPainel } from "./painel";

describe("guardaDoPainel", () => {
  afterEach(() => {
    vi.clearAllMocks();
    maybeSingleMock.mockResolvedValue({ data: null });
  });

  it("regista acesso negado e redireciona limpo para /entrar quando utilizador autenticado não é admin (E05-REQ-46)", async () => {
    contaDoPedidoMock.mockResolvedValueOnce({
      sessao: { userId: "u-1", email: "cliente@exemplo.com" },
      perfil: { id: "u-1" },
    });
    eAdminMock.mockResolvedValueOnce(false);
    registarAcessoNegadoMock.mockResolvedValueOnce(undefined);

    await expect(guardaDoPainel("/admin")).rejects.toThrow("REDIRECT:/entrar");

    expect(registarAcessoNegadoMock).toHaveBeenCalledWith({
      userId: "u-1",
      email: "cliente@exemplo.com",
      caminho: "/admin",
      userAgent: "Vitest",
      ip: "1.2.3.4",
    });
  });

  it("não guarda a rota do painel como destino da entrada", async () => {
    contaDoPedidoMock.mockResolvedValueOnce({
      sessao: { userId: "u-2", email: "cliente2@exemplo.com" },
      perfil: { id: "u-2" },
    });
    eAdminMock.mockResolvedValueOnce(false);
    registarAcessoNegadoMock.mockResolvedValueOnce(undefined);

    await expect(guardaDoPainel("/admin/pedidos?estado=aberto")).rejects.toThrow(
      "REDIRECT:/entrar",
    );
    expect(registarAcessoNegadoMock).toHaveBeenCalledWith(
      expect.objectContaining({ caminho: "/admin/pedidos" }),
    );
  });

  it("devolve sessão, perfil e estadoAdmin quando utilizador é admin", async () => {
    const conta = { sessao: { userId: "a-1", email: "admin@exemplo.com" }, perfil: { id: "a-1" } };
    contaDoPedidoMock.mockResolvedValueOnce(conta);
    maybeSingleMock.mockResolvedValueOnce({ data: { ativo: true, senha_trocada_em: "ok" } });

    const res = await guardaDoPainel("/admin");
    expect(res).toEqual({
      ...conta,
      estadoAdmin: { eAdmin: true, ativo: true, senhaTrocadaEm: "ok" },
    });
    expect(registarAcessoNegadoMock).not.toHaveBeenCalled();
  });

  it("redireciona para /admin/primeiro-acesso quando senha_trocada_em é nulo (E05-REQ-40)", async () => {
    const conta = { sessao: { userId: "a-2", email: "admin2@exemplo.com" }, perfil: { id: "a-2" } };
    contaDoPedidoMock.mockResolvedValueOnce(conta);
    maybeSingleMock.mockResolvedValueOnce({ data: { ativo: true, senha_trocada_em: null } });

    await expect(guardaDoPainel("/admin")).rejects.toThrow("REDIRECT:/admin/primeiro-acesso");
    expect(registarAcessoNegadoMock).not.toHaveBeenCalled();
  });
});
