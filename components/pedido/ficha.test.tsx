// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BlocoPix } from "@/components/pedido/ficha";
import type { FichaDoPedido } from "@/lib/dominio/pedido";
import { gerarQrDados } from "@/lib/pix/qr";
import { caminhoDoQr } from "@/lib/pix/qr-svg";
import { textos } from "@/lib/i18n";

/**
 * O bloco Pix (E01-REQ-59..61).
 *
 * O que este teste cobra:
 *   · o QR vem de **dados** do servidor e desenha o mesmo `pix_codigo` que o
 *     copia e cola mostra; sem QR, a nota aponta o copia e cola (nunca um QR
 *     inventado);
 *   · o nome acessível do QR nomeia o pedido (`role="img"`), e a chave fica
 *     com a classe do token `mono-display` — o CSS, não um `font-size` à
 *     parte;
 *   · cada alvo tem o **seu** botão e o **seu** aviso, num `role="status"`
 *     fora do botão, aos 2,8 s do DESIGN; a falha diz o que fazer;
 *   · o rodapé diz favorecido e banco — e nunca repete o valor;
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
  // R5: o CRC da fixture é o verdadeiro (crc16 do prefixo). Antes era
  // `6304ABCD` — quatro letras inventadas que nenhum leitor óptico aceitaria,
  // e os testes passavam porque nunca descodificavam.
  pix_codigo: "00020126580058BR.GOV.BCB.PIX0136face-cafe-faca-caco-fifi-faca-cafecefe5204000053039865406147.905802BR5907EDITORA6006BRASIL62070503***63044F0E",
  criado_em: "2026-12-17T10:00:00.000Z",
  pagamento_solicitado_em: null,
  pagamento_confirmado_em: null,
  cancelado_em: null,
  itens: [],
  ...extras,
});

function montar(extras: {
  chavePix?: string | null;
  favorecido?: string | null;
  banco?: string | null;
  ficha?: FichaDoPedido;
  qr?: Awaited<ReturnType<typeof gerarQrDados>> | null;
} = {}) {
  render(
    <BlocoPix
      ficha={extras.ficha ?? ficha()}
      textos={TEXTO}
      chavePix={extras.chavePix !== undefined ? extras.chavePix : "pagamentos@editoralus.com.br"}
      favorecido={extras.favorecido !== undefined ? extras.favorecido : "Editora LUS"}
      banco={"banco" in extras ? extras.banco : "Itaú"}
      qr={"qr" in extras ? extras.qr : null}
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

  it("o QR dos dados desenha o svg e nomeia o pedido no nome acessível", async () => {
    const qr = await gerarQrDados(ficha().pix_codigo as string);
    montar({ qr });
    const qrSvg = document.querySelector("[data-pix-qr] svg[role='img']");
    expect(qrSvg).toBeTruthy();
    // O nome é do catálogo, com o número do pedido e a alternativa de cópia.
    expect(qrSvg?.getAttribute("aria-label")).toBe(
      "Código Pix do pedido #4. Se preferir, copie a chave ou o código ao lado.",
    );
    expect(qrSvg?.getAttribute("aria-describedby")).toBe("pix-99999999-9999-4999-8999-999999999999-qr-legenda");
    expect(qrSvg?.getAttribute("viewBox")).toBe(`0 0 ${qr.lado + 4} ${qr.lado + 4}`);
    expect(qrSvg?.querySelector('path[fill="#FFFFFF"]')).toBeTruthy();
    expect(qrSvg?.querySelector('path[fill="#000000"]')?.getAttribute("d")).toBe(
      caminhoDoQr(qr, 2).caminho,
    );
    // O código à vista é o mesmo de que o QR nasceu.
    expect(document.querySelector("[data-pix-codigo]")?.textContent).toBe(ficha().pix_codigo);
  });

  it("sem número no pedido, o nome acessível do QR não deixa # nem espaço solto", async () => {
    const qr = await gerarQrDados(ficha().pix_codigo as string);
    montar({ ficha: ficha({ numero: null }), qr });
    const qrSvg = document.querySelector("[data-pix-qr] svg[role='img']");
    expect(qrSvg?.getAttribute("aria-label")).toBe(
      "Código Pix do pedido. Se preferir, copie a chave ou o código ao lado.",
    );
  });

  it("sem QR, a nota aponta o copia e cola em vez de um QR inventado", () => {
    montar({ qr: null });
    expect(document.querySelector("[data-pix-qr]")).toBeNull();
    const nota = document.querySelector("[data-pix-qr-ausente]");
    expect(nota?.textContent).toBe(TEXTO["pedido.pix.qr.indisponivel"]);
    expect(screen.getAllByText(TEXTO["pedido.pix.qr.indisponivel"]).length).toBe(1);
  });

  it("a chave leva a classe do token mono-display, não um font-size à parte", () => {
    montar({ qr: null });
    const chave = document.querySelector("[data-pix-chave]");
    expect(chave?.classList.contains("m-pix__chave")).toBe(true);
    expect((chave as HTMLElement).style.fontSize).toBe("");
  });

  it("cada alvo tem o seu aviso, que sai aos 2,8 s e não troca o rótulo do botão", async () => {
    vi.useFakeTimers();
    try {
      const escreveu = vi.fn<(texto: string) => Promise<void>>(async () => undefined);
      Object.assign(navigator, { clipboard: { writeText: escreveu } });
      const qr = await gerarQrDados(ficha().pix_codigo as string);
      montar({ qr });

      const regioesAntes = document.querySelectorAll("[role='status']");
      expect(regioesAntes.length).toBe(2);
      expect(Array.from(regioesAntes).every((el) => el.textContent === "")).toBe(true);
      expect(document.querySelectorAll("[data-aviso-copia]").length).toBe(0);

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.pix.a11y.copiar.chave"] }));
      });
      let avisos = document.querySelectorAll("[data-aviso-copia]");
      expect(avisos.length).toBe(1);
      expect(avisos[0].getAttribute("data-aviso-copia")).toBe("copiado");
      expect(avisos[0].textContent).toBe(TEXTO["pedido.pix.copiado.chave"]);
      // O rótulo não muda enquanto o aviso está aceso (E01-REQ-61).
      expect(screen.getByRole("button", { name: TEXTO["pedido.pix.a11y.copiar.chave"] })).toBeTruthy();

      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.pix.a11y.copiar.codigo"] }));
      });
      avisos = document.querySelectorAll("[data-aviso-copia]");
      expect(avisos.length).toBe(2);
      expect(avisos[1].textContent).toBe(TEXTO["pedido.pix.copiado.codigo"]);

      // 2,8 s do DESIGN: os dois avisos saem, cada um no seu tempo.
      act(() => {
        vi.advanceTimersByTime(2_800);
      });
      expect(document.querySelectorAll("[data-aviso-copia]").length).toBe(0);
      const regioesDepois = document.querySelectorAll("[role='status']");
      expect(regioesDepois.length).toBe(2);
      expect(Array.from(regioesDepois).every((el) => el.textContent === "")).toBe(true);
      expect(escreveu).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a falha da cópia diz o que fazer e seleciona o texto do alvo", async () => {
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn<(texto: string) => Promise<void>>(async () => {
          throw new Error("negado");
        }),
      },
    });
    const qr = await gerarQrDados(ficha().pix_codigo as string);
    montar({ qr });

    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.pix.a11y.copiar.codigo"] }));
    await waitFor(() => expect(document.querySelector("[data-aviso-copia='falhou']")).toBeTruthy());
    const aviso = document.querySelector("[data-aviso-copia='falhou']");
    expect(aviso?.textContent).toBe(TEXTO["pedido.pix.copiar.falhou"]);
    // O texto do alvo fica selecionado, para um Ctrl+C manual resolver.
    const selecao = window.getSelection();
    expect(selecao?.toString()).toBe(ficha().pix_codigo);
  });

  it("o rodapé diz favorecido e banco, e nunca repete o valor", () => {
    montar({ qr: null });
    const rodape = document.querySelector("[data-pix-rodape]");
    expect(rodape?.textContent).toContain("Editora LUS");
    expect(rodape?.textContent).toContain("Itaú");
    expect(rodape?.textContent).not.toMatch(/R\$/);
    // R3: o valor aparece no bloco — no cabeçalho e na linha «gravado em …».
    // (A linha voltou ao recibo nesta revisão; o assert antigo contava 1
    // porque a linha tinha sido apagada em silêncio.)
    const textos = document.querySelector("[data-pix]")?.textContent ?? "";
    expect(textos.match(/R\$/g)?.length).toBe(2);
    expect(document.querySelector("[data-gravado-em]")?.textContent).toContain("R$");
  });

  it("sem banco gravado, o rodapé fica só com o favorecido", () => {
    montar({ qr: null, banco: null });
    const rodape = document.querySelector("[data-pix-rodape]");
    expect(rodape?.textContent).toContain("Editora LUS");
    expect(rodape?.textContent).not.toContain(TEXTO["pedido.pix.banco"]);
  });

  it("sem chave na base, o bloco diz o que falta em vez de um Pix sem chave", () => {
    montar({ chavePix: null, favorecido: null, banco: null, qr: null });
    expect(document.querySelector("[data-pix-ausente]")).toBeTruthy();
    expect(screen.queryByText(TEXTO["pedido.pix.chave"])).toBeNull();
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
