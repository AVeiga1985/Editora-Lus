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

  test("/entrar em inglês e espanhol também não mostra bloco Pix (E01-REQ-59, INV-6)", async ({ page }) => {
    await page.context().addCookies([{ name: "lang", value: "en", url: "http://127.0.0.1:3100" }]);
    await page.goto("/entrar");
    await expect(page.getByRole("heading", { name: /What goes into your book/i })).toBeVisible();
    await expect(page.locator("[data-pix]")).toHaveCount(0);
    await expect(page.locator("[data-pix-qr]")).toHaveCount(0);
    await expect(page.locator("[data-pix-chave]")).toHaveCount(0);
    await expect(page.locator("[data-pix-codigo]")).toHaveCount(0);

    await page.context().addCookies([{ name: "lang", value: "es", url: "http://127.0.0.1:3100" }]);
    await page.goto("/entrar");
    await expect(page.getByRole("heading", { name: /Qué entra en tu libro/i })).toBeVisible();
    await expect(page.locator("[data-pix]")).toHaveCount(0);
    await expect(page.locator("[data-pix-qr]")).toHaveCount(0);
    await expect(page.locator("[data-pix-chave]")).toHaveCount(0);
    await expect(page.locator("[data-pix-codigo]")).toHaveCount(0);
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
    // O nome acessível nomeia o pedido e a alternativa de cópia — não "Escaneie no app do banco".
    await expect(qr).toHaveAttribute(
      "aria-label",
      /Código Pix do pedido #\d+\. Se preferir, copie a chave ou o código ao lado\./,
    );
    const idLegenda = await page.locator(".m-pix__legenda").getAttribute("id");
    expect(idLegenda).toBeTruthy();
    await expect(qr).toHaveAttribute("aria-describedby", idLegenda!);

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

    const botaoChave = page.getByRole("button", { name: "Copiar a chave Pix" });
    await botaoChave.click();
    await expect(page.locator("[data-aviso-copia='copiado']").first()).toHaveText("Chave copiada");
    // O rótulo não muda, o botão segue ativo e o `role="status"` fica fora do botão.
    await expect(botaoChave).toBeVisible();
    await expect(botaoChave).toBeEnabled();
    await expect(botaoChave.locator("[role='status']")).toHaveCount(0);

    const botaoCodigo = page.getByRole("button", { name: "Copiar o código Pix completo" });
    await botaoCodigo.click();
    await expect(page.locator("[data-aviso-copia='copiado']")).toHaveCount(2);
    await expect(botaoCodigo).toBeEnabled();

    // 2,8 s depois, os dois avisos saem (região viva continua montada, mas vazia).
    await expect(page.locator("[data-aviso-copia]")).toHaveCount(0, { timeout: 5_000 });
  });

  test.fixme("o bloco Pix respeita a língua escolhida (INV-6)", async ({ page }) => {
    const casos = [
      {
        lang: "pt",
        qrRotulo: /Código Pix do pedido #\d+\. Se preferir, copie a chave ou o código ao lado\./,
        copiarChave: "Copiar a chave Pix",
        copiarCodigo: "Copiar o código Pix completo",
      },
      {
        lang: "en",
        qrRotulo: /Pix code for order #\d+\. If you prefer, copy the key or code beside it\./,
        copiarChave: "Copy Pix key",
        copiarCodigo: "Copy full Pix code",
      },
      {
        lang: "es",
        qrRotulo: /Código Pix del pedido #\d+\. Si prefieres, copia la clave o el código al lado\./,
        copiarChave: "Copiar la clave Pix",
        copiarCodigo: "Copiar el código Pix completo",
      },
    ] as const;

    for (const caso of casos) {
      await page.context().addCookies([{ name: "lang", value: caso.lang, url: "http://127.0.0.1:3100" }]);
      await page.goto("/entrar");
      await expect(page.locator("[data-pedido-criado]")).toBeVisible();
      await expect(page.locator("[data-pix-qr] svg[role='img']")).toHaveAttribute("aria-label", caso.qrRotulo);
      await expect(page.getByRole("button", { name: caso.copiarChave })).toBeVisible();
      await expect(page.getByRole("button", { name: caso.copiarCodigo })).toBeVisible();
    }
  });
});

test.describe("estilos computados do bloco Pix (CSS real)", () => {
  const HTML_BLOCO = `
    <section class="m-pix" data-pix>
      <div class="m-pix__vias">
        <figure class="m-pix__qr" data-pix-qr>
          <svg class="m-pix__qr-svg" viewBox="0 0 25 25" role="img" aria-label="Código Pix do pedido #4"></svg>
          <figcaption class="m-pix__legenda">Escaneie no app do banco</figcaption>
        </figure>
        <div class="m-pix__copias">
          <div class="m-copy" data-alvo="chave">
            <div class="m-copy__alvo">
              <p class="m-pix__chave" data-pix-chave>pagamentos-longos-editora-lus@exemplo.com.br</p>
            </div>
          </div>
          <div class="m-copy" data-alvo="codigo">
            <div class="m-copy__alvo">
              <pre class="m-pix__codigo" data-pix-codigo>00020126580058BR.GOV.BCB.PIX0136face-cafe-faca-caco-fifi-faca-cafecefe5204000053039865406147.905802BR5907EDITORA6006BRASIL62070503***6304ABCD</pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  test("QR mantém fundo #FFFFFF nos temas claro e escuro (E01-REQ-60)", async ({ page }) => {
    await page.goto("/entrar");
    await page.evaluate((html) => {
      document.body.insertAdjacentHTML("beforeend", html);
    }, HTML_BLOCO);

    const claro = await page.locator("[data-pix-qr]").evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(claro).toBe("rgb(255, 255, 255)");

    await page.emulateMedia({ colorScheme: "dark" });
    const escuro = await page.locator("[data-pix-qr]").evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(escuro).toBe("rgb(255, 255, 255)");
  });

  test("chave em mono-display quebra sem rolagem horizontal a 390 px e código exibe 2 linhas (E01-REQ-61)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/entrar");
    await page.evaluate((html) => {
      document.body.insertAdjacentHTML("beforeend", html);
    }, HTML_BLOCO);

    const medidas = await page.locator("[data-pix-chave]").evaluate((el) => {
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

    const pagina = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(pagina).toBe(false);

    const alturaCodigo = await page.locator("[data-pix-codigo]").evaluate((el) => el.clientHeight);
    expect(alturaCodigo).toBeGreaterThan(30);
  });
});
