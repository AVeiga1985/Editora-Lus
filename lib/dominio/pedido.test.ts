import { describe, expect, it } from "vitest";

import {
  caminhoDoComprovante,
  estaPendente,
  extensaoDoComprovante,
  FORMATOS_DO_COMPROVANTE,
  LIMITE_DO_COMPROVANTE_BYTES,
  podeAvisarPagamento,
  podeCancelar,
  resumoDaComposicao,
  validarComprovante,
  type FichaDoPedido,
  type EstadoPedido,
} from "@/lib/dominio/pedido";

/**
 * As regras do pedido que não dependem de base (E01-REQ-19..22, REQ-51..53).
 *
 * `podeAvisarPagamento` e `podeCancelar` são a **mesma** regra que as RPCs
 * repetem (AD-20); se um dia divergirem, é aqui que se vê primeiro. O
 * comprovante é validado duas vezes — aqui, antes do envio, e em
 * `pedido_pix_gravar`/`arquivos_registar`, no servidor.
 */

const ficha = (estado: EstadoPedido, extras: Partial<FichaDoPedido> = {}): FichaDoPedido => ({
  id: "11111111-1111-4111-8111-111111111111",
  numero: 7,
  estado,
  inclui_criacao: true,
  valor_base_centavos: 14790,
  valor_total_centavos: 14790,
  pix_codigo: null,
  criado_em: "2026-12-17T10:00:00.000Z",
  pagamento_solicitado_em: null,
  pagamento_confirmado_em: null,
  cancelado_em: null,
  itens: [],
  ...extras,
});

describe("estaPendente", () => {
  it("só o estado `pendente` bloqueia a composição (REQ-19)", () => {
    expect(estaPendente(ficha("pendente"))).toBe(true);
    expect(estaPendente(ficha("em_analise"))).toBe(false);
    expect(estaPendente(ficha("cancelado"))).toBe(false);
    expect(estaPendente(null)).toBe(false);
    expect(estaPendente(undefined)).toBe(false);
  });
});

describe("podeAvisarPagamento", () => {
  it("só num pedido pendente e ainda não confirmado (REQ-20)", () => {
    expect(podeAvisarPagamento(ficha("pendente"))).toBe(true);
    expect(podeAvisarPagamento(ficha("em_analise"))).toBe(false);
    expect(podeAvisarPagamento(ficha("concluido"))).toBe(false);
    expect(podeAvisarPagamento(ficha("cancelado"))).toBe(false);
  });

  it("um pendente com pagamento confirmado já não pede aviso", () => {
    expect(podeAvisarPagamento(ficha("pendente", { pagamento_confirmado_em: "2026-12-17T11:00:00Z" }))).toBe(
      false,
    );
  });
});

describe("podeCancelar", () => {
  it("antes da confirmação, num pendente ou em análise (AD-20, REQ-21)", () => {
    expect(podeCancelar(ficha("pendente"))).toBe(true);
    expect(podeCancelar(ficha("em_analise"))).toBe(true);
  });

  it("não depois da confirmação nem depois de cancelado", () => {
    expect(podeCancelar(ficha("em_analise", { pagamento_confirmado_em: "2026-12-17T11:00:00Z" }))).toBe(false);
    expect(podeCancelar(ficha("pendente", { pagamento_confirmado_em: "2026-12-17T11:00:00Z" }))).toBe(false);
    expect(podeCancelar(ficha("cancelado"))).toBe(false);
    expect(podeCancelar(ficha("em_producao"))).toBe(false);
    expect(podeCancelar(ficha("concluido"))).toBe(false);
    expect(podeCancelar(null)).toBe(false);
  });
});

