// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ConsultaRecebida, RespostaDaConsulta } from "@/lib/dominio/consulta";
import { CHAVES_DA_CONSULTA, chavesDaTela, descricaoDoServico, textos } from "@/lib/i18n";

/**
 * A consulta, provada no browser simulado (E01-REQ-36..40).
 *
 * O que este teste cobra é a regra que separa a consulta do pedido: nenhum
 * ecrã dela mostra um número — nem a barra, que conta, nem o recibo, que diz
 * "a combinar" (REQ-38). E cobra a escolha na URL: marcar não grava nada, o
 * recibo é um endereço, e sem sessão a escolha vai para `/entrar` (REQ-39).
 */

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const C = "33333333-3333-4333-8333-333333333333";
const NOME_A = "sinopse";
const NOME_B = "audio_trailer";
const NOME_C = "pacote_completo";

const TEXTO = textos("pt") as Record<string, string>;
const ROTULO_A = TEXTO["servico.sinopse"];
const ROTULO_B = TEXTO["servico.audio_trailer"];
const ROTULO_C = TEXTO["servico.pacote_completo"];

const TEXTOS_ESPERADOS = {
  pt: {
    recibo: "A editora vai falar com você.",
    sistema: "Não foi possível registar a consulta. Sua escolha continua aqui; tente outra vez.",
    vazia: "Escolha ao menos um serviço para pedir o orçamento.",
    invalido: "Um dos serviços não está disponível para consulta e não entrou. Escolha outros e tente outra vez.",
    rede: "Não conseguimos falar com o servidor. Tente outra vez.",
  },
  en: {
    recibo: "The publisher will talk to you.",
    sistema: "We couldn't record the request. Your choice is still here; try again.",
    vazia: "Choose at least one service to ask for the quote.",
    invalido: "One of the services isn't available for a quote and wasn't included. Choose others and try again.",
    rede: "We couldn't reach the server. Try again.",
  },
  es: {
    recibo: "La editorial va a hablar contigo.",
    sistema: "No fue posible registrar la consulta. Tu elección sigue aquí; inténtalo otra vez.",
    vazia: "Elige al menos un servicio para pedir el presupuesto.",
    invalido: "Uno de los servicios no está disponible para consulta y no entró. Elige otros e inténtalo otra vez.",
    rede: "No pudimos hablar con el servidor. Inténtalo otra vez.",
  },
};

const GRUPOS = [
  {
    grupo_chave: "servicos" as const,
    servicos: [
      {
        id: A,
        nome_chave: NOME_A,
        nome: ROTULO_A,
        descricao: descricaoDoServico("pt", NOME_A),
        grupo_chave: null,
        ordem: 10,
      },
      {
        id: B,
        nome_chave: NOME_B,
        nome: ROTULO_B,
        descricao: descricaoDoServico("pt", NOME_B),
        grupo_chave: null,
        ordem: 20,
      },
    ],
  },
  {
    grupo_chave: "pacotes" as const,
    servicos: [
      {
        id: C,
        nome_chave: NOME_C,
        nome: ROTULO_C,
        descricao: descricaoDoServico("pt", NOME_C),
        grupo_chave: "pacotes",
        ordem: 30,
      },
    ],
  },
];

const metadados = vi.hoisted(() => ({ escritas: [] as string[] }));
const substituirUrl = window.history.replaceState.bind(window.history);

