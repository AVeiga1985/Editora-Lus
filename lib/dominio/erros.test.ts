import { describe, expect, it } from "vitest";

import { chaveDeErro } from "./erros";

describe("chaveDeErro", () => {
  it("mapeia códigos conhecidos para chaves erros.*", () => {
    expect(chaveDeErro("nao_admin")).toBe("erros.nao_admin");
    expect(chaveDeErro("senha_atual_invalida")).toBe("erros.senha_atual_invalida");
    expect(chaveDeErro("notificacao_nao_falhou")).toBe("erros.notificacao_nao_falhou");
  });

  it("cai em erros.erro_desconhecido para códigos desconhecidos, null ou undefined", () => {
    expect(chaveDeErro("codigo_inventado_pg")).toBe("erros.erro_desconhecido");
    expect(chaveDeErro(null)).toBe("erros.erro_desconhecido");
    expect(chaveDeErro(undefined)).toBe("erros.erro_desconhecido");
  });
});
