"use client";

import { guardarTema, temaPintado } from "./tema";

/**
 * Alternador de tema (DESIGN: "alternador de prova de tema" no chrome).
 *
 * Dois estados, como aconselha o Modern Web Guidance: "sistema" (nada
 * guardado) e o contrário do que está a renderizar. Voltar a coincidir com o
 * sistema apaga o valor guardado, para não fixar o tema contra mudanças
 * futuras do sistema operativo.
 *
 * Os dois rótulos vivem ambos no markup e o CSS (`app/globals.css`) mostra o
 * que corresponde ao tema pintado — o rótulo está certo mesmo sem JS e quando
 * o sistema operativo muda a meio.
 */
export default function AlternadorDeTema({ titulo }: { titulo: string }) {
  function alternar() {
    const sistema = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const destino = temaPintado() === "dark" ? "light" : "dark";
    guardarTema(destino === sistema ? null : destino);
  }

  return (
    <button type="button" className="m-button m-button--quiet" onClick={alternar} title={titulo}>
      <span data-tema="claro">
        {titulo} · <span aria-hidden="true">◐</span>
      </span>
      <span data-tema="escuro">
        {titulo} · <span aria-hidden="true">◑</span>
      </span>
    </button>
  );
}
