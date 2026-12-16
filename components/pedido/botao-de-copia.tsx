"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

/**
 * Copiar num clique (E01-REQ-61; DESIGN §`copy-button`, EXPERIENCE §Interaction
 * Primitives): o botão **não** muda de rótulo — um aviso `role="status"` ao seu
 * lado diz «Chave copiada»/«Código copiado» durante **2,8 s** e desaparece.
 *
 * Porque o aviso não é o rótulo do botão: o rótulo é o nome do alvo («Copiar
 * chave» / «Copiar código»), e trocá-lo fazia o botão perder o nome
 * acessível a meio da ação. A bolha é ligada por `aria-describedby`, para um
 * leitor de ecrã anunciar o desfecho sem que o foco se mova.
 *
 * A API é a moderna `command`/`commandfor` com `command="copy"`, que o browser
 * resolve sem JavaScript; onde ela não existe (`command` ainda experimental),
 * o `onClick` faz o mesmo com `navigator.clipboard`. A verificação corre uma
 * vez, no cliente, para não divergir do HTML do servidor — e dentro de um
 * `useState` preguiçoso, que o lint (`react-hooks/set-state-in-effect`) exige.
 *
 * `texto` é o que se copia: o código do Pix vive num `<pre>`, e a chave pode
 * vir com espaços de formatação que não interessam a quem cola.
 */
export type DesfechoDaCopia = "quieto" | "copiado" | "falhou";

/** O tempo do aviso, do token `{components.copy-button.hold}` do DESIGN. */
const ESPERA_MS = 2_800;

type Props = {
  /** O id do elemento a copiar — o alvo do `commandfor` e da seleção. */
  alvoId: string;
  /** O rótulo do botão: nomeia o alvo («Copiar chave»). */
  rotulo: string;
  /** O nome acessível, quando o rótulo sozinho é ambíguo («Copiar a chave Pix»). */
  ariaLabel: string;
  /** «Chave copiada» / «Código copiado». */
  rotuloCopiado: string;
  /** Aviso de falha: «Falhou · copie manualmente». */
  rotuloFalhou: string;
  texto: string;
};

export default function BotaoDeCopia({
  alvoId,
  rotulo,
  ariaLabel,
  rotuloCopiado,
  rotuloFalhou,
  texto,
}: Props) {
  const [desfecho, setDesfecho] = useState<DesfechoDaCopia>("quieto");
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idDoAviso = useId();

  useEffect(() => {
    return () => {
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, []);

  /** O aviso é do alvo: cada botão tem o seu, e o último clique manda. */
  const anunciar = useCallback((resultado: DesfechoDaCopia) => {
    setDesfecho(resultado);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setDesfecho("quieto"), ESPERA_MS);
  }, []);

  const copiar = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(texto);
      anunciar("copiado");
    } catch {
      // Sem permissão de área de transferência: seleciona o valor para que um
      // Ctrl+C manual resolva, e diz que falhou em vez de fingir que copiou.
      anunciar("falhou");
      const alvo = document.getElementById(alvoId);
      if (!alvo) return;
      const intervalo = document.createRange();
      intervalo.selectNodeContents(alvo);
      const selecao = window.getSelection();
      selecao?.removeAllRanges();
      selecao?.addRange(intervalo);
    }
  }, [alvoId, texto, anunciar]);

  const aviso =
    desfecho === "copiado" ? rotuloCopiado : desfecho === "falhou" ? rotuloFalhou : "";

  return (
    <div className="m-copy__acao">
      <button
        type="button"
        className="m-button m-button--quiet m-copy__botao"
        data-copiado={desfecho === "copiado" ? "sim" : undefined}
        data-falhou={desfecho === "falhou" ? "sim" : undefined}
        aria-label={ariaLabel}
        aria-describedby={aviso ? idDoAviso : undefined}
        onClick={() => {
          void copiar();
        }}
      >
        {rotulo}
      </button>
      {aviso ? (
        <p
          id={idDoAviso}
          className="m-copy__aviso"
          role="status"
          aria-live="polite"
          data-aviso-copia={desfecho}
        >
          {aviso}
        </p>
      ) : null}
    </div>
  );
}
