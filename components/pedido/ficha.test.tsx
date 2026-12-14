// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { BlocoPix } from "@/components/pedido/ficha";
import type { FichaDoPedido } from "@/lib/dominio/pedido";
import { textos } from "@/lib/i18n";

/**
 * O bloco Pix (REQ-17, revisão iteração 2 — achado 1/5).
 *
 * O que este teste cobra:
 *   · a linha "gravados em" diz o total **uma** vez — `reais()` já traz o "R$",
 *     e o texto não o repete;
 *   · a chave Pix e o favorecido aparecem; sem chave na base, o bloco diz o
 *     que falta em vez de desenhar um Pix a que falta a chave;
 *   · fora de `pendente` o bloco não existe: mostrar um código a quem já
 *     avisou é pedir o pagamento duas vezes.
 */

afterEach(() => {
  cleanup();
});

const TEXTO = textos("pt") as Record<string, string>;

const ficha = (extras: Partial<FichaDoPedido> = {}): FichaDoPedido => ({
  id: "99999999-9999-4999-8999-999999999999",
  numero: 4,
  estado: "pendente",
  inclui_criacao: true,
  valor_base_centavos: 14790,
  valor_total_centavos: 34190,
  pix_codigo: "00020126",
  criado_em: "2026-12-17T10:00:00.000Z",
  pagamento_solicitado_em: null,
  pagamento_confirmado_em: null,
  cancelado_em: null,
  itens: [],
  ...extras,
});

function montar(extras: { chavePix?: string | null; favorecido?: string | null; ficha?: FichaDoPedido } = {}) {
  render(
    <BlocoPix
      ficha={extras.ficha ?? ficha()}
      textos={TEXTO}
      chavePix={extras.chavePix !== undefined ? extras.chavePix : "pagamentos@editoralus.com.br"}
      favorecido={extras.favorecido !== undefined ? extras.favorecido : "Editora LUS"}
    />,
  );
}

describe("BlocoPix", () => {
  it("diz o valor, a chave e o favorecido de um pedido pendente", () => {
    montar();
    expect(screen.getByText("R$ 341,90")).toBeTruthy();
    expect(screen.getByText("pagamentos@editoralus.com.br")).toBeTruthy();
    expect(screen.getByText(`${TEXTO["pedido.pix.favorecido"]}: Editora LUS`)).toBeTruthy();
  });

  it("a linha 'gravados em' diz o total uma vez, sem R$ R$", () => {
    montar();
    const linha = document.querySelector("[data-gravado-em]");
    expect(linha).toBeTruthy();
    const texto = linha?.textContent ?? "";
    // `reais()` usa espaço inquebrável depois do cifrão.
    expect(texto).toMatch(/R\$\s341,90/);
    expect((texto.match(/R\$/g) ?? []).length).toBe(1);
  });

  it("sem chave na base, o bloco diz o que falta em vez de um Pix sem chave", () => {
    montar({ chavePix: null, favorecido: null });
    expect(document.querySelector("[data-pix-ausente]")).toBeTruthy();
    expect(screen.queryByText(TEXTO["pedido.pix.chave"])).toBeNull();
  });

  it("desenha o QR Code SVG quando qrSvg é fornecido", () => {
    render(
      <BlocoPix
        ficha={ficha()}
        textos={TEXTO}
        chavePix="11999990000"
        favorecido="Editora Lus"
        qrSvg="<svg viewBox='0 0 10 10'></svg>"
      />,
    );
    expect(document.querySelector("[data-pix-qr] svg")).toBeTruthy();
  });

  it("fora de pendente, o bloco não existe", () => {
    montar({
      ficha: ficha({
        estado: "em_analise",
        pagamento_solicitado_em: "2026-12-17T11:00:00Z",
      }),
    });
    expect(document.querySelector("[data-pix]")).toBeNull();
  });
});
