import { describe, expect, it } from "vitest";

import {
  enderecoDeEntrada,
  destinoValido,
  exigeAdmin,
  exigeSessao,
  isentaDeEntrada,
  DESTINO_OMISSAO,
} from "./destino";

describe("lib/auth/destino", () => {
  it("aceita os caminhos internos do produto", () => {
    expect(destinoValido("/pedido/abc-123")).toBe("/pedido/abc-123");
    expect(destinoValido("/pedidos")).toBe("/pedidos");
    expect(destinoValido("/consultar?servicos=isbn,sinopse")).toBe("/consultar?servicos=isbn,sinopse");
  });

  it("recusa outro sítio, esquema, barra invertida e vazio", () => {
    for (const mau of [
      "https://exemplo.com/pedido/1",
      "//exemplo.com/pedido/1",
      "/\\exemplo.com",
      "/pedido\\1",
      "",
      "   ",
      "pedido/1",
      null,
      undefined,
      42,
      { destino: "/pedido/1" },
    ]) {
      expect(destinoValido(mau), String(mau)).toBeNull();
    }
  });

  it("recusa as próprias telas de entrada e de complemento", () => {
    expect(destinoValido("/entrar")).toBeNull();
    expect(destinoValido("/entrar?destino=/pedido/1")).toBeNull();
    expect(destinoValido("/completar-cadastro")).toBeNull();
    expect(destinoValido("/api/auth/callback")).toBeNull();
  });

  it("recusa um caminho absurdamente longo", () => {
    expect(destinoValido(`/pedido/${"a".repeat(600)}`)).toBeNull();
  });

  it("constrói a entrada com o destino codificado", () => {
    expect(enderecoDeEntrada("/pedido/abc")).toBe("/entrar?destino=%2Fpedido%2Fabc");
    expect(enderecoDeEntrada("/entrar")).toBe(DESTINO_OMISSAO);
    expect(enderecoDeEntrada(null)).toBe(DESTINO_OMISSAO);
  });

  it("sabe que rotas exigem sessão e que rotas exigem admin", () => {
    expect(exigeSessao("/pedido/1")).toBe(true);
    expect(exigeSessao("/perfil")).toBe(true);
    expect(exigeSessao("/consultar")).toBe(false);
    expect(exigeSessao("/")).toBe(false);
    expect(exigeAdmin("/admin")).toBe(true);
    expect(exigeAdmin("/admin/pedido/1")).toBe(true);
    expect(exigeAdmin("/administradores")).toBe(false);
  });

  it("não isenta a composição nem a lista, mas isenta a montra, a entrada e a consulta", () => {
    expect(isentaDeEntrada("/")).toBe(true);
    expect(isentaDeEntrada("/entrar")).toBe(true);
    expect(isentaDeEntrada("/completar-cadastro")).toBe(true);
    expect(isentaDeEntrada("/perfil")).toBe(true);
    // A consulta é opcional para ler e obrigatória para enviar (REQ-39): a
    // própria tela leva quem envia sem sessão a `/entrar?destino=/consultar…`.
    expect(isentaDeEntrada("/consultar")).toBe(true);

    // A coluna do E01: quem tem sessão e as pede volta à entrada.
    expect(isentaDeEntrada("/compor")).toBe(false);
    expect(isentaDeEntrada("/consultar/servicos")).toBe(false);
    expect(isentaDeEntrada("/pedidos")).toBe(false);
    expect(isentaDeEntrada("/pedido/1")).toBe(false);
  });
});
