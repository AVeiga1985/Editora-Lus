import { describe, expect, it } from "vitest";

import { gerarQrDados, lerMatriz } from "@/lib/pix/qr";
import { caminhoDoQr, MARGEM_DO_QR, svgDoQr } from "@/lib/pix/qr-svg";

/**
 * O gerador do QR e o seu serializador (E01-REQ-59, E01-REQ-60).
 *
 * O que este teste cobra:
 *   · `gerarQrDados` devolve uma matriz quadrada de 0/1, válida pelo tamanho;
 *   · a matriz validada nunca aceita um lado fora dos limites do padrão nem
 *     uma matriz que não fecha o quadrado;
 *   · `svgDoQr` serializa números — fundo branco, módulos escuros, sem texto
 *     de fora — e a mesma matriz dá a mesma string (e uma diferente, outra).
 */

const CODIGO = "00020126580058BR.GOV.BCB.PIX0136face-cafe-faca-caco-fifi-faca-cafecefe5204000053039865406147.905802BR5907EDITORA6006BRASIL62070503***6304ABCD";

describe("gerarQrDados", () => {
  it("devolve uma matriz quadrada de 0/1 para um BR Code", async () => {
    const qr = await gerarQrDados(CODIGO);
    expect(qr.lado).toBeGreaterThanOrEqual(21); // versão 1 do padrão
    expect(qr.lado).toBeLessThanOrEqual(177);
    expect(qr.modulos.length).toBe(qr.lado * qr.lado);
    expect(qr.modulos.every((m) => m === 0 || m === 1)).toBe(true);
    // Um QR de verdade tem módulos escuros: o gerador não devolve papel em branco.
    expect(qr.modulos.some((m) => m === 1)).toBe(true);
  });

  it("a mesma entrada dá a mesma matriz (o QR do pedido não muda)", async () => {
    const [a, b] = await Promise.all([gerarQrDados(CODIGO), gerarQrDados(CODIGO)]);
    expect(a).toEqual(b);
  });
});

describe("lerMatriz", () => {
  it("recusa um lado fora dos limites do padrão", () => {
    expect(() => lerMatriz({ size: 0, data: new Uint8Array(0) })).toThrow(RangeError);
    expect(() => lerMatriz({ size: 178, data: new Uint8Array(178 * 178) })).toThrow(RangeError);
  });

  it("recusa uma matriz que não fecha o quadrado", () => {
    expect(() => lerMatriz({ size: 3, data: new Uint8Array(8) })).toThrow(RangeError);
  });
});

describe("svgDoQr", () => {
  it("serializa a matriz num svg quadrado, fundo branco e módulos escuros", async () => {
    const qr = await gerarQrDados(CODIGO);
    const svg = svgDoQr(qr, { margem: 2 });
    const total = qr.lado + 4;
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain(`viewBox="0 0 ${total} ${total}"`);
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain('fill="#FFFFFF"');
    // R1: os módulos escuros são `fill` (um rectângulo por segmento), não um
    // traço — o traço de 1 corria meio módulo abaixo da linha que devia pintar.
    expect(svg).toContain('fill="#000000"');
    expect(svg).not.toContain('stroke="#000000"');
    // Nenhum texto de fora entra na string: só números e caminhos.
    expect(svg).not.toContain("<text");
    expect(svg).not.toContain("<script");
  });

  it("a mesma matriz dá a mesma string; outra matriz, outra string", async () => {
    const [a, b] = await Promise.all([gerarQrDados(CODIGO), gerarQrDados("outro-codigo")]);
    expect(svgDoQr(a)).toBe(svgDoQr(a));
    expect(svgDoQr(a)).not.toBe(svgDoQr(b));
  });

  it("rejeita entrada vazia em gerarQrDados", async () => {
    await expect(gerarQrDados("")).rejects.toThrow();
  });

  it("caminhoDoQr força margem 0 para valores negativos ou não inteiros", async () => {
    const qr = await gerarQrDados(CODIGO);
    expect(caminhoDoQr(qr, -1).total).toBe(qr.lado);
    expect(caminhoDoQr(qr, 1.5).total).toBe(qr.lado);
  });

  it("sem margem pedida, os dois desenhos usam a mesma quiet zone (MARGEM_DO_QR)", async () => {
    const qr = await gerarQrDados(CODIGO);
    // O default é o da constante, e não 0: um QR encostado à moldura de tinta
    // perde a quiet zone que o leitor óptico precisa (E01-REQ-60).
    expect(MARGEM_DO_QR).toBeGreaterThan(0);
    const total = qr.lado + MARGEM_DO_QR * 2;
    expect(caminhoDoQr(qr).total).toBe(total);
    expect(svgDoQr(qr)).toContain(`viewBox="0 0 ${total} ${total}"`);
    // O caminho começa na margem, nunca em 0 (o primeiro módulo não cola ao bordo).
    expect(caminhoDoQr(qr).caminho.startsWith(`M${MARGEM_DO_QR} `)).toBe(true);
  });
});
