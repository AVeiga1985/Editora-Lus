// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import PaginaDeErro from "@/app/error";
import MolduraDeErro from "@/components/chrome/moldura-de-erro";
import { CHAVES_DO_ERRO, chavesDaTela } from "@/lib/i18n";

/**
 * A moldura de erro e a página de exceção (E01-REQ-58).
 *
 * R19 (code review 2026-12-18): uma exceção mostrava a frase da 404 («Esta
 * página não existe») — dizia à pessoa que errou o endereço quando a página é
 * que falhou. R26: a exceção substitui a página inteira; sem foco nem região
 * de alerta, quem usa leitor de ecrã não era avisado. R27: a moldura ganhou
 * `lang`, para a reserva não ser lida na pronúncia da língua errada.
 */

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("MolduraDeErro", () => {
  it("desenha o <main id=conteudo> do salto e sai com role=alert quando é exceção", () => {
    const textos = chavesDaTela("pt", CHAVES_DO_ERRO);
    render(<MolduraDeErro textos={textos} live lang="pt-BR" />);
    const main = screen.getByRole("main");
    expect(main.id).toBe("conteudo");
    expect(main.getAttribute("lang")).toBe("pt-BR");
    // A região de alerta é o conteúdo (não o `<main>`, que manteria o papel).
    expect(screen.getByRole("alert")).toBeTruthy();
  });

  it("uma 404 (sem live) não é uma região de alerta", () => {
    const textos = chavesDaTela("pt", CHAVES_DO_ERRO);
    render(<MolduraDeErro textos={textos} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("PaginaDeErro (app/error.tsx)", () => {
  it("mostra a frase de exceção, não a da 404 (R19)", () => {
    render(<PaginaDeErro reset={() => undefined} />);
    const base = chavesDaTela("pt", CHAVES_DO_ERRO);
    expect(document.body.textContent).toContain(base["erro.excecao.titulo"]);
    expect(document.body.textContent).toContain(base["erro.excecao.frase"]);
    expect(document.body.textContent).not.toBe(base["erro.titulo"]);
  });

  it("o título recebe o foco e a moldura é anunciada (R26)", () => {
    render(<PaginaDeErro reset={() => undefined} />);
    expect(document.activeElement?.tagName).toBe("H1");
    expect(document.querySelector("[role=alert]")).toBeTruthy();
  });
});
