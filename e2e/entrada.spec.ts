import { expect, test } from "@playwright/test";

/**
 * A entrada (/entrar), o primeiro ecrã do E01 — sem base de dados.
 *
 * O que estes testes provam: a página abre, a coluna está no seu lugar, o
 * formulário traz os campos que a experiência exige, o botão do Google
 * degrada com o motivo à vista, o destino guardado aparece no formulário e a
 * língua chega por `<Suspense>` no idioma da visita. Criar conta a sério
 * precisa do Supabase (um projeto já migrado), por isso roda fora deste
 * ambiente — está escrito no `## Verification` do plano.
 *
 * A língua é a primeira coisa a acertar: o cookie `lang` decide o documento,
 * e as asserções de texto seguem o português, a língua do catálogo.
 */
test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: "lang", value: "pt", url: "http://127.0.0.1:3100" }]);
});

test("a entrada abre com o chrome, o título e o formulário de conta", async ({ page }) => {
  const response = await page.goto("/entrar");
  expect(response?.status()).toBe(200);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Seu pedido começa aqui/i);

  // Chrome: logotipo, espaço do autor e seletor de língua.
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("group", { name: /Idioma/i }).getByRole("button")).toHaveCount(3);

  // Os cinco campos da experiência: só a conta, nunca o Pix.
  await expect(page.getByLabel("Nome", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Sobrenome", { exact: true })).toBeVisible();
  await expect(page.getByLabel("E-mail", { exact: true })).toBeVisible();
  await expect(page.getByLabel("WhatsApp", { exact: true })).toBeVisible();
  const senha = page.getByLabel("Senha", { exact: true });
  await expect(senha).toBeVisible();
  await expect(senha).toHaveAttribute("autocomplete", "new-password");
  await expect(senha).toHaveAttribute("minlength", "8");

  // O WhatsApp abre no teclado numérico.
  const whatsapp = page.getByLabel("WhatsApp", { exact: true });
  await expect(whatsapp).toHaveAttribute("type", "tel");
  await expect(whatsapp).toHaveAttribute("inputmode", "tel");

  // "Criar conta" é o botão do momento e não está desabilitado.
  const criar = page.getByRole("button", { name: "Criar conta", exact: true });
  await expect(criar).toBeEnabled();
  await expect(criar).toHaveCSS("min-height", "44px");

  // A via Google degrada com o motivo visível, não com um botão morto.
  await expect(page.getByRole("button", { name: /Continuar com Google/i })).toBeDisabled();
  await expect(page.getByText(/Indisponível por enquanto/i)).toBeVisible();
});

test("a máscara do WhatsApp formata o número enquanto se escreve", async ({ page }) => {
  await page.goto("/entrar");
  const whatsapp = page.getByLabel("WhatsApp", { exact: true });
  await whatsapp.fill("");
  await whatsapp.pressSequentially("11987654321");
  await expect(whatsapp).toHaveValue("(11) 98765-4321");
});

test("sem sessão, a entrada mostra o catálogo e nenhum total a pagar (REQ-10)", async ({ page }) => {
  await page.goto("/entrar");

  // O catálogo está à vista: linhas, grupos, descrições e preços publicados.
  await expect(page.locator("[data-composicao]")).toBeVisible();
  await expect(page.getByText(/Design de capa e contracapa/i)).toBeVisible();

  // Mas a entrada não pede dinheiro a quem não tem conta: nada de total, de
  // «Criar pedido», de chave Pix nem de código copia e cola. O caminho honesto
  // é o aviso e o botão de entrar.
  await expect(page.locator("[data-total]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Criar pedido/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Já fiz o pagamento/i })).toHaveCount(0);
  await expect(page.getByText(/copia e cola/i)).toHaveCount(0);
  await expect(page.locator("[data-pix]")).toHaveCount(0);
  await expect(page.locator("[data-apenas-catalogo]")).toBeVisible();
  await expect(page.getByRole("link", { name: /Entrar e continuar o pedido/i })).toBeVisible();
});

test("o chrome leva o idioma à página", async ({ page }) => {
  await page.goto("/entrar");
  // O clique grava o cookie e a navegação seguinte já vem noutra língua: o
  // título, o rótulo e o botão são o mesmo bloco e mudam juntos. O prazo é
  // mais largo que o de omissão: com os outros testes a correr em paralelo
  // contra o mesmo dev server, a ação do idioma pode demorar mais que os 5 s
  // — e a língua nova chega, só que depois.
  const paciencia = { timeout: 15_000 };
  await page.getByRole("group", { name: /Idioma/i }).getByRole("button", { name: /English/i }).click();
  await expect(page.getByRole("button", { name: "Create account", exact: true })).toBeVisible(paciencia);
  await expect(page.getByRole("button", { name: /Create account/i })).toBeEnabled();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Your order starts here/i, paciencia);
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();

  await page.getByRole("group", { name: /Language|Idioma/i }).getByRole("button", { name: /Português/i }).click();
  await expect(page.getByRole("button", { name: "Criar conta", exact: true })).toBeVisible(paciencia);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Seu pedido começa aqui/i, paciencia);
});

test("o destino guardado volta no formulário", async ({ page }) => {
  await page.goto("/entrar?destino=%2Fperfil");
  await expect(page.locator('form:visible input[name="destino"]')).toHaveValue("/perfil");
});

test("um destino externo é descartado", async ({ page }) => {
  await page.goto("/entrar?destino=https%3A%2F%2Fexemplo.com");
  await expect(page.locator('form:visible input[name="destino"]')).toHaveValue("");
});

test("o tema muda com o alternador e fica guardado", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/entrar");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(247, 244, 237)");

  await page.getByRole("banner").getByRole("button", { name: /Tema/i }).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(20, 22, 26)");
  // O <meta> guardado é o primeiro do documento (o da app está no <head>).
  await expect(page.locator('meta[name="color-scheme"]').first()).toHaveAttribute("content", "dark");

  // Recarregar mantém a escolha.
  await page.reload();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(20, 22, 26)");
});

test("uma rota protegida, sem sessão, leva à entrada com o destino guardado", async ({ page }) => {
  // `/perfil` existe desde a história "A conta e a base"; a guarda corre na
  // página e manda para a entrada com o destino, sem saltos.
  const resposta = await page.goto("/perfil");
  expect(resposta?.status()).toBe(200);
  // O endereço completo: o redireccionamento chega pelo stream da página, e
  // `/entrar` sozinho também casa com o instante em que a navegação começa.
  await page.waitForURL(/\/entrar\?destino=%2Fperfil$/);
  expect(new URL(page.url()).searchParams.get("destino")).toBe("/perfil");
  await expect(page.getByRole("textbox", { name: /E-mail/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Meus dados" })).toHaveCount(0);
});
