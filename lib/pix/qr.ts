import QRCode from "qrcode";

/**
 * Gera o SVG do QR Code do Pix (172×172, sem margens excessivas) no servidor
 * a partir do BR Code gravado em `app.pedidos.pix_codigo`.
 */
export async function gerarQrSvg(codigo: string): Promise<string> {
  return QRCode.toString(codigo, {
    type: "svg",
    width: 172,
    margin: 1,
  });
}
