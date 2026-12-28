// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { RespostaDaComposicao, RespostaDaCriacao } from "@/actions/compor";
import type { Servico } from "@/lib/dominio/catalogo";
import type { Criacao, FichaDoPedido, Simulacao } from "@/lib/dominio/pedido";
import { gerarQrDados } from "@/lib/pix/qr";
import { reais, textos } from "@/lib/i18n";

/**
 * A composição, provada no browser simulado (E01-REQ-10..19, REQ-23).
 *
 * O que este teste cobra é a regra de ouro da EXPERIENCE — "uma resposta pinta
 * tudo": marcar uma caixa não soma nada, põe o número a "a confirmar…" e espera
 * a resposta do servidor; uma resposta atrasada de uma escolha anterior não
 * pinta nada. As Server Actions entram por props, como respostas preparadas,
 * para que aqui não se fale com base nenhuma.
 */

const metadados = vi.hoisted(() => ({ escritas: [] as string[] }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => undefined, push: () => undefined, replace: () => undefined }),
}));

// `history.replaceState` dentro do jsdom: a escolha vive na URL (REQ-11).
beforeEach(() => {
  metadados.escritas = [];
  vi.spyOn(window.history, "replaceState").mockImplementation((_estado, _titulo, url) => {
    metadados.escritas.push(String(url));
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const { default: Composicao } = await import("@/components/compor/composicao");

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const NOME_A = "design_capa_contracapa";
const NOME_B = "revisao_ortografica";


const servico = (id: string, grupo: string, ordem: number, valor: number): Servico => ({
  id,
  secao: "catalogo",
  nome_chave: id === A ? "design_capa_contracapa" : "revisao_ortografica",
  grupo_chave: grupo,
  descricao_chave: null,
  valor_centavos: valor,
  prazo_horas: null,
  ordem,
});

const CATALOGO = [servico(A, "capa", 10, 8900), servico(B, "producao", 80, 12000)];

const simulacao = (extras: Partial<Simulacao> = {}): Simulacao => ({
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
  ...extras,
});

const ficha = (extras: Partial<FichaDoPedido> = {}): FichaDoPedido => ({
  id: "99999999-9999-4999-8999-999999999999",
  numero: 3,
  estado: "pendente",
  inclui_criacao: true,
  valor_base_centavos: 14790,
  valor_total_centavos: 23690,
  pix_codigo: "00020126",
  criado_em: "2026-12-17T10:00:00.000Z",
  pagamento_solicitado_em: null,
  pagamento_confirmado_em: null,
  cancelado_em: null,
  itens: [],
  ...extras,
});

/** A caixa de um serviço pelo nome que a tela mostra. */
function caixa(nome: string): HTMLInputElement {
  const campo = screen
    .getAllByRole("checkbox")
    .find((alvo) => (alvo as HTMLInputElement).closest("label")?.textContent?.includes(nome));
  if (!campo) throw new Error(`Sem caixa para ${nome}`);
  return campo as HTMLInputElement;
}
const primeiraCaixa = () => caixa(ROTULO_A);
const segundaCaixa = () => caixa(ROTULO_B);

/** Os textos: o catálogo de verdade, para não inventar chaves. */
const TEXTO = textos("pt") as Record<string, string>;

/** O corpo que `pedido_criar` devolve quando aceita (REQ-16). */
const criacaoOk = (
  extras: { divergente: boolean; total_previsto_centavos: number | null },
  pedido: FichaDoPedido = ficha(),
): Extract<Criacao, { ok: true }> => ({
  ok: true,
  codigo: "pedido_criado",
  chave_i18n: "pedido.criado",
  divergente: extras.divergente,
  total_previsto_centavos: extras.total_previsto_centavos,
  pedido,
});

const ROTULO_A = TEXTO["servico.design_capa_contracapa"];
const ROTULO_B = TEXTO["servico.revisao_ortografica"];

function montar(
  overrides: {
    simular?: (inclui: boolean, servicos: readonly string[]) => Promise<RespostaDaComposicao>;
    criar?: (inclui: boolean, servicos: readonly string[], total: number | null) => Promise<RespostaDaCriacao>;
    escolha?: { incluiCriacao: boolean; servicos: string[] };
    inicial?: Simulacao | null;
    apenasCatalogo?: boolean;
  } = {},
) {
  const simular =
    overrides.simular ?? (async () => ({ ok: true as const, simulacao: simulacao() }));
  const criar =
    overrides.criar ??
    (async () => ({
      ok: true,
      codigo: "pedido_criado",
      chave: "pedido.criado",
      criacao: criacaoOk({ divergente: false, total_previsto_centavos: 14790 }),
      ficha: ficha(),
      qrDados: null,
    }));

  render(
    <Composicao
      escolha={overrides.escolha ?? { incluiCriacao: true, servicos: [] }}
      leitura={{ invalidos: [], repetidos: [], excedentes: 0 }}
      servicos={CATALOGO}
      precoCentavos={14790}
      inicial={overrides.inicial === undefined ? simulacao() : overrides.inicial}
      locale="pt"
      textos={TEXTO}
      chavePix="18996289263"
      favorecido="EDITORA LUS"
      banco="ITAU"
      outros={{}}
      simular={simular}
      criar={criar}
      apenasCatalogo={overrides.apenasCatalogo ?? false}
    />,
  );
  return { simular, criar };
}

describe("Composicao", () => {
  it("mostra o total que o servidor deu, com o selo da hora (REQ-12)", () => {
    montar();
    expect(document.querySelector("[data-total]")?.textContent).toMatch(/147,90/);
    expect(screen.getByText(TEXTO["compor.titulo"])).toBeTruthy();
    // O selo diz de quando é o número, não "atualizado".
    expect(document.querySelector("[data-selo]")?.textContent).toMatch(/\d{2}:\d{2}/);
  });

  it("põe o número a confirmar e desabilita «Criar pedido» enquanto espera", async () => {
    // A resposta fica pendente até o teste a libertar.
    let libertar: () => void = () => undefined;
    const simular = vi.fn(
      () =>
        new Promise<RespostaDaComposicao>((resolve) => {
          libertar = () =>
            resolve({
              ok: true,
              simulacao: simulacao({
                servicos: [
                  { servico_id: A, nome_chave: NOME_A, valor_centavos: 8900, prazo_horas: null, ordem: 10 },
                ],
                servicos_centavos: 8900,
                total_centavos: 23690,
                calculado_em: "2026-12-27T12:35:00.000Z",
              }),
            });
        }),
    );
    montar({ simular });
    expect(document.querySelector("[data-selo]")?.textContent).toBe("calculado no servidor · 09:34");

    // Marcar a capa não soma nada: quem soma é o servidor.
    fireEvent.click(primeiraCaixa());
    await waitFor(() => expect(simular).toHaveBeenCalledTimes(1));

    // Ainda com a resposta pendente: o selo diz que está a confirmar e o botão
    // de criar está desabilitado — não se pede um pedido a um total velho.
    await waitFor(() => expect(document.querySelector("[data-selo]")?.textContent).toBe(TEXTO["compor.total.confirmando"]));
    expect((screen.getByRole("button", { name: TEXTO["compor.criar"] }) as HTMLButtonElement).disabled).toBe(true);

    libertar();
    await waitFor(() => expect(screen.getByRole("button", { name: TEXTO["compor.criar"] })).toHaveProperty(
      "disabled",
      false,
    ));
    expect(document.querySelector("[data-total]")?.textContent).toMatch(/236,90/);
    expect(document.querySelector("[data-selo]")?.textContent).toBe("calculado no servidor · 09:35");
  });

  it("descarta a resposta atrasada de uma escolha que já não está marcada", async () => {
    const respostas: Array<(resposta: RespostaDaComposicao) => void> = [];
    const simular = vi.fn(
      (_inclui: boolean, ids: readonly string[]) =>
        new Promise<RespostaDaComposicao>((resolve) => {
          respostas.push((resposta) => resolve(resposta));
          metadados.escritas.push(ids.join(","));
        }),
    );
    montar({ simular });

    fireEvent.click(primeiraCaixa());
    fireEvent.click(segundaCaixa());
    await waitFor(() => expect(respostas).toHaveLength(2));

    // A segunda escolha responde primeiro, com 120,00; a primeira chega depois,
    // com 89,00 — e é ignorada.
    respostas[1]?.({
      ok: true,
      simulacao: simulacao({
        servicos: [{ servico_id: B, nome_chave: NOME_B, valor_centavos: 12000, prazo_horas: null, ordem: 80 }],
        servicos_centavos: 12000,
        total_centavos: 26790,
      }),
    });
    await waitFor(() => expect(document.querySelector("[data-total]")?.textContent).toMatch(/267,90/));

    respostas[0]?.({
      ok: true,
      simulacao: simulacao({
        servicos: [{ servico_id: A, nome_chave: NOME_A, valor_centavos: 8900, prazo_horas: null, ordem: 10 }],
        servicos_centavos: 8900,
        total_centavos: 23690,
      }),
    });
    // O número continua a ser o da última escolha, não o da resposta atrasada.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.querySelector("[data-total]")?.textContent).toMatch(/267,90/);
  });

  it("escreve a escolha na URL sem gravar nada (REQ-11)", async () => {
    montar();
    fireEvent.click(primeiraCaixa());
    await waitFor(() => expect(metadados.escritas.at(-1) ?? "").toBe(`${window.location.pathname}?servicos=${A}`));
    // Desmarcar volta à URL limpa: a omissão não se escreve.
    fireEvent.click(primeiraCaixa());
    await waitFor(() => expect(metadados.escritas.length).toBeGreaterThan(0));
    expect(metadados.escritas.some((url) => !url.includes(A))).toBe(true);
  });

  it("com a criação desmarcada, diz que só os serviços entram (REQ-13)", () => {
    montar({ escolha: { incluiCriacao: false, servicos: [] }, inicial: simulacao({ inclui_criacao: false, base_centavos: 0, total_centavos: 0 }) });
    expect(screen.getAllByText(TEXTO["compor.nota.vazio"]).length).toBeGreaterThan(0);
    expect((screen.getByRole("button", { name: TEXTO["compor.criar"] }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("sem sessão mostra o catálogo, o caminho honesto e nenhum botão de criar (REQ-10)", () => {
    montar({ apenasCatalogo: true, inicial: null });
    expect(screen.getByText(TEXTO["compor.catalogo.nota"])).toBeTruthy();
    expect(screen.queryByRole("button", { name: TEXTO["compor.criar"] })).toBeNull();
    // As linhas e os preços continuam à vista.
    expect(document.body.textContent).toMatch(/89,00/);
    const entrar = screen.getByRole("link", { name: TEXTO["compor.catalogo.entrar"] });
    expect(entrar.getAttribute("href")).toBe("/entrar");
  });

  it("sem sessão mantém caixas focáveis com aria-disabled e aria-describedby sem alterar marcação (E07-REQ-06, E07-REQ-07)", () => {
    const simular = vi.fn(async () => ({ ok: true as const, simulacao: simulacao() }));
    montar({ apenasCatalogo: true, inicial: null, simular });

    const nota = document.getElementById("compor-catalogo-nota");
    expect(nota).toBeTruthy();
    expect(nota?.textContent).toBe(TEXTO["compor.catalogo.nota"]);

    const base = document.querySelector('input[name="livro"]') as HTMLInputElement;
    const servicoA = primeiraCaixa();

    expect(base.disabled).toBe(false);
    expect(base.getAttribute("aria-disabled")).toBe("true");
    expect(base.getAttribute("aria-describedby")).toBe("compor-base-desc compor-catalogo-nota");

    expect(servicoA.disabled).toBe(false);
    expect(servicoA.getAttribute("aria-disabled")).toBe("true");
    expect(servicoA.getAttribute("aria-describedby")).toBe("compor-catalogo-nota");

    // Tentar marcar/desmarcar por clique ou tecla Space é bloqueado por preventDefault sem chamar simular.
    expect(base.checked).toBe(true);
    expect(servicoA.checked).toBe(false);
    const cliqueBase = new MouseEvent("click", { bubbles: true, cancelable: true });
    base.dispatchEvent(cliqueBase);
    expect(cliqueBase.defaultPrevented).toBe(true);
    const cliqueServico = new MouseEvent("click", { bubbles: true, cancelable: true });
    servicoA.dispatchEvent(cliqueServico);
    expect(cliqueServico.defaultPrevented).toBe(true);
    expect(simular).not.toHaveBeenCalled();
  });

  it("com sessão as caixas não têm aria-disabled e a base mantém apenas compor-base-desc (E07-REQ-06)", () => {
    montar({ apenasCatalogo: false });

    const base = document.querySelector('input[name="livro"]') as HTMLInputElement;
    const servicoA = primeiraCaixa();

    expect(base.getAttribute("aria-disabled")).toBeNull();
    expect(base.getAttribute("aria-describedby")).toBe("compor-base-desc");
    expect(servicoA.getAttribute("aria-disabled")).toBeNull();
    expect(servicoA.getAttribute("aria-describedby")).toBeNull();
  });

  it("quando a criação do pedido é recusada, mostra a chave do servidor", async () => {
    montar({
      criar: async () => ({ ok: false, codigo: "pedido_pendente_existente", chave: "compor.erro.pendente", pedido: null }),
    });
    fireEvent.click(screen.getByRole("button", { name: TEXTO["compor.criar"] }));
    await waitFor(() => expect(screen.getByText(TEXTO["compor.erro.pendente"])).toBeTruthy());
  });

  it("um serviço que saiu do catálogo sai da escolha e o total é recalculado (REQ-15)", async () => {
    const criar = async (): Promise<RespostaDaCriacao> => ({
      ok: false,
      codigo: "servico_indisponivel",
      chave: "compor.erro.disponivel",
      nome: NOME_A,
      servicoId: A,
      total: 14790,
    });
    const simular = vi.fn(async () => ({ ok: true as const, simulacao: simulacao() }));
    montar({
      criar,
      simular,
      escolha: { incluiCriacao: true, servicos: [A] },
      inicial: simulacao({
        servicos: [{ servico_id: A, nome_chave: NOME_A, valor_centavos: 8900, prazo_horas: null, ordem: 10 }],
        servicos_centavos: 8900,
        total_centavos: 23690,
      }),
    });

    fireEvent.click(screen.getByRole("button", { name: TEXTO["compor.criar"] }));
    await waitFor(() =>
      expect(document.querySelector("[data-indisponivel]")?.textContent ?? "").toContain(ROTULO_A),
    );
    // E o total recalculado que a RPC devolveu, não o da simulação anterior
    // (REQ-15): o ecrã não pode mostrar um número que o servidor já não sustenta.
    await waitFor(() =>
      expect(document.querySelector("[data-indisponivel-total]")?.textContent).toBe(reais(14790)),
    );
    // O item sai da escolha: a URL deixa de o trazer e a composição volta a
    // simular sem ele — não é preciso desmarcar à mão antes de tentar de novo.
    await waitFor(() => expect(metadados.escritas.some((url) => !url.includes(A))).toBe(true));
    await waitFor(() => expect(simular.mock.calls.length).toBeGreaterThan(0));
    const chamada = simular.mock.calls.at(-1) as unknown as [boolean, readonly string[]] | undefined;
    const enviados = chamada?.[1];
    expect(enviados?.includes(A) ?? false).toBe(false);
    // Nenhum pedido foi criado: a composição continua no ecrã.
    expect(document.querySelector("[data-composicao]")).toBeTruthy();
  });

  it("depois da divergência, «Cancelar este pedido» leva ao cancelamento de verdade (REQ-18)", async () => {
    montar({
      criar: async () => ({
        ok: true,
        codigo: "pedido_criado",
        chave: "pedido.criado",
        criacao: criacaoOk({ divergente: true, total_previsto_centavos: 14790 }),
        ficha: ficha({ valor_total_centavos: 34190 }),
        qrDados: null,
      }),
    });
    fireEvent.click(screen.getByRole("button", { name: TEXTO["compor.criar"] }));

    await waitFor(() => expect(screen.getByText(TEXTO["pedido.divergente.titulo"])).toBeTruthy());
    // O total que vale é o gravado, não o do ecrã.
    expect(document.querySelector("[data-divergente]")?.textContent).toMatch(/341,90/);
    const cancelar = Array.from(document.querySelectorAll("a")).find(
      (link) => link.textContent === TEXTO["pedido.divergente.cancelar"],
    );
    expect(cancelar?.getAttribute("href")).toBe(`/pedido/${ficha().id}#cancelar`);
  });

  it("pedido criado: a ficha congela o total gravado, o Pix e o QR aparecem (REQ-16, REQ-17, E01-REQ-59)", async () => {
    // O caso que a auditoria chamou Critical: o pedido criado tem o QR do
    // mesmo BR Code que o copia e cola — desenhado do servidor, em dados.
    const qrDados = await gerarQrDados(ficha().pix_codigo as string);
    montar({
      criar: async () => ({
        ok: true,
        codigo: "pedido_criado",
        chave: "pedido.criado",
        criacao: criacaoOk({ divergente: false, total_previsto_centavos: 14790 }),
        ficha: ficha(),
        qrDados,
      }),
    });
    fireEvent.click(screen.getByRole("button", { name: TEXTO["compor.criar"] }));

    await waitFor(() => expect(screen.queryByRole("button", { name: TEXTO["compor.criar"] })).toBeNull());
    expect(document.querySelector("[data-pedido-criado]")).toBeTruthy();
    // O Pix do valor da ficha, a chave de onde receber e o QR dos dados.
    expect(document.querySelector("[data-pix-valor]")?.textContent).toMatch(/236,90/);
    expect(document.querySelector("[data-pix-codigo]")?.textContent).toBe("00020126");
    expect(document.querySelector("[data-pix-chave]")?.textContent).toBe("18996289263");
    const qrSvg = document.querySelector("[data-pix-qr] svg[role='img']");
    expect(qrSvg).toBeTruthy();
    expect(qrSvg?.getAttribute("aria-label")).toBe(
      "Código Pix do pedido #3. Se preferir, copie a chave ou o código ao lado.",
    );
  });

  it("mostra e envia o total do servidor quando inicial chega após montagem sem sessão (E07-REQ-16)", async () => {
    const inicial = simulacao({ base_centavos: 15390, total_centavos: 15390 });
    const pedido = ficha({ valor_total_centavos: 16390 });
    const simular = async () => ({ ok: true as const, simulacao: inicial });
    const criar = vi.fn(async (
      _incluiCriacao: boolean,
      _servicos: readonly string[],
      previsto: number | null,
    ): Promise<RespostaDaCriacao> => ({
      ok: true,
      criacao: criacaoOk({
        divergente: previsto !== null && previsto !== pedido.valor_total_centavos,
        total_previsto_centavos: previsto,
      }, pedido),
      ficha: pedido,
      qrDados: null,
    }));
    const baseProps = {
      escolha: { incluiCriacao: true, servicos: [] },
      leitura: { invalidos: [], repetidos: [], excedentes: 0 },
      servicos: CATALOGO,
      precoCentavos: 14790,
      locale: "pt" as const,
      textos: TEXTO,
      chavePix: "18996289263",
      favorecido: "EDITORA LUS",
      banco: "ITAU",
      outros: {},
      simular,
      criar,
    };

    const { rerender } = render(<Composicao {...baseProps} apenasCatalogo={true} inicial={null} />);
    expect(document.querySelector("[data-total]")).toBeNull();

    const autenticada = <Composicao {...baseProps} apenasCatalogo={false} inicial={inicial} />;
    const htmlInicial = new DOMParser().parseFromString(renderToString(autenticada), "text/html");
    expect(htmlInicial.querySelector('[data-total="confirmado"]')?.textContent).toMatch(/153,90/);
    expect(htmlInicial.querySelector("[data-selo]")?.textContent).toBe("calculado no servidor · 09:34");
    rerender(autenticada);
    const total = document.querySelector("[data-total]");
    expect(total?.getAttribute("data-total")).toBe("confirmado");
    expect(total?.textContent).toMatch(/153,90/);
    expect(document.querySelector("[data-selo]")?.textContent).toBe("calculado no servidor · 09:34");

    fireEvent.click(screen.getByRole("button", { name: TEXTO["compor.criar"] }));
    expect(criar).toHaveBeenCalledWith(true, [], inicial.total_centavos);
    await screen.findByText(TEXTO["pedido.divergente.titulo"]);
    expect(document.querySelector("[data-divergente]")?.textContent).toMatch(/163,90/);
  });
});
