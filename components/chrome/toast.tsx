"use client";

import { useEffect, useRef } from "react";

/**
 * O toast do sistema (E01-REQ-64, DESIGN §components.toast): barra fixa no
 * pé, fundo tinta, texto papel, mono 11 px, `role="status"` — 6 s, fecho por
 * Esc e por botão.
 *
 * O nó `role="status"` vive sempre montado: a região tem de existir **antes**
 * da mensagem, senão os leitores de ecrã perdem o anúncio (a lição do recibo
 * da consulta). O CSS esconde-o por `transform`/`opacity`, nunca por
 * `display:none`, e o `data-aberto` liga a mensagem ao desenho. Com movimento
 * reduzido, o `@media (prefers-reduced-motion)` global zera a transição: o
 * toast aparece sem deslizar.
 *
 * É só para o que o servidor confirmou; a falha mora num `role="alert"` com
 * foco, não aqui.
 */
type Props = {
  /** A mensagem confirmada pelo servidor, já na língua da página; `null` repousa. */
  mensagem: string | null;
  /** O rótulo do botão de fechar («Fechar», do catálogo). */
  rotuloFechar: string;
  onFechar: () => void;
};

const SEIS_SEGUNDOS = 6000;

export default function Toast({ mensagem, rotuloFechar, onFechar }: Props) {
  const aberto = mensagem !== null;

  // O callback mais recente num ref: o relógio conta da mensagem, não do
  // render — um painel que redesenhe (router.refresh()) não reinicia os 6 s.
  const aoFecharRef = useRef(onFechar);
  useEffect(() => {
    aoFecharRef.current = onFechar;
  }, [onFechar]);

  // 6 s a contar da mensagem: cada mensagem nova reinicia o relógio.
  useEffect(() => {
    if (!aberto) return;
    const temporizador = window.setTimeout(() => aoFecharRef.current(), SEIS_SEGUNDOS);
    return () => window.clearTimeout(temporizador);
  }, [aberto, mensagem]);

  // Esc fecha — mas só enquanto há mensagem, para não roubar o Esc dos
  // diálogos.
  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") aoFecharRef.current();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  return (
    <div className="m-toast" data-toast data-aberto={aberto || undefined}>
      {/* A região viva persistente: nunca desmonta, só troca o texto. */}
      <p role="status" aria-live="polite" data-toast-mensagem>
        {aberto ? mensagem : ""}
      </p>
      {aberto ? (
        <button type="button" className="m-toast__fechar" onClick={onFechar}>
          {rotuloFechar}
        </button>
      ) : null}
    </div>
  );
}