// `history.replaceState` dentro do jsdom: a escolha vive na URL (REQ-39).
beforeEach(() => {
  metadados.escritas = [];
  routerMock.push.mockClear();
  vi.spyOn(window.history, "replaceState").mockImplementation((_estado, _titulo, url) => {
    metadados.escritas.push(String(url));
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const { default: Consulta } = await import("@/components/consulta/consulta");

// O router do Next, capturado: sem sessão, o envio leva a `/entrar` por ele.
const routerMock = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => routerMock }));

const recebida = (nomes: string[] = [NOME_A, NOME_C]): ConsultaRecebida => ({
  consulta_id: "99999999-9999-4999-8999-999999999999",
  criado_em: "2026-12-18T14:30:00.000Z",
  servicos: nomes.map((nome, indice) => ({
    servico_id: [A, B, C][[NOME_A, NOME_B, NOME_C].indexOf(nome)] ?? A,
    nome_chave: nome,
    nome: TEXTO[`servico.${nome}`],
    grupo_chave: nome.startsWith("pacote") ? "pacotes" : "servicos",
    ordem: (indice + 1) * 10,
  })),
});

/** A caixa de um serviço pelo rótulo que a tela mostra. */
function caixa(rotulo: string): HTMLInputElement {
  const campo = screen
    .getAllByRole("checkbox")
    .find((alvo) => (alvo as HTMLInputElement).closest("label")?.textContent?.includes(rotulo));
  if (!campo) throw new Error(`Sem caixa para ${rotulo}`);
  return campo as HTMLInputElement;
}

const botao = () =>
  document.querySelector(".m-consulta__botao") as HTMLButtonElement | null;

function montar(
  overrides: {
    enviar?: (ids: readonly string[]) => Promise<RespostaDaConsulta>;
    escolhidos?: string[];
    indisponiveis?: number;
    comSessao?: boolean;
    aberta?: { consulta_id: string; criado_em: string } | null;
    recibo?: ConsultaRecebida | null;
    locale?: keyof typeof TEXTOS_ESPERADOS;
  } = {},
) {
  const enviar =
    overrides.enviar ??
    (async (): Promise<RespostaDaConsulta> => ({
      ok: true,
      codigo: "consulta_criada",
      chave: "consulta.recebida.selo",
      consulta: recebida(),
    }));

  const locale = overrides.locale ?? "pt";
  render(
    <Consulta
      grupos={GRUPOS}
      escolhidos={overrides.escolhidos ?? []}
      indisponiveis={overrides.indisponiveis ?? 0}
      outros={{}}
      comSessao={overrides.comSessao ?? true}
      aberta={overrides.aberta ?? null}
      recibo={overrides.recibo ?? null}
      locale={locale}
      textos={chavesDaTela(locale, CHAVES_DA_CONSULTA)}
      enviar={enviar}
    />,
  );
  return { enviar };
}

describe("Consulta", () => {
  it("mostra os dois grupos e nenhum preço nas linhas (REQ-36, REQ-38)", () => {
    montar();
    expect(screen.getByText(TEXTO["consulta.titulo"])).toBeTruthy();
    expect(document.querySelector('[data-grupo="servicos"]')?.textContent).toContain(ROTULO_A);
    expect(document.querySelector('[data-grupo="pacotes"]')?.textContent).toContain(ROTULO_C);
    // Nem R$, nem centavos, nem um bloco de pagamento — em sítio nenhum do ecrã.
    // ("Pix" só aparece na frase que diz que a consulta não é um pagamento.)
    expect(document.body.textContent).not.toMatch(/R\$/);
    expect(document.body.textContent).not.toMatch(/\d+,\d{2}/);
    expect(document.querySelectorAll("[data-pix-codigo], [data-pix-valor], [data-pix-chave]")).toHaveLength(0);
  });

  it("a barra conta os serviços escolhidos e nunca soma (REQ-37)", () => {
    montar();
    const contagem = () => document.querySelector("[data-contagem]")?.textContent ?? "";
    expect(contagem()).toContain(TEXTO["consulta.contagem.nenhum"]);
    // Sem escolha não há consulta: o botão está desabilitado e diz porquê.
    expect(botao()?.disabled).toBe(true);
    expect(botao()?.getAttribute("aria-describedby")).toBe("consulta-motivo");

    fireEvent.click(caixa(ROTULO_A));
    expect(contagem()).toContain(TEXTO["consulta.contagem.um"]);
    fireEvent.click(caixa(ROTULO_C));
    expect(contagem()).toContain("2 serviços escolhidos");
    expect(botao()?.disabled).toBe(false);
    expect(botao()?.getAttribute("aria-describedby")).toBeNull();
    // O rótulo leva a contagem consigo, como no mockup.
    expect(botao()?.textContent).toBe("Fazer consulta · 2");
  });

  it("escreve a escolha na URL sem gravar nada (REQ-39)", () => {
    montar();
    fireEvent.click(caixa(ROTULO_A));
    expect(metadados.escritas.at(-1) ?? "").toBe(`${window.location.pathname}?servicos=${A}`);
    fireEvent.click(caixa(ROTULO_B));
    expect(metadados.escritas.at(-1) ?? "").toBe(`${window.location.pathname}?servicos=${A},${B}`);
    // Desmarcar devolve a URL limpa: a omissão não se escreve.
    fireEvent.click(caixa(ROTULO_A));
    fireEvent.click(caixa(ROTULO_B));
    expect(metadados.escritas.at(-1) ?? "").toBe(window.location.pathname);
  });

  it("a escolha que a URL trazia já vem marcada (REQ-39)", () => {
    montar({ escolhidos: [B] });
    expect(caixa(ROTULO_B).checked).toBe(true);
    expect(caixa(ROTULO_A).checked).toBe(false);
    expect(document.querySelector("[data-contagem]")?.textContent).toContain(TEXTO["consulta.contagem.um"]);
  });

  it("a nota de consulta aberta é informativa e não mexe na escolha (com_aberta)", () => {
    montar({ escolhidos: [A], aberta: { consulta_id: "88888888-8888-4888-8888-888888888888", criado_em: "2026-12-18T10:00:00.000Z" } });
    const nota = document.querySelector("[data-consulta-aberta]")?.textContent ?? "";
    expect(nota).toContain("está com a equipe");
    // A escolha continua marcada e o botão continua ativo — e nenhuma caixa
    // fica desligada: a nota não bloqueia a seleção (R-verificação).
    expect(caixa(ROTULO_A).checked).toBe(true);
    expect(caixa(ROTULO_A).disabled).toBe(false);
    expect(caixa(ROTULO_C).disabled).toBe(false);
    expect(botao()?.disabled).toBe(false);
  });

  it("envia e mostra o recibo, sem preço, total, Pix nem número de pedido (REQ-38, REQ-40)", async () => {
    const enviar = vi.fn(async (): Promise<RespostaDaConsulta> => ({
      ok: true,
      codigo: "consulta_criada",
      chave: "consulta.recebida.selo",
      // Como a action real devolve: chaves cruas, sem texto — o nome pintado
      // é da tela (AD-13), não da base nem da RPC.
      consulta: {
        ...recebida(),
        servicos: recebida().servicos.map((servico) => ({ ...servico, nome: servico.nome_chave })),
      },
    }));
    montar({ escolhidos: [A, C], enviar });
    fireEvent.click(botao() as HTMLButtonElement);

    await waitFor(() => expect(document.querySelector("[data-consulta-recebida]")).toBeTruthy());
    expect(enviar).toHaveBeenCalledWith([A, C]);
    const ecra = document.body.textContent ?? "";
    expect(ecra).toContain(TEXTO["consulta.recebida.selo"]);
    expect(ecra).toContain(TEXTO["consulta.recibo.a_combinar"]);
    expect(ecra).toContain(TEXTO["consulta.recibo.sem_pix"]);
    // Os serviços do recibo, na língua da visita.
    expect(document.querySelector("[data-recibo-servicos]")?.textContent).toContain(ROTULO_A);
    expect(document.querySelector("[data-recibo-servicos]")?.textContent).toContain(ROTULO_C);
    // A data da editora, e nenhum número de dinheiro ou de pedido.
    expect(ecra).toMatch(/\d{2}\/\d{2} · \d{2}:\d{2}/);
    expect(ecra).not.toMatch(/R\$/);
    expect(ecra).not.toMatch(/\d+,\d{2}/);
    expect(ecra.toLowerCase()).not.toContain("pedido #");
    // O recibo é um endereço: recarregar não cria outra consulta.
    expect(metadados.escritas.at(-1) ?? "").toContain("consulta=99999999-9999-4999-8999-999999999999");
  });

  it("desabilita o botão enquanto espera a resposta, sem aceitar dois envios", async () => {
    let libertar: (resposta: RespostaDaConsulta) => void = () => undefined;
    const enviar = vi.fn(
      () =>
        new Promise<RespostaDaConsulta>((resolve) => {
          libertar = resolve;
        }),
    );
    montar({ escolhidos: [A], enviar });

    fireEvent.click(botao() as HTMLButtonElement);
    await waitFor(() => expect(botao()?.textContent).toBe(TEXTO["consulta.enviando"]));
    expect(botao()?.disabled).toBe(true);
    fireEvent.click(botao() as HTMLButtonElement);
    expect(enviar).toHaveBeenCalledTimes(1);

    libertar({ ok: true, codigo: "consulta_criada", chave: "consulta.recebida.selo", consulta: recebida([NOME_A]) });
    await waitFor(() => expect(document.querySelector("[data-consulta-recebida]")).toBeTruthy());
  });

  it("quando a RPC recusa, mostra a chave e mantém a escolha (REQ-40)", async () => {
    montar({
      escolhidos: [A],
      enviar: async () => ({
        ok: false,
        codigo: "servico_invalido",
        chave: "consulta.erro.invalido",
        nome: NOME_B,
        servicoId: B,
      }),
    });
    fireEvent.click(botao() as HTMLButtonElement);

    await waitFor(() => expect(document.querySelector("[data-erro]")).toBeTruthy());
    const alerta = document.querySelector("[data-erro]") as HTMLElement;
    // A frase do servidor, com o serviço que ele recusou pelo nome.
    expect(alerta.textContent).toContain(TEXTO["consulta.erro.invalido"]);
    expect(alerta.textContent).toContain(ROTULO_B);
    expect(caixa(ROTULO_A).checked).toBe(true);
    expect(document.querySelector("[data-consulta-recebida]")).toBeNull();
  });

  it("a nota de serviço indisponível diz quantos saíram da escolha (REQ-37)", () => {
    // Nenhum id perdido: nenhuma nota — a tela não chora sem razão.
    montar({ escolhidos: [A] });
    expect(document.querySelector("[data-indisponiveis]")).toBeNull();

    cleanup();
    montar({ escolhidos: [A], indisponiveis: 1 });
    expect(document.querySelector("[data-indisponiveis]")?.textContent).toContain(
      "deixou de estar disponível",
    );

    cleanup();
    montar({ escolhidos: [], indisponiveis: 2 });
    expect(document.querySelector("[data-indisponiveis]")?.textContent).toContain("2");
    expect(document.querySelector("[data-indisponiveis]")?.textContent).toContain(
      "deixaram de estar disponíveis",
    );
  });

  it("no envio direto, põe o foco no título do recibo e mantém o anúncio (E07-REQ-12)", async () => {
    montar({ escolhidos: [A] });
    (botao() as HTMLButtonElement).focus();
    expect(document.activeElement).toBe(botao());

    fireEvent.click(botao() as HTMLButtonElement);
    await waitFor(() => expect(document.querySelector("[data-consulta-recebida]")).toBeTruthy());
    expect(document.querySelector("[data-anuncio]")?.textContent).toBe(
      TEXTO["consulta.recebida.selo"],
    );
    await waitFor(() => expect(document.activeElement).toBe(document.querySelector("#consulta-recebida-titulo")));
  });

  it("aberto por `?consulta=`, o foco começa no título do recibo (E07-REQ-12)", () => {
    montar({ recibo: recebida() });
    expect(document.activeElement).toBe(document.querySelector("#consulta-recebida-titulo"));
  });

  it("«Pedir outra consulta» limpa a URL e devolve o foco ao título da lista (REQ-40)", async () => {
    montar({ recibo: recebida() });
    fireEvent.click(screen.getByRole("button", { name: TEXTO["consulta.recebida.outra"] }));

    await waitFor(() =>
      expect(document.activeElement).toBe(document.querySelector("#consulta-titulo")),
    );
    expect(document.querySelector("[data-consulta-recebida]")).toBeNull();
    expect(metadados.escritas.at(-1) ?? "").not.toContain("consulta=");
  });

  it("«Pedir outra consulta» volta à lista vazia (REQ-40)", () => {
    montar({ recibo: recebida() });
    expect(document.querySelector("[data-consulta-recebida]")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: TEXTO["consulta.recebida.outra"] }));
    expect(document.querySelector("[data-consulta-recebida]")).toBeNull();
    expect(screen.getAllByRole("checkbox").every((campo) => !(campo as HTMLInputElement).checked)).toBe(true);
    expect(metadados.escritas.at(-1) ?? "").not.toContain("consulta=");
  });

  it("duas marcações seguidas enviam as duas, sem perder nenhuma (R4)", async () => {
    const enviar = vi.fn(async (): Promise<RespostaDaConsulta> => ({
      ok: true,
      codigo: "consulta_criada",
      chave: "consulta.recebida.selo",
      consulta: recebida(),
    }));
    montar({ enviar });

    // `fireEvent.click` sem `await` entre os dois: os dois `onChange` caem no
    // mesmo lote do React, e a closure do render fica com a lista de antes.
    fireEvent.click(caixa(ROTULO_A));
    fireEvent.click(caixa(ROTULO_B));
    expect(caixa(ROTULO_A).checked && caixa(ROTULO_B).checked).toBe(true);

    fireEvent.click(botao() as HTMLButtonElement);
    await waitFor(() => expect(document.querySelector("[data-consulta-recebida]")).toBeTruthy());
    expect(enviar).toHaveBeenCalledWith([A, B]);
  });

  it("se a URL não se puder escrever, o recibo aparece na mesma (REQ-40, R10)", async () => {
    vi.spyOn(window.history, "replaceState").mockImplementation(() => {
      throw new DOMException("History limit", "SecurityError");
    });
    montar({ escolhidos: [A] });

    fireEvent.click(botao() as HTMLButtonElement);
    await waitFor(() => expect(document.querySelector("[data-consulta-recebida]")).toBeTruthy());
    // A consulta foi gravada: o ecrã diz «Consulta recebida», não «erro de rede».
    expect(document.querySelector("[data-erro]")).toBeNull();
    expect(document.body.textContent).toContain(TEXTO["consulta.recebida.selo"]);
  });
});

