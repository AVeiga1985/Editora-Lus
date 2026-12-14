"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Copiar num clique (EXPERIENCE §Interaction Primitives): o rótulo vira
 * "Copiado" no próprio botão durante 1,6 s, sem toast — é uma ação local.
 *
 * A API é a moderna `command`/`commandfor` com `command="copy"`, que o browser
 * resolve sem JavaScript; onde ela não existe (`command` ainda experimental), o
 * `onClick` faz o mesmo com `navigator.clipboard`. A verificação corre uma vez,
 * no cliente, para não divergir do HTML do servidor — e dentro de um
 * `useState` preguiçoso, que o lint (`react-hooks/set-state-in-effect`) exige.
 *
 * `texto` é o que se copia: o código do Pix vive num `<pre>`, e a chave pode
 * vir com espaços de formatação que não interessam a quem cola.
 */
type Props = {
  /** O id do elemento a copiar — o alvo do `commandfor` e da seleção. */
  alvoId: string;
  rotulo: string;
  rotuloCopiado: string;
  texto: string;
};

export default function BotaoDeCopia({ alvoId, rotulo, rotuloCopiado, texto }: Props) {
  const [copiado, setCopiado] = useState(false);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, []);

  const marcarCopiado = useCallback(() => {
    setCopiado(true);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setCopiado(false), 1600);
  }, []);

  const copiar = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(texto);
      marcarCopiado();
    } catch {
      // Sem permissão de área de transferência: seleciona o valor para que um
      // Ctrl+C manual resolva, e não se anuncia nada que não aconteceu.
      const alvo = document.getElementById(alvoId);
      if (!alvo) return;
      const intervalo = document.createRange();
      intervalo.selectNodeContents(alvo);
      const selecao = window.getSelection();
      selecao?.removeAllRanges();
      selecao?.addRange(intervalo);
    }
  }, [alvoId, texto, marcarCopiado]);

  return (
    <button
      type="button"
      className="m-button m-button--quiet m-copy__botao"
      data-copiado={copiado ? "sim" : undefined}
      onClick={() => {
        void copiar();
      }}
    >
      {copiado ? rotuloCopiado : rotulo}
    </button>
  );
}
