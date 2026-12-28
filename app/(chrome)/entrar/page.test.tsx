// @vitest-environment jsdom
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Sessao } from "@/lib/auth/sessao";
import type { Simulacao } from "@/lib/dominio/pedido";

const estado = vi.hoisted(() => ({
  sessao: null as Sessao | null,
  inicial: null as Simulacao | null,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ io: async () => undefined }));

vi.mock("@/lib/auth/sessao", () => ({
  sessaoAtual: async () => estado.sessao,
}));

vi.mock("@/lib/i18n", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/i18n")>();
  return { ...real, chavesDoCromo: async () => real.chavesDoCromoEm("pt") };
});

vi.mock("@/lib/pedido/leitura", () => ({
  lerCatalogo: async () => [],
  lerPrecoDaCriacao: async () => 14790,
  simularComposicao: async () => estado.inicial,
  lerPixDaBase: async () => null,
  lerPedido: async () => null,
  credenciaisDoStorage: () => null,
}));

vi.mock("@/lib/pedido/pix", () => ({
  montarOGravarPix: async (p: unknown) => p,
}));

vi.mock("@/lib/pix/qr", () => ({
  gerarQrDados: async () => null,
}));

const ComposicaoLoaderMock = vi.hoisted(() => vi.fn(() => null));
vi.mock("@/components/compor/composicao-loader", () => ({
  default: ComposicaoLoaderMock,
}));

const { ColunaDoPedido, ColunaDaEntrada } = await import("@/app/(chrome)/entrar/page");
const { chavesDoCromoEm } = await import("@/lib/i18n");

function encontrarElemento(node: ReactNode, tipo: unknown): ReactElement | null {
  if (Array.isArray(node)) {
    for (const item of node) {
      const encontrado = encontrarElemento(item, tipo);
      if (encontrado) return encontrado;
    }
    return null;
  }
  if (!isValidElement(node)) return null;
  if (node.type === tipo) return node;
  const props = node.props as { children?: ReactNode };
  if (props.children !== undefined) {
    return encontrarElemento(props.children, tipo);
  }
  return null;
}

const SIMULACAO_SERVIDOR: Simulacao = {
  ok: true,
  codigo: "composicao",
  chave_i18n: "compor.ok",
  inclui_criacao: true,
  servicos: [],
  removidos: [],
  cobertos: [],
  base_centavos: 14790,
  servicos_centavos: 0,
  total_centavos: 14790,
  calculado_em: "2026-12-27T12:34:00.000Z",
  pedido_pendente: null,
};

beforeEach(() => {
  estado.sessao = null;
  estado.inicial = null;
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("/entrar — chave de sessão e simulação inicial (E07-REQ-16, E07-REQ-17)", () => {
  it("sem sessão passa key='visitante', apenasCatalogo=true e inicial=null ao ComposicaoLoader", async () => {
    const arvore = await ColunaDoPedido({ searchParams: Promise.resolve({}) });
    const coluna = ColunaDaEntrada((arvore as ReactElement<{ cromo: Awaited<ReturnType<typeof chavesDoCromoEm>>; consulta: never }>).props);
    const loader = encontrarElemento(coluna, ComposicaoLoaderMock);

    expect(loader).not.toBeNull();
    expect(loader?.key).toBe("visitante");
    expect((loader?.props as { apenasCatalogo: boolean }).apenasCatalogo).toBe(true);
    expect((loader?.props as { inicial: Simulacao | null }).inicial).toBeNull();
  });

  it("com sessão passa key=userId, apenasCatalogo=false e inicial do servidor ao ComposicaoLoader", async () => {
    estado.sessao = { userId: "user-123", email: "cliente@teste.local" };
    estado.inicial = SIMULACAO_SERVIDOR;

    const arvore = await ColunaDoPedido({ searchParams: Promise.resolve({}) });
    const coluna = ColunaDaEntrada((arvore as ReactElement<{ cromo: Awaited<ReturnType<typeof chavesDoCromoEm>>; consulta: never }>).props);
    const loader = encontrarElemento(coluna, ComposicaoLoaderMock);

    expect(loader).not.toBeNull();
    expect(loader?.key).toBe("user-123");
    expect((loader?.props as { apenasCatalogo: boolean }).apenasCatalogo).toBe(false);
    expect((loader?.props as { inicial: Simulacao | null }).inicial).toEqual(SIMULACAO_SERVIDOR);
  });
});
