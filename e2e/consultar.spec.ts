import { expect, test } from "@playwright/test";

/**
 * A consulta em `/consultar` — sem base de dados nem sessão.
 *
 * O que estes testes provam, sobre o que corre de facto no browser:
 *   · a lista dos oito consultáveis abre **sem preço e sem Pix** (REQ-38): a
 *     barra conta, não soma, e o lugar do preço fica vazio de propósito;
 *   · a escolha vive na URL e sobrevive a uma recarga (REQ-39) — a mesma
 *     `?servicos=` devolve as mesmas caixas marcadas;
 *   · sem sessão, o envio não grava: leva a `/entrar?destino=…` com os ids
 *     na URL do destino (REQ-39);
 *   · a ponte da composição, que a S2 deixou sem âncora de propósito, leva a
 *     `/consultar`.
 *
 * Gravar a consulta (a RPC, a outbox, o recibo de outro cliente a dar
 * `notFound`) pede sessão e o projeto migrado: é provado pela RPC em
 * `supabase/tests/rls.test.sql` e por `scripts/verificar-migracao.mjs`.
 */
test.beforeEach(async ({ page }) => {
  await page.context().addCookies([{ name: "lang", value: "pt", url: "http://127.0.0.1:3100" }]);
});

test("a lista abre com os dois grupos e nenhum preço (REQ-38)", async ({ page }) => {
  await page.goto("/consultar");

  await expect(page.getByRole("heading", { name: /Serviços a consultar/i })).toBeVisible();

  // Os dois grupos do mockup: `Serviços` primeiro, `Pacotes` por último.
  await expect(page.locator('[data-grupo="servicos"]')).toBeVisible();
  await expect(page.locator('[data-grupo="pacotes"]').first()).toBeVisible();

  // As oito linhas da secção `consulta`, cada uma com a sua caixa.
  await expect(page.locator('input[name="servicos"]')).toHaveCount(8);

  // Nenhum número de dinheiro em ecrã nenhum da consulta: nem R$, nem
  // centavos, nem bloco de Pix — a linha nem sequer tem o sítio do preço.
  await expect(page.locator("body")).not.toContainText(/R\$/);
  await expect(page.locator("body")).not.toContainText(/\d+,\d{2}/);
  await expect(page.locator("[data-pix], [data-total]")).toHaveCount(0);
});

test("sem sessão, a barra mostra o link de entrada e nenhum botão de envio (E07-REQ-08)", async ({ page }) => {
  await page.goto("/consultar");

  const barra = page.locator(".m-consulta__barra");
  await expect(barra.locator('button[type="submit"]')).toHaveCount(0);

  const linkEntrar = page.locator("[data-consulta-entrar]");
  await expect(linkEntrar).toBeVisible();
  // Sem sessão a barra mostra o link de entrada, e a região viva de retorno fica vazia (E07-REQ-11).
  await expect(page.locator("[data-anuncio-retorno]")).toHaveText("");
  await expect(linkEntrar).toHaveText("Entrar e pedir o orçamento");
  await expect(page.locator("[data-contagem]")).toContainText("0 serviços escolhidos");

  const caixa = page.locator('input[name="servicos"]').first();
  await caixa.check();
  await expect(page.locator("[data-contagem]")).toContainText("1 serviço escolhido");
  // Sem sessão a barra mostra o link de entrada, e a região viva de retorno fica vazia (E07-REQ-11).
  await expect(page.locator("[data-anuncio-retorno]")).toHaveText("");
  await expect(linkEntrar).toHaveText("Entrar e pedir o orçamento");
});

test("a escolha vive na URL e sobrevive à recarga (REQ-39)", async ({ page }) => {
  await page.goto("/consultar");

  const caixa = page.locator('input[name="servicos"]').first();
  const id = await caixa.getAttribute("value");
  expect(id).toBeTruthy();

  await caixa.check();
  await expect(page).toHaveURL(new RegExp(`servicos=${id}`));

  // Recarregar devolve o mesmo ecrã: a mesma caixa marcada, a mesma URL.
  await page.reload();
  await expect(page.locator(`input[name="servicos"][value="${id}"]`)).toBeChecked();
  await expect(page).toHaveURL(new RegExp(`servicos=${id}`));

  // Desmarcar devolve a URL limpa: a omissão não se escreve.
  await caixa.uncheck();
  await expect(page).not.toHaveURL(/servicos=/);
});

test("sem sessão, com dois serviços marcados, o link leva a `/entrar` com os ids no destino (E07-REQ-09, E07-REQ-10)", async ({ page }) => {
  await page.goto("/consultar");

  // Sem sessão a tela diz o que vai acontecer, antes de o dizer o clique.
  await expect(page.locator("[data-sem-sessao]")).toContainText(/Entre para pedir o orçamento/i);

  const caixas = page.locator('input[name="servicos"]');
  const id1 = await caixas.nth(0).getAttribute("value");
  const id2 = await caixas.nth(1).getAttribute("value");
  expect(id1).toBeTruthy();
  expect(id2).toBeTruthy();

  await caixas.nth(0).check();
  await caixas.nth(1).check();
  await expect(page.locator("[data-contagem]")).toContainText("2 serviços escolhidos");

  await page.locator("[data-consulta-entrar]").click();

  // A navegação é inteira: a escolha vai no `destino`, não no corpo.
  await page.waitForURL(/\/entrar\?destino=/);
  const destino = new URL(page.url()).searchParams.get("destino") ?? "";
  expect(destino).toBe(`/consultar?servicos=${id1},${id2}`);
  expect(new URL(destino, "http://local").searchParams.get("servicos")).toBe(`${id1},${id2}`);
  await expect(page.locator('form:visible input[name="destino"]')).toHaveValue(destino);
  // E não gravou nada: sem recibo, sem estado de envio.
  await expect(page.locator("[data-consulta-recebida]")).toHaveCount(0);

  // Regresso a `/consultar` com o destino preservado devolve os dois serviços marcados, a contagem e o anúncio (E07-REQ-10, E07-REQ-11).
  await page.goto(destino);
  await expect(page.locator(`input[name="servicos"][value="${id1}"]`)).toBeChecked();
  await expect(page.locator(`input[name="servicos"][value="${id2}"]`)).toBeChecked();
  await expect(page.locator("[data-contagem]")).toContainText("2 serviços escolhidos");
  const nome1 = (await page.locator(`label[data-servico="${id1}"] .m-servico__nome`).textContent())?.trim() ?? "";
  const nome2 = (await page.locator(`label[data-servico="${id2}"] .m-servico__nome`).textContent())?.trim() ?? "";
  const anuncioRetorno = page.locator("[data-anuncio-retorno]");
  await expect(anuncioRetorno).toHaveAttribute("role", "status");
  await expect(anuncioRetorno).toHaveAttribute("aria-live", "polite");
  await expect(anuncioRetorno).toContainText(nome1);
  await expect(anuncioRetorno).toContainText(nome2);
});

test("a ponte da composição leva a `/consultar` (REQ-10, S2)", async ({ page }) => {
  await page.goto("/entrar");

  const ponte = page.locator("[data-ponte]");
  await expect(ponte).toBeVisible();
  await expect(ponte).toHaveAttribute("href", "/consultar");

  await ponte.click();
  await page.waitForURL(/\/consultar$/);
  await expect(page.getByRole("heading", { name: /Serviços a consultar/i })).toBeVisible();
});
