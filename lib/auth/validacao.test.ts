import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  chaveDoErroDeAutenticacao,
  schemaDoCadastro,
  schemaDoLogin,
} from "./validacao";

describe("chaveDoErroDeAutenticacao", () => {
  it("mapeia e-mail já registado para entrar.erro.email.usado (E01-REQ-02)", () => {
    expect(chaveDoErroDeAutenticacao("User already registered")).toBe(
      "entrar.erro.email.usado",
    );
  });

  it("mapeia credenciais inválidas e e-mail não confirmado", () => {
    expect(chaveDoErroDeAutenticacao("Invalid login credentials")).toBe(
      "entrar.erro.senha.incorreta",
    );
    expect(chaveDoErroDeAutenticacao("Email not confirmed")).toBe(
      "entrar.erro.email.nao.confirmado",
    );
  });

  it("devolve entrar.erro.sistema para mensagens desconhecidas", () => {
    expect(chaveDoErroDeAutenticacao("Unexpected failure")).toBe(
      "entrar.erro.sistema",
    );
  });
});

describe("schemas de entrada", () => {
  it("normaliza e-mail e telefone no schemaDoCadastro", () => {
    const res = schemaDoCadastro.safeParse({
      nome: " Ana ",
      sobrenome: " Silva ",
      email: "Ana@Exemplo.COM",
      telefone: "(11) 98765-4321",
      senha: "segredo-valido",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.email).toBe("ana@exemplo.com");
      expect(res.data.telefone).toBe("+5511987654321");
    }
  });

  it("exige senha não vazia no schemaDoLogin", () => {
    const res = schemaDoLogin.safeParse({ email: "a@b.com", senha: "" });
    expect(res.success).toBe(false);
  });
});
