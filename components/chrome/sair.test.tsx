// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/actions/entrada", () => ({
  sairDaConta: vi.fn(async () => ({ ok: true })),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const { default: SairDoChrome } = await import("@/components/chrome/sair");

describe("SairDoChrome — alvos de toque (E07-REQ-01)", () => {
  it("renderiza o botão Sair com min-h-11 e min-w-11 (>= 44 px)", () => {
    render(<SairDoChrome rotulo="Sair" />);
    const botao = screen.getByRole("button", { name: "Sair" });
    expect(botao.className).toContain("min-h-11");
    expect(botao.className).toContain("min-w-11");
  });
});
