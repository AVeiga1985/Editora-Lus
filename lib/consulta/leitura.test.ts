import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockCriarCliente } = vi.hoisted(() => ({
  mockCriarCliente: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ criarClienteServidor: mockCriarCliente }));

import { lerRecebida, lerUltimaConsulta } from "@/lib/consulta/leitura";

const UUID_CONSULTA = "10000000-0000-4000-8000-000000000001";
const UUID_SERVICO = "20000000-0000-4000-8000-000000000002";
const USER_ID = "30000000-0000-4000-8000-000000000003";

beforeEach(() => {
  vi.clearAllMocks();
});

/**
 * R17: os mocks de uma cadeia do PostgREST não devolvem dados qualquer que seja
 * a pergunta — guardam cada `.eq()`/`.order()`/`.limit()` chamado, e os testes
 * abaixo asserem que os filtros certos viajaram. Um `.eq("cliente_id", …)`
 * apagado, ou uma ordem perdida, falham neste ficheiro.
 */
type Chamada = { tabela: string; metodo: string; coluna?: string; valor?: unknown };

function cadeia(
  tabela: string,
  resultado: { data: unknown; error: unknown },
  chamadas: Chamada[],
) {
  const fim = () => Promise.resolve(resultado);
  const nos: Record<string, unknown> = {};
  nos.select = vi.fn(() => nos);
  // `eq`/`order` continuam a cadeia; `limit`/`maybeSingle` a terminam.
  nos.eq = vi.fn((coluna?: string, valor?: unknown) => {
    chamadas.push({ tabela, metodo: "eq", coluna, valor });
    return nos;
  });
  nos.order = vi.fn((coluna?: string) => {
    chamadas.push({ tabela, metodo: "order", coluna });
    // O PostgREST é aguardável em qualquer ponto da cadeia: `await …order(…)`
    // devolve a resposta no `then`, sem terminar a cadeia.
    return Object.assign(nos, {
      then: (resolver: (valor: unknown) => unknown) => fim().then(resolver),
    });
  });
  // O PostgREST termina em `limit`/`maybeSingle`.
  nos.limit = vi.fn((valor?: unknown) => {
    chamadas.push({ tabela, metodo: "limit", valor });
    return fim();
  });
  nos.maybeSingle = vi.fn(() => {
    chamadas.push({ tabela, metodo: "maybeSingle" });
    return fim();
  });
  return nos;
}

function clienteCom(tabelas: Record<string, { data: unknown; error: unknown }>, chamadas: Chamada[]) {
  mockCriarCliente.mockResolvedValue({
    from: vi.fn((tabela: string) => ({
      select: vi.fn((colunas: string) => {
        chamadas.push({ tabela, metodo: "select", valor: colunas });
        return cadeia(tabela, tabelas[tabela] ?? { data: null, error: null }, chamadas);
      }),
    })),
  });
}

