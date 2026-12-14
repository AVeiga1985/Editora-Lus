// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close ??= function () {
    this.removeAttribute("open");
  };
});

import type { FichaDoPedido } from "@/lib/dominio/pedido";
import { textos } from "@/lib/i18n";

/**
 * O painel do pedido (E01-REQ-20, REQ-21, REQ-22, REQ-51, REQ-52).
 *
 * O que este teste cobra:
 *   · o Pix some depois do aviso e o painel passa a `em_analise`;
 *   · avisar não espera pelo anexo, e uma falha de envio **não** desfaz o aviso
 *     (decisão 3) — a linha de estado diz que o comprovante não seguiu;
 *   · cancelar só existe enquanto não há pagamento confirmado (AD-20), e é a
 *     regra de `lib/dominio/pedido.ts` que decide, não uma cópia da tela;
 *   · um comprovante recusado à saída (MIME/tamanho) nunca chega a pedir URL
 *     assinada (REQ-53);
 *   · a ficha que a página traz depois de uma recarga manda no painel (19), a
 *     âncora `#cancelar` leva o foco ao botão (6), a recusa "pagamento já
 *     confirmado" diz a razão própria (12) e o comprovante a subir desativa o
 *     avisar (11).
 */

const ambiente = vi.hoisted(() => ({
  navegou: [] as string[],
  refrescou: 0,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: () => {
      ambiente.refrescou += 1;
    },
    push: (destino: string) => ambiente.navegou.push(destino),
    replace: (destino: string) => ambiente.navegou.push(destino),
  }),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  ambiente.refrescou = 0;
  ambiente.navegou = [];
});

const { default: PainelDoPedido } = await import("@/components/pedido/painel");

const TEXTO = textos("pt") as Record<string, string>;

const ficha = (extras: Partial<FichaDoPedido> = {}): FichaDoPedido => ({
  id: "99999999-9999-4999-8999-999999999999",
  numero: 4,
  estado: "pendente",
  inclui_criacao: true,
  valor_base_centavos: 14790,
  valor_total_centavos: 34190,
  pix_codigo: "00020126",
  criado_em: "2026-12-17T10:00:00.000Z",
  pagamento_solicitado_em: null,
  pagamento_confirmado_em: null,
  cancelado_em: null,
  itens: [],
  ...extras,
});

function montar(
  overrides: {
    ficha?: FichaDoPedido;
    avisar?: () => Promise<{ ok: boolean; codigo: string; chave: string; ficha?: FichaDoPedido | null }>;
    cancelar?: () => Promise<{ ok: boolean; codigo: string; chave: string; ficha?: FichaDoPedido | null }>;
    preparar?: () => Promise<{ ok: false; codigo: string; chave: string } | { ok: true; caminho: string; token: string; url: string }>;
    registar?: () => Promise<{ ok: true; chave: string } | { ok: false; codigo: string; chave: string }>;
    enviar?: () => Promise<boolean>;
  } = {},
) {
  // Contadores próprios: uma ação passada por override também tem de poder ser
  // contada (um `vi.fn` só conta quando é o próprio a responder).
  const contagem = { avisar: 0, cancelar: 0, preparar: 0, registar: 0, enviar: 0 };
  const contar = <T,>(nome: keyof typeof contagem, feito: () => Promise<T>) => async () => {
    contagem[nome] += 1;
    return feito();
  };

  const avisar = contar(
    "avisar",
    overrides.avisar ?? (async () => ({ ok: true, codigo: "pedido_aviso_registado", chave: "pedido.aviso.registado" })),
  );
  const cancelar = contar(
    "cancelar",
    overrides.cancelar ??
      (async () => ({
        ok: true,
        codigo: "pedido_cancelado",
        chave: "pedido.cancelado.titulo",
        ficha: ficha({ estado: "cancelado" as const, cancelado_em: "2026-12-17T12:00:00Z" }),
      })),
  );
  const preparar = contar(
    "preparar",
    overrides.preparar ??
      (async () => ({
        ok: true as const,
        caminho: "uid/pid/comprovante/x.pdf",
        token: "t",
        url: "http://s",
      })),
  );
  const registar = contar(
    "registar",
    overrides.registar ?? (async () => ({ ok: true as const, chave: "pedido.comprovante.enviado" })),
  );
  const enviar = contar("enviar", overrides.enviar ?? (async () => true));

  render(
    <PainelDoPedido
      ficha={overrides.ficha ?? ficha()}
      textos={TEXTO}
      avisar={avisar as never}
      cancelar={cancelar as never}
      preparar={preparar as never}
      registar={registar as never}
      enviar={enviar as never}
    />,
  );
  return { contagem };
}

