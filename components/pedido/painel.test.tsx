// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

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

import type { FichaDoPedido } from "@/lib/dominio/pedido";
import { textos, type Locale } from "@/lib/i18n";

/**
 * O painel do pedido (E01-REQ-20..22, REQ-51..53, REQ-62..65).
 *
 * O que este teste cobra:
 *   · o clique em «Já fiz o pagamento» **só abre a confirmação** — zero
 *     chamadas, e o diálogo repete número, valor gravado e comprovante;
 *   · o foco inicial é «Cancelar»; Esc e «Cancelar» fecham e devolvem o foco
 *     ao gatilho; confirmar chama `avisar` uma vez, anuncia no toast e, se o
 *     gatilho desmontou na transição para `em_analise`, o foco vai ao bloco
 *     de estado do painel;
 *   · a recusa é `role="alert"` com foco, botão ativo e pedido `pendente`;
 *   · escolher ficheiro só arma: nada na rede até «Enviar o aviso», e o
 *     upload corre depois do aviso (AD-22) — falhar mantém `em_analise`,
 *     fecha o toast ativo e oferece o reenvio direto;
 *   · o diálogo de cancelar usa o mesmo `.m-dialog`;
 *   · cancelar só existe enquanto não há pagamento confirmado (AD-20), e é a
 *     regra de `lib/dominio/pedido.ts` que decide;
 *   · um comprovante recusado à saída (MIME/tamanho) nunca chega a pedir URL
 *     assinada (REQ-53);
 *   · a ficha que a página traz depois de uma recarga manda no painel (19), a
 *     âncora `#cancelar` leva o foco ao botão (6) e a recusa "pagamento já
 *     confirmado" diz a razão própria (12).
 */

