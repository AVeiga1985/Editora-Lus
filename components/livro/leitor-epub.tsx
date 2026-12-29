"use client";

import { useEffect, useRef, useState } from "react";

import type { ChavesDaTela } from "@/lib/i18n";

type Props = {
  /** Dados binários do EPUB já carregados via proxy same-origin. */
  buffer: ArrayBuffer;
  textos: ChavesDaTela;
  className?: string;
  urlDownload?: string;
  onDownload?: () => void;
};

type RenditionLike = {
  display: () => Promise<void>;
  prev: () => Promise<void>;
  next: () => Promise<void>;
  on?: (evento: "displayError", listener: (erro: unknown) => void) => void;
  off?: (evento: "displayError", listener: (erro: unknown) => void) => void;
  destroy?: () => void;
};

type BookLike = {
  renderTo: (element: HTMLElement, options: Record<string, unknown>) => RenditionLike;
  on?: (evento: "openFailed", listener: (erro: unknown) => void) => void;
  off?: (evento: "openFailed", listener: (erro: unknown) => void) => void;
  destroy?: () => void;
};

/**
 * Leitor EPUB client-only carregado com `dynamic(..., { ssr: false })` (AD-52).
 * Recebe `ArrayBuffer` já obtido por uma rota same-origin para evitar falhas de CORS.
 */
export default function LeitorEpub({ buffer, textos, className = "", urlDownload, onDownload }: Props) {
  const t = (chave: string) => textos[chave] ?? chave;
  const containerRef = useRef<HTMLDivElement>(null);
  const renditionRef = useRef<RenditionLike | null>(null);
  const bufferAnteriorRef = useRef(buffer);
  const [erro, setErro] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (erro) {
      if (bufferAnteriorRef.current !== buffer) {
        bufferAnteriorRef.current = buffer;
        setErro(false);
        setPronto(false);
      }
      return;
    }
    bufferAnteriorRef.current = buffer;

    const el = containerRef.current;
    if (!el) return;

    let cancelado = false;
    let book: BookLike | null = null;
    let rendition: RenditionLike | null = null;
    const reportarFalha = () => {
      if (!cancelado) setErro(true);
    };

    async function iniciar() {
      try {
        const mod = await import("epubjs");
        const ePub = (mod.default ?? mod) as unknown as (data: ArrayBuffer) => BookLike;
        if (cancelado || !containerRef.current) return;

        containerRef.current.replaceChildren();
        book = ePub(buffer.slice(0));
        book.on?.("openFailed", reportarFalha);
        rendition = book.renderTo(containerRef.current, {
          width: "100%",
          height: "100%",
          spread: "none",
        });
        rendition.on?.("displayError", reportarFalha);
        renditionRef.current = rendition;
        await rendition.display();
        if (!cancelado) {
          setPronto(true);
        }
      } catch {
        if (!cancelado) {
          setErro(true);
        }
      }
    }

    setErro(false);
    setPronto(false);
    renditionRef.current = null;
    void iniciar();

    return () => {
      cancelado = true;
      book?.off?.("openFailed", reportarFalha);
      rendition?.off?.("displayError", reportarFalha);
      try {
        rendition?.destroy?.();
      } catch {
        // Ignorar erros de cleanup
      }
      try {
        book?.destroy?.();
      } catch {
        // Ignorar erros de cleanup
      }
      if (renditionRef.current === rendition) renditionRef.current = null;
    };
  }, [buffer, tentativa, erro]);

  const navegar = (acao: "prev" | "next") => {
    const atual = renditionRef.current;
    if (!atual) return;
    try {
      const operacao = atual[acao]();
      void operacao?.catch(() => {
        if (renditionRef.current === atual) {
          setErro(true);
        }
      });
    } catch {
      if (renditionRef.current === atual) {
        setErro(true);
      }
    }
  };

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {erro ? (
        <div
          className="flex flex-col items-start gap-3 border-l-[3px] border-signal bg-paper-2 p-4 text-[13.5px] text-ink"
        >
          <p role="alert">{t("livro.leitor.epub_vazio")}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="m-button m-button--quiet"
              onClick={() => {
                setErro(false);
                setPronto(false);
                setTentativa((n) => n + 1);
              }}
            >
              {t("livro.erro.tentar_de_novo")}
            </button>
            {onDownload ? (
              <button
                type="button"
                className="m-button m-button--secondary"
                onClick={onDownload}
              >
                {t("livro.downloads.epub")}
              </button>
            ) : urlDownload ? (
              <a href={urlDownload} className="m-button m-button--secondary">
                {t("livro.downloads.epub")}
              </a>
            ) : null}
          </div>
        </div>
      ) : (
        <>
          {!pronto ? (
            <p role="status" aria-live="polite" className="py-3 font-mono text-[12px] text-ink-3">
              {t("livro.leitor.carregando")}
            </p>
          ) : null}
          <div
            ref={containerRef}
            aria-busy={!pronto}
            className="min-h-[380px] w-full overflow-hidden rounded-[2px] border border-rule bg-paper"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              className="m-button m-button--quiet"
              disabled={!pronto}
              onClick={() => navegar("prev")}
            >
              {t("livro.leitor.anterior")}
            </button>
            <button
              type="button"
              className="m-button m-button--quiet"
              disabled={!pronto}
              onClick={() => navegar("next")}
            >
              {t("livro.leitor.proxima")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
