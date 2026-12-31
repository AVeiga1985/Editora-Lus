import "server-only";

import { io } from "next/cache";
import { perfilAtual } from "../auth/sessao";
import {
  COOKIE_DO_IDIOMA,
  DEFAULT_LOCALE,
  chavesDoCromoEm,
  idiomaDoPedido,
  isLocale,
  type ChavesDoCromo,
  type Locale,
} from "./index";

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

/**
 * `idiomaAtual()` para a casca e as páginas públicas, onde a base em baixo não
 * pode apagar a página: sem perfil, a visita fala a língua do cookie, e o
 * português é a última reserva. É a mesma regra do chrome — só que a falha de
 * `perfilAtual()` deixa de ser uma excepção (a landing e a 404 continuam a
 * desenhar-se, na língua que o cookie souber).
 */
export async function idiomaSeguro(): Promise<Locale> {
  await io();
  try {
    const perfil = await perfilAtual();
    if (perfil && isLocale(perfil.idioma)) return perfil.idioma;
  } catch {
    // A base não respondeu: a língua de quem não tem sessão é a do cookie.
  }
  return idiomaDoPedido().catch(() => DEFAULT_LOCALE);
}

export { COOKIE_DO_IDIOMA };

/**
 * O chrome na língua **da visita** — a mesma regra que o `<html lang>` usa
 * (R18, code review de 2026-12-18): o perfil com sessão, senão o cookie, senão
 * o português. Antes o chrome lia só o cookie e o `lang` lia o perfil: um
 * utilizador com perfil `en` e cookie `pt` tinha `<html lang="en">` com
 * rótulos em português.
 *
 * Vive aqui, e não em `lib/i18n/index.ts`, porque toca em `perfilAtual`
 * (server-only) — e o índice é importado por componentes de cliente.
 */
export async function chavesDoCromoDaVisita(): Promise<ChavesDoCromo> {
  return chavesDoCromoEm(await idiomaSeguro());
}
