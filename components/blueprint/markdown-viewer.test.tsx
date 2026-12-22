// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CHAVES_DO_BLUEPRINT, chavesDaTela } from "@/lib/i18n";

import { MarkdownBlueprintViewer, parsearBlocosMarkdown } from "./markdown-viewer";

afterEach(cleanup);

const textosPt = chavesDaTela("pt", CHAVES_DO_BLUEPRINT);

describe("MarkdownBlueprintViewer", () => {
  it("parseia blocos de título, parágrafo, lista e citação", () => {
    const blocos = parsearBlocosMarkdown(
      "# Título\n\nParágrafo um.\n\n- Item A\n- Item B\n\n> Citação",
    );
    expect(blocos.map((b) => b.tipo)).toEqual(["h1", "p", "li", "li", "blockquote"]);
  });

  it("permite adicionar marcação em modo editar", () => {
    const onAdicionar = vi.fn();
    render(
      <MarkdownBlueprintViewer
        conteudoMd="# Capítulo 1"
        modo="editar"
        marcacoes={[]}
        onAdicionar={onAdicionar}
        textos={textosPt}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Marcar" }));
    const campo = screen.getByPlaceholderText("Escreva seu comentário sobre este trecho…");
    fireEvent.change(campo, { target: { value: "Ajustar o título do capítulo." } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(onAdicionar).toHaveBeenCalledTimes(1);
    expect(onAdicionar).toHaveBeenCalledWith(
      expect.objectContaining({
        bloco_indice: 0,
        comentario: "Ajustar o título do capítulo.",
      }),
    );
  });

  it("abre caixa ancorada em modo leitura ao clicar na marcação", () => {
    render(
      <MarkdownBlueprintViewer
        conteudoMd="# Capítulo 1"
        modo="leitura"
        marcacoes={[
          {
            chaveLocal: "m1",
            bloco_indice: 0,
            trecho: "Capítulo 1",
            offset_inicio: 0,
            offset_fim: 10,
            comentario: "Revisar gancho inicial.",
            rodada: 1,
          },
        ]}
        textos={textosPt}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Abrir marcação 1" }));
    expect(screen.getByText("Revisar gancho inicial.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remover" })).not.toBeInTheDocument();
  });

  it("recusa comentário vazio ou acima de 2000 caracteres", () => {
    const onAdicionar = vi.fn();
    render(
      <MarkdownBlueprintViewer
        conteudoMd="# Capítulo 1"
        modo="editar"
        marcacoes={[]}
        onAdicionar={onAdicionar}
        textos={textosPt}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Marcar" }));
    const campo = screen.getByPlaceholderText("Escreva seu comentário sobre este trecho…");
    fireEvent.change(campo, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Escreva um comentário entre 1 e 2000 caracteres.",
    );

    fireEvent.change(campo, { target: { value: "a".repeat(2001) } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Escreva um comentário entre 1 e 2000 caracteres.",
    );
    expect(onAdicionar).not.toHaveBeenCalled();
  });

  it("permite editar e remover marcação no rascunho", () => {
    const onEditar = vi.fn();
    const onRemover = vi.fn();
    render(
      <MarkdownBlueprintViewer
        conteudoMd="# Capítulo 1"
        modo="editar"
        marcacoes={[
          {
            chaveLocal: "r1",
            rascunho: true,
            bloco_indice: 0,
            trecho: "Capítulo 1",
            offset_inicio: 0,
            offset_fim: 10,
            comentario: "Rascunho inicial.",
          },
        ]}
        onEditar={onEditar}
        onRemover={onRemover}
        textos={textosPt}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Abrir marcação 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByDisplayValue("Rascunho inicial."), {
      target: { value: "Rascunho editado." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(onEditar).toHaveBeenCalledWith("r1", "Rascunho editado.");

    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    expect(onRemover).toHaveBeenCalledWith("r1");
  });
});
