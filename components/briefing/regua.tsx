"use client";

import { CATALOGO_PERGUNTAS_BRIEFING } from "@/lib/dominio/briefing";
import { preencher, type ChavesDaTela } from "@/lib/i18n";

export type PropsDaRegua = {
  /** Pergunta atualmente aberta (1..22). */
  perguntaAtual: number;
  /** Conjunto de números de pergunta já gravados no servidor (1..22). */
  respondidas: ReadonlySet<number>;
  /** Ao clicar numa posição já respondida. */
  aoAbrirPergunta: (numero: number) => void;
  textos: ChavesDaTela;
};

/**
 * Régua de 22 posições do briefing (E02-REQ-17..21).
 *
 * - Respondida: tinta (`bg-ink text-paper`), clicável para reabrir em edição.
 * - Atual: vermelho (`bg-signal text-paper`), com `aria-current="step"`.
 * - Reaberta (feita + atual): mantém anel de tinta e marcação de foco atual em
 *   vermelho com `aria-current="step"`.
 * - Futura: papel-3 (`bg-paper-3 text-ink-3`), não clicável.
 */
export function ReguaDoBriefing({
  perguntaAtual,
  respondidas,
  aoAbrirPergunta,
  textos,
}: PropsDaRegua) {
  const t = (chave: string) => textos[chave] ?? chave;

  return (
    <nav
      aria-label={t("briefing.regua.nav")}
      className="w-full md:w-[220px] md:shrink-0"
    >
      <ol className="flex flex-wrap gap-1.5 md:flex-col md:gap-1">
        {CATALOGO_PERGUNTAS_BRIEFING.map((item) => {
          const numero = item.numero;
          const isAtual = numero === perguntaAtual;
          const isFeita = respondidas.has(numero);
          const rotuloCurto = t(`briefing.${item.codigo}.label`);
          const numeroFormatado = String(numero).padStart(2, "0");

          const ariaLabel = isAtual
            ? preencher(t("briefing.regua.atual"), { n: numero })
            : isFeita
              ? preencher(t("briefing.regua.feita"), { n: numero })
              : preencher(t("briefing.regua.futura"), { n: numero });

          const classesBase =
            "flex items-center justify-center md:justify-start gap-2 rounded-[2px] border font-mono text-[12px] leading-none transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus min-h-[44px] min-w-[44px] md:w-full md:px-2.5 md:py-2";

          const classesEstado = isAtual && isFeita
            ? "border-ink bg-signal text-paper ring-1 ring-ink"
            : isAtual
              ? "border-signal bg-signal text-paper"
              : isFeita
                ? "border-ink bg-ink text-paper hover:opacity-90"
                : "border-rule bg-paper-3 text-ink-3 cursor-default";

          if (isFeita && !isAtual) {
            return (
              <li key={numero}>
                <button
                  type="button"
                  onClick={() => aoAbrirPergunta(numero)}
                  aria-label={`${ariaLabel} — ${rotuloCurto}`}
                  className={`${classesBase} ${classesEstado} cursor-pointer`}
                >
                  <span className="tabular-nums font-medium">{numeroFormatado}</span>
                  <span className="hidden md:inline truncate text-[11px]">{rotuloCurto}</span>
                </button>
              </li>
            );
          }

          return (
            <li key={numero} aria-current={isAtual ? "step" : undefined}>
              <span className={`${classesBase} ${classesEstado}`}>
                <span className="sr-only">{`${ariaLabel} — ${rotuloCurto}`}</span>
                <span aria-hidden="true" className="tabular-nums font-medium">
                  {numeroFormatado}
                </span>
                <span aria-hidden="true" className="hidden md:inline truncate text-[11px]">
                  {rotuloCurto}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
