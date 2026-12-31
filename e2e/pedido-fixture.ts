import { randomUUID } from "node:crypto";
import { expect, test as base } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

export const producaoIsolada = process.env.E2E_PRODUCAO_ISOLADA === "1";
const chavePixDeTeste = "pix-e2e-editora-lus@example.com";

export const comprovante = {
  name: "recibo.png",
  mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGZsAAAAASUVORK5CYII=", "base64"),
};

function criarAdminDeTeste() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const test = base.extend<{ pedido: string }, { supabaseDeTeste: ReturnType<typeof criarAdminDeTeste> }>({
  supabaseDeTeste: [async ({}, use) => {
    const admin = criarAdminDeTeste();
    const { data, error } = await admin.rpc("configuracao_semear", {
      p_preco_centavos: 14790,
      p_pix_chave: chavePixDeTeste,
      p_pix_nome: "EDITORA LUS TESTE",
      p_pix_banco: "Banco de teste",
    });
    if (error || (data !== "ok" && data !== "ja_semeada")) {
      throw new Error(`Não foi possível semear o Pix de teste: ${error?.message ?? data}`);
    }
    await use(admin);
  }, { scope: "worker" }],

  pedido: [async ({ page, context, baseURL, supabaseDeTeste }, use) => {
    const id = randomUUID();
    const email = `e2e-${id}@example.com`;
    const password = `Teste-${id}`;
    const criado = await supabaseDeTeste.auth.admin.createUser({ email, password, email_confirm: true });
    if (criado.error) throw new Error(`Falha ao criar cliente de teste: ${criado.error.message}`);

    const origem = baseURL ?? "http://127.0.0.1:3100";
    const cliente = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      cookies: {
        async getAll() {
          return context.cookies(origem);
        },
        async setAll(cookies) {
          await context.addCookies(cookies.map(({ name, value, options }) => ({
            name, value, url: origem, httpOnly: options.httpOnly, secure: options.secure,
            expires: options.maxAge === 0 ? 1 : undefined,
          })));
        },
      },
    });
    const login = await cliente.auth.signInWithPassword({ email, password });
    if (login.error) throw new Error(`Falha na sessão do cliente de teste: ${login.error.message}`);
    const perfil = await cliente.rpc("perfil_completar", {
      p_nome: "Cliente",
      p_sobrenome: "E2E",
      p_telefone: "11900000000",
    });
    if (perfil.error || !perfil.data?.ok) {
      throw new Error(`Falha no perfil de teste: ${perfil.error?.message ?? perfil.data?.codigo}`);
    }

    await page.goto("/entrar");
    await expect(page.locator('[data-total="confirmado"]')).toBeVisible({ timeout: 20_000 });
    await page.getByRole("button", { name: /Criar pedido/i }).click();
    const ficha = page.locator("[data-pedido-criado]");
    await expect(ficha).toBeVisible({ timeout: 20_000 });
    const destino = await ficha.locator("[data-abrir-pedido]").getAttribute("href");
    if (!destino || !/^\/pedido\/[0-9a-f-]{36}$/i.test(destino)) throw new Error("Pedido de teste sem destino válido.");
    await page.goto(destino);
    await expect(page.locator("[data-pix-chave]")).toHaveText(chavePixDeTeste);
    await use(destino);
  }, { timeout: 60_000 }],
});
