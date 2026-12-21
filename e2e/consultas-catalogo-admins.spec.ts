import { expect, test } from "@playwright/test";

test.describe("E05 S4 — Consultas, catálogo, administradores e perfil", () => {
  test("rotas protegidas redirecionam utilizador não autenticado", async ({ page }) => {
    for (const rota of [
      "/admin/consultas",
      "/admin/catalogo",
      "/admin/administradores",
      "/admin/perfil",
    ]) {
      await page.goto(rota);
      await expect(page).toHaveURL(/\/entrar/, { timeout: 15_000 });
    }
  });
});
