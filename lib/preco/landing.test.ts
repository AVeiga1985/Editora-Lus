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
    lerPrecoDaCriacaoMock.mockResolvedValue(14790);

    await expect(lerPrecoDaLanding("pt")).resolves.toBe("R$ 147,90");
    await expect(lerPrecoDaLanding("en")).resolves.toBe("R$ 147.90");
    await expect(lerPrecoDaLanding("es")).resolves.toBe("R$ 147.90");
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