describe("lib/consulta/leitura", () => {
  describe("lerUltimaConsulta", () => {
    it("devolve null sem chamar o cliente quando não há sessão", async () => {
      const resultado = await lerUltimaConsulta(null);
      expect(resultado).toBeNull();
      expect(mockCriarCliente).not.toHaveBeenCalled();
    });

    it("devolve a consulta aberta mais recente e filtra pelo dono e pelo estado", async () => {
      const chamadas: Chamada[] = [];
      clienteCom(
        { consultas: { data: [{ id: UUID_CONSULTA, criado_em: "2026-12-14T00:00:00Z" }], error: null } },
        chamadas,
      );

      const resultado = await lerUltimaConsulta(USER_ID);
      expect(resultado).toEqual({
        consulta_id: UUID_CONSULTA,
        criado_em: "2026-12-14T00:00:00Z",
      });

      // R1: a RLS deixa um admin ler, logo o dono tem de ser decidido aqui.
      expect(chamadas).toContainEqual({
        tabela: "consultas",
        metodo: "eq",
        coluna: "cliente_id",
        valor: USER_ID,
      });
      // Só as abertas, e a mais recente primeiro.
      expect(chamadas).toContainEqual({
        tabela: "consultas",
        metodo: "eq",
        coluna: "estado",
        valor: "aberta",
      });
      expect(chamadas).toContainEqual({
        tabela: "consultas",
        metodo: "order",
        coluna: "criado_em",
      });
      expect(chamadas).toContainEqual({ tabela: "consultas", metodo: "limit", valor: 1 });
    });

    it("devolve null em erro do Supabase ou exceção lançada", async () => {
      const chamadas: Chamada[] = [];
      clienteCom({ consultas: { data: null, error: { message: "falha" } } }, chamadas);
      expect(await lerUltimaConsulta(USER_ID)).toBeNull();

      mockCriarCliente.mockRejectedValue(new Error("offline"));
      expect(await lerUltimaConsulta(USER_ID)).toBeNull();
    });
  });

  describe("lerRecebida", () => {
    it("responde `nao_existe` sem consultar a base quando o UUID é inválido ou não há sessão", async () => {
      expect(await lerRecebida("nao-e-uuid", USER_ID)).toEqual({ estado: "nao_existe" });
      // R5: um recarregamento sem sessão (cookie perdido) não é um 404 do
      // servidor, e não fala com a base.
      expect(await lerRecebida(UUID_CONSULTA, null)).toEqual({ estado: "nao_existe" });
      expect(mockCriarCliente).not.toHaveBeenCalled();
    });

    it("responde `nao_existe` quando a consulta não é do cliente", async () => {
      const chamadas: Chamada[] = [];
      clienteCom({ consultas: { data: null, error: null } }, chamadas);

      expect(await lerRecebida(UUID_CONSULTA, USER_ID)).toEqual({ estado: "nao_existe" });
      // O id e o dono vão na mesma pergunta: um admin passa a RLS, e a
      // consulta de outro cliente continua a não existir para ele (INV-1).
      expect(chamadas).toContainEqual({
        tabela: "consultas",
        metodo: "eq",
        coluna: "id",
        valor: UUID_CONSULTA,
      });
      expect(chamadas).toContainEqual({
        tabela: "consultas",
        metodo: "eq",
        coluna: "cliente_id",
        valor: USER_ID,
      });
    });

    it("devolve a consulta com os itens na ordem pedida", async () => {
      const chamadas: Chamada[] = [];
      clienteCom(
        {
          consultas: {
            data: { id: UUID_CONSULTA, criado_em: "2026-12-14T00:00:00Z" },
            error: null,
          },
          consulta_itens: {
            data: [{ servico_id: UUID_SERVICO, nome_chave: "sinopse", ordem: 1 }],
            error: null,
          },
        },
        chamadas,
      );

      const lida = await lerRecebida(UUID_CONSULTA, USER_ID);
      expect(lida).toEqual({
        estado: "lida",
        recibo: {
          consulta_id: UUID_CONSULTA,
          criado_em: "2026-12-14T00:00:00Z",
          servicos: [
            {
              servico_id: UUID_SERVICO,
              nome_chave: "sinopse",
              nome_i18n: {},
              nome: "",
              grupo_chave: null,
              ordem: 1,
            },
          ],
        },
      });

      expect(chamadas).toContainEqual({
        tabela: "consulta_itens",
        metodo: "eq",
        coluna: "consulta_id",
        valor: UUID_CONSULTA,
      });
      expect(chamadas).toContainEqual({
        tabela: "consulta_itens",
        metodo: "order",
        coluna: "ordem",
      });
    });

    it("responde `falhou` — nunca `nao_existe` — em erro do banco (R6)", async () => {
      const chamadas: Chamada[] = [];
      clienteCom({ consultas: { data: null, error: { message: "db down" } } }, chamadas);

      const lida = await lerRecebida(UUID_CONSULTA, USER_ID);
      expect(lida.estado).toBe("falhou");
      expect(lida).toMatchObject({ mensagem: "Ler public.consultas falhou: db down" });
    });

    it("responde `falhou` quando o cliente nem se consegue criar", async () => {
      mockCriarCliente.mockRejectedValue(new Error("offline"));
      const lida = await lerRecebida(UUID_CONSULTA, USER_ID);
      expect(lida).toEqual({ estado: "falhou", mensagem: "offline" });
    });
  });
});
