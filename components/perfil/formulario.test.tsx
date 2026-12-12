// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const guardarPerfilMock = vi.fn();

vi.mock("@/actions/perfil", () => ({
  guardarPerfil: (...args: unknown[]) => guardarPerfilMock(...args),
}));

import FormularioDoPerfil from "./formulario";

const TEXTOS: Record<string, string> = {
  "entrar.form.nome": "Nome",
  "entrar.form.sobrenome": "Sobrenome",
  "entrar.form.whatsapp": "WhatsApp",
  "perfil.form.whatsapp.alterar": "Usado para notificações",
  "entrar.erro.telefone.curto": "Faltam dígitos",
  "perfil.form.idioma": "Idioma",
  "perfil.form.guardar": "Guardar",
  "perfil.form.guardando": "A guardar…",
  "perfil.form.semAlteracoes": "Sem alterações",
  "perfil.sucesso": "Perfil atualizado.",
};

describe("FormularioDoPerfil", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("começa com o botão desativado e ativa ao alterar o idioma", () => {
    render(
      <FormularioDoPerfil
        textos={TEXTOS}
        nomeInicial="Ana"
        sobrenomeInicial="Silva"
        telefoneInicial="(11) 98765-4321"
        idiomaInicial="pt"
        emailDaConta="ana@exemplo.com"
      />,
    );

    const botao = screen.getByRole("button", { name: "Guardar" }) as HTMLButtonElement;
    expect(botao.disabled).toBe(true);
    expect(botao.getAttribute("aria-describedby")).toBe("perfil-sem-alteracoes");

    fireEvent.click(screen.getByDisplayValue("en"));
    expect(botao.disabled).toBe(false);

    fireEvent.click(screen.getByDisplayValue("pt"));
    expect(botao.disabled).toBe(true);
  });

  it("foca o primeiro campo inválido quando guardarPerfil devolve erros", async () => {
    guardarPerfilMock.mockResolvedValueOnce({ ok: false, erros: { nome: "nome" } });

    render(
      <FormularioDoPerfil
        textos={TEXTOS}
        nomeInicial="Ana"
        sobrenomeInicial="Silva"
        telefoneInicial="(11) 98765-4321"
        idiomaInicial="pt"
        emailDaConta="ana@exemplo.com"
      />,
    );

    const campoNome = screen.getByDisplayValue("Ana") as HTMLInputElement;
    fireEvent.change(campoNome, { target: { value: " " } });
    fireEvent.submit(campoNome.closest("form")!);

    await waitFor(() => {
      expect(document.activeElement).toBe(campoNome);
    });
  });
});
