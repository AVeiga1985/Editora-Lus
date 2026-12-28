// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { Suspense, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const estado = vi.hoisted(() => ({
  guardaDoPainel: vi.fn(),
}));

vi.mock("next/cache", () => ({
  io: async () => undefined,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/auth/painel", () => ({
  guardaDoPainel: estado.guardaDoPainel,
}));

const { default: AdminLayout } = await import("@/app/admin/layout");
const { EstadoCarregandoAdmin } = await import("@/components/admin/estado-carregando");

describe("AdminLayout e EstadoCarregandoAdmin", () => {
  afterEach(() => {
    cleanup();
    estado.guardaDoPainel.mockReset();
  });

  it("renderiza a moldura do painel e o estado acessível enquanto a guarda carrega", () => {
    estado.guardaDoPainel.mockImplementation(() => new Promise(() => {}));

    const elemento = AdminLayout({
      children: <div>Conteúdo</div>,
    });

    const { container } = render(elemento);

    expect(screen.getByText("Editora LUS")).toBeTruthy();
    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toBe("Verificando sessão…");

    const main = container.querySelector("main#conteudo");
    expect(main).toBeTruthy();
    expect(main?.getAttribute("tabindex")).toBe("-1");
    expect(main?.getAttribute("aria-busy")).toBe("true");
  });

  it("renderiza a moldura autenticada e os filhos quando a guarda resolve", async () => {
    estado.guardaDoPainel.mockResolvedValueOnce({
      perfil: { idioma: "pt" },
    });

    const elemento = AdminLayout({
      children: <div data-testid="filho-admin">Painel</div>,
    });

    // Extrai o AdminGuard (filho direto do Suspense) para aguardar a resolução no servidor
    const guardaElement = (elemento.props as { children: React.ReactElement }).children;
    const GuardComponent = guardaElement.type as (props: {
      children: ReactNode;
    }) => Promise<React.ReactElement>;

    const resolvido = await GuardComponent({
      children: <div data-testid="filho-admin">Painel</div>,
    });

    render(<Suspense fallback={null}>{resolvido}</Suspense>);

    expect(screen.getByText("Editora LUS")).toBeTruthy();
    expect(screen.getByText("Pedidos")).toBeTruthy();
    expect(screen.getByTestId("filho-admin")).toBeTruthy();
  });

  it("propaga o erro de redirecionamento quando a guarda redireciona", async () => {
    const redirectError = new Error("NEXT_REDIRECT");
    estado.guardaDoPainel.mockRejectedValueOnce(redirectError);

    const elemento = AdminLayout({
      children: <div>Conteúdo</div>,
    });

    const guardaElement = (elemento.props as { children: React.ReactElement }).children;
    const GuardComponent = guardaElement.type as (props: {
      children: ReactNode;
    }) => Promise<React.ReactElement>;

    await expect(GuardComponent({ children: <div>Conteúdo</div> })).rejects.toThrow(
      "NEXT_REDIRECT",
    );
  });

  it("EstadoCarregandoAdmin usa valores padrão, aceita mensagem customizada e aplica maxWidth sem conflito", () => {
    const { container, rerender } = render(<EstadoCarregandoAdmin />);

    const mainPadrao = container.querySelector("main#conteudo");
    expect(mainPadrao?.getAttribute("tabindex")).toBe("-1");
    expect(mainPadrao?.getAttribute("aria-busy")).toBe("true");
    expect(mainPadrao?.className).toContain("max-w-[1280px]");
    expect(screen.getByRole("status").textContent).toBe("Carregando…");

    rerender(<EstadoCarregandoAdmin maxWidth="max-w-[1120px]" mensagem="Carregando relatório…" />);

    const mainCustom = container.querySelector("main#conteudo");
    expect(mainCustom?.className).toContain("max-w-[1120px]");
    expect(mainCustom?.className).not.toContain("max-w-[1280px]");
    expect(screen.getByRole("status").textContent).toBe("Carregando relatório…");
  });
});
