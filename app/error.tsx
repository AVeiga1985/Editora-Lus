"use client";

import MolduraDeErro from "@/components/chrome/moldura-de-erro";
import { CHAVES_DO_ERRO, chavesDaTela, DEFAULT_LOCALE, type Locale } from "@/lib/i18n";

/**
 * A moldura de uma exceção (E01-REQ-58), na língua do chrome.
 *
 * Um componente de cliente tem de ser a página de erro do App Router, e no
 * browser a língua não se lê por cookie. Lê-se pelo que o `<html>` já declara
 * (`app/layout.tsx`): `pt-BR` é o português, `en`/`es` são elas mesmas. Na
 * primeira pintura, antes de o `document` estar disponível, é o português —
 * a língua do catálogo, a mesma da reserva estática das outras páginas.
 */
export default function PaginaDeErro({ reset }: { reset: () => void }) {
  const declarado = typeof document === "undefined" ? null : document.documentElement.lang;
  const idioma: Locale = declarado === "en" || declarado === "es" ? declarado : DEFAULT_LOCALE;

  return <MolduraDeErro textos={chavesDaTela(idioma, CHAVES_DO_ERRO)} reiniciar={reset} />;
}
