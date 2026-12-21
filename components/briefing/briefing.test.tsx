/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const gravarMock = vi.fn();

vi.mock("@/actions/briefing", () => ({
  gravarRespostaDoBriefing: (...args: unknown[]) => gravarMock(...args),
}));

import { BriefingDoAutor } from "@/components/briefing/briefing";
import { CHAVES_DO_BRIEFING, chavesDaTela } from "@/lib/i18n";

const PEDIDO_ID = "11111111-1111-4111-8111-111111111111";
const TEXTOS = chavesDaTela("pt", CHAVES_DO_BRIEFING);

describe("BriefingDoAutor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window.navigator, "onLine", {
      value: true,
      configurable: true,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("abre na pergunta 1 quando estado é confirmado sem respostas e omite explicação vazia", () => {
    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="confirmado"
        respostasIniciais={[]}
        textos={TEXTOS}
      />,
    );

    expect(screen.getByText("Qual é o Idioma?")).toBeTruthy();
    expect(screen.getByText("Pergunta 1 de 22")).toBeTruthy();
    expect(screen.getByLabelText("Sua resposta")).toBeTruthy();
  });

  it("mostra modo leitura sem campos editáveis quando estado é aguardando_blueprint", () => {
    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="aguardando_blueprint"
        respostasIniciais={[{ pergunta_numero: 1, texto: "Português-BR" }]}
        textos={TEXTOS}
      />,
    );

    expect(screen.getByText("Recebemos suas respostas.")).toBeTruthy();
    expect(screen.getByText("Português-BR")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("exige resposta não vazia e mantém na pergunta atual", async () => {
    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="confirmado"
        respostasIniciais={[]}
        textos={TEXTOS}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));

    expect(await screen.findByText("Escreva uma resposta antes de continuar.")).toBeTruthy();
    expect(gravarMock).not.toHaveBeenCalled();
  });

  it("grava resposta válida, avança para a seguinte e marca contador em alerta a partir de 850", async () => {
    gravarMock.mockResolvedValueOnce({
      ok: true,
      pergunta_numero: 1,
      texto: "a".repeat(860),
      estado: "respondendo",
    });

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="confirmado"
        respostasIniciais={[]}
        textos={TEXTOS}
      />,
    );

    const textarea = screen.getByLabelText("Sua resposta");
    fireEvent.change(textarea, { target: { value: "a".repeat(860) } });

    const contador = screen.getByText("140 caracteres restantes");
    expect(contador.className).toContain("text-signal-text");

    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));

    await waitFor(() => {
      expect(screen.getByText("Qual é o Gênero Principal?")).toBeTruthy();
    });
  });

  it("reabre pergunta feita pela régua, mantém rascunho em memória e exibe aviso discreto ao retornar", async () => {
    gravarMock.mockResolvedValueOnce({
      ok: true,
      pergunta_numero: 1,
      texto: "Português de Portugal",
      estado: "respondendo",
    });

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="respondendo"
        respostasIniciais={[{ pergunta_numero: 1, texto: "Português-BR" }]}
        textos={TEXTOS}
      />,
    );

    // Começa na 2 (primeira sem resposta)
    expect(screen.getByText("Qual é o Gênero Principal?")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Sua resposta"), {
      target: { value: "Rascunho em memória" },
    });

    // Reabre pergunta 1 pela régua
    const botaoP1 = screen.getByRole("button", {
      name: /Pergunta 1 — respondida/,
    });
    fireEvent.click(botaoP1);

    expect(screen.getByText("Qual é o Idioma?")).toBeTruthy();
    const textareaP1 = screen.getByLabelText("Sua resposta") as HTMLTextAreaElement;
    expect(textareaP1.value).toBe("Português-BR");

    fireEvent.change(textareaP1, { target: { value: "Português de Portugal" } });
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));

    await waitFor(() => {
      expect(
        screen.getByText("Resposta da 1 atualizada. De volta à 2."),
      ).toBeTruthy();
    });

    // Rascunho em memória da pergunta 2 foi preservado
    expect((screen.getByLabelText("Sua resposta") as HTMLTextAreaElement).value).toBe(
      "Rascunho em memória",
    );
  });

  it("mostra banner offline quando navigator.onLine é false e bloqueia envio mantendo texto digitado", async () => {
    Object.defineProperty(window.navigator, "onLine", {
      value: false,
      configurable: true,
    });

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="confirmado"
        respostasIniciais={[]}
        textos={TEXTOS}
      />,
    );

    expect(
      screen.getByText("Sem conexão — suas respostas salvas continuam aqui."),
    ).toBeTruthy();

    const textarea = screen.getByLabelText("Sua resposta") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Texto offline" } });
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));

    expect(gravarMock).not.toHaveBeenCalled();
    expect(textarea.value).toBe("Texto offline");
    expect(screen.getByText("Qual é o Idioma?")).toBeTruthy();
  });

  it("marca posição atual com aria-current=step e mantém posições futuras não clicáveis", () => {
    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="respondendo"
        respostasIniciais={[{ pergunta_numero: 1, texto: "Português" }]}
        textos={TEXTOS}
      />,
    );

    const passoAtual = document.querySelector('[aria-current="step"]');
    expect(passoAtual).not.toBeNull();
    expect(passoAtual?.textContent).toContain("02");

    // Posição futura (03) não é botão e clicar nela mantém pergunta 2
    expect(screen.queryByRole("button", { name: /Pergunta 3/ })).toBeNull();
    const itemP3 = screen.getByText("03");
    fireEvent.click(itemP3);
    expect(screen.getByText("Pergunta 2 de 22")).toBeTruthy();
  });

  it("mantém pergunta e texto em falha de servidor/rede e permite tentar de novo", async () => {
    gravarMock
      .mockRejectedValueOnce(new Error("Network failure"))
      .mockResolvedValueOnce({
        ok: true,
        perguntaNumero: 1,
        texto: "Português",
        estado: "respondendo",
      });

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="confirmado"
        respostasIniciais={[]}
        textos={TEXTOS}
      />,
    );

    const textarea = screen.getByLabelText("Sua resposta") as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: "Português" } });
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));

    await waitFor(() => {
      expect(
        screen.getByText("Não conseguimos falar com o servidor. Tente outra vez."),
      ).toBeTruthy();
    });

    expect(textarea.value).toBe("Português");
    expect(screen.getByText("Qual é o Idioma?")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => {
      expect(gravarMock).toHaveBeenCalledTimes(2);
      expect(screen.getByText("Pergunta 2 de 22")).toBeTruthy();
    });
  });
});
