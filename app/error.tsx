"use client";

import { useSyncExternalStore } from "react";

import MolduraDeErro from "@/components/chrome/moldura-de-erro";
import { CHAVES_DO_ERRO, chavesDaTela, DEFAULT_LOCALE, type Locale } from "@/lib/i18n";

const semSubscricao = () => () => {};

function lerIdiomaDoDocumento(): Locale {
  const declarado = document.documentElement.lang;
  return declarado === "en" || declarado === "es" ? declarado : DEFAULT_LOCALE;
}

/**
 * A moldura de uma exceção (E01-REQ-58), na língua do chrome.
 *
 * Um componente de cliente tem de ser a página de erro do App Router, e no
 * browser a língua não se lê por cookie. Lê-se pelo que o `<html>` já declara
 * (`app/layout.tsx`) via `useSyncExternalStore`, evitando divergência de
 * hidratação quando a página vem em `en` ou `es`.
 */
export default function PaginaDeErro({ reset }: { reset: () => void }) {
  const idioma = useSyncExternalStore(
    semSubscricao,
    lerIdiomaDoDocumento,
    () => DEFAULT_LOCALE,
  );

  const base = chavesDaTela(idioma, CHAVES_DO_ERRO);
  const textos = {
    ...base,
    "erro.titulo": base["erro.excecao.titulo"],
    "erro.frase": base["erro.excecao.frase"],
  };

  return <MolduraDeErro textos={textos} reiniciar={reset} />;
}
