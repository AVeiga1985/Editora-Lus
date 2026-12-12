import { describe, expect, it } from "vitest";

import { exigeComplemento, ROTA_DO_COMPLEMENTO } from "./cadastro";

/**
 * A regra que fecha o produto a quem tem o cadastro incompleto (REQ-44).
 *
 * É a mesma função que a guarda do servidor chama, por isso o que aqui se
 * prova é o que a aplicação aplica: não há uma segunda cópia para divergir.
 */
describe("lib/auth/cadastro", () => {
  const incompleto = { cadastroCompleto: false };
  const completo = { cadastroCompleto: true };

  it("leva ao complemento todas as rotas do cliente enquanto faltam dados", () => {
    for (const rota of ["/perfil", "/pedido/abc", "/pedidos", "/compor", "/consultar"]) {
      expect(exigeComplemento(rota, incompleto), rota).toBe(true);
    }
  });

  it("deixa abrir o complemento, a entrada, a montra e a API", () => {
    expect(exigeComplemento(ROTA_DO_COMPLEMENTO, incompleto)).toBe(false);
    expect(exigeComplemento("/completar-cadastro", incompleto)).toBe(false);
    expect(exigeComplemento("/entrar", incompleto)).toBe(false);
    expect(exigeComplemento("/entrar?destino=%2Fpedido%2Fabc", incompleto)).toBe(false);
    expect(exigeComplemento("/", incompleto)).toBe(false);
    expect(exigeComplemento("/api/auth/callback", incompleto)).toBe(false);
  });

  it("não confunde um prefixo parecido com a rota do complemento", () => {
    expect(exigeComplemento("/completar-cadastro-x", incompleto)).toBe(true);
    expect(exigeComplemento("/entrar-em-outro-sitio", incompleto)).toBe(true);
  });

  it("não manda ninguém para o complemento quando o cadastro está completo ou não há perfil", () => {
    expect(exigeComplemento("/perfil", completo)).toBe(false);
    expect(exigeComplemento("/pedido/abc", completo)).toBe(false);
    expect(exigeComplemento("/perfil", null)).toBe(false);
  });
});
