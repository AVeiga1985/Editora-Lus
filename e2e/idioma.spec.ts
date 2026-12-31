import { expect, test } from "@playwright/test";

/**
 * Os botões do chrome (E01): língua, tema e a porta para a conta.
 *
 * A língua é a que a visita escolheu (cookie `lang`, sem sessão); o tema é a
 * escolha guardada no dispositivo. Ambos atravessam a fronteira servidor →
 * browser por `<Suspense>`, por isso os testes esperam pelo texto, que é o
 * que a pessoa vê, e não pelo estado de um botão.
 */
test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: "lang", value: "pt", url: "http://127.0.0.1:3100" }]);
});

test("a bandeira grava a língua da visita e a página segue", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByRole("group", { name: /Idioma/i }).getByRole("button", { name: /English/i }).click();

  // Prazo largo: com a suíte a correr em paralelo contra o mesmo dev server,
  // a ação do idioma pode demorar mais que os 5 s de omissão.
  const paciencia = { timeout: 15_000 };
  await expect(page.getByRole("button", { name: "Create account", exact: true })).toBeVisible(paciencia);
  const cookies = await page.context().cookies();
  expect(cookies.find((cookie) => cookie.name === "lang")?.value).toBe("en");

  // E volta ao português para o resto da suíte não herdar o inglês.
  await page.getByRole("group", { name: /Language|Idioma/i }).getByRole("button", { name: /Português/i }).click();
  await expect(page.getByRole("button", { name: "Criar conta", exact: true })).toBeVisible(paciencia);
  const depois = await page.context().cookies();
  expect(depois.find((cookie) => cookie.name === "lang")?.value).toBe("pt");
});

test("sem sessão, o chrome não oferece sair", async ({ page }) => {
  await page.goto("/entrar");
  await expect(page.getByRole("button", { name: /^Sair$/i })).toHaveCount(0);
  await expect(page.getByRole("banner")).not.toContainText(/Meus dados/);
});

test("sem sessão, o motivo #compor-catalogo-nota segue o idioma em pt, en e es (INV-6, INV-7)", async ({
  page,
  baseURL,
}) => {
  const casos = [
    { lang: "pt", texto: /Entre na sua conta/i },
    { lang: "en", texto: /Sign in/i },
    { lang: "es", texto: /Entra en tu cuenta/i },
  ] as const;

  for (const caso of casos) {
    await page.context().addCookies([{ name: "lang", value: caso.lang, url: baseURL ?? "http://127.0.0.1:3100" }]);
    await page.goto("/entrar");
    const base = page.locator('input[name="livro"]');
    await expect(base).toHaveAttribute("aria-describedby", "compor-base-desc compor-catalogo-nota");
    const primeiroServico = page.locator('input[name="servicos"]').first();
    await expect(primeiroServico).toHaveAttribute("aria-describedby", "compor-catalogo-nota");
    const nota = page.locator("#compor-catalogo-nota");
    await expect(nota).toBeVisible();
    await expect(nota).toContainText(caso.texto);
  }
});

test("sem sessão em /consultar, [data-consulta-entrar] acompanha o idioma em pt, en e es (INV-6, INV-7)", async ({
  page,
  baseURL,
}) => {
  const casos = [
    { lang: "pt", texto: "Entrar e pedir o orçamento" },
    { lang: "en", texto: "Sign in and ask for the quote" },
    { lang: "es", texto: "Entrar y pedir el presupuesto" },
  ] as const;

  for (const caso of casos) {
    await page.context().addCookies([{ name: "lang", value: caso.lang, url: baseURL ?? "http://127.0.0.1:3100" }]);
    await page.goto("/consultar");
    const link = page.locator("[data-consulta-entrar]");
    await expect(link).toBeVisible();
    await expect(link).toHaveText(caso.texto);
    await expect(link).toHaveAttribute("href", "/entrar?destino=%2Fconsultar");
  }
});

test("com ?servicos= em /consultar, [data-anuncio-retorno] acompanha o idioma em pt, en e es (INV-6, INV-7)", async ({
  page,
  baseURL,
}) => {
  const origem = baseURL ?? "http://127.0.0.1:3100";
  await page.context().addCookies([{ name: "lang", value: "pt", url: origem }]);
  await page.goto("/consultar");
  const caixas = page.locator('input[name="servicos"]');
  const id1 = await caixas.nth(0).getAttribute("value");
  const id2 = await caixas.nth(1).getAttribute("value");
  expect(id1 && id2).toBeTruthy();

  const casos = [
    { lang: "pt", prefixo: "Escolha reposta:" },
    { lang: "en", prefixo: "Selection restored:" },
    { lang: "es", prefixo: "Elección restaurada:" },
  ] as const;

  for (const caso of casos) {
    await page.context().addCookies([{ name: "lang", value: caso.lang, url: origem }]);
    await page.goto(`/consultar?servicos=${id1},${id2}`);
    const nome1 = (await page.locator(`label[data-servico="${id1}"] .m-servico__nome`).textContent())?.trim() ?? "";
    const nome2 = (await page.locator(`label[data-servico="${id2}"] .m-servico__nome`).textContent())?.trim() ?? "";
    expect(nome1).toBeTruthy();
    expect(nome2).toBeTruthy();
    const anuncio = page.locator("[data-anuncio-retorno]");
    await expect(anuncio).toHaveAttribute("role", "status");
    await expect(anuncio).toHaveAttribute("aria-live", "polite");
    await expect(anuncio).toHaveText(`${caso.prefixo} ${nome1}, ${nome2}.`);
  }
});
