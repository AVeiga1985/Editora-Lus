"use client";

import { useId, useState } from "react";

import { diagnosticarTelefone, formatarTelefone, PREFIXO_BR } from "@/lib/dominio/telefone";

/**
 * O campo do WhatsApp (DESIGN: "guardado como texto, mostrado como número").
 *
 * Mostra `+55` fixo — não há seletor de país na v1 — e aplica a máscara
 * `(11) 98765-4321` a cada tecla. O valor que atravessa é o que se digita,
 * com máscara; a conversão para E.164 é do servidor (`schemaDo*`), porque um
 * formulário nunca é fonte de confiança.
 *
 * A única mensagem que aparece sem o servidor falar é a do foco a sair, e só
 * porque a experiência lhe dá frase própria ("Faltam dígitos…", no campo da
 * entrada). Um número inválido nunca apaga os outros campos.
 *
 * O campo vive nos três ecrãs — entrada, complemento e perfil — para que a
 * máscara, a dica e o comportamento sejam os mesmos nos três. Os textos
 * chegam prontos porque o catálogo é do servidor.
 */
type Props = {
  rotulo: string;
  dica?: string;
  /** Erro do servidor, já traduzido. */
  erro?: string;
  /** A frase do foco a sair com poucos dígitos. Sem ela, o campo não fala. */
  mensagemCurto?: string;
  valorInicial?: string;
  obrigatorio?: boolean;
  enterKeyHint?: "next" | "send" | "done";
  onValor?: (valor: string) => void;
};

export default function CampoDoWhatsApp({
  rotulo,
  dica,
  erro,
  mensagemCurto,
  valorInicial = "",
  obrigatorio,
  enterKeyHint = "next",
  onValor,
}: Props) {
  const id = useId();
  const idDica = `${id}-dica`;
  const idErro = `${id}-erro`;

  const [valor, setValor] = useState(() => formatarTelefone(valorInicial));
  const [curto, setCurto] = useState<string | undefined>(undefined);

  function aoSair() {
    const vale = mensagemCurto && diagnosticarTelefone(valor) === "curto";
    setCurto(vale ? mensagemCurto : undefined);
  }

  const mensagem = erro ?? curto;

  return (
    <div className="m-field">
      <label className="m-field__label" htmlFor={id}>
        {rotulo}
      </label>
      <div className="flex items-baseline gap-2">
        <span className="m-field__prefixo shrink-0" aria-hidden="true">
          {PREFIXO_BR}
        </span>
        <input
          id={id}
          name="telefone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required={obrigatorio}
          className="m-field__input"
          value={valor}
          placeholder="(11) 98765-4321"
          aria-invalid={mensagem ? true : undefined}
          data-error={mensagem ? "telefone" : undefined}
          aria-describedby={
            [dica ? idDica : null, mensagem ? idErro : null].filter(Boolean).join(" ") || undefined
          }
          enterKeyHint={enterKeyHint}
          spellCheck={false}
          onChange={(evento) => {
            const mascarado = formatarTelefone(evento.currentTarget.value);
            setValor(mascarado);
            // O aviso do foco a sair é do valor que ele viu: enquanto se
            // corrige o número, "Faltam dígitos" continua a ser verdade e
            // continua à vista. Dizer que o número está completo é o que
            // apaga a frase (e o `aria-invalid` sai com ela).
            if (curto && diagnosticarTelefone(mascarado) !== "curto") setCurto(undefined);
            onValor?.(mascarado);
          }}
          onBlur={aoSair}
        />
      </div>
      {dica ? (
        <p id={idDica} className="m-field__hint">
          {dica}
        </p>
      ) : null}
      {mensagem ? (
        <p id={idErro} className="m-field__erro" role="alert">
          {mensagem}
        </p>
      ) : null}
    </div>
  );
}
