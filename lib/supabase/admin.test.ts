import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const rpcMock = vi.fn();

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({ rpc: rpcMock })),
}));

vi.mock("@/lib/env", () => ({
  env: () => ({
    SUPABASE_URL: "https://exemplo.supabase.co",
    SUPABASE_ANON_KEY: "anon-key",
  }),
}));

import { registarAcessoNegado } from "./admin";

describe("registarAcessoNegado", () => {
  afterEach(() => {
    vi.clearAllMocks();
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it("chama a porta de serviço em public, nunca o schema app", async () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
    rpcMock.mockResolvedValueOnce({ error: null });

    await registarAcessoNegado({
      userId: "user-123",
      email: "cliente@exemplo.com",
      caminho: "/admin",
      userAgent: "Mozilla/5.0",
      ip: "127.0.0.1",
    });

    expect(rpcMock).toHaveBeenCalledWith("acesso_negado_registar", {
      p_user_id: "user-123",
      p_email: "cliente@exemplo.com",
      p_caminho: "/admin",
      p_user_agent: "Mozilla/5.0",
      p_ip: "127.0.0.1",
    });
  });

  it("não lança exceção quando a escrita falha ou rejeita", async () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    rpcMock.mockRejectedValueOnce(new Error("network timeout"));

    await expect(
      registarAcessoNegado({
        userId: null,
        email: null,
        caminho: "/admin",
        userAgent: null,
        ip: null,
      }),
    ).resolves.toBeUndefined();

    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it("regista o erro devolvido pela RPC sem rebentar a negação", async () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    rpcMock.mockResolvedValueOnce({ error: { message: "permission denied" } });

    await registarAcessoNegado({
      userId: null,
      email: null,
      caminho: "/admin",
      userAgent: null,
      ip: null,
    });

    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("permission denied"),
    );
    consoleSpy.mockRestore();
  });
});
