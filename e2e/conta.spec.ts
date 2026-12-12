import { expect, test } from "@playwright/test";

/**
 * As três portas da conta que não precisam de base de dados (E01-REQ-28,
 * REQ-44, REQ-48..50).
 *
 * O que estes testes provam, sem Postgres e sem sessão, é o que o servidor
 * decide **antes** de desenhar: quem chega sem sessão a `/perfil`,
 * `/completar-cadastro` ou `/admin` é levado à entrada com o destino guardado —
 * a guarda corre na página, e nada da página aparece. O que só se prova com
 * uma base a sério (o formulário preenchido, a gravação pela RPC, a linha em
 * `app.acessos_negados`) está no relatório da história como **não corrido
 * aqui**, e não aqui.
 */

const guardadas = [
  // O complemento não é um destino de retorno: quem entra depois de sair não
  // pode ser atirado para dentro do formulário que já lá devia estar. Por isso
  // a guarda leva à entrada **sem** `?destino` (ver `lib/auth/destino.ts`,
  // PROIBIDOS). As outras duas voltam ao ponto onde a pessoa as pediu.
  { rota: "/perfil", nome: "Meus dados", destino: "/perfil" },
  { rota: "/completar-cadastro", nome: "Só mais três dados", destino: null },
  { rota: "/admin", nome: "Painel", destino: "/admin" },
] as const;

for (const { rota, nome, destino } of guardadas) {
  test(`${rota} sem sessão leva à entrada${destino ? " com o destino guardado" : ""}`, async ({
    page,
  }) => {
    await page.goto(rota);

    // A guarda corre na página e manda para a entrada. Espera-se o endereço
    // completo: `/entrar` sozinho também casa com o instante em que a
    // navegação começa, antes de o destino chegar.
    if (destino) {
      await page.waitForURL(new RegExp(`/entrar\\?destino=${encodeURIComponent(destino)}`));
      expect(new URL(page.url()).searchParams.get("destino")).toBe(destino);
    } else {
      await page.waitForURL(/\/entrar(\?|$)/);
      expect(new URL(page.url()).searchParams.get("destino")).toBeNull();
    }

    // A entrada é a que se conhece: título e formulário, e nada de `${nome}`.
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("textbox", { name: /E-mail/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: nome })).toHaveCount(0);
  });
}

test("a negação do painel deixa o aviso na entrada", async ({ page }) => {
  // O endereço que a guarda do painel usa depois de negar (REQ-28).
  await page.goto("/entrar?negado=1");

  const aviso = page.getByRole("status").filter({ hasText: /área é da equipe/i });
  await expect(aviso).toBeVisible();
  await expect(aviso).toHaveAttribute("lang", "pt");
});

test("a entrada sem negação não mostra o aviso da equipe", async ({ page }) => {
  await page.goto("/entrar");
  await expect(page.getByRole("textbox", { name: /E-mail/i })).toBeVisible();
  await expect(page.getByText(/área é da equipe/i)).toHaveCount(0);
});
