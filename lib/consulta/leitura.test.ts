import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockCriarCliente } = vi.hoisted(() => ({
  mockCriarCliente: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ criarClienteServidor: mockCriarCliente }));

import { lerRecebida, lerUltimaConsulta } from "@/lib/consulta/leitura";

const UUID_CONSULTA = "10000000-0000-4000-8000-000000000001";
const UUID_SERVICO = "20000000-0000-4000-8000-000000000002";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("lib/consulta/leitura", () => {
  describe("lerUltimaConsulta", () => {
    it("devolve null sem chamar o cliente quando não há sessão", async () => {
      const resultado = await lerUltimaConsulta(false);
      expect(resultado).toBeNull();
      expect(mockCriarCliente).not.toHaveBeenCalled();
    });

    it("devolve a consulta aberta mais recente quando existe", async () => {
      const limit = vi.fn().mockResolvedValue({
        data: [{ id: UUID_CONSULTA, criado_em: "2026-12-14T00:00:00Z" }],
        error: null,
      });
      const order = vi.fn(() => ({ limit }));
      const eq = vi.fn(() => ({ order }));
      const select = vi.fn(() => ({ eq }));
      mockCriarCliente.mockResolvedValue({ from: vi.fn(() => ({ select })) });

      const resultado = await lerUltimaConsulta(true);
      expect(resultado).toEqual({
        consulta_id: UUID_CONSULTA,
        criado_em: "2026-12-14T00:00:00Z",
      });
    });

    it("devolve null em erro do Supabase ou exceção lançada", async () => {
      const limit = vi.fn().mockResolvedValue({ data: null, error: { message: "falha" } });
      mockCriarCliente.mockResolvedValue({
        from: vi.fn(() => ({ select: () => ({ eq: () => ({ order: () => ({ limit }) }) }) })),
      });
      expect(await lerUltimaConsulta(true)).toBeNull();

      mockCriarCliente.mockRejectedValue(new Error("offline"));
      expect(await lerUltimaConsulta(true)).toBeNull();
    });
  });

  describe("lerRecebida", () => {
    it("devolve null sem consultar a base quando o UUID é inválido ou não há sessão", async () => {
      expect(await lerRecebida("nao-e-uuid")).toBeNull();
      expect(mockCriarCliente).not.toHaveBeenCalled();

      mockCriarCliente.mockResolvedValue({
        auth: { getClaims: vi.fn().mockResolvedValue({ data: { claims: null } }) },
      });
      expect(await lerRecebida(UUID_CONSULTA)).toBeNull();
    });

    it("devolve null quando a consulta não existe ou pertence a outro cliente", async () => {
      const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
      mockCriarCliente.mockResolvedValue({
        auth: { getClaims: vi.fn().mockResolvedValue({ data: { claims: { sub: "user-1" } } }) },
        from: vi.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle }) }) })),
      });

      expect(await lerRecebida(UUID_CONSULTA)).toBeNull();
    });

    it("devolve a consulta com os itens ordenados e lança em erro do banco", async () => {
      const maybeSingle = vi.fn().mockResolvedValue({
        data: { id: UUID_CONSULTA, criado_em: "2026-12-14T00:00:00Z" },
        error: null,
      });
      const order = vi.fn().mockResolvedValue({
        data: [{ servico_id: UUID_SERVICO, nome_chave: "sinopse", ordem: 1 }],
        error: null,
      });

      mockCriarCliente.mockResolvedValue({
        auth: { getClaims: vi.fn().mockResolvedValue({ data: { claims: { sub: "user-1" } } }) },
        from: vi.fn((tabela: string) =>
          tabela === "consultas"
            ? { select: () => ({ eq: () => ({ maybeSingle }) }) }
            : { select: () => ({ eq: () => ({ order }) }) },
        ),
      });

      const recibo = await lerRecebida(UUID_CONSULTA);
      expect(recibo).toEqual({
        consulta_id: UUID_CONSULTA,
        criado_em: "2026-12-14T00:00:00Z",
        servicos: [
          {
            servico_id: UUID_SERVICO,
            nome_chave: "sinopse",
            nome: "",
            grupo_chave: null,
            ordem: 1,
          },
        ],
      });

      const maybeSingleErro = vi.fn().mockResolvedValue({ data: null, error: { message: "db down" } });
      mockCriarCliente.mockResolvedValue({
        auth: { getClaims: vi.fn().mockResolvedValue({ data: { claims: { sub: "user-1" } } }) },
        from: vi.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle: maybeSingleErro }) }) })),
      });
      await expect(lerRecebida(UUID_CONSULTA)).rejects.toThrow("Ler public.consultas falhou: db down");
    });
  });
});
