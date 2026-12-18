"use client";

import Dialogo from "@/components/chrome/dialogo";
import { preencher, type Locale, reais } from "@/lib/i18n";
import type { RefObject } from "react";

/**
 * A confirmação do aviso de pagamento (E01-REQ-62, DESIGN §components.dialog):
 * o diálogo que repete — em linhas rótulo/valor — o número do pedido, o valor
 * gravado e se há comprovante anexado, antes dos botões. Quem confirma vê o
 * que vai junto; abrir não faz pedido nenhum (o aviso só sai de «Enviar o
 * aviso»).
 *
 * «Cancelar» à esquerda com o foco inicial (a ação principal é determinante);
 * «Enviar o aviso» à direita, no vermelho do sistema.
 */
type Props = {
  aberto: boolean;
  onFechar: () => void;
  onConfirmar: () => void;
  /** O gatilho («Já fiz o pagamento») para devolver-lhe o foco. */
  origem: RefObject<HTMLButtonElement | null>;
  /** O bloco de estado do painel, quando o gatilho desmonta em `em_analise`. */
  destinoFallback: RefObject<HTMLElement | null>;
  numero: number | string | null;
  valorCentavos: number;
  /** A linha do comprovante: o nome escolhido, o já enviado, ou «Sem comprovante». */
  linhaComprovante: string;
  locale: Locale;
  textos: Record<string, string>;
  aEnviar?: boolean;
};

export default function ConfirmarAviso({
  aberto,
  onFechar,
  onConfirmar,
  origem,
  destinoFallback,
  numero,
  valorCentavos,
  linhaComprovante,
  locale,
  textos,
  aEnviar = false,
}: Props) {
  const t = (chave: string) => textos[chave] ?? chave;

  return (
    <Dialogo
      aberto={aberto}
      onFechar={onFechar}
      rotuloId="confirmar-aviso-titulo"
      origem={origem}
      destinoFallback={destinoFallback}
      fechavel={!aEnviar}
    >
      <p id="confirmar-aviso-titulo" className="m-dialog__titulo">
        {t("pedido.confirmar.titulo")}
      </p>
      <dl className="m-dialog__linhas" data-confirmar-linhas>
        <div className="m-dialog__linha">
          <dt className="m-dialog__rotulo">{t("pedido.confirmar.numero")}</dt>
          <dd className="m-dialog__valor">
            {preencher(t("pedido.ficha.numero"), { numero: numero ?? "—" })}
          </dd>
        </div>
        <div className="m-dialog__linha">
          <dt className="m-dialog__rotulo">{t("pedido.confirmar.valor")}</dt>
          <dd className="m-dialog__valor">{reais(valorCentavos, locale)}</dd>
        </div>
        <div className="m-dialog__linha">
          <dt className="m-dialog__rotulo">{t("pedido.confirmar.comprovante")}</dt>
          <dd className="m-dialog__valor">{linhaComprovante}</dd>
        </div>
      </dl>
      <div className="m-dialog__acoes">
        <button
          type="button"
          className="m-button m-button--quiet"
          disabled={aEnviar}
          data-foco-inicial
          data-confirmar-cancelar
          onClick={onFechar}
        >
          {t("comum.cancelar")}
        </button>
        <button
          type="button"
          className="m-button m-button--primary"
          disabled={aEnviar}
          aria-busy={aEnviar || undefined}
          data-enviar-aviso
          onClick={onConfirmar}
        >
          {aEnviar ? t("pedido.aviso.enviando") : t("pedido.confirmar.enviar")}
        </button>
      </div>
    </Dialogo>
  );
}
