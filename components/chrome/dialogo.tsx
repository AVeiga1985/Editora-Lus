"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";

/**
 * O diálogo do sistema (E01-REQ-63, DESIGN §components.dialog): `<dialog>`
 * nativo com `showModal()`/`close()`, `aria-modal="true"` e a classe
 * `.m-dialog` — borda de tinta, sombra dura `6px 6px 0`, largura máxima de
 * 440 px, backdrop de tinta a 42 %. Nenhuma classe Tailwind ad hoc.
 *
 * O controlo é por estado: `aberto` a verdadeiro chama `showModal()` e põe o
 * foco em `[data-foco-inicial]`; a falso chama `close()`. Esc (evento
 * `cancel`) e qualquer `close()` chegam ao painel por `onFechar`, que
 * sincroniza o estado.
 *
 * O foco devolve-se por referência, não por `document.activeElement` — o
 * Safari não foca botões ao clicar. Se `origem.current?.isConnected`
 * (cancelamento ou falha), o gatilho recebe o foco de volta; se o gatilho
 * desmontou (a transição para `em_analise` tira o botão «Já fiz o
 * pagamento»), o foco cai em `destinoFallback` — um bloco do painel com
 * `tabIndex={-1}`.
 */
type Props = {
  aberto: boolean;
  /** Chamado em Esc (`cancel`) e em `close`, para o painel sincronizar o estado. */
  onFechar: () => void;
  /** O `id` do título, para o `aria-labelledby`. */
  rotuloId: string;
  /** O gatilho que abriu o diálogo (ref do botão), para devolver-lhe o foco. */
  origem?: RefObject<HTMLElement | null>;
  /** Para onde vai o foco quando o gatilho já saiu do DOM. */
  destinoFallback?: RefObject<HTMLElement | null>;
  /** Enquanto o envio corre, Esc não fecha (o botão de cancelar também sai). */
  fechavel?: boolean;
  children: ReactNode;
};

export default function Dialogo({
  aberto,
  onFechar,
  rotuloId,
  origem,
  destinoFallback,
  fechavel = true,
  children,
}: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);

  // Guarda-se o callback mais recente num ref: o evento `close` pode chegar
  // fora de um render (Esc, `close()` do efeito), e o handler do React já está
  // ligado ao render corrente.
  const aoFecharRef = useRef(onFechar);
  const fechavelRef = useRef(fechavel);
  useEffect(() => {
    aoFecharRef.current = onFechar;
  }, [onFechar]);
  useEffect(() => {
    fechavelRef.current = fechavel;
  }, [fechavel]);

  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    if (aberto) {
      if (!el.open) el.showModal();
      const inicial = el.querySelector<HTMLElement>("[data-foco-inicial]");
      (inicial ?? el).focus();
    } else if (el.open) {
      el.close();
    }
  }, [aberto]);

  // Ouvintes nativos, e não props do React: os eventos `cancel` e `close` não
  // borbulham, e a ligação direta ao elemento vale em browser e em jsdom.
  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    const aoCancel = (evento: Event) => {
      if (!fechavelRef.current) {
        evento.preventDefault();
        return;
      }
      aoFecharRef.current();
    };
    const aoClose = () => {
      aoFecharRef.current();
      // Se o alerta de falha já recebeu o foco, não lho roubamos no `close`;
      // nos restantes casos (incluindo o body) vale o gatilho ou o fallback.
      const ativo = document.activeElement;
      const focoNoAlerta =
        ativo instanceof HTMLElement &&
        !el.contains(ativo) &&
        ativo.matches("[data-erro-painel], [role='alert']");
      if (focoNoAlerta) return;
      // Os refs são lidos no evento, não no render: se o gatilho desmontou,
      // o foco cai no bloco de estado do painel.
      const gatilho = origem?.current;
      if (gatilho?.isConnected) {
        gatilho.focus();
      } else {
        destinoFallback?.current?.focus();
      }
    };
    el.addEventListener("cancel", aoCancel);
    el.addEventListener("close", aoClose);
    return () => {
      el.removeEventListener("cancel", aoCancel);
      el.removeEventListener("close", aoClose);
    };
  }, [origem, destinoFallback]);

  return (
    <dialog
      ref={dialogo}
      aria-modal="true"
      aria-labelledby={rotuloId}
      className="m-dialog"
    >
      {children}
    </dialog>
  );
}
