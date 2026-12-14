import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockCriarCliente, mockRevalidate } = vi.hoisted(() => ({
  mockCriarCliente: vi.fn(),
  mockRevalidate: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ criarClienteServidor: mockCriarCliente }));
vi.mock("next/cache", () => ({ revalidatePath: mockRevalidate }));

import { criarConsulta } from "@/actions/consultar";

const UUID_A = "10000000-0000-4000-8000-000000000001";
const UUID_B = "20000000-0000-4000-8000-000000000002";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("actions/consultar", () => {
  it("filtra não-UUIDs e devolve consulta_vazia sem chamar a RPC", async () => {
    const resultado = await criarConsulta(["lixo", "", "123"]);

    expect(resultado).toEqual({
      ok: false,
      codigo: "consulta_vazia",
      chave: "consulta.erro.vazia",
      nome: null,
      servicoId: null,
    });
    expect(mockCriarCliente).not.toHaveBeenCalled();
    expect(mockRevalidate).not.toHaveBeenCalled();
  });

  it("normaliza caixa, deduplica UUIDs, chama consulta_criar e revalida /consultar quando ok", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: {
        ok: true,
        codigo: "consulta_criada",
        chave_i18n: "consulta.recebida.selo",
        consulta_id: UUID_B,
        criado_em: "2026-12-14T00:00:00Z",
        servicos: [
          {
            servico_id: UUID_A,
            nome_chave: "sinopse",
            grupo_chave: "servicos",
            ordem: 1,
          },
        ],
      },
      error: null,
    });
    mockCriarCliente.mockResolvedValue({ rpc });

    const resultado = await criarConsulta([UUID_A.toUpperCase(), UUID_A, "invalido"]);

    expect(rpc).toHaveBeenCalledWith("consulta_criar", { p_servicos: [UUID_A] });
    expect(resultado.ok).toBe(true);
    expect(mockRevalidate).toHaveBeenCalledWith("/consultar");
  });

  it("devolve consulta.erro.sistema sem revalidar quando a RPC falha ou lança exceção", async () => {
    mockCriarCliente.mockResolvedValue({
      rpc: vi.fn().mockResolvedValue({ data: null, error: { message: "boom" } }),
    });

    const erroRpc = await criarConsulta([UUID_A]);
    expect(erroRpc).toEqual({
      ok: false,
      codigo: "sistema",
      chave: "consulta.erro.sistema",
      nome: null,
      servicoId: null,
    });
    expect(mockRevalidate).not.toHaveBeenCalled();

    mockCriarCliente.mockRejectedValue(new Error("network down"));
    const erroRede = await criarConsulta([UUID_A]);
    expect(erroRede).toEqual({
      ok: false,
      codigo: "sistema",
      chave: "consulta.erro.sistema",
      nome: null,
      servicoId: null,
    });
    expect(mockRevalidate).not.toHaveBeenCalled();
  });
});
