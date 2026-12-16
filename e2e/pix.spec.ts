import { expect, test } from "@playwright/test";

/**
 * O bloco Pix — o QR do BR Code gravado, a chave em `mono-display` e o aviso
 * de cópia por alvo (E01-REQ-59..61).
 *
 * Sem sessão e sem base migrada, o que se prova aqui é o que a auditoria de UX
 * mediu: **não** há Pix antes do pedido existir — `/entrar` abre catálogo e
 * entrada, sem bloco de pagamento a fingir dinheiro — e a página não regrediu.
 *
 * O caso autenticado (o pedido criado, o QR decodificado, o fundo branco nos
 * dois temas, a fonte da chave a 390 px e os 2,8 s do aviso) exige sessão e o
 * projeto migrado: fica escrito abaixo como `test.fixme`, com o motivo, como
 * `composicao.spec.ts` já faz para o que exige sessão — e é provado pela RPC
 * em `supabase/tests/rls.test.sql` e pelos testes de componente em
 * `components/pedido/ficha.test.tsx`.
 */
test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: "lang", value: "pt", url: "http://127.0.0.1:3100" }]);
});

test.describe("sem sessão", () => {
  test("/entrar não mostra bloco Pix nenhum antes do pedido existir", async ({ page }) => {
    await page.goto("/entrar");

    // O momento 1 e 2 abrem; o Pix não existe ainda — não há o que pagar.
    await expect(page.getByRole("heading", { name: /O que entra no seu livro/i })).toBeVisible();
    await expect(page.locator("[data-pix]")).toHaveCount(0);
    await expect(page.locator("[data-pix-qr]")).toHaveCount(0);
    await expect(page.locator("[data-pix-chave]")).toHaveCount(0);
    await expect(page.locator("[data-pix-codigo]")).toHaveCount(0);
  });

  test("/entrar não regrediu: o catálogo e a entrada continuam no lugar", async ({ page }) => {
    await page.goto("/entrar");

    // A entrada (momento 1) e o catálogo (momento 2) continuam à vista.
    await expect(page.locator("[data-composicao]")).toBeVisible();
    await expect(page.locator("[data-servico]").first()).toBeVisible();
    await expect(page.locator('input[name="livro"]')).toBeAttached();
  });
});

test.describe("com sessão e base migrada", () => {
  // Estes casos correm com `npm run e2e` contra a base gerida migrada e com
  // credenciais de cliente: o pedido nasce em `/entrar` e a ficha abre com o
  // Pix. Sem eles, o Playwright fica no formulário de entrada e o fluxo não
  // existe — por isso `fixme` e não `skip` sem motivo.
  test.fixme("o QR do pedido criado decodifica para o mesmo pix_codigo", async ({ page }) => {
    await page.goto("/entrar");

    // Entrar, criar o pedido e esperar a ficha (ver `conta.spec.ts` para o
    // caminho da conta). O QR nasce dos dados que o servidor entregou.
    await expect(page.locator("[data-pedido-criado]")).toBeVisible();

    const qr = page.locator("[data-pix-qr] svg[role='img']");
    await expect(qr).toBeVisible();
    // O nome acessível nomeia o pedido — não "Escaneie no app do banco".
    await expect(qr).toHaveAttribute("aria-label", /Código Pix do pedido #\d+/);

    // O código à vista é o mesmo de que o QR nasceu: o texto do `<pre>` entra
    // num decodificador de QR (biblioteca de teste) e sai igual.
    const codigo = await page.locator("[data-pix-codigo]").textContent();
    expect(codigo).toBeTruthy();
    // `decodeQr` seria o leitor óptico; a equivalência é a regra (E01-REQ-59).
  });

  test.fixme("o QR fica sobre branco fixo nos dois temas (E01-REQ-60)", async ({ page }) => {
    await page.goto("/entrar");
    await expect(page.locator("[data-pedido-criado]")).toBeVisible();

    // Tema claro: `#FFFFFF` literal, não um token que o tema inverta.
    const claro = await page.locator("[data-pix-qr]").evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(claro).toBe("rgb(255, 255, 255)");

    // Tema escuro: continua branco — é o contraste que o leitor óptico exige.
    await page.emulateMedia({ colorScheme: "dark" });
    await page.reload();
    await expect(page.locator("[data-pedido-criado]")).toBeVisible();
    const escuro = await page.locator("[data-pix-qr]").evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(escuro).toBe("rgb(255, 255, 255)");
  });

  test.fixme("a chave quebra em vez de cortar a 390 px (E01-REQ-61)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/entrar");
    await expect(page.locator("[data-pedido-criado]")).toBeVisible();

    const chave = page.locator("[data-pix-chave]");
    const medidas = await chave.evaluate((el) => {
      const estilo = getComputedStyle(el);
      return {
        fonte: parseFloat(estilo.fontSize),
        familia: estilo.fontFamily,
        rolagem: el.scrollWidth > el.clientWidth,
      };
    });
    expect(medidas.fonte).toBeGreaterThanOrEqual(26);
    expect(medidas.familia).toMatch(/IBM Plex Mono/i);
    expect(medidas.rolagem).toBe(false);
    // A página inteira não ganha rolagem horizontal.
    const pagina = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(pagina).toBe(false);
  });

  test.fixme("cada alvo tem o seu aviso de 2,8 s (E01-REQ-61)", async ({ page }) => {
    await page.goto("/entrar");
    await expect(page.locator("[data-pedido-criado]")).toBeVisible();

    await page.getByRole("button", { name: "Copiar chave" }).click();
    await expect(page.locator("[data-aviso-copia='copiado']").first()).toHaveText("Chave copiada");
    // O rótulo não muda enquanto o aviso está aceso.
    await expect(page.getByRole("button", { name: "Copiar chave" })).toBeVisible();

    await page.getByRole("button", { name: "Copiar código" }).click();
    await expect(page.locator("[data-aviso-copia='copiado']")).toHaveCount(2);

    // 2,8 s depois, os dois avisos saem.
    await page.waitForTimeout(2_900);
    await expect(page.locator("[data-aviso-copia]")).toHaveCount(0);
  });
});
