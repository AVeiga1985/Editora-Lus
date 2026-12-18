import { beforeEach, describe, expect, it, vi } from "vitest";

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

import { chavesDoCromoDaVisita, idiomaSeguro } from "./sessao";

describe("idiomaSeguro", () => {
  beforeEach(() => {
    perfilAtualMock.mockReset();
    idiomaDoPedidoMock.mockReset();
  });

  it("devolve a língua do perfil quando a base responde", async () => {
    perfilAtualMock.mockResolvedValueOnce({ idioma: "en" });

    await expect(idiomaSeguro()).resolves.toBe("en");
  });

  it("o perfil ganha ao cookie (R22/R18): perfil en com cookie pt lê-se en", async () => {
    // R22: o caso que o E2E não podia provar sem sessão real — o teste do
    // `lang` só cobria o cookie. Aqui o perfil e o cookie discordam.
    perfilAtualMock.mockResolvedValueOnce({ idioma: "en" });
    idiomaDoPedidoMock.mockResolvedValueOnce("pt");

    await expect(idiomaSeguro()).resolves.toBe("en");
  });

  it("o chrome usa a mesma fonte de língua que o `<html lang>` (R18)", async () => {
    perfilAtualMock.mockResolvedValueOnce({ idioma: "es" });
    idiomaDoPedidoMock.mockResolvedValueOnce("pt");
    const cromo = await chavesDoCromoDaVisita();
    expect(cromo.locale).toBe("es");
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
