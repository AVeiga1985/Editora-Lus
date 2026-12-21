import { describe, expect, it } from "vitest";

import { gruposDoCatalogo, type Servico } from "@/lib/dominio/catalogo";
import {
  consultaveis,
  contagemDaConsulta,
  gruposDaConsulta,
  notaDaAberta,
  reduzirResposta,
} from "@/lib/dominio/consulta";
import { textos } from "@/lib/i18n";

/**
 * As regras puras da consulta (E01-REQ-36..40). Nada aqui fala com a base, com
 * o browser ou com a língua da visita: entram serviços e respostas, saem listas
 * e frases prontas a pintar.
 */

const catalogo = (id: string, grupo: string, ordem: number): Servico => ({
  id,
  secao: "catalogo",
  nome_chave: "design_capa_contracapa",
  grupo_chave: grupo,
  descricao_chave: "servico.design_capa_contracapa",
  valor_centavos: 9700,
  prazo_horas: 12,
  ordem,
});

const consulta = (id: string, nome: string, grupo: string, ordem: number): Servico => ({
  id,
  secao: "consulta",
  nome_chave: nome,
  grupo_chave: grupo,
  descricao_chave: `consulta.${nome}`,
  valor_centavos: null,
  prazo_horas: null,
  ordem,
});

const A = "10000000-0000-4000-8000-00000000000a";
const B = "10000000-0000-4000-8000-00000000000b";
const P = "10000000-0000-4000-8000-00000000000f";

/** O catálogo inteiro, como `lerCatalogo()` o entrega: as duas secções. */
const SERVICOS: Servico[] = [
  catalogo("20000000-0000-4000-8000-000000000001", "capa", 1),
  consulta("10000000-0000-4000-8000-000000000003", "audio_trailer", "marketing", 3),
  consulta("10000000-0000-4000-8000-00000000000d", "pacote_completo", "pacotes", 8),
  consulta(A, "sinopse", "copy", 1),
  consulta(P, "pacote_basico", "pacotes", 6),
  consulta(B, "audiobook", "expansao", 4),
];

/** Os textos em português, do catálogo a sério: o teste não inventa frases. */
const pt = textos("pt") as Record<string, string>;
const leitor = {
  nome: (servico: Servico) => pt[`servico.${servico.nome_chave}`] ?? servico.nome_chave,
  descricao: (servico: Servico) => pt[`servico.${servico.nome_chave}.desc`] ?? "",
};

