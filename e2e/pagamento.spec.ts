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

  test.fixme("o foco inicial é «Cancelar», e Esc ou «Cancelar» devolve o foco ao gatilho", async ({ page }) => {
    await page.goto("/pedido/<id-do-pendente>");
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();

    const dialogo = page.locator("dialog.m-dialog[open]");
    await expect(dialogo.getByRole("button", { name: "Cancelar" })).toBeFocused();

    await page.keyboard.press("Escape");
    // O diálogo fica montado (é o `close` que devolve o foco); só perde `open`.
    await expect(page.locator("dialog.m-dialog[open]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Já fiz o pagamento" })).toBeFocused();

    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    await dialogo.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.locator("dialog.m-dialog[open]")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Já fiz o pagamento" })).toBeFocused();
  });

  test.fixme("o aviso e o comprovante anunciam na mesma região viva role=status e saem aos 6 s", async ({
    page,
  }) => {
    await page.goto("/pedido/<id-do-pendente>");
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    await page.getByRole("button", { name: "Enviar o aviso" }).click();

    const barra = page.locator("[data-toast]");
    const toast = barra.getByRole("status");
    await expect(toast).toContainText("Aviso registrado");
    await expect(barra).not.toHaveAttribute("data-aberto", { timeout: 8_000 });
  });

  test.fixme("o diálogo de cancelar usa a mesma componente .m-dialog do DESIGN (E01-REQ-63)", async ({ page }) => {
    await page.goto("/pedido/<id-do-pendente>");
    await page.getByRole("button", { name: "Cancelar este pedido" }).click();

    const dialogo = page.locator("dialog.m-dialog[open]");
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toHaveAttribute("aria-modal", "true");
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
    const escolher = page.locator('[data-comprovante="escolher"]');
    await expect(escolher).toHaveClass(/m-button--quiet/);
    const caixa = await escolher.boundingBox();
    expect(caixa?.height ?? 0).toBeGreaterThanOrEqual(44);
    await escolher.setInputFiles({
      name: "recibo.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4"),
    });

    // Armar não fala com o servidor.
    await expect(page.locator("[data-estado-comprovante]")).toContainText("Escolhido: recibo.pdf");
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    await expect(page.locator("dialog.m-dialog[open]").getByText("Escolhido: recibo.pdf")).toBeVisible();
  });

  test.fixme("a falha no envio do comprovante é role=alert com foco e mantém o pedido em_analise (E01-REQ-65)", async ({
    page,
  }) => {
    await page.goto("/pedido/<id-do-pendente-falha-upload>");
    await page.locator('label[for="comprovante"]').setInputFiles({
      name: "recibo.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4"),
    });
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    await page.getByRole("button", { name: "Enviar o aviso" }).click();

    const alerta = page.locator("[data-estado-comprovante][role='alert']");
    await expect(alerta).toBeFocused();
    await expect(page.getByRole("button", { name: /reenviar/i })).toBeEnabled();
  });

  test.fixme("diálogo, toast e erros respeitam a língua escolhida em PT, EN e ES (INV-6)", async ({ page }) => {
    for (const lang of ["pt", "en", "es"] as const) {
      await page.context().addCookies([{ name: "lang", value: lang, url: "http://127.0.0.1:3100" }]);
      await page.goto("/pedido/<id-do-pendente>");
      await expect(page.locator("dialog.m-dialog")).toBeAttached();
    }
  });
});

test.describe("estilos computados do diálogo e do toast (CSS real)", () => {
  test(".m-dialog mantém largura máx. ≤ 440 px, borda de tinta e sombra dura 6px 6px 0 (E01-REQ-63)", async ({
    page,
  }) => {
    await page.goto("/entrar");
    await page.evaluate(() => {
      document.body.insertAdjacentHTML(
        "beforeend",
        `<dialog class="m-dialog" open aria-modal="true"><h2 class="m-dialog__titulo">Confirmar</h2></dialog>`,
      );
    });

    const dialogo = page.locator("dialog.m-dialog[open]");
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toHaveAttribute("aria-modal", "true");

    const medidas = await dialogo.evaluate((el) => {
      const estilo = getComputedStyle(el);
      return {
        maxWidth: parseFloat(estilo.maxWidth),
        largura: el.getBoundingClientRect().width,
        borda: estilo.borderTopWidth,
        sombra: estilo.boxShadow,
      };
    });

    expect(medidas.maxWidth).toBeLessThanOrEqual(440);
    expect(medidas.largura).toBeLessThanOrEqual(440);
    expect(medidas.borda).toBe("1px");
    expect(medidas.sombra).toMatch(/6px 6px 0px/);
  });

  test(".m-toast aparece sem transição em prefers-reduced-motion: reduce (E01-REQ-64)", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/entrar");
    await page.evaluate(() => {
      document.body.insertAdjacentHTML(
        "beforeend",
        `<div class="m-toast" data-toast data-aberto><span role="status">Aviso registrado</span></div>`,
      );
    });

    const toast = page.locator("[data-toast]");
    await expect(toast).toBeVisible();

    const duracoes = await toast.evaluate((el) =>
      getComputedStyle(el)
        .transitionDuration.split(",")
        .map((v) => parseFloat(v.trim())),
    );
    expect(duracoes.every((d) => d <= 0.01)).toBe(true);
  });
});
