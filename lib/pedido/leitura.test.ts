import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRpc = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({ rpc: mockRpc }),
}));
vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({ rpc: mockRpc }),
}));

import { lerPixDaBase, simularComposicao } from "@/lib/pedido/leitura";

it("associa a hora do servidor ao total da simulação inicial", async () => {
  const instante = "2026-12-27T12:34:00.000Z";
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(instante));
  try {
    mockRpc.mockResolvedValueOnce({
      data: { ok: true, codigo: "composicao", servicos: [], base_centavos: "15390", total_centavos: "15390" },
      error: null,
    });
    await expect(simularComposicao({ incluiCriacao: true, servicos: [] })).resolves.toMatchObject({
      total_centavos: 15390,
      calculado_em: instante,
    });
    expect(mockRpc).toHaveBeenCalledWith("pedido_simular", { p_inclui_criacao: true, p_servicos: [] });
  } finally {
    vi.useRealTimers();
  }
});

describe("lerPixDaBase", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("normaliza pix_banco só com espaços para null e apara espaços laterais", async () => {
    mockRpc.mockResolvedValueOnce({
      data: { pix_chave: " 11999990000 ", pix_nome: "  Editora Lus  ", pix_banco: "   " },
      error: null,
    });
    await expect(lerPixDaBase()).resolves.toEqual({
      chave: "11999990000",
      nome: "Editora Lus",
      banco: null,
    });

    mockRpc.mockResolvedValueOnce({
      data: { pix_chave: "11999990000", pix_nome: "Editora Lus", pix_banco: " Itaú " },
      error: null,
    });
    await expect(lerPixDaBase()).resolves.toEqual({
      chave: "11999990000",
      nome: "Editora Lus",
      banco: "Itaú",
    });
  });

  it("devolve null quando pix_chave contém apenas espaços em branco", async () => {
    mockRpc.mockResolvedValueOnce({
      data: { pix_chave: "   ", pix_nome: "Editora Lus", pix_banco: "Itaú" },
      error: null,
    });
    await expect(lerPixDaBase()).resolves.toBeNull();
  });
});
