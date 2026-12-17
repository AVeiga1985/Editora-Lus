"use client";

import { BlocoPix, ComposicaoCongelada } from "@/components/pedido/ficha";
import type { FichaDoPedido } from "@/lib/dominio/pedido";
import { preencher, type Locale } from "@/lib/i18n";
import type { QrDoPix } from "@/lib/pix/qr";

/**
 * O pedido criado (`pedido_criado`, REQ-16, REQ-17, EXPERIENCE §`pedido-new`).
 *
 * A ficha aparece **depois** da resposta de `pedido_criar`, com o total que a
 * base gravou: é a dobradiça entre a composição e o pagamento. O valor do Pix é
 * o da ficha, nunca o que estava no ecrã — mesmo quando o total divergiu, o que
 * se mostra é o gravado (decisão 5).
 *
 * O título é o anúncio (`role="status"`, uma vez por resposta) e recebe o foco,
 * para quem lê com o teclado ou com o leitor de ecrã não ficar a adivinhar onde
 * o pedido nasceu.
 */
type Props = {
  ficha: FichaDoPedido;
  /** O QR do BR Code gravado, em dados; `null` quando o desenho falhou. */
  qrDados: QrDoPix | null;
  locale: Locale;
  textos: Record<string, string>;
  anuncio: string;
  chavePix: string | null;
  favorecido: string | null;
  banco: string | null;
};

export default function PedidoCriado({
  ficha,
  qrDados,
  locale,
  textos,
  anuncio,
  chavePix,
  favorecido,
  banco,
}: Props) {
  const t = (chave: string) => textos[chave] ?? chave;

  return (
    <section className="flex flex-col gap-4" aria-labelledby="pedido-criado-titulo" data-pedido-criado>
      <p className="m-label">{t("pedido.criado")}</p>
      <h2
        id="pedido-criado-titulo"
        tabIndex={-1}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="font-voice text-[clamp(24px,4vw,32px)] leading-[1.08] font-medium tracking-[-0.02em]"
        autoFocus
      >
        {preencher(t("pedido.titulo"), { numero: ficha.numero ?? "" })} · {anuncio}
      </h2>

      <ComposicaoCongelada ficha={ficha} locale={locale} textos={textos} />
      <BlocoPix
        ficha={ficha}
        textos={textos}
        chavePix={chavePix}
        favorecido={favorecido}
        banco={banco}
        qr={qrDados}
      />

      <p className="m-field__hint">{t("pedido.aguardando.nota")}</p>
      <a className="m-button m-button--primary" href={`/pedido/${ficha.id}`} data-abrir-pedido>
        {t("pedido.aguardando")} →
      </a>
    </section>
  );
}
