import { expect, test } from "@playwright/test";

/**
 * A porta de entrada (E01-REQ-55..58), no browser: a landing em `/`, o salto
 * para o conteúdo, o `lang` do documento e a 404 na língua do chrome.
 *
 * Prazo largo em tudo o que atravessa o `<Suspense>` (língua, preço): com a
 * suíte em paralelo contra o mesmo dev server, o texto pode demorar mais que
 * os 5 s de omissão.
 */
const paciencia = { timeout: 15_000 };

const landing = {
  pt: {
    rotulo: "Editora LUS · pedido de livro",
    cta: "Começar o meu pedido →",
    entrar: "Já tenho conta",
    preco: "R$ 147,90",
    pular: "Ir para o conteúdo",
  },
  en: {
    rotulo: "Editora LUS · book order",
    cta: "Start my order →",
    entrar: "I already have an account",
    preco: "R$ 147.90",
    pular: "Skip to content",
  },
  es: {
    rotulo: "Editora LUS · pedido de libro",
    cta: "Empezar mi pedido →",
    entrar: "Ya tengo cuenta",
    preco: "R$ 147.90",
    pular: "Ir al contenido",
  },
} as const;

test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: "lang", value: "pt", url: "http://127.0.0.1:3100" }]);
});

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

test("a landing mostra as seis peças, e o preço vem do catálogo", async ({ page }) => {
  await page.goto("/");

  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText(/Sua história já esperou demais\./);
  // O destaque vai em itálico (EXPERIENCE §`landing`).
  await expect(h1.locator("em")).toHaveText("já esperou demais.");
  await expect(page.getByText(landing.pt.rotulo, { exact: true })).toBeVisible();
  await expect(page.getByText(/Blueprint em até 24h/)).toBeVisible();
  await expect(page.getByText("Total parcial")).toBeVisible();
  await expect(page.locator("[data-preco]")).toHaveText(landing.pt.preco);
  await expect(page.getByText("Criação do livro · serviços à parte")).toBeVisible();

  // Uma única intervenção vermelha no ecrã: o botão primário.
  const primario = page.getByRole("link", { name: landing.pt.cta });
  await expect(primario).toBeVisible();
  await expect(primario).toHaveAttribute("href", "/entrar");
  const fundo = await primario.evaluate((el) => getComputedStyle(el).backgroundColor);
  // O botão primário enche com o vermelho da casa (`--accent-fill`), e é a
  // única intervenção da cor na landing (DESIGN §Components·button).
  const vermelho = await page.evaluate(() => {
    const amostra = document.createElement("span");
    amostra.style.color = "var(--accent-fill)";
    document.body.append(amostra);
    const cor = getComputedStyle(amostra).color;
    amostra.remove();
    return cor;
  });
  expect(fundo).toBe(vermelho);
  // …e mais nenhum preenchimento com essa cor: um só botão primário.
  const pintados = await page.evaluate(
    (cor) =>
      [...document.querySelectorAll("body *")].filter(
        (el) => getComputedStyle(el).backgroundColor === cor,
      ).length,
    vermelho,
  );
  expect(pintados).toBe(1);

  // Sem texto de construtor no corpo da landing (E01-REQ-55).
  await expect(page.locator("body")).not.toContainText(/scaffold/i);

  // O chrome público: sem rótulo de espaço nem links de sessão, com o logo
  // que leva à entrada e as bandeiras.
  const banner = page.getByRole("banner");
  await expect(banner).not.toContainText(/Espaço do autor/);
  await expect(banner.getByRole("link", { name: "Editora LUS" })).toHaveAttribute(
    "href",
    "/entrar",
  );
  await expect(banner.getByRole("group", { name: /Idioma/i })).toBeVisible();
});

test("o primeiro Tab mostra o salto e Enter leva ao conteúdo", async ({ page }) => {
  await page.goto("/");
  // R28: em repouso o salto está fora do ecrã (não ocupava lugar nenhum
  // visível); só o foco o põe dentro.
  const repouso = await page.getByRole("link", { name: landing.pt.pular }).boundingBox();
  const cena = page.viewportSize() ?? { width: 1280, height: 800 };
  expect(repouso === null || repouso.x + repouso.width < 0 || repouso.y + repouso.height < 0 || repouso.x >= cena.width || repouso.y >= cena.height).toBe(true);

  await page.keyboard.press("Tab");

  const salto = page.getByRole("link", { name: landing.pt.pular });
  await expect(salto).toBeFocused();
  // Dentro do ecrã ao receber o foco.
  const caixa = await salto.boundingBox();
  expect(caixa?.x ?? -1).toBeGreaterThanOrEqual(0);

  await page.keyboard.press("Enter");
  await expect(page.locator("#conteudo")).toBeFocused();
  expect(page.url()).toContain("#conteudo");
});

