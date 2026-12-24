// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockPathname } = vi.hoisted(() => ({
  mockPathname: vi.fn<() => string | null>(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname(),
}));

import AbasCliente from "./abas-cliente";

describe("AbasCliente", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("marca Meus pedidos como ativo em /perfil e /pedido/[id]", () => {
    mockPathname.mockReturnValue("/perfil");
    const { rerender } = render(
      <AbasCliente abaPedidos="Meus pedidos" abaSuporte="Falar com Suporte" />,
    );
    expect(screen.getByRole("link", { name: "Meus pedidos" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Falar com Suporte" })).not.toHaveAttribute("aria-current");

    mockPathname.mockReturnValue("/pedido/123");
    rerender(<AbasCliente abaPedidos="Meus pedidos" abaSuporte="Falar com Suporte" />);
    expect(screen.getByRole("link", { name: "Meus pedidos" })).toHaveAttribute("aria-current", "page");
  });

  it("marca Falar com Suporte como ativo em /suporte e /suporte/[id]", () => {
    mockPathname.mockReturnValue("/suporte");
    const { rerender } = render(
      <AbasCliente abaPedidos="Meus pedidos" abaSuporte="Falar com Suporte" />,
    );
    expect(screen.getByRole("link", { name: "Falar com Suporte" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Meus pedidos" })).not.toHaveAttribute("aria-current");

    mockPathname.mockReturnValue("/suporte/abc");
    rerender(<AbasCliente abaPedidos="Meus pedidos" abaSuporte="Falar com Suporte" />);
    expect(screen.getByRole("link", { name: "Falar com Suporte" })).toHaveAttribute("aria-current", "page");
  });

  it("não falha quando usePathname devolve null", () => {
    mockPathname.mockReturnValue(null);
    render(<AbasCliente abaPedidos="Meus pedidos" abaSuporte="Falar com Suporte" />);
    expect(screen.getByRole("link", { name: "Meus pedidos" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Falar com Suporte" })).not.toHaveAttribute("aria-current");
  });
});
