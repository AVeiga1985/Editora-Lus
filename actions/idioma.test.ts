import { afterEach, describe, expect, it, vi } from "vitest";

const cookieStore = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};
const revalidatePathMock = vi.fn();
const getClaimsMock = vi.fn();
const rpcMock = vi.fn();

vi.mock("next/headers", () => ({
  cookies: async () => cookieStore,
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({
    auth: { getClaims: () => getClaimsMock() },
    rpc: (...args: unknown[]) => rpcMock(...args),
  }),
}));

import { gravarIdioma } from "./idioma";

describe("gravarIdioma", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("grava p_idioma no perfil quando autenticado e revalida o layout (E01-REQ-32)", async () => {
    cookieStore.get.mockReturnValueOnce({ value: "pt" });
    getClaimsMock.mockResolvedValueOnce({ data: { claims: { sub: "u-1" } } });
    rpcMock.mockResolvedValueOnce({ data: { ok: true }, error: null });

    const res = await gravarIdioma("en");
    expect(res).toEqual({ ok: true });
    expect(rpcMock).toHaveBeenCalledWith("perfil_atualizar", {
      p_nome: null,
      p_sobrenome: null,
      p_telefone: null,
      p_idioma: "en",
    });
    expect(revalidatePathMock).toHaveBeenCalledWith("/", "layout");
  });

  it("restaura o cookie anterior se perfil_atualizar devolver { ok: false }", async () => {
    cookieStore.get.mockReturnValueOnce({ value: "pt" });
    getClaimsMock.mockResolvedValueOnce({ data: { claims: { sub: "u-1" } } });
    rpcMock.mockResolvedValueOnce({ data: { ok: false }, error: null });

    const res = await gravarIdioma("es");
    expect(res).toEqual({ ok: false });
    expect(cookieStore.set).toHaveBeenLastCalledWith("lang", "pt", expect.any(Object));
  });
});
