import { describe, expect, it, vi } from "vitest";

import proxy from "../proxy";

/**
 * O proxy — R14 do code review de 2026-12-18.
 *
 * A página de `/consultar` responde `notFound()` dentro de um `<Suspense>`, e
 * nesse ponto o status HTTP já é 200 (o corpo sai 404, o código não). Um
 * `?consulta=<id>` que não é UUID não pode ter recibo nenhum: a resposta 404 é
 * decidida aqui, antes de a página renderizar.
 */
function pedido(url: string) {
  const u = new URL(url, "http://local");
  return {
    nextUrl: u,
    cookies: { getAll: () => [], set: vi.fn() },
    headers: new Headers(),
  } as never;
}

describe("proxy", () => {
  it("responde 404 a um `?consulta=` que não é UUID", async () => {
    const resposta = await proxy(pedido("/consultar?consulta=nao-e-uuid"));
    expect(resposta.status).toBe(404);
  });

  it("deixa passar um `?consulta=` que é UUID", async () => {
    const resposta = await proxy(pedido("/consultar?consulta=99999999-9999-4999-8999-999999999999"));
    expect(resposta.status).not.toBe(404);
  });

  it("deixa passar `/consultar` sem parâmetro e outras rotas", async () => {
    expect((await proxy(pedido("/consultar"))).status).not.toBe(404);
    expect((await proxy(pedido("/entrar?consulta=lixo"))).status).not.toBe(404);
  });
});
