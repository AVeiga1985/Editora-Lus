// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const alterarSenhaProvisoriaMock = vi.fn();
const replaceMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("@/actions/admin", () => ({
  alterarSenhaProvisoria: (...args: unknown[]) => alterarSenhaProvisoriaMock(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, refresh: refreshMock }),
}));

import { textos } from "@/lib/i18n";

import { FormularioPrimeiroAcesso } from "./primeiro-acesso";

afterEach(cleanup);

describe("FormularioPrimeiroAcesso", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("valida senhaAtual vazia, senha curta, divergência e redireciona no sucesso", async () => {
    const t = textos("pt") as Record<string, string>;
    render(<FormularioPrimeiroAcesso textos={t} />);

    fireEvent.submit(screen.getByRole("button", { name: t["admin.primeiro_acesso.submeter"] }).closest("form")!);
    expect(screen.getByRole("alert").textContent).toBe(t["erros.senha_atual_invalida"]);
    expect(alterarSenhaProvisoriaMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(t["admin.primeiro_acesso.senha_atual"]), {
      target: { value: "provisoria-123" },
    });
    fireEvent.change(screen.getByLabelText(t["admin.primeiro_acesso.nova_senha"]), {
      target: { value: "curta" },
    });
    fireEvent.submit(screen.getByRole("button", { name: t["admin.primeiro_acesso.submeter"] }).closest("form")!);
    expect(screen.getByRole("alert").textContent).toBe(t["erros.senha_curta"]);

    fireEvent.change(screen.getByLabelText(t["admin.primeiro_acesso.nova_senha"]), {
      target: { value: "nova-senha-segura-123" },
    });
    fireEvent.change(screen.getByLabelText(t["admin.primeiro_acesso.repetir_senha"]), {
      target: { value: "outra-senha-123" },
    });
    fireEvent.submit(screen.getByRole("button", { name: t["admin.primeiro_acesso.submeter"] }).closest("form")!);
    expect(screen.getByRole("alert").textContent).toBe(t["erros.senha_diferente"]);

    alterarSenhaProvisoriaMock.mockResolvedValue({ ok: true, codigo: "senha_alterada", chave: "admin.primeiro_acesso.sucesso" });
    fireEvent.change(screen.getByLabelText(t["admin.primeiro_acesso.repetir_senha"]), {
      target: { value: "nova-senha-segura-123" },
    });
    fireEvent.submit(screen.getByRole("button", { name: t["admin.primeiro_acesso.submeter"] }).closest("form")!);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/admin");
      expect(refreshMock).toHaveBeenCalled();
    });
  });
});
