import "server-only";

import { perfilAtual } from "../auth/sessao";
import { COOKIE_DO_IDIOMA, idiomaDoPedido, isLocale, type Locale } from "./index";

/**
 * A língua desta visita (CAP-8): o perfil quando há sessão, senão o cookie
 * que o seletor de bandeiras gravou, senão o português. O `proxy.ts` renova
 * a sessão antes de qualquer página ler isto.
 *
 * Vive fora do `lib/i18n/index.ts` porque toca no Supabase — o catálogo de
 * textos tem de continuar a poder correr num teste puro.
 */
export async function idiomaAtual(): Promise<Locale> {
  const perfil = await perfilAtual();
  if (perfil && isLocale(perfil.idioma)) return perfil.idioma;
  return idiomaDoPedido();
}

export { COOKIE_DO_IDIOMA };
