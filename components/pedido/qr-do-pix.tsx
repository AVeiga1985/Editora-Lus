import type { QrDoPix } from "@/lib/pix/qr";
import { caminhoDoQr, MARGEM_DO_QR } from "@/lib/pix/qr-svg";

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
export function QrDoPixSvg({
  qr,
  nome,
  descritoPor,
}: {
  qr: QrDoPix;
  nome: string;
  descritoPor?: string;
}) {
  const { total, caminho } = caminhoDoQr(qr, MARGEM_DO_QR);

  return (
    <svg
      className="m-pix__qr-svg"
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={nome}
      aria-describedby={descritoPor}
      data-pix-qr-svg
    >
      <path fill="#FFFFFF" d={`M0 0h${total}v${total}H0z`} />
      {/* Um QR sem módulos escuros não existe (a matriz tem sempre o padrão
          de posição); o `<path>` vazio é só para o tipo não mentir.
          R1: `fill`, não `stroke` — o caminho já é um rectângulo por segmento
          (`v1 h-w z`), e o traço de 1 corria meio módulo abaixo. */}
      {caminho ? <path fill="#000000" d={caminho} /> : null}
    </svg>
  );
}
