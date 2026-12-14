import { describe, expect, it } from "vitest";

import {
  alternarCriacao,
  alternarServico,
  escolhaVazia,
  escreverEscolha,
  gruposDoCatalogo,
  lerEscolha,
  MAXIMO_DE_SERVICOS,
  vendaveis,
  type Servico,
} from "@/lib/dominio/catalogo";

/**
 * O catálogo e a escolha da URL (E01-REQ-10, REQ-11, REQ-14, REQ-23).
 *
 * Tudo aqui é puro: uma escolha que vai para a URL e volta, o agrupamento das
 * linhas pela ordem do catálogo, o teto de itens. Quem cruza com a base
 * (`removidos`, `cobertos`, o total) é provado em `supabase/tests/rls.test.sql`
 * e em `e2e/composicao.spec.ts` — aqui não se soma um cêntimo.
 */

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";

const servico = (id: string, secao: "catalogo" | "consulta", grupo: string | null, ordem: number): Servico => ({
  id,
  secao,
  nome_chave: `servico.${id.slice(0, 2)}`,
  grupo_chave: grupo,
  descricao_chave: null,
  valor_centavos: secao === "catalogo" ? 1000 : null,
  prazo_horas: null,
  ordem,
});

describe("lerEscolha", () => {
  it("traz a criação do livro marcada por omissão (REQ-11)", () => {
    const leitura = lerEscolha({});
    expect(leitura.escolha).toEqual({ incluiCriacao: true, servicos: [] });
    expect(leitura.invalidos).toEqual([]);
    expect(leitura.repetidos).toEqual([]);
    expect(leitura.excedentes).toBe(0);
  });

  it("só `?livro=0` (ou `false`) desmarca a criação", () => {
    expect(lerEscolha({ livro: "0" }).escolha.incluiCriacao).toBe(false);
    expect(lerEscolha({ livro: "false" }).escolha.incluiCriacao).toBe(false);
    // Qualquer outra coisa é o que é: marcada. Não se adivinha um "não".
    expect(lerEscolha({ livro: "1" }).escolha.incluiCriacao).toBe(true);
    expect(lerEscolha({ livro: "sim" }).escolha.incluiCriacao).toBe(true);
  });

  it("lê uma lista de ids em CSV, numa string ou num parâmetro repetido", () => {
    expect(lerEscolha({ servicos: `${A},${B}` }).escolha.servicos).toEqual([A, B]);
    expect(lerEscolha({ servicos: [A, B] }).escolha.servicos).toEqual([A, B]);
    // Espaços e vírgulas a mais não inventam um id.
    expect(lerEscolha({ servicos: ` ${A} , , ${B} ` }).escolha.servicos).toEqual([A, B]);
  });

  it("separa o que não é UUID, o que se repete e o que passa do teto", () => {
    const leitura = lerEscolha({
      servicos: `nao-e-uuid,${A},lixo,${A.toUpperCase()},${B}`,
    });
    expect(leitura.invalidos).toEqual(["nao-e-uuid", "lixo"]);
    expect(leitura.escolha.servicos).toEqual([A, B]);
    // Repetido: o mesmo id em duas caixas conta uma vez (a RPC recusaria dois).
    expect(leitura.repetidos).toEqual([A]);

    const muitos = Array.from({ length: MAXIMO_DE_SERVICOS + 2 }, (_, indice) =>
      `${String(indice + 1).padStart(8, "0")}-1111-4111-8111-111111111111`,
    );
    const largo = lerEscolha({ servicos: muitos.join(",") });
    expect(largo.escolha.servicos).toHaveLength(MAXIMO_DE_SERVICOS);
    expect(largo.excedentes).toBe(2);
  });

  it("não deixa a nota crescer com a URL", () => {
    const lixo = Array.from({ length: 40 }, (_, indice) => `lixo-${indice}`);
    expect(lerEscolha({ servicos: lixo.join(",") }).invalidos).toHaveLength(MAXIMO_DE_SERVICOS);
  });
});