describe("validarComprovante", () => {
  it("aceita os três formatos até 10 MB (REQ-53)", () => {
    for (const formato of FORMATOS_DO_COMPROVANTE) {
      expect(validarComprovante({ type: formato, size: 1024 })).toEqual({ ok: true, formato });
    }
    expect(validarComprovante({ type: "application/pdf", size: LIMITE_DO_COMPROVANTE_BYTES })).toEqual({
      ok: true,
      formato: "application/pdf",
    });
  });

  it("normaliza o MIME que o browser manda com parâmetros", () => {
    expect(validarComprovante({ type: "IMAGE/PNG; charset=binary", size: 10 })).toEqual({
      ok: true,
      formato: "image/png",
    });
  });

  it("recusa o resto com o motivo por escrito", () => {
    expect(validarComprovante({ type: "application/msword", size: 100 })).toEqual({
      ok: false,
      erro: "comprovante.tipo",
    });
    expect(validarComprovante({ type: "", size: 100 })).toEqual({ ok: false, erro: "comprovante.tipo" });
  });

  it("recusa o que passa do limite, o que é zero e o que não é número", () => {
    expect(validarComprovante({ type: "application/pdf", size: LIMITE_DO_COMPROVANTE_BYTES + 1 })).toEqual({
      ok: false,
      erro: "comprovante.tamanho",
    });
    // 0 bytes é um download falhado, não um comprovante.
    expect(validarComprovante({ type: "application/pdf", size: 0 })).toEqual({
      ok: false,
      erro: "comprovante.tamanho",
    });
    expect(validarComprovante({ type: "application/pdf", size: Number.NaN })).toEqual({
      ok: false,
      erro: "comprovante.tamanho",
    });
  });
});

describe("extensaoDoComprovante / caminhoDoComprovante", () => {
  it("a extensão vem do MIME validado, não do nome do ficheiro", () => {
    expect(extensaoDoComprovante("application/pdf")).toBe("pdf");
    expect(extensaoDoComprovante("image/jpeg")).toBe("jpg");
    expect(extensaoDoComprovante("image/png")).toBe("png");
  });

  it("o caminho é `<uid>/<pedido>/comprovante/<uuid>.<ext>` (REQ-51)", () => {
    const uid = "8f1c0000-0000-4000-8000-000000000001";
    const pedido = "8f1c0000-0000-4000-8000-000000000002";
    const caminho = caminhoDoComprovante(uid, pedido, "pdf");
    expect(caminho.startsWith(`${uid}/${pedido}/comprovante/`)).toBe(true);
    expect(caminho.endsWith(".pdf")).toBe(true);
    // Dois envios nunca se sobrepõem.
    expect(caminhoDoComprovante(uid, pedido, "pdf")).not.toBe(caminho);
  });
});

describe("resumoDaComposicao", () => {
  const item = {
    servico_id: "8f1c0000-0000-4000-8000-000000000003",
    nome_chave: "servico.capa",
    valor_centavos: 8900,
    prazo_horas: null,
    ordem: 1,
  };

  it("classifica o que o pedido contém", () => {
    expect(resumoDaComposicao(ficha("pendente"))).toBe("livro");
    expect(resumoDaComposicao(ficha("pendente", { itens: [item] }))).toBe("livro_servicos");
    expect(resumoDaComposicao(ficha("pendente", { inclui_criacao: false, itens: [item] }))).toBe("servicos");
    expect(resumoDaComposicao(ficha("pendente", { inclui_criacao: false }))).toBe("vazio");
  });
});

import { eFiltroDeAtraso, filtroValido, TODOS_FILTROS_FILA } from "./pedido";

describe("filtroValido / eFiltroDeAtraso", () => {
  it("aceita todos os 11 filtros e cai em pagamento_realizado para entrada inválida", () => {
    expect(TODOS_FILTROS_FILA).toHaveLength(11);
    for (const f of TODOS_FILTROS_FILA) {
      expect(filtroValido(f)).toBe(f);
    }
    expect(filtroValido("invalido")).toBe("pagamento_realizado");
    expect(filtroValido(undefined)).toBe("pagamento_realizado");
  });

  it("identifica apenas os 3 filtros de atraso", () => {
    expect(eFiltroDeAtraso("blueprint_atrasado")).toBe(true);
    expect(eFiltroDeAtraso("criacao_livro_atrasada")).toBe(true);
    expect(eFiltroDeAtraso("servico_atrasado")).toBe(true);
    expect(eFiltroDeAtraso("pagamento_realizado")).toBe(false);
  });
});
