import { expect, test, type Page } from "@playwright/test";

/**
 * E07-REQ-01..05 — Varredura de alvos tocáveis a 390×844 (targets.md)
 * e checagem de não-corte / não-sobreposição a 320 px.
 *
 * Exceções declaradas em `targets.md`:
 * - `.m-lang__bandeira` (decorativa, aria-hidden="true")
 * - `input[type="text" | "email" | "password" | "tel"]` (campos de texto)
 * - `input[type="checkbox"]` (a linha `label.m-caixa` é o alvo de 44 px)
 */

const ALVO_MINIMO = 44;

type AlvoMedido = {
  tag: string;
  texto: string;
  seletor: string;
  width: number;
  height: number;
};

async function medirAlvosAbaixoDoPiso(page: Page): Promise<AlvoMedido[]> {
  return page.evaluate((minimo) => {
    const candidatos = Array.from(
      document.querySelectorAll<HTMLElement>(
        'a, button, input, select, textarea, [tabindex]:not([tabindex="-1"]), label.m-caixa, label.m-servico, label[data-comprovante="escolher"]',
      ),
    );

    const falhas: AlvoMedido[] = [];

    for (const el of candidatos) {
      if (el.hasAttribute("disabled") || el.getAttribute("aria-hidden") === "true") continue;
      if (el.classList.contains("visually-hidden")) continue;

      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
        continue;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      const tag = el.tagName.toLowerCase();
      if (tag === "input") {
        const tipo = (el.getAttribute("type") ?? "text").toLowerCase();
        if (["text", "email", "password", "tel", "checkbox", "file"].includes(tipo)) {
          continue;
        }
      }

      // Skip hidden containers like skip-links that only appear on focus
      if (el.classList.contains("sr-only")) continue;

      const alturaOk = rect.height >= minimo - 0.5;
      const larguraOk = rect.width >= minimo - 0.5;

      if (!alturaOk || !larguraOk) {
        const id = el.id ? `#${el.id}` : "";
        const cls = el.className && typeof el.className === "string"
          ? `.${el.className.trim().split(/\s+/).slice(0, 3).join(".")}`
          : "";
        const texto = (el.getAttribute("aria-label") || el.textContent || "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 60);

        falhas.push({
          tag,
          texto,
          seletor: `${tag}${id}${cls}`,
          width: Math.round(rect.width * 10) / 10,
          height: Math.round(rect.height * 10) / 10,
        });
      }
    }

    return falhas;
  }, ALVO_MINIMO);
}

for (const lang of ["pt", "en", "es"] as const) {
  test(`/entrar em ${lang}: todos os alvos visíveis ≥ 44 px (E07-REQ-01, E07-REQ-03, E07-REQ-04, E07-REQ-05)`, async ({
    page,
    baseURL,
  }) => {
    const origem = baseURL ?? "http://127.0.0.1:3100";
    await page.context().addCookies([{ name: "lang", value: lang, url: origem }]);
    await page.goto("/entrar");

    // E07-REQ-03: cada botão de idioma ≥ 44×44 e bandeira decorativa aria-hidden="true"
    const botoesIdioma = page.locator(".m-lang__botao");
    await expect(botoesIdioma).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      const box = await botoesIdioma.nth(i).boundingBox();
      expect(box, `.m-lang__botao[${i}] deve estar visível`).not.toBeNull();
      expect(box!.width, `.m-lang__botao[${i}] largura em ${lang}`).toBeGreaterThanOrEqual(ALVO_MINIMO - 0.5);
      expect(box!.height, `.m-lang__botao[${i}] altura em ${lang}`).toBeGreaterThanOrEqual(ALVO_MINIMO - 0.5);
    }

    const bandeiras = page.locator(".m-lang__bandeira");
    await expect(bandeiras).toHaveCount(3);
    const totalBandeiras = await bandeiras.count();
    for (let i = 0; i < totalBandeiras; i++) {
      await expect(bandeiras.nth(i)).toHaveAttribute("aria-hidden", "true");
    }

    await expect(page.locator("[data-ponte]")).toBeVisible();

    // E07-REQ-05: varredura geral em /entrar
    const falhas = await medirAlvosAbaixoDoPiso(page);
    expect(falhas, `Alvos abaixo de ${ALVO_MINIMO} px em /entrar (${lang}): ${JSON.stringify(falhas, null, 2)}`).toEqual([]);
  });
}

