import { describe, expect, it } from "vitest";

import { LOCALES } from "./config";
import { dataDaEditora, preencher, reais, TEXTOS, textos } from "./index";
import { pt } from "./pt";

/** As chaves que o SQL devolve em `chave_i18n`; têm de existir nas três línguas. */
const CHAVES_DO_SQL = [
  "entrar.erro.sessao",
  "entrar.erro.nome",
  "entrar.erro.telefone",
  "entrar.erro.sistema",
  "cadastro.sucesso",
  "perfil.sucesso",
];

describe("lib/i18n", () => {
  it("tem as três línguas e nenhuma a mais", () => {
    expect(Object.keys(TEXTOS).sort()).toEqual([...LOCALES].sort());
  });

  it.each(LOCALES)("%s tem exatamente as mesmas chaves que o português", (locale) => {
    expect(Object.keys(TEXTOS[locale]).sort()).toEqual(Object.keys(pt).sort());
  });

  it.each(LOCALES)("%s não tem texto vazio", (locale) => {
    for (const [chave, valor] of Object.entries(TEXTOS[locale])) {
      expect(valor.trim(), chave).not.toBe("");
    }
  });

  it.each(LOCALES)("%s guarda as marcas dos textos interpolados", (locale) => {
    expect(TEXTOS[locale]["pedido.titulo"]).toContain("{numero}");
    expect(TEXTOS[locale]["compor.total.selo.hora"]).toContain("{hora}");
  });

  it("cobre todas as chaves que as RPCs devolvem", () => {
    for (const chave of CHAVES_DO_SQL) {
      expect(pt).toHaveProperty(chave);
    }
  });

  it("não deixa nenhuma frase crescer mais de 30% na tradução", () => {
    for (const locale of ["en", "es"] as const) {
      for (const chave of Object.keys(pt) as (keyof typeof pt)[]) {
        const original = pt[chave].length;
        const traduzido = TEXTOS[locale][chave].length;
        // As frases de uma a três palavras (rótulos) crescem à vontade.
        if (original < 25) continue;
        expect(traduzido, `${locale}:${chave}`).toBeLessThanOrEqual(Math.ceil(original * 1.3));
      }
    }
  });

  it("cai no português quando a língua não é conhecida", () => {
    expect(textos("fr")["entrar.titulo"]).toBe(pt["entrar.titulo"]);
    expect(textos(null)["entrar.titulo"]).toBe(pt["entrar.titulo"]);
    expect(textos("es")["entrar.form.entrar"]).toBe("Entrar");
  });

  it("preenche as marcas e deixa as órfãs à vista", () => {
    expect(preencher("Pedido {numero}", { numero: "#0001" })).toBe("Pedido #0001");
    expect(preencher("Pedido {numero}", {})).toBe("Pedido {numero}");
  });

  it("formata reais com vírgula e dois dígitos", () => {
    expect(reais(34190).replace(/\u00a0/g, " ")).toBe("R$ 341,90");
    expect(reais(0).replace(/\u00a0/g, " ")).toBe("R$ 0,00");
  });

  it("mostra as datas no fuso da editora", () => {
    // 12:24 UTC = 09:24 em São Paulo.
    expect(dataDaEditora("2026-12-11T12:24:00Z")).toBe("11/12 · 09:24");
  });
});
