import QRCode from "qrcode";

/**
 * O QR do Pix, desenhado **no servidor** a partir do BR Code gravado no pedido
 * (`app.pedidos.pix_codigo`) — o mesmo texto que o «Pix copia e cola» mostra.
 *
 * O que atravessa a fronteira servidor → browser são **dados**, não HTML: a
 * matriz de módulos do `qrcode` (`0`/`1`, mais o tamanho do lado), que o
 * componente desenha como um `<svg>` React. Uma string SVG a passar por
 * `dangerouslySetInnerHTML` seria HTML de terceiros a entrar no documento por
 * uma porta que ninguém revê; aqui não há string nenhuma, só números, e
 * `svgDoQr` (`lib/pix/qr-svg.ts`) só serializa o que já passou por esta
 * validação.
 *
 * Este módulo importa o `qrcode`, que é uma dependência de servidor: nada em
 * `components/` o importa — o componente recebe os dados por props.
 */

/** Quantos módulos tem o lado de um QR. A versão 40 do padrão é 177×177. */
const MAXIMO = 177;

/**
 * O QR de um BR Code, em dados puros.
 *
 * `modulos` vem em linha (`modulos[linha * lado + coluna]`), sem as margens
 * de respiro — quem desenha decide a margem, e assim o `<svg>` não depende
 * de nenhuma opção de um serializador de terceiros.
 */
export type QrDoPix = {
  /** O lado da matriz, em módulos. */
  lado: number;
  /** `1` para um módulo escuro, `0` para claro; `lado × lado` posições. */
  modulos: readonly number[];
};

/** A matriz que o `qrcode` devolve: `data` em linha e um lado quadrado. */
type Matriz = { size: number; data: Uint8Array };

/**
 * A mesma matriz, já validada. Um lado fora de `1..177` ou uma matriz que não
 * tenha `lado × lado` posições é um erro do gerador, não do chamador: rebenta
 * aqui, onde o chamador pode apanhar e seguir sem QR.
 */
export function lerMatriz({ size, data }: Matriz): QrDoPix {
  if (!Number.isInteger(size) || size < 1 || size > MAXIMO) {
    throw new RangeError(`Lado de QR inválido: ${size}.`);
  }
  if (data.length !== size * size) {
    throw new RangeError(`QR com ${data.length} módulos para um lado de ${size}.`);
  }
  const modulos = Array.from(data, (modulo) => (modulo === 1 ? 1 : 0));
  return { lado: size, modulos };
}

/**
 * O QR de um BR Code em dados. Os mesmos dados do `qrcode` com que a tela já
 * desenhava: correção de erros média (o BR Code é curto) e margem calculada
 * no desenho, não aqui.
 */
export async function gerarQrDados(codigo: string): Promise<QrDoPix> {
  const { modules } = QRCode.create(codigo, { errorCorrectionLevel: "M" });
  return lerMatriz({ size: modules.size, data: modules.data });
}
