// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PEDIDO_ID = "11111111-1111-4111-8111-111111111111";

const estado = vi.hoisted(() => ({
  ficha: null as Record<string, unknown> | null,
  respostas: [] as Array<{ pergunta_numero: number; texto: string }>,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ io: async () => undefined }));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  redirect: vi.fn(),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/auth/guarda", () => ({
  guardaDeConta: async () => ({
    perfil: { idioma: "pt", nome: "Autor Teste", email: "autor@teste.com" },
  }),
}));

vi.mock("@/lib/pedido/leitura", () => ({
  lerPedido: async () => estado.ficha,
  lerPixDaBase: async () => null,
  credenciaisDoStorage: async () => ({ url: "https://example.supabase.co", anonKey: "anon" }),
}));

vi.mock("@/lib/briefing/leitura", () => ({
  lerRespostasDoBriefing: async () => estado.respostas,
}));

vi.mock("@/lib/blueprint/leitura", () => ({
  lerResumoDoBlueprint: async () => null,
}));

vi.mock("@/components/briefing/briefing", () => ({
  BriefingDoAutor: ({
    estadoInicial,
    respostasEnviadasEmInicial,
  }: {
    estadoInicial: string;
    respostasEnviadasEmInicial?: string | null;
  }) => (
    <div
      data-testid="briefing-do-autor"
      data-estado={estadoInicial}
      data-enviado-em={respostasEnviadasEmInicial ?? ""}
    />
  ),
}));

vi.mock("@/lib/pedido/pix", () => ({
  montarOGravarPix: async (ficha: Record<string, unknown>) => ficha,
}));

vi.mock("@/components/pedido/painel", () => ({
  default: ({ ficha }: { ficha: { estado: string } }) => (
    <div data-testid="painel-do-pedido" data-estado={ficha.estado} />
  ),
}));

import { PedidoDoCliente } from "./pedido";

describe("/pedido/[id] roteamento E02 vs E01", () => {
  beforeEach(() => {
    estado.ficha = null;
    estado.respostas = [];
  });

  afterEach(() => {
    cleanup();
  });

  it.each(["confirmado", "respondendo", "aguardando_blueprint"])(
    "renderiza BriefingDoAutor quando inclui_criacao=true e estado=%s",
    async (estadoPedido) => {
      estado.ficha = {
        id: PEDIDO_ID,
        numero: "2026-0001",
        estado: estadoPedido,
        inclui_criacao: true,
        valor_total_centavos: 10000,
        criado_em: "2026-12-21T10:00:00Z",
        itens: [],
        eventos: [],
        comprovante: null,
        respostas_enviadas_em:
          estadoPedido === "aguardando_blueprint" ? "2026-12-21T12:00:00Z" : null,
      };

      const ui = await PedidoDoCliente({ params: Promise.resolve({ id: PEDIDO_ID }) });
      render(ui);

      const briefing = screen.getByTestId("briefing-do-autor");
      expect(briefing).toBeTruthy();
      expect(briefing.getAttribute("data-enviado-em")).toBe(
        estadoPedido === "aguardando_blueprint" ? "2026-12-21T12:00:00Z" : "",
      );
      const nav = screen.getByRole("navigation", { name: /etapas/i });
      const etapaBriefing = nav.querySelector('[aria-current="step"]');
      expect(etapaBriefing?.textContent).toMatch(/briefing/i);
      expect(screen.queryByTestId("painel-do-pedido")).toBeNull();
    },
  );

  it("renderiza PainelDoPedido (E01) quando inclui_criacao=false mesmo confirmado", async () => {
    estado.ficha = {
      id: PEDIDO_ID,
      numero: "2026-0002",
      estado: "confirmado",
      inclui_criacao: false,
      valor_total_centavos: 10000,
      criado_em: "2026-12-21T10:00:00Z",
      itens: [],
      eventos: [],
      comprovante: null,
    };

    const ui = await PedidoDoCliente({ params: Promise.resolve({ id: PEDIDO_ID }) });
    render(ui);

    expect(screen.getByTestId("painel-do-pedido")).toBeTruthy();
    expect(screen.queryByTestId("briefing-do-autor")).toBeNull();
  });

  it.each(["pendente", "em_analise"])(
    "renderiza PainelDoPedido (E01) quando inclui_criacao=true e estado=%s",
    async (estadoPedido) => {
      estado.ficha = {
        id: PEDIDO_ID,
        numero: "2026-0003",
        estado: estadoPedido,
        inclui_criacao: true,
        valor_total_centavos: 10000,
        criado_em: "2026-12-21T10:00:00Z",
        itens: [],
        eventos: [],
        comprovante: null,
      };

      const ui = await PedidoDoCliente({ params: Promise.resolve({ id: PEDIDO_ID }) });
      render(ui);

      expect(screen.getByTestId("painel-do-pedido")).toBeTruthy();
      expect(screen.queryByTestId("briefing-do-autor")).toBeNull();
    },
  );
});
