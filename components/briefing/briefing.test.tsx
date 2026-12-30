/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const gravarMock = vi.fn<typeof gravarRespostaDoBriefing>();
const enviarFinalMock = vi.fn<typeof enviarBriefingFinal>();

vi.mock("@/actions/briefing", () => ({
  gravarRespostaDoBriefing: (...args: Parameters<typeof gravarRespostaDoBriefing>) =>
    gravarMock(...args),
  enviarBriefingFinal: (...args: Parameters<typeof enviarBriefingFinal>) =>
    enviarFinalMock(...args),
}));

import type { enviarBriefingFinal, gravarRespostaDoBriefing } from "@/actions/briefing";
import { BriefingDoAutor } from "@/components/briefing/briefing";
import { DialogEnvioBriefing } from "@/components/briefing/dialog-envio";
import { EtapasDoPedido } from "@/components/briefing/etapas";
import { CHAVES_DO_BRIEFING, chavesDaTela } from "@/lib/i18n";

const PEDIDO_ID = "11111111-1111-4111-8111-111111111111";
const TEXTOS = chavesDaTela("pt", CHAVES_DO_BRIEFING);

describe("BriefingDoAutor", () => {
  beforeEach(() => {
    vi.resetAllMocks();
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
        pergunta_numero: 1,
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

    await waitFor(
      () => {
        expect(
          screen.getByText("Não conseguimos falar com o servidor. Tente outra vez."),
        ).toBeTruthy();
      },
      { timeout: 4000 },
    );

    expect(textarea.value).toBe("Português");
    expect(screen.getByText("Qual é o Idioma?")).toBeTruthy();

    const tentarDeNovo = screen.getByRole("button", { name: "Tentar de novo" });
    await waitFor(() => expect(tentarDeNovo).toBeEnabled());
    fireEvent.click(tentarDeNovo);

    await waitFor(
      () => {
        expect(gravarMock).toHaveBeenCalledTimes(2);
        expect(gravarMock).toHaveBeenNthCalledWith(2, {
          pedidoId: PEDIDO_ID,
          perguntaNumero: 1,
          texto: "Português",
        });
        expect(screen.getByText("Pergunta 2 de 22")).toBeTruthy();
      },
      { timeout: 4000 },
    );
  });

  it("grava a 22ª resposta antes de abrir o dialog com foco em Cancelar", async () => {
    const vinteEuma = Array.from({ length: 21 }, (_, i) => ({
      pergunta_numero: i + 1,
      texto: `Resposta ${i + 1}`,
    }));

    gravarMock.mockResolvedValueOnce({
      ok: true,
      pergunta_numero: 22,
      texto: "Resposta final 22",
      estado: "respondendo",
    });

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="respondendo"
        respostasIniciais={vinteEuma}
        textos={TEXTOS}
      />,
    );

    const textarea = screen.getByLabelText("Sua resposta");
    fireEvent.change(textarea, { target: { value: "Resposta final 22" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar e avançar" }));

    await waitFor(() => {
      expect(gravarMock).toHaveBeenCalledTimes(1);
      expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(true);
    });

    const btnCancelar = screen.getByRole("button", { name: "Cancelar" });
    expect(document.activeElement).toBe(btnCancelar);

    // Cancelar fecha o dialog sem chamar enviarBriefingFinal
    fireEvent.click(btnCancelar);
    expect(enviarFinalMock).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Enviar as 22 respostas" })).toBeTruthy();
  });

  it("não abre o dialog se falhar ao gravar a 22ª resposta", async () => {
    const vinteEuma = Array.from({ length: 21 }, (_, i) => ({
      pergunta_numero: i + 1,
      texto: `Resposta ${i + 1}`,
    }));

    gravarMock.mockResolvedValueOnce({
      ok: false,
      codigo: "rede",
      chave_i18n: "briefing.erro.rede",
    });

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="respondendo"
        respostasIniciais={vinteEuma}
        textos={TEXTOS}
      />,
    );

    const textarea = screen.getByLabelText("Sua resposta");
    fireEvent.change(textarea, { target: { value: "Resposta 22" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar e avançar" }));

    await waitFor(
      () => {
        expect(
          screen.getByText("Não conseguimos falar com o servidor. Tente outra vez."),
        ).toBeTruthy();
      },
      { timeout: 4000 },
    );

    const dialog = document.querySelector("dialog");
    expect(dialog?.hasAttribute("open")).toBe(false);
  });

  it("confirma envio final, trava o briefing e exibe carimbo enviado em + prazo 24h", async () => {
    const todas = Array.from({ length: 22 }, (_, i) => ({
      pergunta_numero: i + 1,
      texto: `Resposta ${i + 1}`,
    }));
    const ts = "2026-12-21T14:30:00.000Z";

    enviarFinalMock.mockResolvedValueOnce({
      ok: true,
      estado: "aguardando_blueprint",
      respostas_enviadas_em: ts,
      ja_enviado: false,
    });

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="respondendo"
        respostasIniciais={todas}
        textos={TEXTOS}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Enviar as 22 respostas" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar envio" }));

    await waitFor(() => {
      expect(screen.getByText("Recebemos suas respostas.")).toBeTruthy();
      expect(screen.getByText("Seu blueprint sai em até 24h.")).toBeTruthy();
    });

    expect(screen.queryByRole("textbox")).toBeNull();
    const timeEl = document.querySelector("time");
    expect(timeEl?.getAttribute("dateTime")).toBe(ts);
  });

  it("marca Briefing como etapa atual na régua de 4 etapas", () => {
    render(<EtapasDoPedido atual="briefing" textos={TEXTOS} />);

    const nav = screen.getByRole("navigation", { name: "Etapas do pedido" });
    expect(nav).toBeTruthy();

    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[1].getAttribute("aria-current")).toBe("step");
    expect(items[1].textContent).toContain("Briefing");
  });

  it("salva rascunho não salvo da pergunta atual antes de abrir o dialog de envio final", async () => {
    const todas = Array.from({ length: 22 }, (_, i) => ({
      pergunta_numero: i + 1,
      texto: `Resposta ${i + 1}`,
    }));

    gravarMock.mockResolvedValueOnce({
      ok: true,
      pergunta_numero: 22,
      texto: "Resposta 22 editada",
      estado: "respondendo",
    });

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="respondendo"
        respostasIniciais={todas}
        textos={TEXTOS}
      />,
    );

    const textarea = screen.getByLabelText("Sua resposta");
    fireEvent.change(textarea, { target: { value: "Resposta 22 editada" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar as 22 respostas" }));

    await waitFor(
      () => {
        expect(gravarMock).toHaveBeenCalledWith({
          pedidoId: PEDIDO_ID,
          perguntaNumero: 22,
          texto: "Resposta 22 editada",
        });
        expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(true);
      },
      { timeout: 4000 },
    );
  });

  it("fecha o dialog com ESC (cancel) sem enviar e permite reabrir", () => {
    const todas = Array.from({ length: 22 }, (_, i) => ({
      pergunta_numero: i + 1,
      texto: `Resposta ${i + 1}`,
    }));

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="respondendo"
        respostasIniciais={todas}
        textos={TEXTOS}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Enviar as 22 respostas" }));
    const dialog = document.querySelector("dialog")!;
    expect(dialog.hasAttribute("open")).toBe(true);

    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(enviarFinalMock).not.toHaveBeenCalled();
    expect(dialog.hasAttribute("open")).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Enviar as 22 respostas" }));
    expect(dialog.hasAttribute("open")).toBe(true);
  });

  it("exibe erro com role=alert e permite tentar de novo quando enviarBriefingFinal falha", async () => {
    const todas = Array.from({ length: 22 }, (_, i) => ({
      pergunta_numero: i + 1,
      texto: `Resposta ${i + 1}`,
    }));
    const ts = "2026-12-21T14:30:00.000Z";

    enviarFinalMock
      .mockResolvedValueOnce({
        ok: false,
        codigo: "rede",
        chave_i18n: "briefing.erro.rede",
      })
      .mockResolvedValueOnce({
        ok: true,
        estado: "aguardando_blueprint",
        respostas_enviadas_em: ts,
        ja_enviado: false,
      });

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="respondendo"
        respostasIniciais={todas}
        textos={TEXTOS}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Enviar as 22 respostas" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar envio" }));

    await waitFor(() => {
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toContain(
        "Não conseguimos falar com o servidor. Tente outra vez.",
      );
      expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeTruthy();
    });

    expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => {
      expect(screen.getByText("Recebemos suas respostas.")).toBeTruthy();
    });
  });

  it("mantém o envio recuperável ao reconectar e aceita retry idempotente após resposta perdida", async () => {
    const todas = Array.from({ length: 22 }, (_, i) => ({
      pergunta_numero: i + 1,
      texto: `Resposta ${i + 1}`,
    }));
    const ts = "2026-12-21T14:30:00.000Z";
    let rejeitarPrimeiroEnvio!: (erro: Error) => void;
    const primeiraResposta = new Promise<never>((_, reject) => {
      rejeitarPrimeiroEnvio = reject;
    });

    enviarFinalMock
      .mockReturnValueOnce(primeiraResposta)
      .mockResolvedValueOnce({
        ok: true,
        estado: "aguardando_blueprint",
        respostas_enviadas_em: ts,
        ja_enviado: true,
      });

    render(
      <BriefingDoAutor
        pedidoId={PEDIDO_ID}
        estadoInicial="respondendo"
        respostasIniciais={todas}
        textos={TEXTOS}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Enviar as 22 respostas" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar envio" }));
    const botaoEnviando = await screen.findByRole("button", { name: "Enviando…" });
    expect(botaoEnviando).toBeDisabled();

    const dialog = document.querySelector("dialog")!;
    expect(dialog.hasAttribute("open")).toBe(true);

    Object.defineProperty(window.navigator, "onLine", { value: false, configurable: true });
    fireEvent(window, new Event("offline"));
    expect(within(dialog).getByRole("status")).toHaveTextContent(
      "Sem conexão — suas respostas salvas continuam aqui.",
    );

    await act(async () => {
      rejeitarPrimeiroEnvio(new Error("Network failure"));
    });

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "Não conseguimos falar com o servidor. Tente outra vez.",
    );
    expect(dialog.hasAttribute("open")).toBe(true);
    expect(enviarFinalMock).toHaveBeenCalledTimes(1);
    expect(enviarFinalMock).toHaveBeenNthCalledWith(1, { pedidoId: PEDIDO_ID });

    Object.defineProperty(window.navigator, "onLine", { value: true, configurable: true });
    fireEvent(window, new Event("online"));
    expect(within(dialog).queryByRole("status")).toBeNull();
    expect(enviarFinalMock).toHaveBeenCalledTimes(1);

    fireEvent.click(within(dialog).getByRole("button", { name: "Tentar de novo" }));

    await waitFor(() => {
      expect(enviarFinalMock).toHaveBeenCalledTimes(2);
      expect(enviarFinalMock).toHaveBeenNthCalledWith(1, { pedidoId: PEDIDO_ID });
      expect(enviarFinalMock).toHaveBeenNthCalledWith(2, { pedidoId: PEDIDO_ID });
      expect(screen.getByText("Recebemos suas respostas.")).toBeTruthy();
      expect(screen.getByText("Resposta 1")).toBeTruthy();
      expect(screen.getByText("Resposta 22")).toBeTruthy();
      expect(document.querySelector("time")?.getAttribute("datetime")).toBe(ts);
    });
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.querySelector("dialog")).toBeNull();
  });

  it("exibe banners offline e erro no DialogEnvioBriefing apenas quando aberto", () => {
    const { rerender } = render(
      <DialogEnvioBriefing
        aberto={false}
        enviando={false}
        offline={true}
        erro="Falha no envio"
        aoCancelar={vi.fn()}
        aoConfirmar={vi.fn()}
        textos={TEXTOS}
      />,
    );

    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();

    rerender(
      <DialogEnvioBriefing
        aberto={true}
        enviando={false}
        offline={true}
        erro="Falha no envio"
        aoCancelar={vi.fn()}
        aoConfirmar={vi.fn()}
        textos={TEXTOS}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(TEXTOS["briefing.offline"]);
    expect(screen.getByRole("alert")).toHaveTextContent("Falha no envio");
  });
});
