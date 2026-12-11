import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, LOCALES, isLocale } from "./config";

describe("lib/i18n", () => {
  it("declara as três línguas do contrato", () => {
    expect(LOCALES).toEqual(["pt", "en", "es"]);
    expect(DEFAULT_LOCALE).toBe("pt");
  });

  it("recusa valores que não são línguas", () => {
    expect(isLocale("es")).toBe(true);
    expect(isLocale("fr")).toBe(false);
    expect(isLocale(null)).toBe(false);
  });
});
