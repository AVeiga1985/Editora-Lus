// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import path from "node:path";

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, beforeAll, describe, expect, it } from "vitest";

import Dialogo from "@/components/chrome/dialogo";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function () {
    if (!this.hasAttribute("open")) return;
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(() => {
  cleanup();
});

/**
 * O diálogo do sistema (E01-REQ-63, REQ-62 — a mecânica de foco).
 *
 * O que este teste cobra:
 *   · `<dialog>` nativo com `aria-modal="true"` e a classe `.m-dialog`;
 *   · o foco inicial vai a `[data-foco-inicial]`, não ao primeiro do DOM;
 *   · fechar devolve o foco ao gatilho — por referência, não por
 *     `document.activeElement` (o Safari não foca botões ao clicar);
 *   · gatilho fora do DOM → o foco cai no `destinoFallback`;
 *   · Esc (evento `cancel`) chama `onFechar`, para o painel sincronizar;
 *   · e o próprio CSS prova a largura de 440px e a sombra dura `6px 6px 0`
 *     que o DESIGN manda.
 */

const CSS = readFileSync(path.resolve(process.cwd(), "app/globals.css"), "utf8");

function Cenario({ origemMorta = false }: { origemMorta?: boolean }) {
  // `origemMorta`: o ref de um botão que nunca se montou — simula o gatilho
  // que desmontou na transição para `em_analise`.
  const gatilhoVivo = useRef<HTMLButtonElement>(null);
  // Estável como os refs do painel: nunca aponta para um botão montado.
  const gatilhoMorto = useRef<HTMLButtonElement>(null);
  const gatilho = origemMorta ? gatilhoMorto : gatilhoVivo;
  const fallback = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setAberto(true)}>
        abrir
      </button>
      {/* O gatilho de verdade (de quem o diálogo guarda a referência); no
          modo `origemMorta` ele desmontou — o ref ficou sem DOM. */}
      {origemMorta ? null : (
        <button type="button" ref={gatilho}>
          gatilho
        </button>
      )}
      <div ref={fallback} tabIndex={-1} data-fallback>
        estado
      </div>
      <Dialogo
        aberto={aberto}
        onFechar={() => setAberto(false)}
        rotuloId="dialogo-titulo"
        origem={gatilho}
        destinoFallback={fallback}
      >
        <p id="dialogo-titulo">O título</p>
        <button type="button" data-foco-inicial onClick={() => setAberto(false)}>
          fechar
        </button>
        <button type="button">outro</button>
      </Dialogo>
    </div>
  );
}

describe("Dialogo", () => {
  it("abre como <dialog> nativo, aria-modal, .m-dialog, e foca o inicial", () => {
    render(<Cenario />);
    fireEvent.click(screen.getByRole("button", { name: "abrir" }));

    const dialogo = document.querySelector("dialog");
    expect(dialogo).toBeTruthy();
    expect(dialogo?.classList.contains("m-dialog")).toBe(true);
    expect(dialogo?.getAttribute("aria-modal")).toBe("true");
    expect(dialogo?.getAttribute("aria-labelledby")).toBe("dialogo-titulo");
    expect(dialogo?.hasAttribute("open")).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "fechar" }));
  });

  it("fechar devolve o foco ao gatilho, por referência", () => {
    render(<Cenario />);
    fireEvent.click(screen.getByRole("button", { name: "abrir" }));
    expect(document.activeElement).not.toBe(screen.getByRole("button", { name: "gatilho" }));

    fireEvent.click(screen.getByRole("button", { name: "fechar" }));
    expect(document.querySelector("dialog")?.hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "gatilho" }));
  });

  it("com o gatilho fora do DOM, o foco cai no destinoFallback", () => {
    render(<Cenario origemMorta />);
    fireEvent.click(screen.getByRole("button", { name: "abrir" }));
    fireEvent.click(screen.getByRole("button", { name: "fechar" }));
    expect(document.activeElement).toBe(document.querySelector("[data-fallback]"));
  });

  it("não rouba o foco de um alerta que já o recebeu fora do diálogo", () => {
    render(<Cenario />);
    fireEvent.click(screen.getByRole("button", { name: "abrir" }));
    const alerta = document.createElement("button");
    alerta.setAttribute("role", "alert");
    alerta.textContent = "alerta";
    document.body.append(alerta);
    alerta.focus();

    (document.querySelector("dialog") as HTMLDialogElement).close();

    expect(document.activeElement).toBe(alerta);
    alerta.remove();
  });

  it("Esc (cancel) avisa o painel para fechar, sem fechar por conta própria", () => {
    render(<Cenario />);
    fireEvent.click(screen.getByRole("button", { name: "abrir" }));
    const dialogo = document.querySelector("dialog") as HTMLDialogElement;

    fireEvent(dialogo, new Event("cancel", { bubbles: false, cancelable: true }));

    // O `onFechar` sincronizou o estado; o efeito fecha o diálogo e o evento
    // `close` devolve o foco.
    expect(dialogo.hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "gatilho" }));
  });

  it("o CSS do DESIGN: largura máx. 440px e sombra dura 6px 6px 0 no .m-dialog", () => {
    const bloco = CSS.slice(CSS.indexOf(".m-dialog {"), CSS.indexOf(".m-dialog__titulo"));
    expect(bloco).toContain("max-width: 440px");
    expect(bloco).toContain("box-shadow: 6px 6px 0");
    expect(CSS.slice(CSS.indexOf(".m-dialog::backdrop"))).toContain("42%");
  });
});