const IDIOMAS_TEXTOS = {
  pt: {
    esqueci: /Esqueci minha senha/i,
    jaTenho: /Já tenho conta/i,
    entrar: /^Entrar$/i,
  },
  en: {
    esqueci: /I forgot my password/i,
    jaTenho: /I already have an account/i,
    entrar: /^Sign in$/i,
  },
  es: {
    esqueci: /Olvidé mi contraseña/i,
    jaTenho: /Ya tengo cuenta/i,
    entrar: /^Entrar$/i,
  },
} as const;

for (const lang of ["pt", "en", "es"] as const) {
  test(`/entrar (${lang}): painel «Esqueci minha senha» aberto mantém todos os alvos ≥ 44 px (E07-REQ-04)`, async ({
    page,
    baseURL,
  }) => {
    const origem = baseURL ?? "http://127.0.0.1:3100";
    await page.context().addCookies([{ name: "lang", value: lang, url: origem }]);
    await page.goto("/entrar");

    await page.getByRole("button", { name: IDIOMAS_TEXTOS[lang].esqueci }).click();
    await expect(page.locator("#esqueci-painel")).toBeVisible();

    const falhas = await medirAlvosAbaixoDoPiso(page);
    expect(falhas, `Alvos abaixo de ${ALVO_MINIMO} px com #esqueci-painel aberto (${lang}): ${JSON.stringify(falhas, null, 2)}`).toEqual([]);
  });

  test(`/entrar (${lang}): modo «Já tenho conta» mantém todos os alvos ≥ 44 px (E07-REQ-04)`, async ({
    page,
    baseURL,
  }) => {
    const origem = baseURL ?? "http://127.0.0.1:3100";
    await page.context().addCookies([{ name: "lang", value: lang, url: origem }]);
    await page.goto("/entrar");

    await page.getByRole("button", { name: IDIOMAS_TEXTOS[lang].jaTenho }).click();
    await expect(page.getByRole("button", { name: IDIOMAS_TEXTOS[lang].entrar })).toBeVisible();

    const falhas = await medirAlvosAbaixoDoPiso(page);
    expect(falhas, `Alvos abaixo de ${ALVO_MINIMO} px no modo login (${lang}): ${JSON.stringify(falhas, null, 2)}`).toEqual([]);
  });

  test(`/entrar (${lang}) a 320 px: sem rolagem horizontal e sem sobreposição entre .m-lang__botao`, async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const origem = baseURL ?? "http://127.0.0.1:3100";
    await page.context().addCookies([{ name: "lang", value: lang, url: origem }]);
    await page.goto("/entrar");

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      overflow.scrollWidth,
      `scrollWidth (${overflow.scrollWidth}) deve ser <= innerWidth (${overflow.innerWidth}) a 320 px em ${lang}`,
    ).toBeLessThanOrEqual(overflow.innerWidth);

    const caixas = await page.locator(".m-lang__botao").evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
      }),
    );
    expect(caixas).toHaveLength(3);
    for (let i = 0; i < caixas.length - 1; i++) {
      const mesmaLinha = caixas[i].bottom > caixas[i + 1].top + 0.5;
      if (mesmaLinha) {
        expect(
          caixas[i].right,
          `.m-lang__botao[${i}] não deve sobrepor .m-lang__botao[${i + 1}] a 320 px em ${lang}`,
        ).toBeLessThanOrEqual(caixas[i + 1].left + 0.5);
      }
    }
  });

  test(`/consultar (${lang}) a 320 px: sem rolagem horizontal`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    const origem = baseURL ?? "http://127.0.0.1:3100";
    await page.context().addCookies([{ name: "lang", value: lang, url: origem }]);
    await page.goto("/consultar");
    await expect(page.locator("[data-consulta-entrar]")).toBeVisible();

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      overflow.scrollWidth,
      `scrollWidth (${overflow.scrollWidth}) deve ser <= innerWidth (${overflow.innerWidth}) a 320 px em ${lang}`,
    ).toBeLessThanOrEqual(overflow.innerWidth);
  });
}

for (const lang of ["pt", "en", "es"] as const) {
  test(`/consultar em ${lang}: todos os alvos visíveis ≥ 44 px (E07-REQ-05)`, async ({
    page,
    baseURL,
  }) => {
    const origem = baseURL ?? "http://127.0.0.1:3100";
    await page.context().addCookies([{ name: "lang", value: lang, url: origem }]);
    await page.goto("/consultar");
    await expect(page.locator("[data-consulta-entrar]")).toBeVisible();

    const falhas = await medirAlvosAbaixoDoPiso(page);
    expect(falhas, `Alvos abaixo de ${ALVO_MINIMO} px em /consultar (${lang}): ${JSON.stringify(falhas, null, 2)}`).toEqual([]);
  });
}
