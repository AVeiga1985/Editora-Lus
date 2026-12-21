"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { gerarUrlBlueprintAssinada } from "@/actions/blueprint";
import { preencher, type ChavesDaTela } from "@/lib/i18n";

type PdfDocumentLike = {
  numPages: number;
  getPage: (pageNumber: number) => Promise<{
    getViewport: (params: { scale: number }) => { width: number; height: number };
    render: (params: {
      canvasContext: CanvasRenderingContext2D;
      viewport: { width: number; height: number };
      canvas?: HTMLCanvasElement;
    }) => { promise: Promise<void>; cancel?: () => void };
  }>;
  destroy?: () => Promise<void> | void;
};

type EstadoCarga =
  | { fase: "carregando"; progresso: number | null }
  | { fase: "pronto"; numPaginas: number }
  | { fase: "erro" };

export type PdfBlueprintViewerProps = {
  pedidoId: string;
  urlInicial: string;
  textos: ChavesDaTela;
  /** Injetável em testes para renovar a URL assinada sem tocar na Server Action. */
  renovarUrl?: (
    pedidoId: string,
  ) => Promise<{ ok: true; url: string } | { ok: false; codigo: string }>;
};

const ESCALA_RENDER = 1.4;

/**
 * Visualizador nativo de blueprint em PDF com `pdfjs-dist` (AD-44).
 * - Skeleton proporcional + progresso real via `loadingTask.onProgress`.
 * - 1 retry silencioso via `gerarUrlBlueprintAssinada` preservando a página atual (E03-REQ-11).
 * - Em falha persistente, card `role="alert"` com botão «Tentar novamente».
 */
