"use client";

import { useEffect, useRef } from "react";

import type { ChavesDaTela } from "@/lib/i18n";

export type PropsDialogEnvio = {
  aberto: boolean;
  enviando: boolean;
  offline?: boolean;
  erro: string | null;
  aoCancelar: () => void;
  aoConfirmar: () => void;
  textos: ChavesDaTela;
};

/**
 * Dialog nativo de confirmação para envio final das 22 respostas (E02/S2).
 *
 * - Usa `<dialog>` nativo com `showModal()`.
 * - Posiciona o foco programaticamente em «Cancelar» ao abrir (E02-REQ-40).
 * - ESC ou clique em «Cancelar» fecham sem enviar (E02-REQ-41..42).
 */
export function DialogEnvioBriefing({
  aberto,
  enviando,
  offline = false,
  erro,
  aoCancelar,
  aoConfirmar,
  textos,
}: PropsDialogEnvio) {
  const t = (chave: string) => textos[chave] ?? chave;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (aberto) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }
      cancelarRef.current?.focus();
    } else if (dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [aberto]);

  const aoEventoCancel = (evento: React.SyntheticEvent<HTMLDialogElement>) => {
    evento.preventDefault();
    if (!enviando) {
      aoCancelar();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={aoEventoCancel}
      onClose={() => {
        if (aberto && !enviando) {
          aoCancelar();
        }
      }}
      aria-labelledby="briefing-dialog-titulo"
      aria-describedby="briefing-dialog-descricao"
      className="m-auto w-[calc(100%-2rem)] max-w-[460px] rounded-[2px] border border-ink bg-paper p-6 text-ink backdrop:bg-ink/40"
    >
      <h2
        id="briefing-dialog-titulo"
        className="font-voice text-[24px] leading-[1.2] font-medium text-ink"
      >
        {t("briefing.dialog.titulo")}
      </h2>

      <p
        id="briefing-dialog-descricao"
        className="mt-3 text-[15px] leading-[1.55] text-ink-2"
      >
        {t("briefing.dialog.descricao")}
      </p>

      {aberto && offline ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-4 rounded-[2px] border-l-[3px] border-signal bg-signal-soft px-3 py-2 text-[14px] text-ink"
        >
          {t("briefing.offline")}
        </p>
      ) : null}

      {aberto && erro ? (
        <p
          role="alert"
          className="mt-4 rounded-[2px] border-l-[3px] border-signal bg-signal-soft px-3 py-2 text-[14px] text-ink"
        >
          {erro}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          ref={cancelarRef}
          type="button"
          onClick={aoCancelar}
          disabled={enviando}
          className="min-h-[44px] rounded-[2px] border border-ink bg-paper px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink hover:bg-paper-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-55"
        >
          {t("briefing.dialog.cancelar")}
        </button>

        <button
          type="button"
          onClick={aoConfirmar}
          disabled={enviando}
          className="min-h-[44px] rounded-[2px] bg-accent-fill px-5 font-mono text-[11px] uppercase tracking-[0.12em] text-accent-ink transition-transform hover:-translate-x-[1px] hover:-translate-y-[1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-55"
        >
          {enviando
            ? t("briefing.btn.enviandoFinal")
            : erro
              ? t("briefing.btn.tentarNovamente")
              : t("briefing.dialog.confirmar")}
        </button>
      </div>
    </dialog>
  );
}
