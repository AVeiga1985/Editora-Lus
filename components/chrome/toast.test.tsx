// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Toast from "@/components/chrome/toast";

/**
 * O toast do sistema (E01-REQ-64).
 *
 * O que este teste cobra:
 *   · a região `role="status"` vive **sempre montada** — existe antes da
 *     mensagem, senão o leitor de ecrã perde o anúncio;
 *   · a mensagem entra pelo `data-aberto` (CSS por transform/opacity, nunca
 *     display:none) e o botão de fechar só existe com mensagem;
 *   · 6 s a contar da mensagem — e uma mensagem nova reinicia o relógio;
 *   · Esc fecha, sem roubar o Esc quando não há mensagem.
 */

const fechar = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  fechar.mockClear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const CSS = readFileSync(path.resolve(process.cwd(), "app/globals.css"), "utf8");

const montar = (mensagem: string | null) =>
  render(<Toast mensagem={mensagem} rotuloFechar="Fechar" onFechar={fechar} />);

describe("Toast", () => {
  it("em repouso, a região viva existe, vazia, sem data-aberto nem botão", () => {
    montar(null);
    const regiao = screen.getByRole("status");
    expect(regiao).toBeTruthy();
    expect(regiao.textContent).toBe("");
    const barra = document.querySelector("[data-toast]");
    expect(barra?.hasAttribute("data-aberto")).toBe(false);
    expect(barra?.contains(regiao)).toBe(true);
    expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();
  });

  it("com mensagem, anuncia-a e oferece o fechar por botão", () => {
    const vista = montar("Aviso registrado.");
    const barra = document.querySelector("[data-toast]");
    expect(barra?.hasAttribute("data-aberto")).toBe(true);
    expect(screen.getByRole("status").textContent).toBe("Aviso registrado.");
    fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(fechar).toHaveBeenCalledTimes(1);
    vista.unmount();
  });

  it("desaparece aos 6 s, e não antes", () => {
    montar(null);
    montar("Aviso registrado.");
    act(() => {
      vi.advanceTimersByTime(5999);
    });
    expect(fechar).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(fechar).toHaveBeenCalledTimes(1);
  });

  it("uma mensagem nova reinicia os 6 s no mesmo nó da região viva", () => {
    const vista = montar(null);
    const regiao = screen.getByRole("status");
    vista.rerender(<Toast mensagem="Aviso registrado." rotuloFechar="Fechar" onFechar={fechar} />);
    expect(screen.getByRole("status")).toBe(regiao);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    vista.rerender(<Toast mensagem="Comprovante enviado." rotuloFechar="Fechar" onFechar={fechar} />);
    expect(screen.getByRole("status")).toBe(regiao);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(fechar).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(fechar).toHaveBeenCalledTimes(1);
    vista.unmount();
  });

  it("Esc fecha enquanto há mensagem; sem mensagem, não ouve teclado", () => {
    const vista = montar("Aviso registrado.");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(fechar).toHaveBeenCalledTimes(1);

    // Sem mensagem, nenhum ouvinte: o Esc dos diálogos não é roubado.
    vista.rerender(<Toast mensagem={null} rotuloFechar="Fechar" onFechar={fechar} />);
    fechar.mockClear();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(fechar).not.toHaveBeenCalled();
  });

  it("com movimento reduzido, a transição do toast é neutralizada (E01-REQ-64)", () => {
    // jsdom não avalia media queries: o teste lê a regra global que o DESIGN
    // manda aplicar a todas as transições, o toast incluído.
    const bloco = CSS.slice(CSS.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(bloco).toContain("transition-duration: 1ms !important");
    expect(bloco).toContain("animation-duration: 1ms !important");
  });
});
