import { describe, expect, it, vi } from "vitest";

const perfilAtualMock = vi.fn();
const idiomaDoPedidoMock = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/sessao", () => ({
  perfilAtual: () => perfilAtualMock(),
}));

vi.mock("./index", async () => {
  const real = await vi.importActual<typeof import("./index")>("./index");
  return {
    ...real,
    idiomaDoPedido: () => idiomaDoPedidoMock(),
  };
});

import { idiomaSeguro } from "./sessao";

describe("idiomaSeguro", () => {
  it("devolve a língua do perfil quando a base responde", async () => {
    perfilAtualMock.mockResolvedValueOnce({ idioma: "en" });

    await expect(idiomaSeguro()).resolves.toBe("en");
  });

  it("cai para a língua do cookie quando perfilAtual falha", async () => {
    perfilAtualMock.mockRejectedValueOnce(new Error("db down"));
    idiomaDoPedidoMock.mockResolvedValueOnce("es");

    await expect(idiomaSeguro()).resolves.toBe("es");
  });

  it("cai para DEFAULT_LOCALE quando perfilAtual e idiomaDoPedido falham", async () => {
    perfilAtualMock.mockRejectedValueOnce(new Error("db down"));
    idiomaDoPedidoMock.mockRejectedValueOnce(new Error("cookies unavailable"));

    await expect(idiomaSeguro()).resolves.toBe("pt");
  });
});