describe("Consulta — sem sessão", () => {
  it("com 0 serviços, mostra o link de entrada e nenhum botão de envio (E07-REQ-08)", () => {
    montar({ comSessao: false, escolhidos: [] });
    expect(document.querySelector("[data-sem-sessao]")?.textContent).toBe(TEXTO["consulta.sem_sessao"]);
    expect(document.querySelector('.m-consulta__barra button[type="submit"]')).toBeNull();
    const link = document.querySelector("[data-consulta-entrar]") as HTMLAnchorElement | null;
    expect(link).toBeTruthy();
    expect(link?.textContent).toBe(TEXTO["consulta.entrar"]);
    expect(link?.getAttribute("href")).toBe(
      `/entrar?destino=${encodeURIComponent("/consultar")}`,
    );
  });

  it("com 2 serviços marcados, o link leva a `/entrar` com os dois ids no destino (E07-REQ-08, E07-REQ-09)", () => {
    montar({ comSessao: false, escolhidos: [A, B] });
    expect(caixa(ROTULO_A).checked).toBe(true);
    expect(caixa(ROTULO_B).checked).toBe(true);
    expect(document.querySelector('.m-consulta__barra button[type="submit"]')).toBeNull();
    const link = document.querySelector("[data-consulta-entrar]") as HTMLAnchorElement | null;
    expect(link).toBeTruthy();
    expect(link?.textContent).toBe(TEXTO["consulta.entrar"]);
    expect(link?.getAttribute("href")).toBe(
      `/entrar?destino=${encodeURIComponent(`/consultar?servicos=${A},${B}`)}`,
    );
  });

  it("atualiza o `href` do link quando o visitante marca mais serviços (E07-REQ-09)", () => {
    montar({ comSessao: false, escolhidos: [A] });
    fireEvent.click(caixa(ROTULO_C));
    const link = document.querySelector("[data-consulta-entrar]") as HTMLAnchorElement | null;
    expect(link?.getAttribute("href")).toBe(
      `/entrar?destino=${encodeURIComponent(`/consultar?servicos=${A},${C}`)}`,
    );
  });

  it("limpa `servicos` do `href` quando o visitante desmarca o último serviço", () => {
    montar({ comSessao: false, escolhidos: [A] });
    fireEvent.click(caixa(ROTULO_A));
    const link = document.querySelector("[data-consulta-entrar]") as HTMLAnchorElement | null;
    expect(link?.getAttribute("href")).toBe(
      `/entrar?destino=${encodeURIComponent("/consultar")}`,
    );
  });
});

