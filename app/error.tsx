"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import MolduraDeErro from "@/components/chrome/moldura-de-erro";
import { CHAVES_DO_ERRO, chavesDaTela, DEFAULT_LOCALE, type Locale } from "@/lib/i18n";

const semSubscricao = () => () => {};

function lerIdiomaDoDocumento(): Locale {
  const declarado = document.documentElement.lang;
  return declarado === "en" || declarado === "es" ? declarado : DEFAULT_LOCALE;
}

/**
 * A moldura de uma exceção (E01-REQ-58), na língua do documento.
 *
 * Um componente de cliente tem de ser a página de erro do App Router, e no
 * browser a língua não se lê por cookie. Lê-se pelo que o `<html>` já declara
 * (`app/layout.tsx`) via `useSyncExternalStore`, evitando divergência de
 * hidratação quando a página vem em `en` ou `es`.
 *
 * R19 (code review 2026-12-18): a exceção **não** é uma 404. Reusar a frase
 * «Esta página não existe» para uma exceção dizia à pessoa que errou o
 * endereço quando a página é que falhou; `erro.excecao.titulo` /
 * `erro.excecao.frase` já existiam no catálogo e nunca eram mostradas.
 * R26: a moldura é uma região de alerta, e o foco passa para o título — a
 * exceção substitui a página inteira e, sem foco nem região, o leitor de ecrã
 * não diz que algo falhou.
 */
export default function PaginaDeErro({ reset }: { reset: () => void }) {
  const idioma = useSyncExternalStore(semSubscricao, lerIdiomaDoDocumento, () => DEFAULT_LOCALE);
  const titulo = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    titulo.current?.focus();
  }, []);

  const base = chavesDaTela(idioma, CHAVES_DO_ERRO);
  const textos = {
    ...base,
    "erro.titulo": base["erro.excecao.titulo"],
    "erro.frase": base["erro.excecao.frase"],
  };

  return (
    <div>
      <MolduraDeErro
        textos={textos}
        reiniciar={reset}
        lang={idioma === "pt" ? "pt-BR" : idioma}
        live
        tituloRef={titulo}
      />
    </div>
  );
}
