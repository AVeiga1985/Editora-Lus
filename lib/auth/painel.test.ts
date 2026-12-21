import { afterEach, describe, expect, it, vi } from "vitest";

const redirectMock = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
const contaDoPedidoMock = vi.fn();
const registarAcessoNegadoMock = vi.fn();
const rpcMock = vi.fn().mockResolvedValue({ data: { ok: false, codigo: "nao_admin" } });

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "user-agent": "Vitest", "x-forwarded-for": "1.2.3.4" }),
}));

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({
    rpc: (...args: unknown[]) => rpcMock(...args),
  }),
}));

vi.mock("./guarda", () => ({
  contaDoPedido: (...args: unknown[]) => contaDoPedidoMock(...args),
}));

vi.mock("@/lib/supabase/admin", () => ({
  registarAcessoNegado: (...args: unknown[]) => registarAcessoNegadoMock(...args),
}));

import { guardaDoPainel } from "./painel";

describe("guardaDoPainel", () => {
  afterEach(() => {
    vi.clearAllMocks();
    rpcMock.mockResolvedValue({ data: { ok: false, codigo: "nao_admin" } });
  });

  it("regista acesso negado e redireciona limpo para /entrar quando utilizador autenticado não é admin (E05-REQ-46)", async () => {
    contaDoPedidoMock.mockResolvedValueOnce({
      sessao: { userId: "u-1", email: "cliente@exemplo.com" },
      perfil: { id: "u-1" },
    });
    rpcMock.mockResolvedValueOnce({ data: { ok: false, codigo: "nao_admin" } });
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
    rpcMock.mockResolvedValueOnce({ data: { ok: false, codigo: "nao_admin" } });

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
    rpcMock.mockResolvedValueOnce({
      data: {
        ok: true,
        administradores: [
          { user_id: "a-1", ativo: true, senha_trocada_em: "ok" },
        ],
      },
    });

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
    rpcMock.mockResolvedValueOnce({
      data: {
        ok: true,
        administradores: [{ user_id: "a-2", ativo: true, senha_trocada_em: null }],
      },
    });

    await expect(guardaDoPainel("/admin")).rejects.toThrow("REDIRECT:/admin/primeiro-acesso");
    expect(registarAcessoNegadoMock).not.toHaveBeenCalled();
  });
});