describe("Consulta — anúncio de retorno (E07-REQ-11)", () => {
  it("com 2 serviços na URL, anuncia os nomes repostos em [data-anuncio-retorno]", async () => {
    montar({ escolhidos: [A, B] });
    const regiao = document.querySelector("[data-anuncio-retorno]");
    expect(regiao).toBeTruthy();
    expect(regiao?.getAttribute("role")).toBe("status");
    expect(regiao?.getAttribute("aria-live")).toBe("polite");
    await waitFor(() => {
      expect(regiao?.textContent).toBe(`Escolha reposta: ${ROTULO_A}, ${ROTULO_B}.`);
    });
  });

  it("com 1 serviço na URL, anuncia o nome reposto em [data-anuncio-retorno]", async () => {
    montar({ escolhidos: [C] });
    const regiao = document.querySelector("[data-anuncio-retorno]");
    expect(regiao).toBeTruthy();
    await waitFor(() => {
      expect(regiao?.textContent).toBe(`Escolha reposta: ${ROTULO_C}.`);
    });
  });

  it("sem escolha na URL, [data-anuncio-retorno] existe mas fica vazio", () => {
    montar({ escolhidos: [] });
    const regiao = document.querySelector("[data-anuncio-retorno]");
    expect(regiao).toBeTruthy();
    expect(regiao?.textContent).toBe("");
  });

  it("limpa [data-anuncio-retorno] ao alterar uma caixa", async () => {
    montar({ escolhidos: [A] });
    const regiao = document.querySelector("[data-anuncio-retorno]");
    await waitFor(() => {
      expect(regiao?.textContent).toBe(`Escolha reposta: ${ROTULO_A}.`);
    });
    fireEvent.click(caixa(ROTULO_B));
    expect(regiao?.textContent).toBe("");
  });

  it("ignora ids ausentes em [data-anuncio-retorno]", () => {
    montar({ escolhidos: ["inexistente"] });
    expect(document.querySelector("[data-anuncio-retorno]")?.textContent).toBe("");
  });

  it("deduplica ids repetidos e ignora ids ausentes em [data-anuncio-retorno]", async () => {
    montar({ escolhidos: [A, A, "inexistente"] });
    const regiao = document.querySelector("[data-anuncio-retorno]");
    await waitFor(() => {
      expect(regiao?.textContent).toBe(`Escolha reposta: ${ROTULO_A}.`);
    });
  });

  it("«Pedir outra consulta» limpa [data-anuncio-retorno] após envio de escolha reposta", async () => {
    montar({ escolhidos: [A, B] });
    const regiaoInicial = document.querySelector("[data-anuncio-retorno]");
    await waitFor(() => {
      expect(regiaoInicial?.textContent).toBe(`Escolha reposta: ${ROTULO_A}, ${ROTULO_B}.`);
    });
    fireEvent.click(screen.getByRole("button", { name: TEXTO["consulta.pedir"] }));
    await waitFor(() => {
      expect(document.querySelector("[data-consulta-recebida]")).toBeTruthy();
    });
    fireEvent.click(screen.getByRole("button", { name: TEXTO["consulta.recebida.outra"] }));
    await waitFor(() => {
      expect(document.querySelector("[data-consulta-recebida]")).toBeNull();
    });
    const regiao = document.querySelector("[data-anuncio-retorno]");
    expect(regiao).toBeTruthy();
    expect(regiao?.textContent).toBe("");
  });
});

