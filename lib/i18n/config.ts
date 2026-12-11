/**
 * As três línguas da interface (INV-6). Os textos vivem em código, num
 * catálogo revisado (INV-7, AD-13), e nunca são traduzidos em tempo de
 * pedido (INV-5). As chaves por épico entram quando o épico o pedir.
 */
export const LOCALES = ["pt", "en", "es"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "pt";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}
