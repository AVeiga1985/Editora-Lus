import { afterEach, describe, expect, it, vi } from "vitest";

const redirectMock = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
const contaDoPedidoMock = vi.fn();
const eAdminMock = vi.fn();
const registarAcessoNegadoMock = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "user-agent": "Vitest", "x-forwarded-for": "1.2.3.4" }),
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
  });

  it("regista acesso negado e redireciona quando utilizador autenticado não é admin (E01-REQ-28)", async () => {
    contaDoPedidoMock.mockResolvedValueOnce({
      sessao: { userId: "u-1", email: "cliente@exemplo.com" },
      perfil: { id: "u-1" },
    });
    eAdminMock.mockResolvedValueOnce(false);
    registarAcessoNegadoMock.mockResolvedValueOnce(undefined);

    // Sem `/admin` no destino: guardá-lo mandava a entrada reabrir o painel e
    // volvia-se à entrada, em ciclo.
    await expect(guardaDoPainel("/admin")).rejects.toThrow("REDIRECT:/entrar?negado=1");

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
      "REDIRECT:/entrar?negado=1",
    );
    expect(registarAcessoNegadoMock).toHaveBeenCalledWith(
      expect.objectContaining({ caminho: "/admin/pedidos" }),
    );
  });

  it("devolve sessão e perfil quando utilizador é admin", async () => {
    const conta = { sessao: { userId: "a-1", email: "admin@exemplo.com" }, perfil: { id: "a-1" } };
    contaDoPedidoMock.mockResolvedValueOnce(conta);
    eAdminMock.mockResolvedValueOnce(true);

    const res = await guardaDoPainel("/admin");
    expect(res).toEqual(conta);
    expect(registarAcessoNegadoMock).not.toHaveBeenCalled();
  });
});
