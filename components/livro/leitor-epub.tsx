"use client";

import { useEffect, useRef, useState } from "react";

import type { ChavesDaTela } from "@/lib/i18n";

type Props = {
  /** Dados binários do EPUB já carregados via proxy same-origin. */
  buffer: ArrayBuffer;
  textos: ChavesDaTela;
  className?: string;
};

type RenditionLike = {
  display: () => Promise<void>;
  prev: () => Promise<void>;
  next: () => Promise<void>;
  destroy?: () => void;
};

type BookLike = {
  renderTo: (element: HTMLElement, options: Record<string, unknown>) => RenditionLike;
  destroy?: () => void;
};

/**
 * Leitor EPUB client-only carregado com `dynamic(..., { ssr: false })` (AD-52).
 * Recebe `ArrayBuffer` já obtido da rota proxy `/api/pedidos/[id]/livro/epub?modo=ler`
 * para evitar falhas de CORS do Storage no `epubjs`.
 */
export default function LeitorEpub({ buffer, textos, className = "" }: Props) {
  const t = (chave: string) => textos[chave] ?? chave;
  const containerRef = useRef<HTMLDivElement>(null);
  const renditionRef = useRef<RenditionLike | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cancelado = false;
    let book: BookLike | null = null;

    async function iniciar() {
      try {
        const mod = await import("epubjs");
        const ePub = (mod.default ?? mod) as unknown as (data: ArrayBuffer) => BookLike;
        if (cancelado || !containerRef.current) return;

        containerRef.current.innerHTML = "";
        book = ePub(buffer.slice(0));
        const rendition = book.renderTo(containerRef.current, {
          width: "100%",
          height: "100%",
          spread: "none",
        });
        renditionRef.current = rendition;
        await rendition.display();
      } catch {
        if (!cancelado) setErro(true);
      }
    }

    setErro(false);
    void iniciar();

    return () => {
      cancelado = true;
      try {
        renditionRef.current?.destroy?.();
        book?.destroy?.();
      } catch {
        // Ignorar erros de cleanup
      }
      renditionRef.current = null;
    };
  }, [buffer]);

  if (erro) {
    return (
      <div
        role="alert"
        className="border-l-[3px] border-signal bg-paper-2 p-4 text-[13.5px] text-ink"
      >
        {t("livro.leitor.epub_vazio")}
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div
        ref={containerRef}
        className="min-h-[380px] w-full overflow-hidden rounded-[2px] border border-rule bg-paper"
      />
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className="m-button m-button--quiet"
          onClick={() => void renditionRef.current?.prev().catch(() => setErro(true))}
        >
          {t("livro.leitor.anterior")}
        </button>
        <button
          type="button"
          className="m-button m-button--quiet"
          onClick={() => void renditionRef.current?.next().catch(() => setErro(true))}
        >
          {t("livro.leitor.proxima")}
        </button>
      </div>
    </div>
  );
}
