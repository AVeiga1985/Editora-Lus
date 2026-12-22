"use client";

import { useEffect } from "react";

import type { ChavesDaTela } from "@/lib/i18n";

const CONFETES = [
  { tx: "-180px", ty: "-140px", rot: "210deg", cor: "var(--signal)" },
  { tx: "170px", ty: "-150px", rot: "-190deg", cor: "var(--ink)" },
  { tx: "-120px", ty: "-200px", rot: "140deg", cor: "var(--rule-2)" },
  { tx: "110px", ty: "-210px", rot: "-120deg", cor: "var(--signal)" },
  { tx: "-220px", ty: "60px", rot: "300deg", cor: "var(--ink)" },
  { tx: "220px", ty: "70px", rot: "-270deg", cor: "var(--signal)" },
  { tx: "-90px", ty: "160px", rot: "180deg", cor: "var(--rule-2)" },
  { tx: "95px", ty: "155px", rot: "-160deg", cor: "var(--ink)" },
];

type Props = {
  visivel: boolean;
  onFechar: () => void;
  textos: ChavesDaTela;
};

/**
 * Overlay de celebração da primeira abertura do livro (E04-REQ-04).
 * Dispensável ao clicar fora do cartão central ou com Esc.
 * Respeita `prefers-reduced-motion` (motion-reduce:hidden nas partículas).
 */
export default function CelebracaoEstreia({ visivel, onFechar, textos }: Props) {
  const t = (chave: string) => textos[chave] ?? chave;

  useEffect(() => {
    if (!visivel) return;
    const aoTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", aoTecla);
    return () => window.removeEventListener("keydown", aoTecla);
  }, [visivel, onFechar]);

  if (!visivel) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebracao-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-ink/55 p-6"
      onClick={onFechar}
    >
      {/* Partículas decorativas (desativadas com prefers-reduced-motion) */}
      <div aria-hidden="true" className="pointer-events-none motion-reduce:hidden">
        {CONFETES.map((c, idx) => (
          <span
            key={idx}
            className="absolute left-1/2 top-1/2 h-3.5 w-2 rounded-[1px]"
            style={{
              backgroundColor: c.cor,
              transform: `translate(calc(-50% + ${c.tx}), calc(-50% + ${c.ty})) rotate(${c.rot})`,
            }}
          />
        ))}
        <span
          className="absolute left-[18%] top-[24%] h-10 w-8 rounded-[50%_50%_45%_45%] border border-ink bg-signal-soft"
        />
        <span
          className="absolute right-[18%] top-[26%] h-10 w-8 rounded-[50%_50%_45%_45%] border border-ink bg-paper-2"
        />
      </div>

      <div
        className="relative z-10 w-full max-w-[420px] rounded-[2px] border border-ink bg-paper p-7 text-center text-ink shadow-[6px_6px_0_var(--ink)]"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-signal-text">
          {t("livro.celebracao.kicker")}
        </span>
        <h2
          id="celebracao-titulo"
          className="font-voice text-[28px] font-medium leading-[1.15]"
        >
          {t("livro.celebracao.titulo")}
        </h2>
        <div className="mt-5 flex flex-col items-center gap-3">
          <button
            type="button"
            className="m-button m-button--primary"
            onClick={onFechar}
          >
            {t("livro.celebracao.fechar")}
          </button>
          <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3">
            {t("livro.celebracao.dica")}
          </p>
        </div>
      </div>
    </div>
  );
}
