import { describe, expect, it, vi } from "vitest";

const lerPrecoDaCriacaoMock = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/pedido/leitura", () => ({
  lerPrecoDaCriacao: () => lerPrecoDaCriacaoMock(),
}));

import { PRECO_POR_OMISSAO_CENTAVOS } from "@/lib/env";
import { lerPrecoDaLanding } from "./landing";

describe("lerPrecoDaLanding", () => {
  it("formata o preço lido da base por língua", async () => {
    // R21 (code review 2026-12-18): o mock era 14790 — exactamente o
    // PRECO_POR_OMISSAO_CENTAVOS. Uma `lerPrecoDaLanding` que nunca fosse à
    // base passava os dois testes. 12345 não é o valor por omissão.
    lerPrecoDaCriacaoMock.mockResolvedValue(12345);

    await expect(lerPrecoDaLanding("pt")).resolves.toBe("R$ 123,45");
    await expect(lerPrecoDaLanding("en")).resolves.toBe("R$ 123.45");
    await expect(lerPrecoDaLanding("es")).resolves.toBe("R$ 123.45");
  });

  it("cai para PRECO_POR_OMISSAO_CENTAVOS quando a base devolve null", async () => {
    lerPrecoDaCriacaoMock.mockResolvedValueOnce(null);

    await expect(lerPrecoDaLanding("pt")).resolves.toBe(
      `R$ ${(PRECO_POR_OMISSAO_CENTAVOS / 100).toFixed(2).replace(".", ",")}`,
    );
  });

  it("cai para PRECO_POR_OMISSAO_CENTAVOS quando lerPrecoDaCriacao rejeita", async () => {
    lerPrecoDaCriacaoMock.mockRejectedValueOnce(new Error("db down"));

    await expect(lerPrecoDaLanding("en")).resolves.toBe(
      `R$ ${(PRECO_POR_OMISSAO_CENTAVOS / 100).toFixed(2)}`,
    );
  });
});