test("o salto existe também nas páginas com chrome", async ({ page }) => {
  await page.goto("/entrar");
  await page.keyboard.press("Tab");
  const salto = page.getByRole("link", { name: landing.pt.pular });
  await expect(salto).toBeFocused();
  const caixa = await salto.boundingBox();
  expect(caixa?.x ?? -1).toBeGreaterThanOrEqual(0);
  await page.keyboard.press("Enter");
  await expect(page.locator("main#conteudo").first()).toBeFocused();
  expect(page.url()).toContain("#conteudo");

  await page.goto("/consultar");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: landing.pt.pular })).toBeFocused();
  await page.keyboard.press("Enter");
  // `/consultar` chega em streaming (a reserva estática traz o `id="conteudo"`
  // num `<main>`), mas o `<main>` do conteúdo só existe quando a leitura
  // chega. O `toBeFocused` espera por ele em vez de olhar o instante do Enter.
  await expect(page.locator("main#conteudo")).toBeFocused();
  expect(page.url()).toContain("#conteudo");
});

test("o salto fala a língua da visita (INV-6)", async ({ page }) => {
  // O rótulo vem do catálogo, na mesma língua que o `<html>` declara.
  await page.context().addCookies([{ name: "lang", value: "en", url: "http://127.0.0.1:3100" }]);
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: landing.en.pular })).toBeFocused();
  await expect(page.getByRole("link", { name: landing.pt.pular })).toHaveCount(0);

  await page.context().addCookies([{ name: "lang", value: "es", url: "http://127.0.0.1:3100" }]);
  await page.goto("/entrar");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: landing.es.pular })).toBeFocused();
});

test("a landing segue a língua do chrome, no html e no preço", async ({ page }) => {
  // Sem língua guardada, começa-se no português…
  await page.context().clearCookies();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR", paciencia);

  // R22 (code review 2026-12-18): o `lang` tem de vir do **servidor** — um
  // efeito no cliente que o mudasse depois da hidratação passava o teste
  // anterior. Aqui a resposta HTTP crua já traz `lang="en"` no `<html>`.
  await page.context().addCookies([{ name: "lang", value: "en", url: "http://127.0.0.1:3100" }]);
  const html = await page.request.get("http://127.0.0.1:3100/");
  expect(await html.text()).toMatch(/<html[^>]*\blang="en"/);
  await page.context().clearCookies();
  await page.goto("/");

  // …e a bandeira inglesa muda a página inteira, preço incluído (REQ-57).
  await page.getByRole("group", { name: /Idioma/i }).getByRole("button", { name: /English/i }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en", paciencia);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en", paciencia);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Your story has/, paciencia);
  await expect(page.getByRole("link", { name: landing.en.cta })).toBeVisible();
  await expect(page.getByText(landing.en.entrar, { exact: true })).toBeVisible();
  // EXPERIENCE: no inglês o preço usa o ponto.
  await expect(page.locator("[data-preco]")).toHaveText(landing.en.preco);

  // O espanhol, pela mesma porta (REQ-57: o `lang` é o código da língua).
  await page.getByRole("group", { name: /Language/i }).getByRole("button", { name: /Español/i }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es", paciencia);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Tu historia ya esperó demasiado\./, paciencia);
  await expect(page.getByRole("link", { name: landing.es.cta })).toBeVisible();
  await expect(page.locator("[data-preco]")).toHaveText(landing.es.preco);

  // E volta ao português para o resto da suíte não herdar o inglês.
  await page.getByRole("group", { name: /Idioma|Language/i }).getByRole("button", { name: /Português/i }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR", paciencia);
});

test("a 404 fala a língua do chrome e leva à entrada", async ({ page }) => {
  const casos = [
    {
      langCookie: "pt",
      htmlLang: "pt-BR",
      titulo: "Esta página não existe.",
      cta: /Começar o meu pedido/,
    },
    {
      langCookie: "en",
      htmlLang: "en",
      titulo: "This page doesn't exist.",
      cta: /Start my order/,
    },
    {
      langCookie: "es",
      htmlLang: "es",
      titulo: "Esta página no existe.",
      cta: /Empezar mi pedido/,
    },
  ] as const;

  for (const caso of casos) {
    await page
      .context()
      .addCookies([{ name: "lang", value: caso.langCookie, url: "http://127.0.0.1:3100" }]);
    const response = await page.goto("/pagina-que-nao-existe");
    expect(response?.status()).toBe(404);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(caso.titulo, paciencia);
    await expect(page.locator("html")).toHaveAttribute("lang", caso.htmlLang, paciencia);
    await expect(page.locator("body")).not.toContainText(/This page could not be found/i);

    const saida = page.getByRole("link", { name: caso.cta });
    await expect(saida).toHaveAttribute("href", "/entrar");

    // Filete visível na moldura de erro.
    const filete = page.locator("hr, .m-erro__filete").first();
    await expect(filete).toBeVisible();
    const caixaFilete = await filete.boundingBox();
    expect(caixaFilete?.width ?? 0).toBeGreaterThan(0);

    // A moldura pública: o header do sítio, sem rótulo de espaço — a mesma arte
    // da landing, e não uma segunda moldura.
    const banner = page.getByRole("banner");
    await expect(banner).toBeVisible();
    await expect(banner).not.toContainText(/Espaço do autor/);
    await expect(banner.getByRole("link", { name: "Editora LUS" })).toHaveAttribute(
      "href",
      "/entrar",
    );
  }
});

test("o salto funciona também na 404 e na 404 do grupo (R23)", async ({ page }) => {
  // A 404 do sítio: o salto do layout raiz aponta para o `#conteudo` da moldura.
  await page.goto("/pagina-que-nao-existe");
  await page.keyboard.press("Tab");
  const salto = page.getByRole("link", { name: landing.pt.pular });
  await expect(salto).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#conteudo")).toBeFocused();

  // A 404 do grupo: um `notFound()` de uma página do grupo (`/consultar` com
  // um recibo alheio) — a moldura entra no layout do `(chrome)`, que traz o
  // salto de volta à navegação (`.m-pular--navegacao`, só aí).
  await page.goto("/consultar?consulta=00000000-0000-4000-8000-000000000000");
  await expect(page.locator(".m-pular--navegacao")).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: landing.pt.pular })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#conteudo")).toBeFocused();
});

