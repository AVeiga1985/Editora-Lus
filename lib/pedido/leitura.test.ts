import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRpc = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({ rpc: mockRpc }),
}));

import { lerPixDaBase } from "@/lib/pedido/leitura";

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
