import { describe, expect, it } from "vitest";

import {
  diagnosticarTelefone,
  digitosDoTelefone,
  formatarTelefone,
  telefoneDoE164,
  telefoneLegivel,
  telefoneParaE164,
  telefoneValido,
} from "./telefone";

describe("lib/dominio/telefone", () => {
  describe("digitosDoTelefone", () => {
    it("tira a máscara, o indicativo e o zero de discagem", () => {
      expect(digitosDoTelefone("(11) 98765-4321")).toBe("11987654321");
      expect(digitosDoTelefone("+55 11 98765-4321")).toBe("11987654321");
      expect(digitosDoTelefone("011 98765-4321")).toBe("11987654321");
      expect(digitosDoTelefone("11987654321")).toBe("11987654321");
    });

    it("não come o 55 de um DDD 55 real", () => {
      expect(digitosDoTelefone("(55) 99876-5432")).toBe("55998765432");
      expect(digitosDoTelefone("+55 55 99876-5432")).toBe("55998765432");
    });

    // Os quatro casos seguintes são os mesmos que `supabase/tests/rls.test.sql`
    // passa a `app.normalizar_telefone`: as duas cópias da regra têm de dar a
    // mesma resposta a cada um.
    it("aceita o E.164 colado sem o mais", () => {
      expect(digitosDoTelefone("5511987654321")).toBe("11987654321");
      expect(telefoneParaE164("5511987654321")).toBe("+5511987654321");
    });

    it("retira o zero de discagem colado sem o indicativo", () => {
      expect(digitosDoTelefone("011987654321")).toBe("11987654321");
      expect(telefoneParaE164("011987654321")).toBe("+5511987654321");
    });
  });

  describe("formatarTelefone", () => {
    it("preenche a máscara à medida que se escreve", () => {
      expect(formatarTelefone("")).toBe("");
      expect(formatarTelefone("1")).toBe("(1");
      expect(formatarTelefone("11")).toBe("(11");
      expect(formatarTelefone("119")).toBe("(11) 9");
      expect(formatarTelefone("119876")).toBe("(11) 9876");
      expect(formatarTelefone("1198765")).toBe("(11) 98765");
      expect(formatarTelefone("11987654321")).toBe("(11) 98765-4321");
    });

    it("ignora o que passa dos 11 dígitos", () => {
      expect(formatarTelefone("119876543219999")).toBe("(11) 98765-4321");
    });

    it("devolve a máscara canónica mesmo a partir de E.164", () => {
      expect(formatarTelefone("+5511987654321")).toBe("(11) 98765-4321");
    });
  });

  describe("telefoneParaE164", () => {
    it("aceita telemóvel com e sem indicativo", () => {
      expect(telefoneParaE164("(11) 98765-4321")).toBe("+5511987654321");
      expect(telefoneParaE164("11987654321")).toBe("+5511987654321");
      expect(telefoneParaE164("+5511987654321")).toBe("+5511987654321");
    });

    it("recusa fixo, DDD com zero e qualquer coisa que não seja 9 no início", () => {
      expect(telefoneParaE164("(11) 3456-7890")).toBeNull();
      expect(telefoneParaE164("(01) 98765-4321")).toBeNull();
      expect(telefoneParaE164("(11) 88765-4321")).toBeNull();
      expect(telefoneParaE164("(11) 98765-432")).toBeNull();
      expect(telefoneParaE164("")).toBeNull();
      expect(telefoneParaE164("abc")).toBeNull();
    });

    it("recusa um DDD de um dígito", () => {
      expect(telefoneParaE164("(1) 98765-4321")).toBeNull();
    });
  });

  describe("telefoneDoE164 / telefoneLegivel", () => {
    it("volta à máscara para o ecrã", () => {
      expect(telefoneDoE164("+5511987654321")).toBe("(11) 98765-4321");
      expect(telefoneLegivel("+5511987654321")).toBe("+55 (11) 98765-4321");
    });

    it("não estraga o que não reconhece", () => {
      expect(telefoneDoE164(null)).toBe("");
      expect(telefoneDoE164("+15551234567")).toBe("+15551234567");
    });
  });

  describe("telefoneValido", () => {
    it("alinha com telefoneParaE164", () => {
      expect(telefoneValido("(11) 98765-4321")).toBe(true);
      expect(telefoneValido("(11) 3456-7890")).toBe(false);
    });
  });

  describe("diagnosticarTelefone", () => {
    it("distingue o que falta do que não serve", () => {
      expect(diagnosticarTelefone("(11) 98765-4321")).toBeNull();
      expect(diagnosticarTelefone("")).toBe("curto");
      expect(diagnosticarTelefone("(11) 9876")).toBe("curto");
      expect(diagnosticarTelefone("(11) 3456-7890")).toBe("invalido");
      expect(diagnosticarTelefone("(11) 88765-4321")).toBe("invalido");
    });
  });
});