describe("lib/dominio/consulta", () => {
  it("só consulta a secção `consulta`, na ordem do catálogo", () => {
    expect(consultaveis(SERVICOS).map((servico) => servico.nome_chave)).toEqual([
      "sinopse",
      "audio_trailer",
      "audiobook",
      "pacote_basico",
      "pacote_completo",
    ]);
    // Nenhum vendável tem preço nulo, e nenhum entra aqui.
    expect(consultaveis(SERVICOS).every((servico) => servico.secao === "consulta")).toBe(true);
  });

  it("agrupa em Serviços e depois Pacotes, com nome e descrição das chaves de i18n", () => {
    const grupos = gruposDaConsulta(SERVICOS, leitor);
    expect(grupos.map((grupo) => grupo.grupo_chave)).toEqual(["servicos", "pacotes"]);
    expect(grupos[0].servicos.map((linha) => linha.nome)).toEqual([
      pt["servico.sinopse"],
      pt["servico.audio_trailer"],
      pt["servico.audiobook"],
    ]);
    expect(grupos[1].servicos.map((linha) => linha.nome)).toEqual([
      pt["servico.pacote_basico"],
      pt["servico.pacote_completo"],
    ]);
    // A descrição é a da linha (`servico.<nome>.desc`), que é a mesma que a
    // base guarda em `consulta.<nome>` para o painel.
    expect(grupos[0].servicos[0].descricao).toBe(pt["servico.sinopse.desc"]);
    expect(grupos[0].servicos[0].descricao).toBe(pt["consulta.sinopse"]);
    expect(grupos[0].servicos[0].descricao).not.toBe("");
  });

  it("não usa o agrupamento do catálogo, que deixaria a lista vazia", () => {
    expect(gruposDoCatalogo(SERVICOS)).toHaveLength(1);
    expect(gruposDaConsulta(SERVICOS, leitor)).toHaveLength(2);
  });

  it("devolve os grupos que têm linhas, e nenhum quando não há consultáveis", () => {
    const soServicos = SERVICOS.filter((servico) => servico.grupo_chave !== "pacotes");
    expect(gruposDaConsulta(soServicos, leitor).map((grupo) => grupo.grupo_chave)).toEqual([
      "servicos",
    ]);
    expect(gruposDaConsulta([], leitor)).toEqual([]);
    expect(
      gruposDaConsulta([catalogo("20000000-0000-4000-8000-000000000002", "capa", 1)], leitor),
    ).toEqual([]);
  });

  it("conta os escolhidos sem somar preços nem cortar a seleção", () => {
    expect(contagemDaConsulta([])).toEqual({ n: 0, um: false, vazio: true });
    expect(contagemDaConsulta([A])).toEqual({ n: 1, um: true, vazio: false });
    expect(contagemDaConsulta([A, B, P])).toEqual({ n: 3, um: false, vazio: false });
  });

  describe("reduzirResposta", () => {
    it("lê o recibo de uma consulta gravada", () => {
      const resposta = reduzirResposta({
        ok: true,
        codigo: "consulta_criada",
        chave_i18n: "consulta.recebida.selo",
        consulta_id: "30000000-0000-4000-8000-000000000001",
        criado_em: "2026-12-18T12:00:00.123456+00:00",
        servicos: [
          {
            servico_id: A,
            nome_chave: "sinopse",
            grupo_chave: "copy",
            ordem: 1,
          },
          {
            servico_id: B,
            nome_chave: "audiobook",
            grupo_chave: "expansao",
            ordem: 4,
          },
        ],
      });
      expect(resposta.ok).toBe(true);
      if (!resposta.ok) return;
      expect(resposta.chave).toBe("consulta.recebida.selo");
      expect(resposta.consulta.consulta_id).toBe("30000000-0000-4000-8000-000000000001");
      expect(resposta.consulta.criado_em).toBe("2026-12-18T12:00:00.123456+00:00");
      expect(resposta.consulta.servicos.map((item) => item.nome_chave)).toEqual([
        "sinopse",
        "audiobook",
      ]);
      // O recibo não traz preço: a base também não o guarda (REQ-38).
      expect(JSON.stringify(resposta.consulta)).not.toMatch(/centavos|valor|total/i);
    });

    it.each([
      ["consulta_vazia", "consulta.erro.vazia"],
      ["servico_duplicado", "consulta.erro.sistema"],
      ["sem_sessao", "entrar.erro.sessao"],
    ])("lê a recusa %s com a chave que o servidor mandou", (codigo, chave) => {
      expect(reduzirResposta({ ok: false, codigo, chave_i18n: chave })).toEqual({
        ok: false,
        codigo,
        chave,
        nome: null,
        servicoId: null,
      });
    });

    it("guarda o serviço que a RPC recusou, para a tela o poder nomear (REQ-37)", () => {
      const resposta = reduzirResposta({
        ok: false,
        codigo: "servico_invalido",
        chave_i18n: "consulta.erro.invalido",
        servico_id: P,
        nome_chave: "design_capa_contracapa",
      });
      expect(resposta).toMatchObject({
        ok: false,
        codigo: "servico_invalido",
        servicoId: P,
        nome: "design_capa_contracapa",
      });
    });

    it("cai na chave de reserva quando a resposta não traz nenhuma", () => {
      expect(reduzirResposta(null)).toMatchObject({
        ok: false,
        codigo: "sistema",
        chave: "consulta.erro.sistema",
      });
      expect(reduzirResposta({ ok: false })).toMatchObject({ ok: false, chave: "consulta.erro.sistema" });
    });

    it("não aceita como gravada uma resposta `ok` sem id de consulta", () => {
      expect(reduzirResposta({ ok: true, chave_i18n: "consulta.recebida.selo" })).toMatchObject({
        ok: false,
        codigo: "sistema",
      });
    });
  });

  it("a nota de com_aberta é informativa e não devolve escolha nenhuma", () => {
    const aberta = { consulta_id: P, criado_em: "2026-12-12T12:00:00Z" };
    expect(notaDaAberta(aberta)).toEqual(aberta);
    expect(notaDaAberta(null)).toBeNull();
    // O único valor que a nota tem é a data: nada de seleção nem de botão.
    expect(Object.keys(notaDaAberta(aberta) ?? {})).toEqual(["consulta_id", "criado_em"]);
  });
});
