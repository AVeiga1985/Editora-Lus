import { expect, test } from "@playwright/test";

test("a conversa selecionada continua acessível nas larguras auditadas", async ({ page }) => {
  await page.goto("/entrar");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // A rota admin exige uma sessão que o E2E ainda não fornece. Carrega-se o
  // CSS global compilado numa rota pública e exercita-se o contrato de classes
  // que `suporte-inbox.test.tsx` confirma na estrutura real do componente.
  await page.evaluate(() => {
    const fixture = document.createElement("div");
    fixture.dataset.testid = "suporte-responsivo";
    fixture.className = "fixed inset-0 z-[9999] overflow-auto bg-paper";
    fixture.innerHTML = `
      <main class="mx-auto w-full max-w-[1280px] px-5 py-8">
        <div class="hidden min-[1080px]:flex" data-testid="filtros">Filtros</div>
        <div class="grid grid-cols-1 gap-5 min-[1080px]:grid-cols-[minmax(320px,420px)_1fr]" data-testid="layout">
          <ul class="hidden min-[1080px]:flex" data-testid="lista"><li>Outra conversa</li></ul>
          <section class="block" data-testid="fio">
            <a class="mb-3 inline-flex min-h-11 min-[1080px]:hidden" href="/admin/suporte" data-testid="voltar">Voltar à caixa de entrada</a>
            <h1>Dúvida sobre prazo</h1>
            <p data-testid="selecao">Conversa 11111111-1111-4111-8111-111111111111</p>
          </section>
        </div>
      </main>
    `;
    document.body.append(fixture);
  });

  const layout = page.getByTestId("layout");
  const filtros = page.getByTestId("filtros");
  const lista = page.getByTestId("lista");
  const fio = page.getByTestId("fio");
  const voltar = page.getByTestId("voltar");
  const selecao = page.getByTestId("selecao");

  for (const largura of [390, 1079, 1080, 1440]) {
    await page.setViewportSize({ width: largura, height: 900 });
    await expect(fio).toBeVisible();
    await expect(selecao).toHaveText(/11111111-1111-4111-8111-111111111111/);

    if (largura < 1080) {
      await expect(lista).toBeHidden();
      await expect(filtros).toBeHidden();
      await expect(voltar).toBeVisible();
      const colunas = await layout.evaluate((element) =>
        getComputedStyle(element).gridTemplateColumns.split(" ").length,
      );
      expect(colunas).toBe(1);
    } else {
      await expect(lista).toBeVisible();
      await expect(filtros).toBeVisible();
      await expect(voltar).toBeHidden();
      await expect(layout).toHaveCSS("display", "grid");
      const colunas = await layout.evaluate((element) =>
        getComputedStyle(element).gridTemplateColumns.split(" ").length,
      );
      expect(colunas).toBe(2);
      const [topoLista, topoFio] = await Promise.all([
        lista.evaluate((element) => element.getBoundingClientRect().top),
        fio.evaluate((element) => element.getBoundingClientRect().top),
      ]);
      expect(Math.abs(topoLista - topoFio)).toBeLessThan(1);
    }
  }

  await page.setViewportSize({ width: 1079, height: 900 });
  await expect(fio).toBeVisible();
  await page.setViewportSize({ width: 1080, height: 900 });
  await expect(fio).toBeVisible();
  await expect(lista).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(fio).toBeVisible();
  const overflowHorizontal = await page.getByTestId("suporte-responsivo").evaluate(
    (element) => element.scrollWidth > element.clientWidth,
  );
  expect(overflowHorizontal).toBe(false);
});
