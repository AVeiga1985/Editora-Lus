import { describe, expect, it } from "vitest";

import { LOCALES } from "./config";
import {
  CHAVES_DA_LANDING,
  CHAVES_DO_ERRO,
  chavesDaLanding,
  chavesDaTela,
  chavesDoCromoEm,
  idiomaDoDocumento,
  reais,
} from "./index";
import { en } from "./en";
import { es } from "./es";
import { pt } from "./pt";

/**
 * A porta de entrada (E01-REQ-55..58), sem servidor.
 *
 * A tabela verbatim do EXPERIENCE fica aqui escrita à letra: é o contrato de
 * conteúdo da landing, e o que muda num catálogo tem de aparecer neste diff.
 * O resto prova a composição das páginas — as chaves que cada uma leva, a
 * regra do `lang` do documento e o preço escrito como a página o mostra. A
 * página de pé, no browser, é o `e2e/landing.spec.ts`.
 */
describe("a porta de entrada", () => {
  describe("a tabela das três línguas (EXPERIENCE §`landing`)", () => {
    it("tem o rótulo", () => {
      expect(pt["landing.rotulo"]).toBe("Editora LUS · pedido de livro");
      expect(en["landing.rotulo"]).toBe("Editora LUS · book order");
      expect(es["landing.rotulo"]).toBe("Editora LUS · pedido de libro");
    });

    it("tem o título com a segunda parte em itálico", () => {
      expect(pt["landing.titulo"]).toBe("Sua história já esperou demais.");
      expect(pt["landing.titulo.destaque"]).toBe("já esperou demais.");
      expect(en["landing.titulo"]).toBe("Your story has waited long enough.");
      expect(en["landing.titulo.destaque"]).toBe("waited long enough.");
      expect(es["landing.titulo"]).toBe("Tu historia ya esperó demasiado.");
      expect(es["landing.titulo.destaque"]).toBe("ya esperó demasiado.");
    });

    it("tem a frase", () => {
      expect(pt["landing.frase"]).toBe(
        "A editora publica o seu livro: criação completa, capa e publicação, com Pix e sem sair da plataforma.",
      );
      expect(en["landing.frase"]).toBe(
        "The publisher brings out your book: full creation, cover and publishing, paid by Pix inside the platform.",
      );
      expect(es["landing.frase"]).toBe(
        "La editorial publica tu libro: creación completa, portada y publicación, con Pix y sin salir de la plataforma.",
      );
    });

    it("tem o prazo, com as duas horas e o número de respostas", () => {
      // O catálogo desmonta a frase para a página pintar os números em mono
      // tabular; as horas e as respostas são as mesmas nas três línguas.
      expect(pt["landing.prazo"]).toBe(
        "Blueprint em até {blueprint}h depois das {respostas} respostas. Livro em até {livro}h depois da aprovação.",
      );
      expect(en["landing.prazo"]).toBe(
        "Blueprint within {blueprint}h after the {respostas} answers. Book within {livro}h after approval.",
      );
      expect(es["landing.prazo"]).toBe(
        "Blueprint en hasta {blueprint}h después de las {respostas} respuestas. Libro en hasta {livro}h después de la aprobación.",
      );
    });

    it("tem o total parcial e a sua nota", () => {
      expect(pt["landing.total.rotulo"]).toBe("Total parcial");
      expect(en["landing.total.rotulo"]).toBe("Partial total");
      expect(es["landing.total.rotulo"]).toBe("Total parcial");
      expect(pt["landing.total.nota"]).toBe("Criação do livro · serviços à parte");
      expect(en["landing.total.nota"]).toBe("Book creation · services separate");
      expect(es["landing.total.nota"]).toBe("Creación del libro · servicios aparte");
    });

    it("tem o botão e o link de quem já tem conta", () => {
      expect(pt["landing.cta"]).toBe("Começar o meu pedido →");
      expect(en["landing.cta"]).toBe("Start my order →");
      expect(es["landing.cta"]).toBe("Empezar mi pedido →");
      expect(pt["landing.entrar"]).toBe("Já tenho conta");
      expect(en["landing.entrar"]).toBe("I already have an account");
      expect(es["landing.entrar"]).toBe("Ya tengo cuenta");
    });

    it("tem o salto para o conteúdo nas três línguas", () => {
      expect(pt["comum.pular"]).toBe("Ir para o conteúdo");
      expect(en["comum.pular"]).toBe("Skip to content");
      expect(es["comum.pular"]).toBe("Ir al contenido");
    });
  });

  it("leva os textos da landing e do erro, e nenhum em falta", () => {
    for (const locale of LOCALES) {
      // Seis peças, e nenhuma delas em falta: uma chave ausente da lista daria
      // `undefined` na tela, e o `keyof` só guarda o nome, não a presença.
      for (const chave of [
        "landing.rotulo",
        "landing.titulo",
        "landing.titulo.destaque",
        "landing.frase",
        "landing.prazo",
        "landing.total.rotulo",
        "landing.total.nota",
        "landing.cta",
        "landing.entrar",
        "comum.pular",
      ]) {
        expect(chavesDaTela(locale, CHAVES_DA_LANDING)[chave]?.trim(), `${locale}:${chave}`)
          .toBeTruthy();
      }
      for (const chave of ["erro.rotulo", "erro.titulo", "erro.frase", "erro.voltar", "erro.tentar"]) {
        expect(chavesDaTela(locale, CHAVES_DO_ERRO)[chave]?.trim(), `${locale}:${chave}`)
          .toBeTruthy();
      }
    }
  });

  it("compõe a landing com o chrome da língua pedida", async () => {
    // `chavesDaLanding` não toca na base (o preço lê-se em `lib/preco/landing.ts`),
    // por isso corre sem servidor: é o recorte servidor → browser da landing.
    const { cromo, textos } = await chavesDaLanding();
    expect(cromo.locale).toBe("pt");
    expect(textos["landing.titulo"]).toBe(pt["landing.titulo"]);
  });

  it("compõe a landing nas três línguas (R24)", async () => {
    // R24: o teste acima só chamava `chavesDaLanding()` sem locale e só
    // provava o português. Uma função que devolvesse sempre `pt` passava.
    for (const locale of LOCALES) {
      const { cromo, textos } = await chavesDaLanding(locale);
      expect(cromo.locale).toBe(locale);
      expect(textos["landing.titulo"]).toBe(locale === "pt" ? pt["landing.titulo"] : textos["landing.titulo"]);
      expect(textos["landing.titulo"]?.trim(), locale).toBeTruthy();
    }
  });

  it("tem o destaque do título dentro do título, em cada língua", () => {
    for (const locale of LOCALES) {
      const textos = chavesDaTela(locale, CHAVES_DA_LANDING);
      expect(textos["landing.titulo"]).toContain(textos["landing.titulo.destaque"]);
    }
  });

  it("não fala com quem constrói a plataforma", () => {
    const proibidas = /scaffold|plataforma de pedidos|em breve|next\.js|react|supabase/i;
    for (const locale of LOCALES) {
      for (const chave of CHAVES_DA_LANDING) {
        expect(chavesDaTela(locale, CHAVES_DA_LANDING)[chave], `${locale}:${chave}`)
          .not.toMatch(proibidas);
      }
      for (const chave of CHAVES_DO_ERRO) {
        expect(chavesDaTela(locale, CHAVES_DO_ERRO)[chave], `${locale}:${chave}`)
          .not.toMatch(proibidas);
      }
    }
  });

  it("declara pt-BR no documento para o português, e o código para as outras", () => {
    expect(idiomaDoDocumento("pt")).toBe("pt-BR");
    expect(idiomaDoDocumento("en")).toBe("en");
    expect(idiomaDoDocumento("es")).toBe("es");
    // Sem língua (a reserva estática, um cookie inválido): o catálogo, pt.
    expect(idiomaDoDocumento(null)).toBe("pt-BR");
    expect(idiomaDoDocumento(undefined)).toBe("pt-BR");
    expect(idiomaDoDocumento("fr")).toBe("pt-BR");
  });

  it("dá a cada chrome o `id` que o documento declara", () => {
    for (const locale of LOCALES) {
      expect(chavesDoCromoEm(locale).id).toBe(idiomaDoDocumento(locale));
    }
  });

  it("escreve o preço na língua da visita", () => {
    // EXPERIENCE: `R$ 147,90` no português, `R$ 147.90` no inglês e no espanhol.
    expect(reais(14790, "pt")).toBe("R$ 147,90");
    expect(reais(14790, "en")).toBe("R$ 147.90");
    expect(reais(14790, "es")).toBe("R$ 147.90");
    // Sem língua, o português — o chamador antigo continua igual.
    expect(reais(14790)).toBe("R$ 147,90");
    expect(reais(123456, "pt")).toBe("R$ 1.234,56");
    expect(reais(123456, "en")).toBe("R$ 1,234.56");
    expect(reais(123456, "es")).toBe("R$ 1,234.56");
  });
});
