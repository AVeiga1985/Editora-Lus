import type { QrDoPix } from "@/lib/pix/qr";

/**
 * O QR do Pix como string SVG — o formato que um leitor óptico desenharia e
 * que a verificação lê.
 *
 * A tela **não** usa isto: `components/pedido/qr-do-pix.tsx` desenha o mesmo
 * `<svg>` como React, a partir dos mesmos dados. Este serializador existe
 * porque há consumidores que não têm React à mão — o teste de browser e
 * qualquer ferramenta que queira o ficheiro —, e porque uma segunda forma de
 * montar o SVG seria uma segunda verdade sobre a mesma matriz.
 *
 * Tudo o que entra na string já passou por `lerMatriz` (`lib/pix/qr.ts`):
 * nenhum texto do chamador chega aqui, e por isso não há o que escapar.
 */

/**
 * A margem padrão de respiro do QR, em módulos — a *quiet zone* que o padrão
 * do QR exige em volta dos módulos para um leitor óptico o fixar.
 *
 * São dois desenhos que a desenham, e ambos precisam dela: o `<svg>` React de
 * `components/pedido/qr-do-pix.tsx` e a string de `svgDoQr`. O DESIGN §`qr`
 * dá ao cartão 7 px de `padding` sobre `#FFFFFF`; este respiro é o do próprio
 * código, e sem ele o QR encosta à moldura de tinta. Um default diferente nos
 * dois desenhos seria uma segunda verdade sobre o mesmo BR Code.
 */
export const MARGEM_DO_QR = 2;

export function caminhoDoQr(qr: QrDoPix, margem = MARGEM_DO_QR): { total: number; caminho: string } {
  const { lado, modulos } = qr;
  const espaco = Number.isInteger(margem) && margem > 0 ? margem : 0;
  const total = lado + espaco * 2;

  // Cada linha contígua de módulos escuros vira um `hN` (largura N), no meio
  // da sua linha de grelha: a forma mais curta de um QR em SVG.
  //
  // R1 (code review 2026-12-18): a linha tem de cobrir a **sua** linha da
  // grelha, e um `stroke` de 1 centrado em `linha + 0.5` cobre metade da
  // linha de cima e metade da de baixo — o QR saía com os pixels trocados e
  // nenhum teste o via (só o `test.fixme` descodificava). O caminho agora é o
  // de um rectângulo por segmento: `M x y h w v 1 h -w z`, com `fill` e o
  // `y` inteiro da linha.
  const partes: string[] = [];
  for (let linha = 0; linha < lado; linha += 1) {
    let coluna = 0;
    while (coluna < lado) {
      if (modulos[linha * lado + coluna] !== 1) {
        coluna += 1;
        continue;
      }
      let fim = coluna;
      while (fim < lado && modulos[linha * lado + fim] === 1) fim += 1;
      partes.push(`M${coluna + espaco} ${linha + espaco}h${fim - coluna}v1h-${fim - coluna}z`);
      coluna = fim;
    }
  }

  return { total, caminho: partes.join("") };
}

export function svgDoQr(qr: QrDoPix, { margem = MARGEM_DO_QR }: { margem?: number } = {}): string {
  const { total, caminho } = caminhoDoQr(qr, margem);

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" ` +
    `shape-rendering="crispEdges">` +
    `<path fill="#FFFFFF" d="M0 0h${total}v${total}H0z"/>` +
    (caminho ? `<path fill="#000000" d="${caminho}"/>` : "") +
    `</svg>`
  );
}
