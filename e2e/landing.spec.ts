import { expect, test } from "@playwright/test";

test("a landing responde, usa a fonte editorial e segue o esquema do sistema", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const body = page.locator("body");
  await expect(body).toHaveCSS("font-family", /Fraunces/);
  // Escuro: --night (#14161A) resolvido por light-dark() a partir do color-scheme.
  await expect(body).toHaveCSS("background-color", "rgb(20, 22, 26)");
});
