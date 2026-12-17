import { expect, test } from "@playwright/test";

/**
 * A página do pagamento: a confirmação do aviso, o diálogo do DESIGN, o toast
 * e os erros vivos (E01-REQ-62..65, INV-6).
 *
 * Sem sessão, o que se prova é a guarda: `/pedido/<uuid>` leva a `/entrar` com
 * o destino guardado — não há página para quem não é o dono (Fluxo 3).
 *
 * Os casos autenticados (a rede vazia até confirmar, o foco inicial no
 * «Cancelar», a devolução por Esc, o toast de 6 s, o `role="alert"` com foco
 * e o INV-6 nas três línguas) exigem sessão e o pedido do cliente: ficam
 * escritos como `test.fixme` com o motivo, como `e2e/pix.spec.ts` já faz — e
 * são provados pelos testes de componente em `components/pedido/painel.test.tsx`,
 * `components/chrome/dialogo.test.tsx` e `components/chrome/toast.test.tsx`.
 */
test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: "lang", value: "pt", url: "http://127.0.0.1:3100" }]);
});

test.describe("sem sessão", () => {
  test("/pedido/<uuid> leva a /entrar com o destino guardado (Fluxo 3)", async ({ page }) => {
    await page.goto("/pedido/99999999-9999-4999-8999-999999999999");

    // A guarda devolve à entrada, com o destino para voltar ao mesmo ponto.
    await expect(page).toHaveURL(/\/entrar\?destino=%2Fpedido%2F/);
    await expect(page.getByRole("button", { name: /criar conta|entrar/i }).first()).toBeVisible();
  });

  test("/pedido/<uuid> em inglês e espanhol também guarda o destino (INV-6)", async ({ page }) => {
    await page.context().addCookies([{ name: "lang", value: "en", url: "http://127.0.0.1:3100" }]);
    await page.goto("/pedido/99999999-9999-4999-8999-999999999999");
    await expect(page).toHaveURL(/\/entrar\?destino=%2Fpedido%2F/);

    await page.context().addCookies([{ name: "lang", value: "es", url: "http://127.0.0.1:3100" }]);
    await page.goto("/pedido/99999999-9999-4999-8999-999999999999");
    await expect(page).toHaveURL(/\/entrar\?destino=%2Fpedido%2F/);
  });
});

test.describe("com sessão — a confirmação do aviso", () => {
  // Correm com sessão de cliente e um pedido `pendente`: sem fixture de
  // sessão, o Playwright ficaria no formulário de entrada.
  test.fixme("o clique em «Já fiz o pagamento» não faz pedido na rede", async ({ page }) => {
    let chamou = false;
    page.on("request", (pedido) => {
      if (pedido.url().includes("avisar") || pedido.url().includes("preparar")) chamou = true;
    });
    await page.goto("/pedido/<id-do-pendente>");
    await page.waitForLoadState("networkidle");

    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();

    // O diálogo abre; nada sai da rede até «Enviar o aviso».
    const dialogo = page.locator("dialog.m-dialog[open]");
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByText("#")).toBeVisible();
    await expect(dialogo.getByText("R$")).toBeVisible();
    await expect(dialogo.getByText("Sem comprovante")).toBeVisible();
    expect(chamou).toBe(false);
  });

  test.fixme("o foco inicial é «Cancelar», e Esc devolve o foco ao gatilho", async ({ page }) => {
    await page.goto("/pedido/<id-do-pendente>");
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();

    const dialogo = page.locator("dialog.m-dialog[open]");
    await expect(dialogo.getByRole("button", { name: "Cancelar" })).toBeFocused();

    await page.keyboard.press("Escape");
    // O diálogo fica montado (é o `close` que devolve o foco); só perde `open`.
    await expect(page.locator("dialog.m-dialog[open]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Já fiz o pagamento" })).toBeFocused();
  });

  test.fixme("o aviso registado anuncia no toast role=status e sai aos 6 s", async ({ page }) => {
    await page.goto("/pedido/<id-do-pendente>");
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    await page.getByRole("button", { name: "Enviar o aviso" }).click();

    const barra = page.locator("[data-toast]");
    const toast = barra.getByRole("status");
    await expect(toast).toContainText("Aviso registrado");
    await page.waitForTimeout(6200);
    await expect(barra).not.toHaveAttribute("data-aberto");
  });

  test.fixme("a recusa do aviso é role=alert com foco e o botão volta a ativo", async ({ page }) => {
    await page.goto("/pedido/<id-do-pendente-offline>");
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    await page.getByRole("button", { name: "Enviar o aviso" }).click();

    const alerta = page.locator("[data-erro-painel]");
    await expect(alerta).toBeFocused();
    await expect(page.getByRole("button", { name: "Já fiz o pagamento" })).toBeEnabled();
  });

  test.fixme("escolher ficheiro não avisa; o diálogo repete o nome escolhido", async ({ page }) => {
    await page.goto("/pedido/<id-do-pendente>");
    await page.locator('label[for="comprovante"]').setInputFiles({
      name: "recibo.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4"),
    });

    // Armar não fala com o servidor.
    await expect(page.locator("[data-estado-comprovante]")).toContainText("Escolhido: recibo.pdf");
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    await expect(page.locator("dialog.m-dialog[open]").getByText("Escolhido: recibo.pdf")).toBeVisible();
  });
});
