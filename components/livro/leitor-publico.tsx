"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import Dialogo from "@/components/chrome/dialogo";
import type { ChavesDaTela } from "@/lib/i18n";

const LeitorEpub = dynamic(() => import("./leitor-epub"), {
  ssr: false,
});

export type FormatoPublicoDisponivel = "pdf" | "epub";

type Props = {
  token: string;
  titulo?: string | null;
  publicadoEmLabel: string;
  formatosDisponiveis: FormatoPublicoDisponivel[];
  textos: ChavesDaTela;
};

/**
 * Leitor público permanente (`/l/[token]`, E04-REQ-06, E04-REQ-13, AD-52, AD-53).
 * - Nunca armazena URLs assinadas em estado: aponta sempre para `/l/[token]/arquivo/[formato]?modo=...`.
 * - Exibe apenas `pdf` e `epub` disponíveis (nunca `docx`).
 * - Inicializa no único formato disponível quando o outro faltar.
 */
export default function LeitorPublico({
  token,
  titulo,
  publicadoEmLabel,
  formatosDisponiveis,
  textos,
}: Props) {
  const t = useCallback((chave: string) => textos[chave] ?? chave, [textos]);

  const temPdf = formatosDisponiveis.includes("pdf");
  const temEpub = formatosDisponiveis.includes("epub");

  const formatoInicial = useMemo<FormatoPublicoDisponivel | null>(() => {
    if (temPdf) return "pdf";
    if (temEpub) return "epub";
    return null;
  }, [temPdf, temEpub]);

  const [formatoAtivo, setFormatoAtivo] = useState<FormatoPublicoDisponivel | null>(formatoInicial);
  const formatoEfetivo: FormatoPublicoDisponivel | null =
    formatoAtivo && formatosDisponiveis.includes(formatoAtivo) ? formatoAtivo : formatoInicial;
  const [telaCheia, setTelaCheia] = useState(false);
  const [epubBuffer, setEpubBuffer] = useState<ArrayBuffer | null>(null);
  const [carregandoEpub, setCarregandoEpub] = useState(false);
  const [erroEpub, setErroEpub] = useState<string | null>(null);
  const [tentativaEpub, setTentativaEpub] = useState(0);

  const botaoTelaCheiaRef = useRef<HTMLButtonElement>(null);

  const tokenEncoded = encodeURIComponent(token);
  const pdfLerUrl = `/l/${tokenEncoded}/arquivo/pdf?modo=ler`;
  const pdfDownloadUrl = `/l/${tokenEncoded}/arquivo/pdf?modo=download`;
  const epubLerUrl = `/l/${tokenEncoded}/arquivo/epub?modo=ler`;
  const epubDownloadUrl = `/l/${tokenEncoded}/arquivo/epub?modo=download`;

  useEffect(() => {
    if (formatoEfetivo !== "epub" || !temEpub) return;

    let cancelado = false;
    const controller = new AbortController();

    async function carregarEpub() {
      setCarregandoEpub(true);
      setErroEpub(null);
      try {
        const resp = await fetch(epubLerUrl, {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!resp.ok) {
          let chave = "erros.storage_indisponivel";
          try {
            const json = (await resp.json()) as { chave_i18n?: string };
            if (json.chave_i18n) chave = json.chave_i18n;
          } catch {
            // mantém erro padrão
          }
          if (!cancelado) {
            setEpubBuffer(null);
            setErroEpub(t(chave));
          }
          return;
        }

        const buffer = await resp.arrayBuffer();
        if (!cancelado) {
          setEpubBuffer(buffer);
        }
      } catch {
        if (!cancelado && !controller.signal.aborted) {
          setEpubBuffer(null);
          setErroEpub(t("erros.storage_indisponivel"));
        }
      } finally {
        if (!cancelado) setCarregandoEpub(false);
      }
    }

    void carregarEpub();

    return () => {
      cancelado = true;
      controller.abort();
    };
  }, [epubLerUrl, formatoEfetivo, t, temEpub, tentativaEpub]);

  const tentarDeNovoEpub = () => {
    setTentativaEpub((n) => n + 1);
  };

  const renderizarConteudoLeitor = (alturaClass: string) => {
    if (!formatoEfetivo) {
      return (
        <p className="py-8 text-[14px] text-ink-3">{t("livro.publico.sem_formatos")}</p>
      );
    }

    if (formatoEfetivo === "pdf" && temPdf) {
      return (
        <div className="flex flex-col gap-3">
          <iframe
            src={pdfLerUrl}
            title={t("livro.leitor.pdf_titulo")}
            className={`${alturaClass} w-full rounded-[2px] border border-rule bg-paper`}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13.5px] text-ink-3">
            <span>{t("livro.leitor.pdf_fallback")}</span>
            <a href={pdfDownloadUrl} className="m-button m-button--quiet">
              {t("livro.downloads.pdf")}
            </a>
          </div>
        </div>
      );
    }

    if (formatoEfetivo === "epub" && temEpub) {
      if (carregandoEpub) {
        return (
          <p className="py-8 font-mono text-[12px] text-ink-3">
            {t("livro.leitor.carregando")}
          </p>
        );
      }

      if (erroEpub) {
        return (
          <div className="flex flex-col items-start gap-3 border-l-[3px] border-signal bg-paper-2 p-4 text-[13.5px] text-ink">
            <p role="alert">{erroEpub}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="m-button m-button--quiet"
                onClick={tentarDeNovoEpub}
              >
                {t("livro.erro.tentar_de_novo")}
              </button>
              <a href={epubDownloadUrl} className="m-button m-button--secondary">
                {t("livro.downloads.epub")}
              </a>
            </div>
          </div>
        );
      }

      if (epubBuffer) {
        return (
          <LeitorEpub
            buffer={epubBuffer}
            textos={textos}
            urlDownload={epubDownloadUrl}
          />
        );
      }
    }

    return null;
  };

  return (
    <main className="mx-auto flex w-full max-w-[1140px] flex-1 flex-col gap-6 px-4 py-8 sm:px-5 sm:py-10">
      <section className="flex flex-col gap-2 border-b border-rule pb-6">
        <span className="m-label text-ink-3">{t("livro.publico.kicker")}</span>
        <h1 className="font-serif text-[clamp(30px,5vw,44px)] font-medium leading-[1.06] tracking-[-0.03em] text-ink">
          {titulo || t("livro.publico.titulo")}
        </h1>
        <p className="max-w-[56ch] text-[15.5px] leading-[1.6] text-ink-2">
          {t("livro.publico.subtitulo")}
        </p>
        <p className="font-mono text-[11px] text-ink-3">{publicadoEmLabel}</p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]">
        <section className="m-folha flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-3">
            <h2 className="m-label">{t("livro.publico.leitor.titulo")}</h2>

            <div className="flex flex-wrap items-center gap-2">
              {temPdf && temEpub ? (
                <nav
                  aria-label={t("livro.leitor.formato_nav")}
                  className="flex items-center gap-1"
                >
                  <button
                    type="button"
                    aria-pressed={formatoEfetivo === "pdf"}
                    onClick={() => setFormatoAtivo("pdf")}
                    className={`m-button m-button--quiet ${
                      formatoEfetivo === "pdf" ? "bg-ink text-paper" : ""
                    }`}
                  >
                    PDF
                  </button>
                  <button
                    type="button"
                    aria-pressed={formatoEfetivo === "epub"}
                    onClick={() => setFormatoAtivo("epub")}
                    className={`m-button m-button--quiet ${
                      formatoEfetivo === "epub" ? "bg-ink text-paper" : ""
                    }`}
                  >
                    EPUB
                  </button>
                </nav>
              ) : null}

              {formatoEfetivo ? (
                <button
                  ref={botaoTelaCheiaRef}
                  type="button"
                  onClick={() => setTelaCheia(true)}
                  className="m-button m-button--quiet"
                >
                  {t("livro.leitor.tela_cheia")}
                </button>
              ) : null}
            </div>
          </div>

          {!telaCheia ? renderizarConteudoLeitor("min-h-[540px]") : null}
        </section>

        <aside className="m-folha flex h-fit flex-col gap-4">
          <h2 className="m-label border-b border-rule pb-3">
            {t("livro.publico.downloads.titulo")}
          </h2>

          <div className="flex flex-col gap-2">
            {temPdf ? (
              <a href={pdfDownloadUrl} className="m-button m-button--primary text-center">
                {t("livro.downloads.pdf")}
              </a>
            ) : null}
            {temEpub ? (
              <a
                href={epubDownloadUrl}
                className={`m-button text-center ${
                  temPdf ? "m-button--secondary" : "m-button--primary"
                }`}
              >
                {t("livro.downloads.epub")}
              </a>
            ) : null}
            {!temPdf && !temEpub ? (
              <p className="text-[13.5px] text-ink-3">{t("livro.publico.sem_formatos")}</p>
            ) : null}
          </div>

          <p className="text-[13px] text-ink-3">{t("livro.publico.downloads.nota")}</p>
        </aside>
      </div>

      <Dialogo
        aberto={telaCheia}
        onFechar={() => setTelaCheia(false)}
        rotuloId="leitor-publico-tela-cheia-titulo"
        origem={botaoTelaCheiaRef}
      >
        <div className="flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-3 border-b border-rule pb-3">
            <h2 id="leitor-publico-tela-cheia-titulo" className="m-label">
              {t("livro.publico.leitor.titulo")}
            </h2>
            <button
              type="button"
              data-foco-inicial
              onClick={() => setTelaCheia(false)}
              className="m-button m-button--quiet"
            >
              {t("livro.leitor.fechar_tela_cheia")}
            </button>
          </div>
          {telaCheia ? renderizarConteudoLeitor("min-h-[70vh]") : null}
        </div>
      </Dialogo>
    </main>
  );
}