describe("Consulta — foco em erro e i18n (E07-REQ-13, E07-REQ-14, E07-REQ-15, INV-6, INV-7)", () => {
  it.each([
    { chave: "consulta.erro.sistema", codigo: "erro_sistema" },
    { chave: "consulta.erro.vazia", codigo: "lista_vazia" },
    { chave: "consulta.erro.invalido", codigo: "servico_invalido" },
  ] as const)("põe o foco em [data-erro] para %s e mantém a escolha", async ({ chave, codigo }) => {
    montar({
      escolhidos: [A],
      enviar: async () => ({
        ok: false,
        codigo,
        chave,
      }),
    });

    fireEvent.click(botao() as HTMLButtonElement);
    await waitFor(() => expect(document.querySelector("[data-erro]")).toBeTruthy());
    const alerta = document.querySelector("[data-erro]") as HTMLElement;
    expect(alerta.getAttribute("role")).toBe("alert");
    expect(alerta.textContent).toContain(TEXTO[chave]);
    await waitFor(() => expect(document.activeElement).toBe(alerta));
    expect(caixa(ROTULO_A).checked).toBe(true);
  });

  it("em falha de rede, foca o alerta e mantém a escolha e a URL de /consultar (E07-REQ-15)", async () => {
    const urlInicial = window.location.href;
    const estadoInicial = window.history.state;
    const rota = `/consultar?servicos=${A},${B}`;
    const navegar = vi.spyOn(window.history, "pushState");
    substituirUrl(null, "", rota);

    try {
      let tentativas = 0;
      montar({
        escolhidos: [A, B],
        enviar: async () => {
          tentativas += 1;
          if (tentativas === 1) {
            throw new TypeError("Failed to fetch");
          }
          return {
            ok: true,
            codigo: "consulta_criada",
            chave: "consulta.recebida.titulo",
            consulta: {
              consulta_id: "c-rede-ok",
              criado_em: "2026-12-27T12:00:00Z",
              servicos: [
                { servico_id: A, nome_chave: NOME_A, nome: ROTULO_A, grupo_chave: "servicos", ordem: 1 },
                { servico_id: B, nome_chave: NOME_B, nome: ROTULO_B, grupo_chave: "servicos", ordem: 2 },
              ],
            },
          };
        },
      });

      fireEvent.click(botao() as HTMLButtonElement);
      const alerta = await screen.findByRole("alert");
      expect(alerta.textContent).toContain(TEXTOS_ESPERADOS.pt.rede);
      await waitFor(() => expect(document.activeElement).toBe(alerta));
      expect((botao() as HTMLButtonElement).disabled).toBe(false);
      expect(botao()?.getAttribute("aria-busy")).not.toBe("true");
      expect(caixa(ROTULO_A).checked).toBe(true);
      expect(caixa(ROTULO_B).checked).toBe(true);
      expect(window.location.pathname + window.location.search).toBe(rota);
      expect(routerMock.push).not.toHaveBeenCalled();
      expect(navegar).not.toHaveBeenCalled();
      expect(metadados.escritas).toEqual([]);

      fireEvent.click(botao() as HTMLButtonElement);
      await waitFor(() =>
        expect(document.activeElement).toBe(document.querySelector("#consulta-recebida-titulo")),
      );
    } finally {
      substituirUrl(estadoInicial, "", urlInicial);
    }
  });

  it("em falhas de rede consecutivas, devolve o foco ao alerta em cada tentativa e conclui no retry (E07-REQ-15)", async () => {
    let tentativas = 0;
    montar({
      escolhidos: [A, B],
      enviar: async () => {
        tentativas += 1;
        if (tentativas <= 2) {
          throw new TypeError("Failed to fetch");
        }
        return {
          ok: true,
          codigo: "consulta_criada",
          chave: "consulta.recebida.titulo",
          consulta: recebida([NOME_A, NOME_B]),
        };
      },
    });

    fireEvent.click(botao() as HTMLButtonElement);
    const primeiroAlerta = await screen.findByRole("alert");
    expect(primeiroAlerta.textContent).toContain(TEXTOS_ESPERADOS.pt.rede);
    await waitFor(() => expect(document.activeElement).toBe(primeiroAlerta));
    expect((botao() as HTMLButtonElement).disabled).toBe(false);
    expect(caixa(ROTULO_A).checked).toBe(true);
    expect(caixa(ROTULO_B).checked).toBe(true);

    (botao() as HTMLButtonElement).focus();
    expect(document.activeElement).toBe(botao());

    fireEvent.click(botao() as HTMLButtonElement);
    await waitFor(() => expect(tentativas).toBe(2));
    const segundoAlerta = screen.getByRole("alert");
    expect(segundoAlerta.textContent).toContain(TEXTOS_ESPERADOS.pt.rede);
    await waitFor(() => expect(document.activeElement).toBe(segundoAlerta));
    expect((botao() as HTMLButtonElement).disabled).toBe(false);
    expect(caixa(ROTULO_A).checked).toBe(true);
    expect(caixa(ROTULO_B).checked).toBe(true);

    fireEvent.click(botao() as HTMLButtonElement);
    await waitFor(() => expect(tentativas).toBe(3));
    await waitFor(() =>
      expect(document.activeElement).toBe(document.querySelector("#consulta-recebida-titulo")),
    );
  });

  it("devolve o foco ao alerta em tentativas falhadas consecutivas com a mesma chave", async () => {
    montar({
      escolhidos: [A],
      enviar: async () => ({
        ok: false,
        codigo: "erro_sistema",
        chave: "consulta.erro.sistema",
      }),
    });

    fireEvent.click(botao() as HTMLButtonElement);
    await waitFor(() => expect(document.activeElement).toBe(document.querySelector("[data-erro]")));

    (botao() as HTMLButtonElement).focus();
    expect(document.activeElement).toBe(botao());

    fireEvent.click(botao() as HTMLButtonElement);
    await waitFor(() => expect(document.activeElement).toBe(document.querySelector("[data-erro]")));
  });

  describe.each(["pt", "en", "es"] as const)("textos da consulta em %s (INV-6, INV-7)", (locale) => {
    const esperado = TEXTOS_ESPERADOS[locale];

    it("traduz o título do recibo", () => {
      montar({ locale, recibo: recebida() });
      expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(esperado.recibo);
    });

    it.each([
      { motivo: "sistema", codigo: "erro_sistema", chave: "consulta.erro.sistema" },
      { motivo: "vazia", codigo: "lista_vazia", chave: "consulta.erro.vazia" },
      { motivo: "invalido", codigo: "servico_invalido", chave: "consulta.erro.invalido" },
    ] as const)("traduz o alerta de recusa $motivo", async ({ motivo, codigo, chave }) => {
      montar({ locale, escolhidos: [A], enviar: async () => ({ ok: false, codigo, chave }) });

      fireEvent.click(botao() as HTMLButtonElement);
      expect((await screen.findByRole("alert")).textContent).toBe(esperado[motivo]);
    });

    it("traduz o alerta de falha de rede", async () => {
      montar({
        locale,
        escolhidos: [A],
        enviar: async () => {
          throw new TypeError("Failed to fetch");
        },
      });

      fireEvent.click(botao() as HTMLButtonElement);
      expect((await screen.findByRole("alert")).textContent).toBe(esperado.rede);
    });
  });
});
