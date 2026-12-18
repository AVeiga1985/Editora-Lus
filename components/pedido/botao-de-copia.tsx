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
 * A cópia usa `onClick` com `navigator.clipboard.writeText(texto)` e, se a
 * permissão falhar — ou se a API não existir (origem HTTP, browser velho) —,
 * seleciona o conteúdo do elemento alvo (`alvoId`) para que um Ctrl+C manual
 * resolva. R4 (code review de 2026-12-18): o comentário de antes prometia um
 * fallback `command`/`commandfor` que nunca existiu; agora o caminho de falha
 * é o que está escrito.
 *
 * R7: um segundo clique dentro dos 2,8 s não muda o estado, o React não volta
 * a renderizar e o leitor de ecrã não volta a anunciar. Por isso o aviso é
 * **limpo e reposto** antes de ser anunciado (com uma `key` nova, o nó é
 * novamente lido pela região viva).
 *
 * `texto` é o que se copia: o código do Pix vive num `<pre>`, e a chave pode
 * vir com espaços de formatação que não interessam a quem cola.
 */
export type DesfechoDaCopia = "quieto" | "copiado" | "falhou";

/** O tempo do aviso, do token `{components.copy-button.hold}` do DESIGN. */
const ESPERA_MS = 2_800;

type Props = {
  /** O id do elemento a copiar — o alvo da seleção. */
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
  /** R7: quantas vezes o aviso já foi anunciado — muda a `key` da região. */
  const [vez, setVez] = useState(0);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  const montado = useRef(true);
  const idDoAviso = useId();

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
      if (temporizador.current) clearTimeout(temporizador.current);
    };
  }, []);

  /** O aviso é do alvo: cada botão tem o seu, e o último clique manda. */
  const anunciar = useCallback((resultado: DesfechoDaCopia) => {
    if (!montado.current) return;
    setDesfecho(resultado);
    setVez((n) => n + 1);
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => {
      if (montado.current) setDesfecho("quieto");
    }, ESPERA_MS);
  }, []);

  const copiar = useCallback(async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("sem clipboard");
      await navigator.clipboard.writeText(texto);
      anunciar("copiado");
    } catch {
      // Sem permissão (ou sem API): seleciona o valor para que um Ctrl+C
      // manual resolva, e diz que falhou em vez de fingir que copiou.
      const alvo = document.getElementById(alvoId);
      if (alvo) {
        // R11: um clique repetido não colapsa a seleção — só a substitui se
        // não estiver já selecionada.
        const selecao = window.getSelection();
        if (!selecao || selecao.toString() !== texto) {
          const intervalo = document.createRange();
          intervalo.selectNodeContents(alvo);
          selecao?.removeAllRanges();
          selecao?.addRange(intervalo);
        }
      }
      anunciar("falhou");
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
      <p
        id={idDoAviso}
        key={vez}
        className="m-copy__aviso"
        role="status"
        aria-live="polite"
        data-aviso-copia={desfecho === "quieto" ? undefined : desfecho}
      >
        {aviso}
      </p>
    </div>
  );
}
