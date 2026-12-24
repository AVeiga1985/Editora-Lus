"use client";

import { useEffect, useId, useRef } from "react";

import type { ChavesDaTela } from "@/lib/i18n";

type Props = {
  aberto: boolean;
  clienteNome: string;
  enviando: boolean;
  textos: ChavesDaTela;
  onCancelar: () => void;
  onConfirmar: () => void;
};

export default function DialogoEncerrar({
  aberto,
  clienteNome,
  enviando,
  textos,
  onCancelar,
  onConfirmar,
}: Props) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const tituloId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (aberto && !dialog.open) {
      dialog.showModal();
    } else if (!aberto && dialog.open) {
      dialog.close();
    }
  }, [aberto]);

  const titulo = (textos["admin.suporte.encerrar_dialog_titulo"] ?? "").replace(
    "{cliente}",
    clienteNome || "cliente",
  );

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!enviando) onCancelar();
      }}
      onClose={() => {
        if (aberto && !enviando) onCancelar();
      }}
      aria-labelledby={tituloId}
      className="m-auto w-full max-w-md rounded-[2px] border border-rule bg-paper p-6 text-ink backdrop:bg-ink/30"
    >
      <h2 id={tituloId} className="font-serif text-[20px] font-medium leading-snug">
        {titulo}
      </h2>
      <p className="mt-3 text-[14px] leading-relaxed text-ink-2">
        {textos["admin.suporte.encerrar_dialog_corpo"]}
      </p>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onCancelar}
          disabled={enviando}
          className="min-h-10 rounded-[2px] border border-rule-2 bg-transparent px-4 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:bg-paper-3 disabled:opacity-50"
        >
          {textos["admin.suporte.encerrar_dialog_cancelar"]}
        </button>
        <button
          type="button"
          onClick={onConfirmar}
          disabled={enviando}
          className="min-h-10 rounded-[2px] border border-ink bg-ink px-4 font-mono text-[10.5px] uppercase tracking-[0.1em] text-paper hover:opacity-90 disabled:opacity-50"
        >
          {enviando
            ? textos["admin.suporte.encerrando"]
            : textos["admin.suporte.encerrar_dialog_confirmar"]}
        </button>
      </div>
    </dialog>
  );
}
