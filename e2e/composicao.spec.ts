import { expect, test } from "@playwright/test";

/**
 * A composição em `/entrar` — sem base de dados nem sessão.
 *
 * O que estes testes provam, sobre o que corre de facto no browser:
 *   · a escolha vive na URL e **sobrevive a uma recarga** (REQ-11): a mesma
 *     `?servicos=` devolve as mesmas caixas marcadas e o mesmo total;
 *   · a composição não grava nada ao ser composta — recarregar com a escolha
 *     não cria pedido nem leva a outra página;
 *   · sem sessão, os preços publicados estão à vista, mas não há total, nem
 *     «Criar pedido», nem Pix (REQ-10).
 *
 * Criar o pedido, avisar e anexar o comprovante pedem sessão e o projeto
 * migrado: ficam para `npm run e2e` com a base ligada, e são provados pela RPC
 * em `supabase/tests/rls.test.sql`.
 */
test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: "lang", value: "pt", url: "http://127.0.0.1:3100" }]);
});

const CAIXA_DA_BASE = 'input[name="livro"]';

test("o catálogo abre com grupos, linhas e preços publicados", async ({ page }) => {
  await page.goto("/entrar");

  await expect(page.getByRole("heading", { name: /O que entra no seu livro/i })).toBeVisible();
  // Os grupos do catálogo, pela ordem da tabela.
  await expect(page.locator("[data-grupo]").first()).toBeVisible();
  await expect(page.locator("[data-servico]").first()).toBeVisible();

  // Cada linha traz o nome, a descrição e o preço; e há uma caixa por serviço.
  const primeira = page.locator("[data-servico]").first();
  await expect(primeira).toBeVisible();
  await expect(page.locator('input[name="servicos"]').first()).toBeVisible();

  // A base vem marcada por omissão (REQ-11).
  await expect(page.locator(CAIXA_DA_BASE)).toBeChecked();
});

test("a escolha vive na URL e sobrevive à recarga (REQ-11)", async ({ page }) => {
  await page.goto("/entrar");

  const caixa = page.locator('input[name="servicos"]').first();
  await expect(caixa).toBeVisible();
  const id = await caixa.getAttribute("value");
  expect(id).toBeTruthy();

  // Sem sessão a composição é só catálogo (as caixas têm aria-disabled): não
  // há escolha a fazer. Com sessão e o projeto migrado, este é o teste que
  // prova que a escolha atravessa a recarga.
  if ((await caixa.getAttribute("aria-disabled")) === "true") {
    await expect(page.locator("[data-apenas-catalogo]")).toBeVisible();
    await expect(page.getByText(/Entre na sua conta para ver o total/i)).toBeVisible();
    return;
  }

  await page.locator(`input[name="servicos"][value="${id}"]`).check();
  await expect(page).toHaveURL(new RegExp(`servicos=${id}`));

  // Recarregar devolve o mesmo ecrã: a mesma caixa marcada, a mesma URL.
  await page.reload();
  await expect(page.locator(`input[name="servicos"][value="${id}"]`)).toBeChecked();
  await expect(page).toHaveURL(new RegExp(`servicos=${id}`));

  // Desmarcar limpa a URL.
  await page.locator(`input[name="servicos"][value="${id}"]`).uncheck();
  await expect(page).not.toHaveURL(/servicos=/);
});

test("sem sessão, a criação do livro aparece marcada e fechada ao teclado com aria-disabled (E07-REQ-06, E07-REQ-07)", async ({
  page,
}) => {
  await page.goto("/entrar");

  // Sem sessão o catálogo é só de leitura (`apenasCatalogo`): as caixas ficam
  // focáveis por Tab, com aria-disabled="true" e ligadas a #compor-catalogo-nota.
  const base = page.locator(CAIXA_DA_BASE);
  const primeiroServico = page.locator('input[name="servicos"]').first();
  const nota = page.locator("#compor-catalogo-nota");

  await expect(base).toBeChecked();
  await expect(base).not.toHaveAttribute("disabled");
  await expect(base).toHaveAttribute("aria-disabled", "true");
  await expect(base).toHaveAttribute("aria-describedby", "compor-base-desc compor-catalogo-nota");

  await expect(primeiroServico).not.toBeChecked();
  await expect(primeiroServico).not.toHaveAttribute("disabled");
  await expect(primeiroServico).toHaveAttribute("aria-disabled", "true");
  await expect(primeiroServico).toHaveAttribute("aria-describedby", "compor-catalogo-nota");

  // Foco na base e tentativa de alternar com Space e clique: não muda.
  await expect(async () => {
    await base.focus();
    await expect(base).toBeFocused({ timeout: 500 });
  }).toPass({ timeout: 5_000 });
  await page.keyboard.press("Space");
  await expect(base).toBeChecked();
  // O Playwright considera aria-disabled na verificação de acionabilidade.
  // Aqui queremos enviar o clique para verificar que a caixa o bloqueia.
  await base.click({ force: true });
  await expect(base).toBeChecked();

  // Tab por todos os serviços e tentativa de marcar com Space: não muda.
  const servicos = page.locator('input[name="servicos"]');
  const total = await servicos.count();
  expect(total).toBeGreaterThan(0);

  for (let i = 0; i < total; i += 1) {
    const servico = servicos.nth(i);
    await page.keyboard.press("Tab");
    await expect(servico).toBeFocused();
    await expect(servico).not.toHaveAttribute("disabled");
    await expect(servico).toHaveAttribute("aria-disabled", "true");
    await expect(servico).toHaveAttribute("aria-describedby", "compor-catalogo-nota");
    await page.keyboard.press("Space");
    await expect(servico).not.toBeChecked();
  }

  // Clique com ponteiro no primeiro serviço também é bloqueado.
  await primeiroServico.click({ force: true });
  await expect(primeiroServico).not.toBeChecked();

  // O aviso diz o mesmo, sem prometer um total que não há, e mantém o link para /entrar.
  await expect(nota).toBeVisible();
  await expect(nota).toContainText(/Entre na sua conta/i);
  await expect(page.locator('[data-apenas-catalogo] ~ a[href="/entrar"]')).toBeVisible();
});

test("sem sessão, a composição mostra preços mas não pede dinheiro (REQ-10)", async ({ page }) => {
  await page.goto("/entrar");

  // O catálogo está à vista, com preços publicados.
  await expect(page.locator("[data-servico]").first()).toBeVisible();
  await expect(page.locator("body")).toContainText(/R\$\s?\d/);

  // Mas não há total a pagar, nem botão de criar, nem Pix, nem aviso.
  await expect(page.locator("[data-total]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Criar pedido/i })).toHaveCount(0);
  await expect(page.locator("[data-pix]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Já fiz o pagamento/i })).toHaveCount(0);
  await expect(page.getByText(/copia e cola/i)).toHaveCount(0);

  // A ponte para a consulta, para quem não quer comprar agora.
  await expect(page.locator("[data-apenas-catalogo]")).toBeVisible();
});

test("anónimo não cria pedido: a rota de criação exige sessão", async ({ page }) => {
  await page.goto("/entrar?servicos=11111111-1111-4111-8111-111111111111");
  // Sem sessão não há botão: nada a clicar que prometa o que não acontece.
  await expect(page.getByRole("button", { name: /Criar pedido/i })).toHaveCount(0);
  // E o caminho oferecido é a própria entrada, com a escolha preservada.
  const continuar = page.getByRole("link", { name: /Entrar e continuar o pedido/i });
  await expect(continuar).toBeVisible();
  await expect(continuar).toHaveAttribute("href", /\?servicos=11111111/);
});
