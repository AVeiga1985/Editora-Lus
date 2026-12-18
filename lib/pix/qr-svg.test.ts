import { describe, expect, it } from "vitest";

import { caminhoDoQr, svgDoQr } from "@/lib/pix/qr-svg";

/**
 * R2 (code review 2026-12-18): os testes do QR só viam `<svg`, o `viewBox` e
 * as cores. Um caminho desenhado meio módulo abaixo passava-os todos (foi o
 * que aconteceu: R1). Este ficheiro volta a **ler** o caminho e a reconstruir
 * a grelha — se um módulo escuro cair na linha errada, falha aqui.
 */
function grelhaDoCaminho(caminho: string, total: number): number[] {
  const grelha = new Array(total * total).fill(0);
  for (const segmento of caminho.match(/M[^M]*/g) ?? []) {
    const m = /^M(\d+) (\d+)h(\d+)v1h-(\d+)z$/.exec(segmento);
    if (!m) throw new Error(`segmento inesperado: ${segmento}`);
    const [, x, y, w, wVolta] = m;
    expect(Number(wVolta)).toBe(Number(w));
    for (let i = 0; i < Number(w); i += 1) {
      grelha[Number(y) * total + Number(x) + i] = 1;
    }
  }
  return grelha;
}

function qrDe(lado: number, modulos: number[]) {
  return { lado, modulos };
}

describe("caminhoDoQr — a grelha", () => {
  it("reconstrói uma matriz 4×4 com os módulos escuros na linha certa", () => {
    // 1 1 1 1
    // 0 1 0 1
    // 1 0 1 0
    // 0 0 1 1
    const modulos = [1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1];
    const { total, caminho } = caminhoDoQr(qrDe(4, modulos), 0);
    expect(total).toBe(4);
    expect(grelhaDoCaminho(caminho, 4)).toEqual(modulos);
  });

  it("respeita a margem: os módulos começam em (margem, margem)", () => {
    const modulos = [1, 0, 0, 1];
    const { total, caminho } = caminhoDoQr(qrDe(2, modulos), 2);
    expect(total).toBe(6);
    const grelha = grelhaDoCaminho(caminho, 6);
    // O módulo escuro (0,0) cai em (2,2) do SVG; (1,1) em (3,3).
    expect(grelha[2 * 6 + 2]).toBe(1);
    expect(grelha[3 * 6 + 3]).toBe(1);
    // Nenhum módulo escuro fora da grelha de dados.
    expect(grelha.filter(Boolean)).toHaveLength(2);
  });

  it("não desenha módulos em linhas diferentes das da matriz", () => {
    const modulos = new Array(9).fill(0);
    modulos[1] = 1; // só a linha 0, coluna 1
    const { caminho } = caminhoDoQr(qrDe(3, modulos), 0);
    const grelha = grelhaDoCaminho(caminho, 3);
    expect(grelha).toEqual(modulos);
  });

  it("o svgDoQr usa fill e não stroke (o traço era o desvio de meia linha)", () => {
    const modulos = [1, 1, 1, 1];
    const svg = svgDoQr(qrDe(2, modulos), { margem: 0 });
    expect(svg).toContain('fill="#000000"');
    expect(svg).not.toContain('stroke="#000000"');
  });
});
