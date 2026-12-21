// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { TODOS_FILTROS_FILA, type FiltroFila } from "@/lib/dominio/pedido";
import { textos } from "@/lib/i18n";

import { TrilhaDaFila } from "./trilha";

afterEach(cleanup);

describe("TrilhaDaFila", () => {
  it("renderiza os 11 filtros com links /admin?filtro=... e aria-current='page' no ativo", () => {
    const contagens = Object.fromEntries(
      TODOS_FILTROS_FILA.map((f) => [f, f === "pagamento_realizado" ? 3 : 0]),
    ) as Record<FiltroFila, number>;

    render(
      <TrilhaDaFila
        filtroAtivo="pagamento_realizado"
        contagens={contagens}
        textos={textos("pt") as Record<string, string>}
      />,
    );

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(16);
    const ativo = links.find((el) => el.getAttribute("aria-current") === "page");
    expect(ativo?.getAttribute("href")).toBe("/admin?filtro=pagamento_realizado");
    expect(links.some((el) => el.getAttribute("href") === "/admin/consultas")).toBe(true);
    expect(links.some((el) => el.getAttribute("href") === "/admin/catalogo")).toBe(true);
    expect(links.some((el) => el.getAttribute("href") === "/admin/relatorio")).toBe(true);
    expect(links.some((el) => el.getAttribute("href") === "/admin/administradores")).toBe(true);
    expect(links.some((el) => el.getAttribute("href") === "/admin/perfil")).toBe(true);
  });
});