test("a 404 de uma rota do grupo mantém o chrome do sítio", async ({ page }) => {
  const casos = [
    {
      langCookie: "pt",
      htmlLang: "pt-BR",
      titulo: "Esta página não existe.",
      cta: /Começar o meu pedido/,
    },
    {
      langCookie: "en",
      htmlLang: "en",
      titulo: "This page doesn't exist.",
      cta: /Start my order/,
    },
    {
      langCookie: "es",
      htmlLang: "es",
      titulo: "Esta página no existe.",
      cta: /Empezar mi pedido/,
    },
  ] as const;

  for (const caso of casos) {
    await page
      .context()
      .addCookies([{ name: "lang", value: caso.langCookie, url: "http://127.0.0.1:3100" }]);
    // R15 (code review 2026-12-18): o teste antigo navegava `/pedidos`, que é
    // a 404 da **raiz** (`app/not-found.tsx`) — passava mesmo sem o
    // `app/(chrome)/not-found.tsx`. A 404 do grupo só se alcança por um
    // `notFound()` de uma página do grupo: `/consultar?consulta=<uuid alheio>`
    // é esse caminho. E como o `notFound()` corre dentro do `<Suspense>`, a
    // resposta sai com status 200 e o corpo do 404 (decisão R14: o `proxy`
    // fecha os ids que não são UUID; um UUID alheio tem de ler a base).
    const response = await page.goto("/consultar?consulta=00000000-0000-4000-8000-000000000000");
    expect(response?.status()).toBe(200);
    // A marca do `(chrome)/layout` — o salto de volta à navegação — está lá.
    await expect(page.locator(".m-pular--navegacao")).toBeVisible();

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(caso.titulo, paciencia);
    await expect(page.locator("html")).toHaveAttribute("lang", caso.htmlLang, paciencia);
    await expect(page.locator("body")).not.toContainText(/This page could not be found/i);

    // A 404 não perde o header do sítio nem o `<main>` do salto.
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("link", { name: "Editora LUS" })).toBeVisible();
    await expect(page.getByRole("link", { name: caso.cta })).toHaveAttribute("href", "/entrar");
    await expect(page.locator("#conteudo")).toBeVisible();
  }
});
