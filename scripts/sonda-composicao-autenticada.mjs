import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";

import { chromium, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { JSDOM } from "jsdom";

// Sonda manual. Cria uma conta, um pedido e um anexo na base configurada.
// O pedido é cancelado no fim do percurso bem-sucedido.
const { values } = parseArgs({
  options: {
    url: { type: "string", default: "http://127.0.0.1:3196" },
    chromium: { type: "string" },
  },
});

const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY ?? process.env.SUPABASE_ANON_KEY;
assert.ok(process.env.SUPABASE_URL && supabaseKey, "Carregue o .env.local do servidor antes da sonda.");

async function run() {
  const browser = await chromium.launch({
    executablePath: values.chromium,
    headless: true,
  });
  try {
    const baseURL = values.url;
    const context = await browser.newContext({ baseURL, locale: "pt-BR" });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    const documents = [];
    page.on("request", (request) => {
      if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
        documents.push(new URL(request.url()).pathname);
      }
    });
    const entry = await page.goto("/entrar");
    assert.ok(entry?.ok(), "Documento anónimo indisponível");
    const anonymous = new JSDOM(await entry.text()).window.document;
    assert.ok(anonymous.querySelector("[data-composicao-reserva]"), "Reserva anónima ausente do HTML");
    assert.equal(anonymous.querySelector("[data-total]"), null);
    await expect(page.locator("[data-apenas-catalogo]")).toBeVisible();
    await expect(page.locator("[data-total]")).toHaveCount(0);
    console.log("OK: visitante tem catálogo sem total.");

    const email = "sonda-e07-" + randomUUID() + "@example.com";
    const password = "Sonda-" + randomUUID();
    await page.locator('input[name="nome"]').fill("Sonda");
    await page.locator('input[name="sobrenome"]').fill("Automatizada");
    await page.locator('input[name="email"]').fill(email);
    await page.getByRole("textbox", { name: /whatsapp/i }).fill("11900000000");
    await page.locator('input[name="senha"]').fill(password);
    await page.getByRole("button", { name: "Criar conta", exact: true }).click();
    try {
      await expect(page.locator('[data-total="confirmado"]')).toBeVisible({ timeout: 20000 });
    } catch {
      const notices = await page.locator("form [role=status]").allTextContents();
      throw new Error("Cadastro não apresentou total confirmado. Avisos: " + notices.filter(Boolean).join(" | "));
    }
    assert.deepEqual(documents, ["/entrar"]);
    const supabase = createClient(process.env.SUPABASE_URL, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    assert.ok(!authError, "Falhou confirmar a simulação da conta de teste.");
    const { data, error } = await supabase.rpc("pedido_simular", { p_inclui_criacao: true, p_servicos: [] });
    assert.ok(!error && data?.ok && data.total_centavos > 0);
    const total = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2 }).format(data.total_centavos / 100);
    await expect(page.locator("[data-total]")).toContainText(total);
    const selo = /calculado no servidor · \d{2}:\d{2}/;
    await expect(page.locator("[data-selo]")).toHaveText(selo);
    console.log("OK: cadastro, total da RPC e selo sem recarga.");

    const authenticated = await context.request.get("/entrar");
    assert.ok(authenticated.ok());
    const html = new JSDOM(await authenticated.text()).window.document;
    html.querySelectorAll("noscript").forEach((node) => node.remove());
    assert.ok(html.querySelector('[data-total="confirmado"]')?.textContent.includes(total));
    assert.match(html.querySelector("[data-selo]")?.textContent ?? "", selo);
    assert.ok(html.querySelector("h1")?.textContent.includes("Seu pedido começa aqui"));
    assert.ok(html.querySelector("form"));
    console.log("OK: HTML autenticado contém total, hora, título e formulário fora de noscript.");

    await page.getByRole("button", { name: /Criar pedido/i }).click();
    const created = page.locator("[data-pedido-criado]");
    await expect(created).toBeVisible();
    await expect(created.locator("[data-total-gravado]")).toContainText(total);
    await expect(created.locator("[data-pix-valor]")).toContainText(total);
    await expect(created.locator("[data-pix-codigo]")).not.toHaveText("");
    await created.locator("[data-abrir-pedido]").click();
    await page.locator("[data-avisar]").click();
    await page.getByRole("button", { name: "Enviar o aviso" }).click();
    await expect(page.locator('[data-estado="em_analise"]')).toBeVisible();
    console.log("OK: pedido criado, Pix conferido e aviso registado.");

    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGZsAAAAASUVORK5CYII=", "base64");
    await page.locator('input[type="file"]').setInputFiles({ name: "sonda.png", mimeType: "image/png", buffer: png });
    await expect(page.locator("[data-estado-comprovante]")).toContainText("Comprovante enviado", { timeout: 20000 });
    await page.getByRole("button", { name: "Cancelar este pedido" }).click();
    await page.locator("[data-confirmar-cancelamento]").click();
    await expect(page.locator("[data-cancelado]")).toBeVisible();
    assert.deepEqual(documents.filter((path) => path === "/entrar"), ["/entrar"]);
    console.log("OK: anexo e cancelamento sem novo GET de documento a /entrar.");
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

