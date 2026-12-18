// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `/consultar` — a página inteira, com a base simulada (R15).
 *
 * Os testes do componente provam o ecrã com as props já decididas; este ficheiro
 * prova **quem decide**: o dono do recibo (`?consulta=<id>`), o 404 de uma
 * consulta de outro cliente, e o erro — e não um 404 — quando a base não
 * responde. Foi o caminho que, até esta revisão, só tinha a sonda manual do
 * plano.
 *
 * O corpo da página é um componente assíncrono dentro de um `<Suspense>` (o
 * `cacheComponents` exige a fronteira). O teste monta o corpo diretamente — é
 * ele que decide — e é o `render` de React 19 que o aguarda.
 */

const A = "11111111-1111-4111-8111-111111111111";
const CONSULTA = "99999999-9999-4999-8999-999999999999";
const USER_ID = "44444444-4444-4444-8444-444444444444";

const estado = vi.hoisted(() => ({
  /** A linha que `public.consultas` devolve (ou `null`), e o erro dela. */
  consulta: null as unknown,
  erroDaConsulta: null as unknown,
  itens: [] as unknown[],
  /** Sessão do pedido: `null` é visitante. */
  sessao: null as unknown,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ io: async () => undefined }));

const naoEncontrado = vi.hoisted(() =>
  vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
);
vi.mock("next/navigation", () => ({
  notFound: naoEncontrado,
  redirect: vi.fn(),
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/consultar",
}));

// A decisão de sessão e o cromo vêm de `lib/`, não da base: simulados aqui.
vi.mock("@/lib/auth/sessao", () => ({ sessaoAtual: async () => estado.sessao }));
vi.mock("@/lib/i18n", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/i18n")>();
  return { ...real, chavesDoCromo: async () => real.chavesDoCromoEm("pt") };
});
vi.mock("@/lib/pedido/leitura", () => ({
  lerCatalogo: async () => [
    {
      id: A,
      secao: "consulta",
      nome_chave: "sinopse",
      grupo_chave: null,
      descricao_chave: null,
      valor_centavos: null,
      prazo_horas: null,
      ordem: 10,
    },
  ],
}));

// `lib/consulta/leitura` é o código sob prova: corre a sério, sobre um cliente
// Supabase falso que responde como o PostgREST.
vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({
    from: (tabela: string) => {
      const fim = () => {
        if (tabela === "consultas") {
          return Promise.resolve({ data: estado.consulta, error: estado.erroDaConsulta });
        }
        return Promise.resolve({ data: estado.itens, error: null });
      };
      const nos: Record<string, unknown> = {};
      nos.select = () => nos;
      nos.eq = () => nos;
      nos.order = () => Object.assign(nos, { then: (r: (v: unknown) => unknown) => fim().then(r) });
      nos.limit = fim;
      nos.maybeSingle = fim;
      return nos;
    },
  }),
}));

// O componente é o real; o loader só troca a Server Action por um espião.
vi.mock("@/components/pedido/acoes", () => ({
  useAcoesDaConsulta: () => ({ enviar: vi.fn() }),
}));

const { ConsultaDoCliente } = await import("@/app/(chrome)/consultar/page");

async function abrir(parametros: Record<string, string | string[]>) {
  const corpo = await ConsultaDoCliente({ searchParams: Promise.resolve(parametros) });
  return render(corpo);
}

/** As props do corpo de cliente, sem o renderizar. */
async function corpoDoLoader(parametros: Record<string, string | string[]>) {
  const corpo = (await ConsultaDoCliente({ searchParams: Promise.resolve(parametros) })) as {
    props: unknown;
  };
  return corpo.props;
}

beforeEach(() => {
  estado.consulta = null;
  estado.erroDaConsulta = null;
  estado.itens = [];
  estado.sessao = { userId: USER_ID, email: "quem@teste.local" };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("/consultar — o recibo decide pelo dono (R5, R6, R15)", () => {
  it("mostra o recibo da consulta do próprio cliente", async () => {
    estado.consulta = { id: CONSULTA, criado_em: "2026-12-18T14:30:00.000Z" };
    estado.itens = [{ servico_id: A, nome_chave: "sinopse", ordem: 1 }];

    await abrir({ consulta: CONSULTA });

    expect(naoEncontrado).not.toHaveBeenCalled();
    expect(document.querySelector("[data-consulta-recebida]")).toBeTruthy();
    expect(document.querySelector("[data-recibo-servicos]")?.textContent).toContain("Sinopse");
  });

  it("responde 404 à consulta de outro cliente", async () => {
    // A base não devolve a linha: o filtro por dono correu antes da RLS.
    estado.consulta = null;

    await expect(abrir({ consulta: CONSULTA })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(naoEncontrado).toHaveBeenCalled();
  });

  it("responde 404 a um id que não é UUID, sem tocar na base", async () => {
    await expect(abrir({ consulta: "nao-e-uuid" })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("responde 404 sem sessão: o recibo é de quem o criou", async () => {
    estado.sessao = null;
    estado.consulta = { id: CONSULTA, criado_em: "2026-12-18T14:30:00.000Z" };

    await expect(abrir({ consulta: CONSULTA })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("uma falha da base é erro, não «a consulta não existe» (R6)", async () => {
    estado.erroDaConsulta = { message: "db down" };

    await expect(abrir({ consulta: CONSULTA })).rejects.toThrow(
      "Ler public.consultas falhou: db down",
    );
    expect(naoEncontrado).not.toHaveBeenCalled();
  });

  it("com `?servicos=` e `?consulta=` juntos, o recibo vence, sem 404 (R9)", async () => {
    estado.consulta = { id: CONSULTA, criado_em: "2026-12-18T14:30:00.000Z" };
    estado.itens = [{ servico_id: A, nome_chave: "sinopse", ordem: 1 }];

    await abrir({ servicos: A, consulta: CONSULTA });

    expect(naoEncontrado).not.toHaveBeenCalled();
    // O recibo chega ao loader — e vence: a escolha que a URL também trazia
    // não é o que a página pinta.
    const props = (await corpoDoLoader({ servicos: A, consulta: CONSULTA })) as {
      recibo: { consulta_id: string } | null;
    };
    expect(props.recibo?.consulta_id).toBe(CONSULTA);
  });
});

describe("/consultar — a nota dos serviços que saíram da escolha (R7, R8)", () => {
  it("conta um id do catálogo que já não se consulta", async () => {
    // Um UUID válido que não está entre os consultáveis.
    await abrir({ servicos: "55555555-5555-4555-8555-555555555555" });

    expect(document.querySelector("[data-indisponiveis]")?.textContent).toContain(
      "deixou de estar disponível",
    );
  });

  it("não conta nada quando a escolha é toda consultável", async () => {
    await abrir({ servicos: A });

    expect(document.querySelector("[data-indisponiveis]")).toBeNull();
    expect((document.querySelector("input[type=checkbox]") as HTMLInputElement).checked).toBe(true);
  });

  it("conta os ids que não são UUID, em vez de os esquecer (R8)", async () => {
    await abrir({ servicos: `${A},lixo` });

    expect(document.querySelector("[data-indisponiveis]")?.textContent).toContain(
      "deixou de estar disponível",
    );
  });
});
