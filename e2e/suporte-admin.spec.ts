import { expect, test } from "@playwright/test";

test.describe("E06/S2 — Caixa de entrada do admin (/admin/suporte)", () => {
  test("redireciona utilizador sem sessão para /entrar", async ({ page }) => {
    await page.goto("/admin/suporte");
    await expect(page).toHaveURL(/\/entrar/);
  });

  test("redireciona /admin/suporte/[id] sem sessão para /entrar", async ({ page }) => {
    await page.goto("/admin/suporte/00000000-0000-0000-0000-000000000000");
    await expect(page).toHaveURL(/\/entrar/);
  });
});
