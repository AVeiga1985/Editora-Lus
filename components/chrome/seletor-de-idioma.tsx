"use client";

import { useState } from "react";
import { useHidratado } from "@/lib/use-hidratado";

import { gravarIdioma } from "@/actions/idioma";
import { LOCALES, type Locale } from "@/lib/i18n/config";
/**
 * Seletor de língua por bandeira (DESIGN §components.lang-pick, CAP-8).
 *
 * A bandeira é decorativa (`aria-hidden`, nenhum `alt` de texto) e o nome
 * acessível do botão nomeia a língua por extenso; a escolhida tem fundo de
 * tinta e `aria-pressed`. Grava na Server Action e atualiza a página, para
 * que o resto da tela já apareça na língua nova — nunca por requisição de
 * tradução, os três catálogos já estão no bundle.
 */
const NOMES: Record<Locale, string> = {
  pt: "Português — Brasil",
  en: "English — United States",
  es: "Español — España",
};

const CORES: Record<Locale, [string, string, string]> = {
  pt: ["#009c3b", "#ffdf00", "#002776"],
  en: ["#b22234", "#ffffff", "#3c3b6e"],
  es: ["#aa151b", "#f1bf00", "#aa151b"],
};

function Bandeira({ locale }: { locale: Locale }) {
  const [a, b, c] = CORES[locale];
  return (
    <svg
      className="m-lang__bandeira"
      viewBox="0 0 16 11"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="16" height="11" fill={a} />
      {locale === "pt" ? (
        <>
          <rect x="1.5" y="2" width="6.5" height="7" fill={b} />
          <circle cx="4.75" cy="5.5" r="1.9" fill={c} />
        </>
      ) : null}
      {locale === "en" ? (
        <>
          <rect y="0" width="16" height="1.4" fill={b} />
          <rect y="2.4" width="16" height="1.4" fill={b} />
          <rect y="4.8" width="16" height="1.4" fill={b} />
          <rect y="7.2" width="16" height="1.4" fill={b} />
          <rect y="9.6" width="16" height="1.4" fill={b} />
          <rect y="0" width="8" height="6.2" fill={c} />
        </>
      ) : null}
      {locale === "es" ? (
        <>
          <rect y="2.9" width="16" height="5.2" fill={b} />
        </>
      ) : null}
    </svg>
  );
}

export default function SeletorDeIdioma({
  rotuloDoGrupo,
  escolhida,
}: {
  rotuloDoGrupo: string;
  /** A língua dos textos que estão na tela — a que o `cromo` trouxe. */
  escolhida: Locale;
}) {
  // F46: a ação devolve `{ ok: false }` quando o perfil recusa a gravação (a
  // RPC falhou e o cookie voltou ao valor anterior). Antes disso, a bandeira
  // ficava como estava e a pessoa achava que tinha escolhido — sem nada dito.
  const [falhou, setFalhou] = useState<Locale | null>(null);
  const hidratado = useHidratado();

  return (
    <div className="m-lang" role="group" aria-label={rotuloDoGrupo}>
      {LOCALES.map((opcao) => (
        <form
          key={opcao}
          action={async () => {
            const resultado = await gravarIdioma(opcao);
            setFalhou(resultado.ok ? null : opcao);
          }}
        >
          <button
            type="submit"
            className="m-lang__botao"
            disabled={!hidratado}
            title={NOMES[opcao]}
            aria-pressed={opcao === escolhida}
            aria-invalid={falhou === opcao ? true : undefined}
            data-idioma={opcao}
          >
            <Bandeira locale={opcao} />
            <span aria-hidden="true">{opcao}</span>
            <span className="visually-hidden">{NOMES[opcao]}</span>
          </button>
        </form>
      ))}
      <p aria-live="polite" role="status" className="visually-hidden">
        {falhou ? FALHOU_IDIOMA[escolhida] : ""}
      </p>
    </div>
  );
}

/** A frase do anúncio, nos três idiomas — o chrome não traz esta chave. */
const FALHOU_IDIOMA: Record<Locale, string> = {
  pt: "Não foi possível mudar o idioma. Tente outra vez.",
  en: "Could not change the language. Try again.",
  es: "No se pudo cambiar el idioma. Inténtalo otra vez.",
};