const ambiente = vi.hoisted(() => ({
  caminho: "/pedido/99999999-9999-4999-8999-999999999999",
  navegou: [] as string[],
  refrescou: 0,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => ambiente.caminho,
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
  ambiente.caminho = "/pedido/99999999-9999-4999-8999-999999999999";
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
  locale: Locale = "pt",
) {
  const T = textos(locale) as Record<string, string>;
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
      textos={T}
      locale={locale}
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

const abrirConfirmacao = (t: Record<string, string> = TEXTO) => {
  fireEvent.click(screen.getByRole("button", { name: t["pedido.aviso"] }));
  return document.querySelector<HTMLDialogElement>('dialog[aria-labelledby="confirmar-aviso-titulo"]');
};

const dialogoDeCancelamento = () =>
  document.querySelector<HTMLDialogElement>('dialog[aria-labelledby="cancelar-dialogo-titulo"]');

const escNo = (dialogo: HTMLDialogElement) => {
  fireEvent(dialogo, new Event("cancel", { bubbles: false, cancelable: true }));
};

describe("PainelDoPedido", () => {
  it("num pendente mostra avisar, o comprovante e o cancelar (REQ-20..22)", () => {
    montar();
    expect(screen.getByText(TEXTO["pedido.estado.pendente"])).toBeTruthy();
    expect(screen.getByRole("button", { name: TEXTO["pedido.aviso"] })).toBeTruthy();
    expect(screen.getByRole("button", { name: TEXTO["pedido.cancelar"] })).toBeTruthy();
    expect(document.querySelector("[data-comprovante]")).toBeTruthy();
  });

  it("abrir a confirmação não faz pedido nenhum e repete número, valor e comprovante (E01-REQ-62)", () => {
    const { contagem } = montar();
    const dialogo = abrirConfirmacao();

    expect(dialogo?.hasAttribute("open")).toBe(true);
    expect(dialogo?.classList.contains("m-dialog")).toBe(true);
    expect(screen.getByText(TEXTO["pedido.confirmar.titulo"])).toBeTruthy();
    // Nada inventado: `ficha.numero` e `ficha.valor_total_centavos`, por `reais()`.
    expect(screen.getByText("#4")).toBeTruthy();
    expect(screen.getByText("R$ 341,90")).toBeTruthy();
    expect(screen.getByText(TEXTO["pedido.confirmar.comprovante.sem"])).toBeTruthy();
    // Zero chamadas: abrir não fala com o servidor.
    expect(contagem).toEqual({ avisar: 0, cancelar: 0, preparar: 0, registar: 0, enviar: 0 });
  });

  it("o foco inicial da confirmação é «Cancelar» (E01-REQ-62)", () => {
    montar();
    abrirConfirmacao();
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: TEXTO["comum.cancelar"] }),
    );
  });

  it("Esc fecha a confirmação e devolve o foco ao gatilho, sem aviso (E01-REQ-62)", () => {
    const { contagem } = montar();
    const dialogo = abrirConfirmacao();
    escNo(dialogo as HTMLDialogElement);

    expect(dialogo?.hasAttribute("open")).toBe(false);
    expect(contagem.avisar).toBe(0);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: TEXTO["pedido.aviso"] }),
    );
  });

  it("«Cancelar» fecha a confirmação e devolve o foco; nada é enviado (E01-REQ-62)", () => {
    const { contagem } = montar();
    const dialogo = abrirConfirmacao();
    fireEvent.click(screen.getByRole("button", { name: TEXTO["comum.cancelar"] }));

    expect(dialogo?.hasAttribute("open")).toBe(false);
    expect(contagem).toEqual({ avisar: 0, cancelar: 0, preparar: 0, registar: 0, enviar: 0 });
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: TEXTO["pedido.aviso"] }),
    );
  });

  it("confirmar chama avisar uma vez, anuncia no toast e leva o foco ao fallback quando o gatilho desmonta (E01-REQ-62, REQ-64)", async () => {
    const { contagem } = montar();
    const confirmacao = abrirConfirmacao();
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.confirmar.enviar"] }));

    await waitFor(() => expect(contagem.avisar).toBe(1));
    await waitFor(() => expect(confirmacao?.hasAttribute("open")).toBe(false));
    // O anúncio vai à região viva do toast, não a um texto inerte.
    await waitFor(() =>
      expect(document.querySelector("[data-toast][data-aberto]")?.textContent).toContain(
        TEXTO["pedido.aviso.registado"],
      ),
    );
    // O pedido passa a `em_analise`: o gatilho sai do DOM, e o foco cai no
    // bloco de estado do painel.
    await waitFor(() =>
      expect(screen.getByText(TEXTO["pedido.estado.em_analise"])).toBeTruthy(),
    );
    expect(screen.queryByRole("button", { name: TEXTO["pedido.aviso"] })).toBeNull();
    expect(document.activeElement).toBe(document.querySelector("[data-estado-fallback]"));
    // E a visita recarrega para trazer o estado novo do servidor.
    expect(ambiente.refrescou).toBe(1);
  });

  it("em /entrar o refresh espera o toast fechar, para o anúncio não ser desmontado (E01-REQ-64)", async () => {
    ambiente.caminho = "/entrar";
    montar();
    abrirConfirmacao();
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.confirmar.enviar"] }));

    await waitFor(() =>
      expect(document.querySelector("[data-toast][data-aberto]")?.textContent).toContain(
        TEXTO["pedido.aviso.registado"],
      ),
    );
    // O refresh imediato desmontaria a secção `pendente` (e o toast) em /entrar.
    expect(ambiente.refrescou).toBe(0);

    fireEvent.click(document.querySelector("[data-toast] button") as HTMLButtonElement);
    expect(ambiente.refrescou).toBe(1);
  });

  it("enquanto o aviso corre, «Cancelar» fica desativado e Esc não fecha (E01-REQ-62)", async () => {
    let resolver!: (r: {
      ok: boolean;
      codigo: string;
      chave: string;
      ficha?: FichaDoPedido | null;
    }) => void;
    const resposta = new Promise<{
      ok: boolean;
      codigo: string;
      chave: string;
      ficha?: FichaDoPedido | null;
    }>((resolve) => {
      resolver = resolve;
    });
    montar({ avisar: () => resposta });
    const dialogo = abrirConfirmacao();
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.confirmar.enviar"] }));

    expect(screen.getByRole("button", { name: TEXTO["comum.cancelar"] })).toBeDisabled();
    escNo(dialogo as HTMLDialogElement);
    expect(dialogo?.hasAttribute("open")).toBe(true);

    resolver({ ok: true, codigo: "pedido_aviso_registado", chave: "pedido.aviso.registado" });
    await waitFor(() => expect(dialogo?.hasAttribute("open")).toBe(false));
  });

  it("um aviso recusado é alerta com foco, botão ativo e pedido pendente (E01-REQ-65)", async () => {
    const { contagem } = montar({ avisar: async () => ({ ok: false, codigo: "sistema", chave: "pedido.erro.sistema" }) });
    abrirConfirmacao();
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.confirmar.enviar"] }));

    await waitFor(() => expect(contagem.avisar).toBe(1));
    const alerta = await waitFor(() => {
      const el = document.querySelector("[data-erro-painel]");
      expect(el?.getAttribute("role")).toBe("alert");
      return el;
    });
    expect(document.activeElement).toBe(alerta);
    expect(screen.getByText(TEXTO["pedido.estado.pendente"])).toBeTruthy();
    expect(ambiente.refrescou).toBe(0);
    // O controlo volta a ativo: o diálogo fechou e o botão está lá, habilitado.
    const botao = screen.getByRole("button", { name: TEXTO["pedido.aviso"] }) as HTMLButtonElement;
    expect(botao.disabled).toBe(false);
  });

  it("uma rede que cai no aviso é alerta com foco e o pedido continua pendente (E01-REQ-65)", async () => {
    const { contagem } = montar({
      avisar: async () => {
        throw new Error("offline");
      },
    });
    abrirConfirmacao();
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.confirmar.enviar"] }));

    await waitFor(() => expect(contagem.avisar).toBe(1));
    const alerta = await waitFor(() => {
      const el = document.querySelector("[data-erro-painel]");
      expect(el?.textContent).toBe(TEXTO["comum.erro.rede"]);
      return el;
    });
    expect(alerta?.getAttribute("role")).toBe("alert");
    expect(document.activeElement).toBe(alerta);
    expect(screen.getByText(TEXTO["pedido.estado.pendente"])).toBeTruthy();
    expect(screen.getByRole("button", { name: TEXTO["pedido.aviso"] })).toBeEnabled();
  });

  it("em EN e ES, o diálogo e o toast falam a língua escolhida, sem chaves cruas (INV-6)", async () => {
    for (const locale of ["en", "es"] as const) {
      const t = textos(locale) as Record<string, string>;
      montar({}, locale);
      const dialogo = abrirConfirmacao(t);
      expect(dialogo?.textContent).toContain(t["pedido.confirmar.titulo"]);
      expect(dialogo?.textContent).toContain(t["pedido.confirmar.numero"]);
      expect(dialogo?.textContent).toContain(t["pedido.confirmar.valor"]);
      expect(dialogo?.textContent).toContain(t["pedido.confirmar.comprovante"]);
      expect(dialogo?.textContent).toContain(t["comum.cancelar"]);
      expect(dialogo?.textContent).not.toMatch(/pedido\.|comum\./);

      fireEvent.click(screen.getByRole("button", { name: t["pedido.confirmar.enviar"] }));
      await waitFor(() =>
        expect(document.querySelector("[data-toast][data-aberto]")?.textContent).toContain(
          t["pedido.aviso.registado"],
        ),
      );
      expect(document.querySelector("[data-toast]")?.textContent).not.toMatch(/pedido\.|comum\./);
      cleanup();
    }
  });

  it("em EN e ES, o erro do aviso fala a língua escolhida (INV-6)", async () => {
    for (const locale of ["en", "es"] as const) {
      const t = textos(locale) as Record<string, string>;
      montar(
        {
          avisar: async () => {
            throw new Error("offline");
          },
        },
        locale,
      );
      abrirConfirmacao(t);
      fireEvent.click(screen.getByRole("button", { name: t["pedido.confirmar.enviar"] }));

      const alerta = await waitFor(() => {
        const el = document.querySelector("[data-erro-painel]");
        expect(el?.textContent).toBe(t["comum.erro.rede"]);
        return el;
      });
      expect(alerta?.getAttribute("role")).toBe("alert");
      await waitFor(() => expect(document.activeElement).toBe(alerta));
      cleanup();
    }
  });

  it("escolher ficheiro não avisa nem envia; confirmar avisa e o upload corre depois (E01-REQ-62, AD-22)", async () => {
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
    // Armar não fala com ninguém; o campo diz o nome.
    expect(contagem).toEqual({ avisar: 0, cancelar: 0, preparar: 0, registar: 0, enviar: 0 });
    expect(document.querySelector("[data-estado-comprovante]")?.textContent).toBe(
      "Escolhido: recibo.pdf",
    );

    // E o diálogo repete a verdade (o campo também a mostra: dois nós).
    abrirConfirmacao();
    expect(screen.getAllByText("Escolhido: recibo.pdf").length).toBe(2);
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.confirmar.enviar"] }));

    await waitFor(() => expect(ordem).toEqual(["avisar", "preparar", "enviar", "registar"]));
    await waitFor(() =>
      expect(document.querySelector("[data-toast][data-aberto]")?.textContent).toContain(
        TEXTO["pedido.comprovante.enviado"],
      ),
    );
    // O campo continua a mostrar o resultado, mas quem o anuncia é o toast:
    // uma segunda região viva repetiria a mesma frase (E01-REQ-64).
    const estado = document.querySelector("[data-estado-comprovante]");
    expect(estado?.getAttribute("role")).toBeNull();
    expect(estado?.getAttribute("aria-live")).toBeNull();
    expect(contagem.avisar).toBe(1);
    expect(contagem.registar).toBe(1);
  });

  it("um envio que falha mantém `em_analise`, fecha o toast e oferece o reenvio direto (E01-REQ-65, REQ-51)", async () => {
    let sobe = false;
    const { contagem } = montar({ enviar: async () => sobe });
    escolher(comprovante("recibo.pdf", "application/pdf"));
    abrirConfirmacao();
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.confirmar.enviar"] }));

    // O aviso ficou: o pedido passa a `em_analise` mesmo com o upload falhado.
    await waitFor(() =>
      expect(document.querySelector("[data-estado-comprovante]")?.getAttribute("role")).toBe("alert"),
    );
    expect(document.querySelector("[data-estado-comprovante]")?.textContent).toBe(
      TEXTO["pedido.comprovante.falhou"],
    );
    // O alerta do campo fecha qualquer toast ativo (sem dois anúncios).
    expect(document.querySelector("[data-toast]")?.hasAttribute("data-aberto")).toBe(false);
    // O foco está no alerta do campo.
    expect(document.activeElement).toBe(document.querySelector("[data-estado-comprovante]"));
    expect(contagem.registar).toBe(0);
    expect(screen.getByText(TEXTO["pedido.estado.em_analise"])).toBeTruthy();

    // O reenvio chama a subida diretamente, sem repetir o aviso.
    sobe = true;
    fireEvent.click(document.querySelector('[data-comprovante="reenviar"]') as HTMLButtonElement);
    await waitFor(() =>
      expect(document.querySelector("[data-estado-comprovante]")?.textContent).toBe(
        TEXTO["pedido.comprovante.enviado"],
      ),
    );
    expect(contagem).toEqual({ avisar: 1, cancelar: 0, preparar: 2, registar: 1, enviar: 2 });
    await waitFor(() =>
      expect(document.querySelector("[data-toast][data-aberto]")?.textContent).toContain(
        TEXTO["pedido.comprovante.enviado"],
      ),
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

  it("cancelar com confirmação e mostra o pedido cancelado (AD-20)", async () => {
    const { contagem } = montar();
    fireEvent.click(document.querySelector("#cancelar") as HTMLButtonElement);
    const dialogo = dialogoDeCancelamento();
    expect(dialogo?.classList.contains("m-dialog")).toBe(true);
    expect(dialogo?.getAttribute("aria-modal")).toBe("true");
    // O foco inicial é o botão seguro («Voltar»).
    expect(document.activeElement).toBe(screen.getByRole("button", { name: TEXTO["comum.voltar"] }));

    fireEvent.click(document.querySelector("[data-confirmar-cancelamento]") as HTMLButtonElement);

    await waitFor(() => expect(contagem.cancelar).toBe(1));
    await waitFor(() => expect(document.querySelector("[data-cancelado]")).toBeTruthy());
    expect(document.querySelector("#cancelar")).toBeNull();
    // O gatilho desmontou: o foco vai ao bloco de estado, como no aviso.
    expect(document.activeElement).toBe(document.querySelector("[data-estado-fallback]"));
  });

  it("sem confirmar, nada é cancelado", () => {
    const { contagem } = montar();
    fireEvent.click(document.querySelector("#cancelar") as HTMLButtonElement);
    fireEvent.click(screen.getByRole("button", { name: TEXTO["comum.voltar"] }));
    expect(contagem.cancelar).toBe(0);
    expect(dialogoDeCancelamento()?.hasAttribute("open")).toBe(false);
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

  it("um aviso repetido também é sucesso: o aviso já estava lá", async () => {
    montar({
      avisar: async () => ({
        ok: true,
        codigo: "pedido_aviso_repetido",
        chave: "pedido.aviso.jaRegistado",
      }),
    });
    abrirConfirmacao();
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.confirmar.enviar"] }));

    await waitFor(() =>
      expect(document.querySelector("[data-toast][data-aberto]")?.textContent).toContain(
        TEXTO["pedido.aviso.jaRegistado"],
      ),
    );
    expect(screen.getByText(TEXTO["pedido.estado.em_analise"])).toBeTruthy();
  });

  it("recusa o cancelamento quando o pagamento já foi confirmado (REQ-22)", async () => {
    montar({
      cancelar: async () => ({
        ok: false,
        codigo: "pedido_pagamento_confirmado",
        chave: "pedido.cancelar.recusado",
        ficha: ficha({
          estado: "em_producao",
          pagamento_confirmado_em: "2026-12-17T10:00:00Z",
        }),
      }),
    });

    fireEvent.click(document.querySelector("#cancelar") as HTMLButtonElement);
    fireEvent.click(document.querySelector("[data-confirmar-cancelamento]") as HTMLButtonElement);

    await waitFor(() =>
      expect(screen.getByText(TEXTO["pedido.cancelar.recusado"])).toBeInTheDocument(),
    );
    expect(document.querySelector("#cancelar")).toBeNull();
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
    abrirConfirmacao();
    fireEvent.click(screen.getByRole("button", { name: TEXTO["pedido.confirmar.enviar"] }));

    await waitFor(() =>
      expect(document.querySelector("[data-estado-comprovante]")?.textContent).toBe(
        TEXTO["pedido.comprovante.confirmado"],
      ),
    );
    expect(contagem.enviar).toBe(0);
    expect(contagem.registar).toBe(0);
  });
});

describe("PainelDoPedido — comprovante como botão quieto (E07-REQ-02)", () => {
  it("renderiza [data-comprovante='escolher'] com m-button e m-button--quiet", () => {
    render(
      <PainelDoPedido
        ficha={ficha()}
        textos={TEXTO}
        avisar={vi.fn()}
        cancelar={vi.fn()}
        preparar={vi.fn()}
        registar={vi.fn()}
        enviar={vi.fn()}
      />,
    );
    const escolher = document.querySelector('[data-comprovante="escolher"]');
    expect(escolher).not.toBeNull();
    expect(escolher?.className).toContain("m-button");
    expect(escolher?.className).toContain("m-button--quiet");
  });
});