describe("escreverEscolha", () => {
  it("escreve só o que não é omissão", () => {
    expect(escreverEscolha({ incluiCriacao: true, servicos: [] })).toBe("");
    expect(escreverEscolha({ incluiCriacao: false, servicos: [] })).toBe("?livro=0");
    expect(escreverEscolha({ incluiCriacao: true, servicos: [A, B] })).toBe(`?servicos=${A}%2C${B}`);
  });

  it("preserva o destino de quem chegou à entrada", () => {
    const busca = escreverEscolha({ incluiCriacao: false, servicos: [A] }, { destino: "/perfil" });
    const parametros = new URLSearchParams(busca);
    expect(parametros.get("destino")).toBe("/perfil");
    expect(parametros.get("livro")).toBe("0");
    expect(parametros.get("servicos")).toBe(A);
  });

  it("ida e volta: o que se escreve é o que se lê", () => {
    const escolha = { incluiCriacao: false, servicos: [A, B] };
    const busca = new URLSearchParams(escreverEscolha(escolha));
    expect(lerEscolha(Object.fromEntries(busca)).escolha).toEqual(escolha);
  });
});

describe("alternarServico / alternarCriacao", () => {
  it("marca, desmarca e devolve sempre uma escolha nova", () => {
    const inicial = { incluiCriacao: true, servicos: [] as string[] };
    const comA = alternarServico(inicial, A);
    expect(comA.servicos).toEqual([A]);
    expect(inicial.servicos).toEqual([]);
    expect(alternarServico(comA, A).servicos).toEqual([]);
  });

  it("canoniza o id em minúsculas, para não haver duas linhas iguais", () => {
    expect(alternarServico({ incluiCriacao: true, servicos: [] }, A.toUpperCase()).servicos).toEqual([A]);
  });

  it("respeita o teto de itens", () => {
    const cheio = {
      incluiCriacao: true,
      servicos: Array.from({ length: MAXIMO_DE_SERVICOS }, (_, indice) => `id-${indice}`),
    };
    expect(alternarServico(cheio, A).servicos).toHaveLength(MAXIMO_DE_SERVICOS);
    expect(alternarServico(cheio, A).servicos).not.toContain(A);
  });

  it("desmarca a criação sem tocar nos serviços", () => {
    expect(alternarCriacao({ incluiCriacao: true, servicos: [A] }, false)).toEqual({
      incluiCriacao: false,
      servicos: [A],
    });
  });
});

describe("escolhaVazia", () => {
  it("é vazia só sem livro e sem serviços (REQ-13)", () => {
    expect(escolhaVazia({ incluiCriacao: false, servicos: [] })).toBe(true);
    expect(escolhaVazia({ incluiCriacao: true, servicos: [] })).toBe(false);
    // Um id que já saiu do catálogo não torna a escolha vazia aqui: quem sabe
    // isso é a RPC, com os nomes das linhas (`servico_indisponivel`).
    expect(escolhaVazia({ incluiCriacao: false, servicos: [C] })).toBe(false);
  });
});

describe("gruposDoCatalogo", () => {
  const catalogo: Servico[] = [
    servico(B, "catalogo", "publicacao", 30),
    servico(C, "catalogo", "capa", 20),
    servico(A, "catalogo", "capa", 10),
    servico("44444444-4444-4444-8444-444444444444", "consulta", null, 1),
    servico("55555555-5555-4555-8555-555555555555", "catalogo", null, 40),
  ];

  it("deixa os consultáveis de fora (REQ-10) e mantém a ordem do catálogo", () => {
    const grupos = gruposDoCatalogo(catalogo);
    expect(grupos.map((grupo) => grupo.grupo_chave)).toEqual(["capa", "publicacao", "outros"]);
    expect(grupos[0].servicos.map((linha) => linha.id)).toEqual([A, C]);
    expect(vendaveis(catalogo).map((linha) => linha.id)).toEqual([
      A,
      C,
      B,
      "55555555-5555-4555-8555-555555555555",
    ]);
  });

  it("um serviço sem grupo cai em `outros`, no fim", () => {
    const grupos = gruposDoCatalogo(catalogo);
    expect(grupos.at(-1)?.grupo_chave).toBe("outros");
  });

  it("um grupo fora da lista conhecida ainda aparece, depois dos outros", () => {
    const grupos = gruposDoCatalogo([servico(A, "catalogo", "zebra", 5), servico(B, "catalogo", "capa", 10)]);
    expect(grupos.map((grupo) => grupo.grupo_chave)).toEqual(["capa", "zebra"]);
  });
});
