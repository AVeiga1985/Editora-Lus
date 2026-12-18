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

test("a barra conta, não soma: zero escolhido desabilita o botão (REQ-38)", async ({ page }) => {
  await page.goto("/consultar");

  const botao = page.locator(".m-consulta__botao");
  await expect(page.locator("[data-contagem]")).toContainText("0 serviços escolhidos");
  await expect(botao).toBeDisabled();
  // O motivo do bloqueio, ligado por `aria-describedby`.
  await expect(botao).toHaveAttribute("aria-describedby", "consulta-motivo");

  // Marcar conta: o botão acorda com a contagem no rótulo.
  const caixa = page.locator('input[name="servicos"]').first();
  const id = await caixa.getAttribute("value");
  expect(id).toBeTruthy();
  await caixa.check();
  await expect(page.locator("[data-contagem]")).toContainText("1 serviço escolhido");
  await expect(botao).toBeEnabled();
  await expect(botao).not.toHaveAttribute("aria-describedby");
  await expect(botao).toHaveText("Fazer consulta · 1");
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

test("sem sessão, o envio leva a `/entrar` com os ids no destino (REQ-39)", async ({ page }) => {
  await page.goto("/consultar");

  // Sem sessão a tela diz o que vai acontecer, antes de o dizer o clique.
  await expect(page.locator("[data-sem-sessao]")).toContainText(/Entre para pedir o orçamento/i);

  const caixa = page.locator('input[name="servicos"]').first();
  const id = await caixa.getAttribute("value");
  expect(id).toBeTruthy();

  await caixa.check();
  await page.locator(".m-consulta__botao").click();

  // A navegação é inteira: a escolha vai no `destino`, não no corpo. O
  // parâmetro chega codificado (`?` vira `%3F`), e por isso compara-se o que
  // ele contém depois de descodificado — não o texto codificado consigo mesmo
  // (R3: a asserção anterior nunca podia passar).
  await page.waitForURL(/\/entrar\?destino=/);
  const destino = new URL(page.url()).searchParams.get("destino") ?? "";
  expect(destino).toBe(`/consultar?servicos=${id}`);
  expect(new URL(destino, "http://local").searchParams.get("servicos")).toBe(id);
  // E não gravou nada: sem recibo, sem estado de envio.
  await expect(page.locator("[data-consulta-recebida]")).toHaveCount(0);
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