const comprovante = (nome: string, tipo: string, tamanho = 1024) => {
  const ficheiro = new File([new Uint8Array(1)], nome, { type: tipo });
  Object.defineProperty(ficheiro, "size", { value: tamanho });
  return ficheiro;
};

const escolher = (ficheiro: File) => {
  const entrada = document.querySelector<HTMLInputElement>('input[name="comprovante"]');
  if (!entrada) throw new Error("Sem campo de comprovante");
  fireEvent.change(entrada, { target: { files: [ficheiro] } });
};

describe("PainelDoPedido", () => {
  it("num pendente mostra avisar, o comprovante e o cancelar (REQ-20..22)", () => {
    montar();
    expect(screen.getByText(TEXTO["pedido.estado.pendente"])).toBeTruthy();
    expect(screen.getByRole("button", { name: TEXTO["pedido.aviso"] })).toBeTruthy();
    expect(screen.getByRole("button", { name: TEXTO["pedido.cancelar"] })).toBeTruthy();
    expect(document.querySelector("[data-comprovante]")).toBeTruthy();
  });

  it("avisar passa a `em_analise` e tira o avisar e o comprovante", async () => {
    const { contagem } = montar();
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.aviso"] }));

    await waitFor(() => expect(contagem.avisar).toBe(1));
    await waitFor(() => expect(screen.getByText(TEXTO["pedido.estado.em_analise"])).toBeTruthy());
    expect(screen.getByText(TEXTO["pedido.em_analise.titulo"])).toBeTruthy();
    expect(screen.queryByRole("button", { name: TEXTO["pedido.aviso"] })).toBeNull();
    // O registado (chave do servidor) é o que se anuncia.
    expect(screen.getByText(TEXTO["pedido.aviso.registado"])).toBeTruthy();
    // E a visita recarrega para trazer o estado novo do servidor.
    expect(ambiente.refrescou).toBe(1);
  });

  it("aviso repetido também é sucesso: o aviso já estava lá", async () => {
    montar({
      avisar: async () => ({ ok: true, codigo: "pedido_aviso_repetido", chave: "pedido.aviso.jaRegistado" }),
    });
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.aviso"] }));
    await waitFor(() => expect(screen.getByText(TEXTO["pedido.aviso.jaRegistado"])).toBeTruthy());
  });

  it("um aviso recusado não passa o pedido a em_analise", async () => {
    montar({ avisar: async () => ({ ok: false, codigo: "sistema", chave: "pedido.erro.sistema" }) });
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.aviso"] }));
    await waitFor(() => expect(screen.getByText(TEXTO["pedido.erro.sistema"])).toBeTruthy());
    expect(screen.getByText(TEXTO["pedido.estado.pendente"])).toBeTruthy();
    expect(ambiente.refrescou).toBe(0);
  });

  it("escolher um comprovante avisa primeiro e envia depois (REQ-52)", async () => {
    const ordem: string[] = [];
    const { contagem } = montar({
      avisar: async () => {
        ordem.push("avisar");
        return { ok: true, codigo: "pedido_aviso_registado", chave: "pedido.aviso.registado" };
      },
      preparar: async () => {
        ordem.push("preparar");
        return { ok: true as const, caminho: "uid/pid/comprovante/x.pdf", token: "t", url: "http://s" };
      },
      enviar: async () => {
        ordem.push("enviar");
        return true;
      },
      registar: async () => {
        ordem.push("registar");
        return { ok: true as const, chave: "pedido.comprovante.enviado" };
      },
    });

    escolher(comprovante("recibo.pdf", "application/pdf"));
    await waitFor(() => expect(ordem).toEqual(["avisar", "preparar", "enviar", "registar"]));
    expect(contagem).toEqual({ avisar: 1, cancelar: 0, preparar: 1, registar: 1, enviar: 1 });
    // O campo fica montado depois do aviso: o resultado do envio tem de ver-se.
    await waitFor(() => expect(document.querySelector('[data-comprovante="escolher"]')).toBeTruthy());
    expect(document.querySelector("[data-estado-comprovante]")?.textContent).toBe(
      TEXTO["pedido.comprovante.enviado"],
    );
  });

  it("um envio que falha não desfaz o aviso e pede o reenvio (decisão 3)", async () => {
    const { contagem } = montar({ enviar: async () => false });
    escolher(comprovante("recibo.pdf", "application/pdf"));

    await waitFor(() => expect(contagem.avisar).toBe(1));
    await waitFor(() =>
      expect(document.querySelector("[data-estado-comprovante]")?.textContent).toBe(
        TEXTO["pedido.comprovante.falhou"],
      ),
    );
    // O aviso ficou registado: o pedido está em análise, e a linha do
    // comprovante continua no ecrã para se reenviar.
    expect(contagem.registar).toBe(0);
    expect(screen.getByText(TEXTO["pedido.estado.em_analise"])).toBeTruthy();
    expect(document.querySelector('[data-comprovante="escolher"]')?.textContent).toBe(
      TEXTO["pedido.comprovante.reenviar"],
    );
  });

  it("recusa o formato e o tamanho antes de pedir a URL assinada (REQ-53)", async () => {
    const { contagem } = montar();
    escolher(comprovante("recibo.docx", "application/msword"));
    await waitFor(() =>
      expect(document.querySelector("[data-estado-comprovante]")?.textContent).toBe(
        TEXTO["pedido.comprovante.tipo"],
      ),
    );
    expect(contagem.avisar).toBe(0);
    expect(contagem.preparar).toBe(0);

    escolher(comprovante("recibo.pdf", "application/pdf", 11 * 1024 * 1024));
    await waitFor(() =>
      expect(document.querySelector("[data-estado-comprovante]")?.textContent).toBe(
        TEXTO["pedido.comprovante.tamanho"],
      ),
    );
    expect(contagem.avisar).toBe(0);
    expect(contagem.preparar).toBe(0);
  });

  it("cancelar com confirmação e mostra o pedido cancelado", async () => {
    vi.stubGlobal("confirm", () => true);
    const { contagem } = montar();
    fireEvent.click(document.querySelector("#cancelar") as HTMLButtonElement);
    fireEvent.click(document.querySelector("[data-confirmar-cancelamento]") as HTMLButtonElement);

    await waitFor(() => expect(contagem.cancelar).toBe(1));
    await waitFor(() => expect(document.querySelector("[data-cancelado]")).toBeTruthy());
    expect(document.querySelector("#cancelar")).toBeNull();
  });

  it("sem confirmar, nada é cancelado", () => {
    const { contagem } = montar();
    fireEvent.click(document.querySelector("#cancelar") as HTMLButtonElement);
    fireEvent.click(screen.getByRole("button", { name: TEXTO["comum.voltar"] }));
    expect(contagem.cancelar).toBe(0);
  });

  it("um pedido com pagamento confirmado não tem cancelar nem aviso (AD-20)", () => {
    montar({
      ficha: ficha({
        estado: "em_producao",
        pagamento_solicitado_em: "2026-12-17T11:00:00Z",
        pagamento_confirmado_em: "2026-12-17T12:00:00Z",
      }),
    });
    expect(screen.queryByRole("button", { name: TEXTO["pedido.cancelar"] })).toBeNull();
    expect(screen.queryByRole("button", { name: TEXTO["pedido.aviso"] })).toBeNull();
    expect(screen.getByText(TEXTO["pedido.estado.em_producao"])).toBeTruthy();
  });

  it("um pedido cancelado não oferece mais nada", () => {
    montar({ ficha: ficha({ estado: "cancelado", cancelado_em: "2026-12-17T12:00:00Z" }) });
    expect(document.querySelector("[data-cancelado]")).toBeTruthy();
    expect(screen.queryByRole("button", { name: TEXTO["pedido.cancelar"] })).toBeNull();
    expect(document.querySelector("[data-comprovante]")).toBeNull();
  });

  it("o painel segue a ficha nova que a página traz, não só a do primeiro desenho", () => {
    // O cancelamento na outra aba ou a confirmação da equipe chegam pela prop
    // depois de `router.refresh()`: o painel troca de ficha em vez de guardar
    // para sempre o primeiro desenho (revisão iteração 2 — achado 19).
    const vista = render(
      <PainelDoPedido
        ficha={ficha()}
        textos={TEXTO}
        avisar={async () => ({ ok: false, codigo: "sistema", chave: "pedido.erro.sistema" })}
        cancelar={async () => ({ ok: false, codigo: "sistema", chave: "pedido.erro.cancelar" })}
        preparar={async () => ({ ok: false, codigo: "sistema", chave: "pedido.erro.sistema" })}
        registar={async () => ({ ok: false, codigo: "sistema", chave: "pedido.comprovante.falhou" })}
        enviar={async () => false}
      />,
    );
    vista.rerender(
      <PainelDoPedido
        ficha={ficha({ estado: "cancelado", cancelado_em: "2026-12-17T12:00:00Z" })}
        textos={TEXTO}
        avisar={async () => ({ ok: false, codigo: "sistema", chave: "pedido.erro.sistema" })}
        cancelar={async () => ({ ok: false, codigo: "sistema", chave: "pedido.erro.cancelar" })}
        preparar={async () => ({ ok: false, codigo: "sistema", chave: "pedido.erro.sistema" })}
        registar={async () => ({ ok: false, codigo: "sistema", chave: "pedido.comprovante.falhou" })}
        enviar={async () => false}
      />,
    );
    expect(document.querySelector("[data-cancelado]")).toBeTruthy();
    expect(screen.queryByRole("button", { name: TEXTO["pedido.cancelar"] })).toBeNull();
  });

  it("a âncora #cancelar leva o foco ao botão que cancela (REQ-18)", () => {
    // O botão só se desenha depois de os dados chegarem: o deslize de hash do
    // browser não o encontra. O painel faz a rolagem e o foco à mão.
    const rolagem = vi.fn();
    Element.prototype.scrollIntoView = rolagem;
    window.location.hash = "#cancelar";
    try {
      montar();
      const botao = screen.getByRole("button", { name: TEXTO["pedido.cancelar"] });
      expect(rolagem).toHaveBeenCalled();
      expect(document.activeElement).toBe(botao);
    } finally {
      window.location.hash = "";
      delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    }
  });

  it("um comprovante recusado porque o pagamento já foi confirmado diz a razão própria", async () => {
    const { contagem } = montar({
      preparar: async () => ({
        ok: false,
        codigo: "pedido_pagamento_confirmado",
        chave: "pedido.comprovante.confirmado",
      }),
    });
    escolher(comprovante("recibo.pdf", "application/pdf"));
    await waitFor(() =>
      expect(document.querySelector("[data-estado-comprovante]")?.textContent).toBe(
        TEXTO["pedido.comprovante.confirmado"],
      ),
    );
    expect(contagem.enviar).toBe(0);
    expect(contagem.registar).toBe(0);
  });

  it("enquanto o comprovante sobe, o avisar não fica ativo em paralelo", async () => {
    let soltar: () => void = () => {};
    const porteiro = new Promise<void>((liberar) => {
      soltar = liberar;
    });
    const { contagem } = montar({
      // O aviso fica em curso enquanto `porteiro` não solta: o botão fica
      // desabilitado durante o envio e volta a ativo quando termina em erro.
      avisar: async () => {
        await porteiro;
        return { ok: false, codigo: "sistema", chave: "pedido.erro.sistema" };
      },
    });

    escolher(comprovante("recibo.pdf", "application/pdf"));
    const aMeio = screen.getByRole("button", { name: TEXTO["pedido.aviso.enviando"] });
    expect((aMeio as HTMLButtonElement).disabled).toBe(true);

    soltar();
    await waitFor(() => expect(contagem.avisar).toBe(1));
    const parado = screen.getByRole("button", { name: TEXTO["pedido.aviso"] });
    expect((parado as HTMLButtonElement).disabled).toBe(false);
  });

  it("recusa o cancelamento quando o pagamento já foi confirmado (REQ-22)", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    montar({
      cancelar: async () => ({
        ok: false,
        codigo: "pedido_pagamento_confirmado",
        chave: "pedido.cancelar.recusado",
        ficha: ficha({ estado: "em_producao", pagamento_confirmado_em: "2026-12-17T10:00:00Z" }),
      }),
    });

    fireEvent.click(document.querySelector("#cancelar") as HTMLButtonElement);
    fireEvent.click(document.querySelector("[data-confirmar-cancelamento]") as HTMLButtonElement);

    await waitFor(() =>
      expect(screen.getByText(TEXTO["pedido.cancelar.recusado"])).toBeInTheDocument(),
    );
    expect(document.querySelector("#cancelar")).toBeNull();
  });
});
