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
    expect(links).toHaveLength(17);
    const ativo = links.find((el) => el.getAttribute("aria-current") === "page");
    expect(ativo?.getAttribute("href")).toBe("/admin?filtro=pagamento_realizado");
    const idxConsultas = links.findIndex((el) => el.getAttribute("href") === "/admin/consultas");
    const idxSuporte = links.findIndex((el) => el.getAttribute("href") === "/admin/suporte");
    expect(idxConsultas).toBeGreaterThan(-1);
    expect(idxSuporte).toBe(idxConsultas + 1);
    expect(links.some((el) => el.getAttribute("href") === "/admin/catalogo")).toBe(true);
    expect(links.some((el) => el.getAttribute("href") === "/admin/relatorio")).toBe(true);
    expect(links.some((el) => el.getAttribute("href") === "/admin/administradores")).toBe(true);
    expect(links.some((el) => el.getAttribute("href") === "/admin/perfil")).toBe(true);
  });

  it("exibe contagem quente em Suporte quando suporteNovas > 0 e omite quando undefined", () => {
    const contagens = Object.fromEntries(
      TODOS_FILTROS_FILA.map((f) => [f, 0]),
    ) as Record<FiltroFila, number>;

    const { rerender } = render(
      <TrilhaDaFila
        filtroAtivo="pagamento_realizado"
        contagens={contagens}
        suporteNovas={2}
        textos={textos("pt") as Record<string, string>}
      />,
    );

    const statuses = screen.getAllByRole("status");
    const suporteBadge = statuses.find((el) => el.textContent === "2");
    expect(suporteBadge).toBeDefined();
    expect(suporteBadge?.className).toContain("text-signal-text");
    expect(suporteBadge?.getAttribute("aria-label")).toContain("2");

    rerender(
      <TrilhaDaFila
        filtroAtivo="pagamento_realizado"
        contagens={contagens}
        textos={textos("pt") as Record<string, string>}
      />,
    );
    expect(screen.getAllByRole("status")).toHaveLength(1);
  });
});
