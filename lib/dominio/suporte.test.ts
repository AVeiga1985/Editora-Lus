import { describe, expect, it } from "vitest";

import { chaveDeErro } from "./erros";
import { eTipoConversa, LIMITE_ASSUNTO, LIMITE_MENSAGEM, TIPOS_CONVERSA } from "./suporte";

describe("lib/dominio/suporte", () => {
  it("reconhece apenas os três tipos válidos de conversa", () => {
    expect(TIPOS_CONVERSA).toEqual(["ajuda", "duvida", "reclamacao"]);
    expect(eTipoConversa("ajuda")).toBe(true);
    expect(eTipoConversa("duvida")).toBe(true);
    expect(eTipoConversa("reclamacao")).toBe(true);
    expect(eTipoConversa("bug")).toBe(false);
    expect(eTipoConversa("")).toBe(false);
    expect(eTipoConversa(null)).toBe(false);
  });

  it("expõe os limites de assunto e mensagem alinhados à migração", () => {
    expect(LIMITE_ASSUNTO).toBe(120);
    expect(LIMITE_MENSAGEM).toBe(10_000);
  });
});

describe("lib/dominio/erros — suporte", () => {
  it("mapeia os códigos de erro de suporte para chaves i18n", () => {
    expect(chaveDeErro("assunto_obrigatorio")).toBe("erros.assunto_obrigatorio");
    expect(chaveDeErro("texto_obrigatorio")).toBe("erros.texto_obrigatorio");
    expect(chaveDeErro("pedido_alheio")).toBe("erros.pedido_alheio");
    expect(chaveDeErro("acesso_negado")).toBe("erros.acesso_negado");
  });
});
