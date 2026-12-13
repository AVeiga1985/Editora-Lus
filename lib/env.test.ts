import { afterEach, describe, expect, it, vi } from "vitest";

describe("lib/env", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("lê as chaves públicas do Supabase", async () => {
    vi.stubEnv("SUPABASE_URL", "https://cpofgqmkibkhulfmjrlm.supabase.co");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "publishable-de-teste");
    const { env } = await import("./env");
    expect(env().SUPABASE_URL).toBe("https://cpofgqmkibkhulfmjrlm.supabase.co");
  });

  it("falha depressa e nomeia o campo quando falta uma chave", async () => {
    vi.stubEnv("SUPABASE_URL", "https://cpofgqmkibkhulfmjrlm.supabase.co");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    const { env } = await import("./env");
    expect(() => env()).toThrow(/SUPABASE_PUBLISHABLE_KEY/);
  });
});
