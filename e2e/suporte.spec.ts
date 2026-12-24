import { expect, test } from "@playwright/test";

test.describe("E06/S1 — A conversa do cliente", () => {
  test("utilizador não autenticado em /suporte é redirecionado para /entrar?destino=/suporte", async ({
    page,
  }) => {
    await page.goto("/suporte");
    await expect(page).toHaveURL(/\/entrar\?destino=%2Fsuporte|\/entrar\?destino=\/suporte/);
  });

  test("utilizador não autenticado em /suporte/[id] é redirecionado para /entrar", async ({
    page,
  }) => {
    await page.goto("/suporte/00000000-0000-0000-0000-000000000000");
    await expect(page).toHaveURL(/\/entrar\?destino=/);
  });
});
