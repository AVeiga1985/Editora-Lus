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
