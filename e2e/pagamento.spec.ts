import { expect } from "@playwright/test";
import { comprovante, producaoIsolada, test } from "./pedido-fixture";

const inputDoComprovante = 'input[type="file"][name="comprovante"]';

/**
 * A página do pagamento: a confirmação do aviso, o diálogo do DESIGN, o toast
 * e os erros vivos (E01-REQ-62..65, INV-6).
 *
 * Sem sessão, o que se prova é a guarda: `/pedido/<uuid>` leva a `/entrar` com
 * o destino guardado — não há página para quem não é o dono (Fluxo 3).
 *
 * Os casos autenticados criam um cliente e um pedido por teste na stack isolada.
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
  test.skip(!producaoIsolada, "Requer o build de produção e o Supabase de teste.");

  test("o clique em «Já fiz o pagamento» não faz pedido na rede", async ({ page, pedido }) => {
    await page.goto(pedido);
    const pedidosDeEscrita: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST") pedidosDeEscrita.push(request.url());
    });

    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();

    // O diálogo abre; nada sai da rede até «Enviar o aviso».
    const dialogo = page.locator("dialog.m-dialog[open]");
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByText(/#\d+/)).toBeVisible();
    await expect(dialogo.getByText(/R\$/)).toBeVisible();
    await expect(dialogo.getByText("Sem comprovante")).toBeVisible();
    expect(pedidosDeEscrita).toEqual([]);
  });

  test("o foco inicial é «Cancelar», e Esc ou «Cancelar» devolve o foco ao gatilho", async ({ page, pedido }) => {
    await page.goto(pedido);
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

  test("o aviso e o comprovante anunciam na mesma região viva role=status e saem aos 6 s", async ({
    page, pedido,
  }) => {
    await page.goto(pedido);
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    await page.getByRole("button", { name: "Enviar o aviso" }).click();

    const barra = page.locator("[data-toast]");
    const toast = barra.getByRole("status");
    await expect(toast).toContainText("Aviso registrado");
    await expect(barra).not.toHaveAttribute("data-aberto", { timeout: 8_000 });
    const entrada = page.locator(inputDoComprovante);
    await expect(entrada).toBeEnabled();
    await entrada.setInputFiles(comprovante);
    await expect(toast).toContainText("Comprovante enviado");
    await expect(barra).not.toHaveAttribute("data-aberto", { timeout: 8_000 });
  });

  test("o diálogo de cancelar usa a mesma componente .m-dialog do DESIGN (E01-REQ-63)", async ({ page, pedido }) => {
    await page.goto(pedido);
    await page.getByRole("button", { name: "Cancelar este pedido" }).click();

    const dialogo = page.locator("dialog.m-dialog[open]");
    await expect(dialogo).toBeVisible();
    await expect(dialogo).toHaveAttribute("aria-modal", "true");
  });

  test("a recusa do aviso é role=alert com foco e o botão volta a ativo", async ({ page, pedido }) => {
    await page.goto(pedido);
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    const falha = page.waitForEvent("requestfailed", {
      predicate: (request) => request.method() === "POST" && Boolean(request.headers()["next-action"]),
    });
    await page.route(page.url(), (route) => route.request().method() === "POST"
      && route.request().headers()["next-action"] ? route.abort("failed") : route.fallback());
    await page.getByRole("button", { name: "Enviar o aviso" }).click();
    await falha;

    const alerta = page.locator("[data-erro-painel]");
    await expect(alerta).toHaveAttribute("role", "alert");
    await expect(alerta).toBeFocused();
    await expect(page.getByRole("button", { name: "Já fiz o pagamento" })).toBeEnabled();
  });

  test("escolher ficheiro não avisa; o diálogo repete o nome escolhido", async ({ page, pedido }) => {
    await page.goto(pedido);
    const escolher = page.locator('[data-comprovante="escolher"]:visible');
    await expect(escolher).toBeVisible();
    await expect(escolher).toHaveClass(/m-button--quiet/);
    await expect.poll(async () => (await escolher.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
    const entrada = page.locator(inputDoComprovante);
    await expect(entrada).toBeEnabled();
    await entrada.setInputFiles(comprovante);

    // Armar não fala com o servidor.
    await expect(page.locator("[data-estado-comprovante]")).toContainText("Escolhido: recibo.png");
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    await expect(page.locator("dialog.m-dialog[open]").getByText("Escolhido: recibo.png")).toBeVisible();
  });

  test("a falha no envio do comprovante é role=alert com foco e mantém o pedido em_analise (E01-REQ-65)", async ({
    page, pedido,
  }) => {
    await page.goto(pedido);
    const urlDeUpload = (url: URL) => url.pathname.startsWith("/storage/v1/object/upload/sign/");
    await page.route(urlDeUpload,
      (route) => route.request().method() === "PUT" ? route.abort("failed") : route.fallback());
    const entrada = page.locator(inputDoComprovante);
    await expect(entrada).toBeEnabled();
    await entrada.setInputFiles(comprovante);
    await expect(page.locator("[data-estado-comprovante]")).toContainText(`Escolhido: ${comprovante.name}`);
    await page.getByRole("button", { name: "Já fiz o pagamento" }).click();
    const uploadInterrompido = page.waitForEvent("requestfailed", {
      predicate: (request) => request.method() === "PUT" && urlDeUpload(new URL(request.url())),
    });
    await page.getByRole("button", { name: "Enviar o aviso" }).click();
    await uploadInterrompido;

    const alerta = page.locator("[data-estado-comprovante][role='alert']");
    await expect(alerta).toBeFocused();
    await expect(page.getByRole("button", { name: /Enviar o comprovante de novo/i })).toBeEnabled();
    await expect(page.locator('[data-estado="em_analise"]')).toBeVisible();
  });

  test("o diálogo respeita a língua escolhida em PT, EN e ES (INV-6)", async ({ page, pedido }) => {
    const casos = [
      ["pt", "Já fiz o pagamento", "Confirmar o aviso de pagamento?"],
      ["en", "I've paid", "Confirm the payment notice?"],
      ["es", "Ya pagué", "¿Confirmar el aviso de pago?"],
    ] as const;
    await page.goto(pedido);
    for (const [lang, botao, titulo] of casos) {
      const idioma = page.getByRole("banner").locator(`button[data-idioma="${lang}"]`);
      if (lang !== "pt") await idioma.click();
      await expect(idioma).toHaveAttribute("aria-pressed", "true");
      await page.goto(pedido);
      await page.getByRole("button", { name: botao }).click();
      await expect(page.getByRole("dialog", { name: titulo })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog", { name: titulo })).toBeHidden();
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