export function PdfBlueprintViewer({
  pedidoId,
  urlInicial,
  textos,
  renovarUrl = gerarUrlBlueprintAssinada,
}: PdfBlueprintViewerProps) {
  const t = useCallback((chave: string) => textos[chave] ?? chave, [textos]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const docRef = useRef<PdfDocumentLike | null>(null);
  const retryUsadoRef = useRef(false);
  const paginaAtualRef = useRef(1);

  const [urlAtual, setUrlAtual] = useState(urlInicial);
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [estado, setEstado] = useState<EstadoCarga>({ fase: "carregando", progresso: null });
  const [tentativaManual, setTentativaManual] = useState(0);

  useEffect(() => {
    paginaAtualRef.current = paginaAtual;
  }, [paginaAtual]);

  useEffect(() => {
    let cancelado = false;
    let docLocal: PdfDocumentLike | null = null;

    async function carregar() {
      setEstado({ fase: "carregando", progresso: null });

      try {
        const pdfjs = await import("pdfjs-dist");
        // AIDEV-NOTE: Worker resolvido pelo bundler (sem script postinstall).
        if (pdfjs.GlobalWorkerOptions && !pdfjs.GlobalWorkerOptions.workerSrc) {
          pdfjs.GlobalWorkerOptions.workerSrc = new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url,
          ).toString();
        }

        const loadingTask = pdfjs.getDocument({ url: urlAtual });
        loadingTask.onProgress = (progressData: { loaded: number; total?: number }) => {
          if (cancelado) return;
          if (progressData.total && progressData.total > 0) {
            const pct = Math.min(100, Math.round((progressData.loaded / progressData.total) * 100));
            setEstado({ fase: "carregando", progresso: pct });
          } else {
            setEstado({ fase: "carregando", progresso: null });
          }
        };

        const doc = (await loadingTask.promise) as unknown as PdfDocumentLike;
        if (cancelado) {
          await doc.destroy?.();
          return;
        }

        docLocal = doc;
        docRef.current = doc;
        const paginaSegura = Math.min(Math.max(1, paginaAtualRef.current), doc.numPages);
        setPaginaAtual(paginaSegura);
        setEstado({ fase: "pronto", numPaginas: doc.numPages });
      } catch {
        if (cancelado) return;

        // 1 retry silencioso via renovação de URL assinada preservando a página (E03-REQ-11)
        if (!retryUsadoRef.current) {
          retryUsadoRef.current = true;
          try {
            const renovada = await renovarUrl(pedidoId);
            if (!cancelado && renovada.ok) {
              setUrlAtual(renovada.url);
              return;
            }
          } catch {
            // Cai para o estado de erro persistente abaixo.
          }
        }

        if (!cancelado) {
          setEstado({ fase: "erro" });
        }
      }
    }

    void carregar();

    return () => {
      cancelado = true;
      if (docLocal) {
        void docLocal.destroy?.();
      }
    };
  }, [pedidoId, urlAtual, tentativaManual, renovarUrl]);

  useEffect(() => {
    if (estado.fase !== "pronto") return;
    const doc = docRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas) return;

    let cancelado = false;
    let renderTask: { promise: Promise<void>; cancel?: () => void } | null = null;

    async function renderizarPagina() {
      try {
        const page = await doc!.getPage(paginaAtual);
        if (cancelado) return;
        const viewport = page.getViewport({ scale: ESCALA_RENDER });
        const context = canvas!.getContext("2d");
        if (!context) return;

        canvas!.width = viewport.width;
        canvas!.height = viewport.height;

        renderTask = page.render({ canvasContext: context, viewport, canvas: canvas! });
        await renderTask.promise;
      } catch {
        // Cancelamentos durante troca rápida de página são esperados.
      }
    }

    void renderizarPagina();

    return () => {
      cancelado = true;
      renderTask?.cancel?.();
    };
  }, [estado.fase, paginaAtual]);

  async function handleTentarNovamente() {
    retryUsadoRef.current = false;
    setEstado({ fase: "carregando", progresso: null });
    try {
      const renovada = await renovarUrl(pedidoId);
      if (renovada.ok && renovada.url !== urlAtual) {
        setUrlAtual(renovada.url);
        return;
      }
    } catch {
      // Segue para forçar nova tentativa com a URL atual.
    }
    setTentativaManual((n) => n + 1);
  }

  const numPaginas = estado.fase === "pronto" ? estado.numPaginas : 0;

  return (
    <div className="flex flex-col gap-4">
      {estado.fase === "pronto" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-rule bg-paper-2 px-4 py-2.5">
          <p className="font-mono text-[12px] tabular-nums text-ink-2" role="status">
            {preencher(t("blueprint.viewer.pagina"), {
              atual: paginaAtual,
              total: numPaginas,
            })}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaginaAtual((p) => Math.max(1, p - 1))}
              disabled={paginaAtual <= 1}
              className="min-h-[36px] rounded-[2px] border border-rule-2 bg-paper px-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink transition-colors hover:bg-paper-3 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {t("blueprint.viewer.anterior")}
            </button>
            <button
              type="button"
              onClick={() => setPaginaAtual((p) => Math.min(numPaginas, p + 1))}
              disabled={paginaAtual >= numPaginas}
              className="min-h-[36px] rounded-[2px] border border-rule-2 bg-paper px-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink transition-colors hover:bg-paper-3 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {t("blueprint.viewer.proxima")}
            </button>
          </div>
        </div>
      ) : null}

      {estado.fase === "carregando" ? (
        <div
          className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-4 rounded-[2px] border border-rule bg-paper-2 p-6"
          aria-busy="true"
          role="status"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-2">
            {estado.progresso !== null
              ? preencher(t("blueprint.viewer.carregandoProgresso"), { pct: estado.progresso })
              : t("blueprint.viewer.carregando")}
          </p>
          <div className="h-[2px] w-full max-w-[260px] overflow-hidden bg-rule">
            {estado.progresso !== null ? (
              <div
                className="h-full bg-ink transition-[width] duration-150"
                style={{ width: `${estado.progresso}%` }}
              />
            ) : (
              <div className="h-full w-1/3 bg-ink opacity-70" />
            )}
          </div>
        </div>
      ) : null}

      {estado.fase === "erro" ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-[2px] border border-rule border-l-[3px] border-l-signal bg-paper-2 p-5"
        >
          <p className="font-voice text-[15px] text-ink">{t("blueprint.viewer.erro")}</p>
          <button
            type="button"
            onClick={handleTentarNovamente}
            className="min-h-[44px] rounded-[2px] border border-ink bg-paper px-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink hover:text-paper"
          >
            {t("blueprint.viewer.tentarNovamente")}
          </button>
        </div>
      ) : null}

      <div
        className={`w-full overflow-auto rounded-[2px] border border-rule bg-paper-2 p-4 ${
          estado.fase === "pronto" ? "flex justify-center" : "hidden"
        }`}
      >
        <canvas
          ref={canvasRef}
          aria-label={preencher(t("blueprint.viewer.canvasLabel"), {
            atual: paginaAtual,
            total: Math.max(1, numPaginas),
          })}
          className="max-w-full border border-rule bg-[#FFFFFF]"
        />
      </div>
    </div>
  );
}
