import { randomUUID } from "node:crypto";
import { expect, test as base } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

export const producaoIsolada = process.env.E2E_PRODUCAO_ISOLADA === "1";
const chavePixDeTeste = "pix-e2e-editora-lus@example.com";

export const comprovante = {
  name: "recibo.png",
  mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGZsAAAAASUVORK5CYII=", "base64"),
};

export const test = base.extend<{ pedido: string }, { pixSemeado: void }>({
  pixSemeado: [async ({}, use) => {
    const admin = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await admin.rpc("configuracao_semear", {
      p_preco_centavos: 14790,
      p_pix_chave: chavePixDeTeste,
      p_pix_nome: "EDITORA LUS TESTE",
      p_pix_banco: "Banco de teste",
    });
    if (error || (data !== "ok" && data !== "ja_semeada")) {
      throw new Error(`Não foi possível semear o Pix de teste: ${error?.message ?? data}`);
    }
    await use();
  }, { scope: "worker" }],

  pedido: [async ({ page, pixSemeado }, use) => {
    void pixSemeado;
    await page.goto("/entrar");
    const form = page.locator("form:visible").filter({ has: page.locator('input[name="nome"]') });
    const id = randomUUID();
    await form.locator('input[name="nome"]').fill("Cliente");
    await form.locator('input[name="sobrenome"]').fill("E2E");
    await form.locator('input[name="email"]').fill(`e2e-${id}@example.com`);
    await form.getByRole("textbox", { name: /whatsapp/i }).fill("11900000000");
    await form.locator('input[name="senha"]').fill(`Teste-${id}`);
    await form.getByRole("button", { name: "Criar conta", exact: true }).click();
    await expect(page.locator('[data-total="confirmado"]')).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: /Criar pedido/i }).click();
    const ficha = page.locator("[data-pedido-criado]");
    await expect(ficha).toBeVisible({ timeout: 20_000 });
    await expect(ficha.locator("[data-pix-chave]")).toHaveText(chavePixDeTeste);
    const destino = await ficha.locator("[data-abrir-pedido]").getAttribute("href");
    expect(destino).toMatch(/^\/pedido\/[0-9a-f-]{36}$/i);
    await use(destino!);
  }, { timeout: 60_000 }],
});
