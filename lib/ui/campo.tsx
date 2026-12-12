"use client";

import { useId } from "react";

type Props = {
  rotulo: string;
  nome: string;
  tipo?: "text" | "email" | "tel" | "password";
  autoComplete?: string;
  /** Dica sempre visível, em mono, ligada por `aria-describedby`. */
  dica?: string;
  /** Erro do servidor (o do browser pinta `:user-invalid` sozinho). */
  erro?: string;
  valorInicial?: string;
  obrigatorio?: boolean;
  inputMode?: "text" | "tel" | "email" | "numeric";
  pattern?: string;
  minLength?: number;
  maxLength?: number;
  readOnly?: boolean;
  onChange?: (valor: string) => void;
  enterKeyHint?: "next" | "done" | "send" | "go";
  /**
   * Texto que descreve o campo a quem não o vê (o `🔒` do e-mail em leitura).
   * Vai com `.visually-hidden` e entra no `aria-describedby`.
   */
  descricao?: string;
};

/**
 * Campo de formulário (DESIGN §components.field): rótulo visível sempre, dica
 * em mono fora do campo, erro ligado por `aria-describedby` com
 * `aria-invalid`. O erro chega de fora porque o catálogo de textos é do
 * servidor: aqui só entram as strings já resolvidas.
 */
export default function Campo({
  rotulo,
  nome,
  tipo = "text",
  autoComplete,
  dica,
  erro,
  valorInicial,
  obrigatorio,
  inputMode,
  pattern,
  minLength,
  maxLength,
  readOnly,
  onChange,
  enterKeyHint,
  descricao,
}: Props) {
  const id = useId();
  const idDica = `${id}-dica`;
  const idErro = `${id}-erro`;
  const idDescricao = `${id}-descricao`;

  return (
    <div className="m-field">
      <label className="m-field__label" htmlFor={id}>
        {rotulo}
      </label>
      <input
        id={id}
        name={nome}
        type={tipo}
        className="m-field__input"
        autoComplete={autoComplete}
        inputMode={inputMode}
        pattern={pattern}
        minLength={minLength}
        maxLength={maxLength}
        required={obrigatorio}
        readOnly={readOnly}
        defaultValue={valorInicial}
        aria-invalid={erro ? true : undefined}
        data-error={erro ? nome : undefined}
        aria-describedby={
          [descricao ? idDescricao : null, dica ? idDica : null, erro ? idErro : null]
            .filter(Boolean)
            .join(" ") || undefined
        }
        enterKeyHint={enterKeyHint}
        onChange={onChange ? (evento) => onChange(evento.currentTarget.value) : undefined}
        spellCheck={false}
      />
      {descricao ? (
        <p id={idDescricao} className="visually-hidden">
          {descricao}
        </p>
      ) : null}
      {dica ? (
        <p id={idDica} className="m-field__hint">
          {dica}
        </p>
      ) : null}
      {erro ? (
        <p id={idErro} className="m-field__erro" role="alert">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
