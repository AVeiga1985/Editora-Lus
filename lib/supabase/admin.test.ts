import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const insertMock = vi.fn();
const fromMock = vi.fn(() => ({ insert: insertMock }));
const schemaMock = vi.fn(() => ({ from: fromMock }));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({ schema: schemaMock })),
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

  it("insere o registo em app.acessos_negados com as colunas esperadas", async () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
    insertMock.mockResolvedValueOnce({ error: null });

    await registarAcessoNegado({
      userId: "user-123",
      email: "cliente@exemplo.com",
      caminho: "/admin",
      userAgent: "Mozilla/5.0",
      ip: "127.0.0.1",
    });

    expect(schemaMock).toHaveBeenCalledWith("app");
    expect(fromMock).toHaveBeenCalledWith("acessos_negados");
    expect(insertMock).toHaveBeenCalledWith({
      user_id: "user-123",
      email: "cliente@exemplo.com",
      caminho: "/admin",
      user_agent: "Mozilla/5.0",
      ip: "127.0.0.1",
    });
  });

  it("não lança exceção quando o insert falha ou rejeita", async () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    insertMock.mockRejectedValueOnce(new Error("network timeout"));

    await expect(
      registarAcessoNegado({
        userId: null,
        email: null,
        caminho: "/admin",
        userAgent: null,
        ip: null,
      })
    ).resolves.toBeUndefined();

    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
