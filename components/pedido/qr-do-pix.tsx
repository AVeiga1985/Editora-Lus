import type { QrDoPix } from "@/lib/pix/qr";

/**
 * O QR do BR Code gravado (E01-REQ-59, E01-REQ-60).
 *
 * Desenha o `<svg>` a partir dos dados que o servidor entregou (`QrDoPix`):
 * nenhum HTML de terceiros entra no documento, e os módulos escuros saem como
 * um único `<path>` — a mesma forma que `svgDoQr` serializa, aqui em React.
 *
 * O papel é **branco fixo**, não `--paper` (DESIGN §`qr`): no tema escuro o
 * papel da tela é quase-preto e um leitor óptico perde o contraste. Por isso o
 * fundo vive na folha `.m-pix__qr`, com `#FFFFFF` literal, e não num token de
 * tema que uma próxima mudança de paleta poderia inverter.
 */
const MARGEM = 2;

export function QrDoPixSvg({ qr, nome }: { qr: QrDoPix; nome: string }) {
  const { lado, modulos } = qr;
  const total = lado + MARGEM * 2;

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
      partes.push(`M${coluna + MARGEM} ${linha + MARGEM + 0.5}h${fim - coluna}`);
      coluna = fim;
    }
  }

  return (
    <svg
      className="m-pix__qr-svg"
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={nome}
      data-pix-qr-svg
    >
      <path fill="#FFFFFF" d={`M0 0h${total}v${total}H0z`} />
      {/* Um QR sem módulos escuros não existe (a matriz tem sempre o padrão
          de posição); o `<path>` vazio é só para o tipo não mentir. */}
      {partes.length > 0 ? <path stroke="#000000" d={partes.join("")} /> : null}
    </svg>
  );
}
