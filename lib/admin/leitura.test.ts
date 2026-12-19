import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { formatarHoras, notificacaoPendenteHaMaisDe10Min } from "./leitura";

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
