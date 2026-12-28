"use client";

import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";

import { marcarLivroAberto } from "@/actions/livro";
import Dialogo from "@/components/chrome/dialogo";
import CelebracaoEstreia from "@/components/livro/celebracao-estreia";
import BotaoDeCopia from "@/components/pedido/botao-de-copia";
import type { FichaDoPedido } from "@/lib/dominio/pedido";
import type { ChavesDaTela } from "@/lib/i18n";

const LeitorEpub = dynamic(() => import("./leitor-epub"), { ssr: false });

export type FormatoDisponivel = "pdf" | "epub" | "docx";

type Props = {
  ficha: FichaDoPedido;
  formatosDisponiveis: FormatoDisponivel[];
  urlPublica: string | null;
  locale: string;
  textos: ChavesDaTela;
};

/**
 * Espaço de entrega, leitura, celebração e download do livro no painel do autor
 * (E04-REQ-03, 04, 05, 07, 12, 13, 16; AD-50, AD-52).
 *
 * Regras críticas:
 * - Primeira abertura é disparada exclusivamente por clique explícito em «Ler agora».
 * - `marcarLivroAberto` só executa após resposta `200` do arquivo (503 nunca grava abertura).
 * - Celebração aparece na primeira abertura mesmo com itens adicionais pendentes;
 *   carimbo `CONCLUÍDO` só aparece quando o pedido efetivamente transita para `concluido`.
 */
export function EspacoDoLivro({
  ficha,
  formatosDisponiveis,
  urlPublica,
  locale,
  textos,
}: Props) {
  const t = useCallback((chave: string) => textos[chave] ?? chave, [textos]);

  const formatosLeitura = formatosDisponiveis.filter(
    (f): f is "pdf" | "epub" => f === "pdf" || f === "epub",
  );
  const formatoInicial = formatosLeitura[0] ?? null;

  const [formatoAtivo, setFormatoAtivo] = useState<"pdf" | "epub" | null>(formatoInicial);
  const [livroAbertoEm, setLivroAbertoEm] = useState<string | null>(
    ficha.livro_aberto_em ?? null,
  );
  const [estadoPedido, setEstadoPedido] = useState<string>(ficha.estado);
  const [carregando, setCarregando] = useState(false);
  const [leitorAberto, setLeitorAberto] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [epubBuffer, setEpubBuffer] = useState<ArrayBuffer | null>(null);
  const [erroStorage, setErroStorage] = useState<string | null>(null);
  const [mostrarCelebracao, setMostrarCelebracao] = useState(false);
  const [mostrarEstreia, setMostrarEstreia] = useState(false);
  const [telaCheiaAberta, setTelaCheiaAberta] = useState(false);

  const btnTelaCheiaRef = useRef<HTMLButtonElement>(null);
  const reqIdRef = useRef(0);

  const carregarFormato = async (formato: "pdf" | "epub", dispararAbertura: boolean) => {
    const reqId = ++reqIdRef.current;
    setCarregando(true);
    setErroStorage(null);

    try {
      const resp = await fetch(
        `/api/pedidos/${ficha.id}/livro/${formato}?modo=ler`,
        { method: "GET", cache: "no-store" },
      );
      if (reqId !== reqIdRef.current) return;

      if (!resp.ok) {
        let chave = "erros.storage_indisponivel";
        try {
          const body = (await resp.json()) as { chave_i18n?: string };
          if (typeof body.chave_i18n === "string") chave = body.chave_i18n;
        } catch {
          // mantém erro padrão
        }
        if (reqId !== reqIdRef.current) return;
        setErroStorage(t(chave));
        return;
      }

      if (formato === "pdf") {
        const body = (await resp.json()) as { ok?: boolean; url?: string };
        if (reqId !== reqIdRef.current) return;
        if (!body.ok || !body.url) {
          setErroStorage(t("erros.storage_indisponivel"));
          return;
        }
        setPdfUrl(body.url);
      } else {
        const buffer = await resp.arrayBuffer();
        if (reqId !== reqIdRef.current) return;
        setEpubBuffer(buffer);
      }

      setFormatoAtivo(formato);
      setLeitorAberto(true);

      // AIDEV-NOTE: só grava abertura após resposta 200 bem-sucedida do arquivo
      if (dispararAbertura && !livroAbertoEm) {
        const resultado = await marcarLivroAberto(ficha.id);
        if (reqId !== reqIdRef.current) return;
        if (resultado.ok) {
          setLivroAbertoEm(resultado.livro_aberto_em || new Date().toISOString());
          setEstadoPedido(resultado.estado);
          if (resultado.primeira_abertura) {
            setMostrarCelebracao(true);
            setMostrarEstreia(true);
          }
        } else {
          setErroStorage(t(resultado.chave_i18n || "erros.storage_indisponivel"));
        }
      }
    } catch {
      if (reqId === reqIdRef.current) {
        setErroStorage(t("erros.storage_indisponivel"));
      }
    } finally {
      if (reqId === reqIdRef.current) {
        setCarregando(false);
      }
    }
  };

  const descarregar = async (formato: FormatoDisponivel) => {
    setErroStorage(null);
    try {
      const resp = await fetch(
        `/api/pedidos/${ficha.id}/livro/${formato}?modo=download`,
        { method: "GET", cache: "no-store" },
      );
      if (!resp.ok) {
        let chave = "erros.storage_indisponivel";
        try {
          const body = (await resp.json()) as { chave_i18n?: string };
          if (typeof body.chave_i18n === "string") chave = body.chave_i18n;
        } catch {
          // mantém erro padrão
        }
        setErroStorage(t(chave));
        return;
      }
      const body = (await resp.json()) as { ok?: boolean; url?: string; nome?: string };
      if (!body.ok || !body.url) {
        setErroStorage(t("erros.storage_indisponivel"));
        return;
      }
      const link = document.createElement("a");
      link.href = body.url;
      if (body.nome) link.download = body.nome;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setErroStorage(t("erros.storage_indisponivel"));
    }
  };

  const estaConcluido = estadoPedido === "concluido";
  const naoAberto = livroAbertoEm === null;

  const dataPublicado = ficha.livro_publicado_em
    ? new Intl.DateTimeFormat(locale === "pt" ? "pt-BR" : locale, {
        dateStyle: "short",
      }).format(new Date(ficha.livro_publicado_em))
    : "—";

  const renderizarLeitor = () => {
    if (carregando) {
      return (
        <div className="flex min-h-[240px] items-center justify-center rounded-[2px] border border-rule bg-paper p-6 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-3">
          {t("livro.leitor.carregando")}
        </div>
      );
    }

    if (formatoAtivo === "pdf" && pdfUrl) {
      return (
        <div className="flex flex-col gap-3">
          <iframe
            src={pdfUrl}
            title={t("livro.leitor.pdf_titulo")}
            className="min-h-[460px] w-full rounded-[2px] border border-rule bg-paper"
          />
          <p className="font-mono text-[10px] text-ink-3">{t("livro.leitor.pdf_fallback")}</p>
        </div>
      );
    }

    if (formatoAtivo === "epub" && epubBuffer) {
      return (
        <LeitorEpub
          buffer={epubBuffer}
          textos={textos}
          onDownload={() => void descarregar("epub")}
        />
      );
    }

    return null;
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Cabeçalho + Carimbo */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rule pb-5">
        <div>
          <h2 className="font-voice text-[clamp(24px,4vw,32px)] font-medium leading-[1.1] tracking-[-0.025em]">
            {t("livro.titulo")}
          </h2>
          <p className="mt-2 max-w-[52ch] text-ink-2">
            {naoAberto ? t("livro.subtitulo.nao_aberto") : t("livro.subtitulo.aberto")}
          </p>
        </div>
        <div
          className="whitespace-nowrap rounded-[2px] border-2 border-signal px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-signal-text -rotate-3"
        >
          {estaConcluido ? t("livro.carimbo.concluido") : t("livro.carimbo.publicado")}
        </div>
      </div>

      {/* Faixa editorial de estreia */}
      {mostrarEstreia ? (
        <div
          role="status"
          className="rounded-[2px] border border-rule border-l-[3px] border-l-signal bg-signal-soft px-5 py-4"
        >
          <span className="block font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-signal-text">
            {t(estaConcluido ? "livro.estreia.kicker" : "livro.celebracao.kicker")}
          </span>
          <p className="mt-1 text-[14.5px] text-ink">{t("livro.estreia.texto")}</p>
        </div>
      ) : null}

      {/* Alerta de storage */}
      {erroStorage ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 border-l-[3px] border-signal bg-paper-2 px-4 py-3 text-[13.5px] text-ink"
        >
          <span>{erroStorage}</span>
          {formatoAtivo ? (
            <button
              type="button"
              className="m-button m-button--quiet"
              onClick={() => void carregarFormato(formatoAtivo, naoAberto)}
            >
              {t("livro.erro.tentar_de_novo")}
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.62fr_1fr]">
        <div className="flex flex-col gap-5">
          {/* Bloco de leitura */}
          <section className="rounded-[2px] border border-rule bg-paper-2 p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-voice text-[clamp(20px,3vw,24px)] font-medium leading-[1.2] tracking-[-0.02em]">
                {t("livro.leitor.titulo")}
              </h3>
              {naoAberto ? (
                <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-signal px-2 py-1 font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-signal-text">
                  <span className="h-1.5 w-1.5 rounded-full bg-signal-text" aria-hidden="true" />
                  {t("livro.badge.nao_aberto")}
                </span>
              ) : null}
            </div>

            {formatosLeitura.length > 0 ? (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-rule bg-paper px-3 py-2">
                <div className="inline-flex gap-1" role="tablist" aria-label={t("livro.leitor.formato_nav")}>
                  {formatosLeitura.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      role="tab"
                      aria-selected={formatoAtivo === fmt}
                      className={`rounded-[2px] border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] ${
                        formatoAtivo === fmt
                          ? "border-ink bg-ink text-paper"
                          : "border-rule-2 bg-paper text-ink-2"
                      }`}
                      onClick={() => {
                        setFormatoAtivo(fmt);
                        if (leitorAberto) {
                          void carregarFormato(fmt, naoAberto);
                        }
                      }}
                    >
                      {fmt.toUpperCase()}
                    </button>
                  ))}
                </div>
                {leitorAberto ? (
                  <button
                    ref={btnTelaCheiaRef}
                    type="button"
                    className="m-button m-button--quiet"
                    onClick={() => setTelaCheiaAberta(true)}
                  >
                    {t("livro.leitor.tela_cheia")}
                  </button>
                ) : null}
              </div>
            ) : null}

            {!leitorAberto ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center gap-4 rounded-[2px] border border-rule bg-paper p-6 text-center">
                {formatoAtivo ? (
                  <button
                    type="button"
                    className="m-button m-button--primary"
                    disabled={carregando}
                    onClick={() => void carregarFormato(formatoAtivo, true)}
                  >
                    {carregando ? t("livro.leitor.carregando") : t("livro.leitor.ler_agora")}
                  </button>
                ) : (
                  <p className="text-[13.5px] text-ink-3">{t("livro.erro.formato_ausente")}</p>
                )}
              </div>
            ) : !telaCheiaAberta ? (
              renderizarLeitor()
            ) : null}
          </section>

          {/* Bloco de downloads e link permanente */}
          <section className="rounded-[2px] border border-rule bg-paper-2 p-6">
            <h3 className="font-voice text-[clamp(20px,3vw,24px)] font-medium leading-[1.2] tracking-[-0.02em]">
              {t("livro.downloads.titulo")}
            </h3>

            <div className="mt-4 flex flex-wrap gap-2.5">
              {formatosDisponiveis.includes("pdf") ? (
                <button
                  type="button"
                  className="m-button m-button--primary"
                  onClick={() => void descarregar("pdf")}
                >
                  {t("livro.downloads.pdf")}
                </button>
              ) : null}
              {formatosDisponiveis.includes("epub") ? (
                <button
                  type="button"
                  className="m-button"
                  onClick={() => void descarregar("epub")}
                >
                  {t("livro.downloads.epub")}
                </button>
              ) : null}
              {formatosDisponiveis.includes("docx") ? (
                <button
                  type="button"
                  className="m-button"
                  onClick={() => void descarregar("docx")}
                >
                  {t("livro.downloads.docx")}
                </button>
              ) : null}
            </div>

            {urlPublica ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-ink bg-paper px-3 py-2.5">
                <div className="min-w-0">
                  <span className="block font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-3">
                    {t("livro.link.rotulo")}
                  </span>
                  <span
                    id="livro-link-publico"
                    className="break-all font-mono text-[13px] text-ink"
                  >
                    {urlPublica}
                  </span>
                </div>
                <BotaoDeCopia
                  alvoId="livro-link-publico"
                  rotulo={t("livro.link.copiar")}
                  ariaLabel={t("livro.link.copiar_a11y")}
                  rotuloCopiado={t("livro.link.copiado")}
                  rotuloFalhou={t("livro.link.falhou")}
                  texto={urlPublica}
                />
              </div>
            ) : null}
          </section>
        </div>

        {/* Ficha da obra */}
        <aside className="rounded-[2px] border border-rule bg-paper-2 p-5">
          <h3 className="mb-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-ink-3">
            {t("livro.ficha.titulo")}
          </h3>
          <div className="flex justify-between gap-3 border-t border-rule py-2.5 text-[13.5px]">
            <span className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-3">
              {t("livro.ficha.pedido")}
            </span>
            <span className="font-mono text-[13px] tabular-nums">#{ficha.numero ?? "—"}</span>
          </div>
          <div className="flex justify-between gap-3 border-t border-rule py-2.5 text-[13.5px]">
            <span className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-3">
              {t("livro.ficha.estado")}
            </span>
            <span className="font-mono text-[13px]">
              {t(estaConcluido ? "livro.carimbo.concluido" : "livro.carimbo.publicado")}
            </span>
          </div>
          <div className="flex justify-between gap-3 border-t border-rule py-2.5 text-[13.5px]">
            <span className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-3">
              {t("livro.ficha.publicado_em")}
            </span>
            <span className="font-mono text-[13px] tabular-nums">{dataPublicado}</span>
          </div>
          <div className="flex justify-between gap-3 border-t border-rule py-2.5 text-[13.5px]">
            <span className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-3">
              {t("livro.ficha.formatos")}
            </span>
            <span className="font-mono text-[13px]">
              {formatosDisponiveis.map((f) => f.toUpperCase()).join(" · ") || "—"}
            </span>
          </div>
        </aside>
      </div>

      {/* Leitor em tela cheia (<dialog> nativo com retorno de foco) */}
      <Dialogo
        aberto={telaCheiaAberta}
        onFechar={() => setTelaCheiaAberta(false)}
        rotuloId="leitor-tela-cheia-titulo"
        origem={btnTelaCheiaRef}
      >
        <div className="flex w-[min(900px,88vw)] flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 id="leitor-tela-cheia-titulo" className="font-voice text-[20px] font-medium">
              {t("livro.leitor.titulo")}
            </h2>
            <button
              type="button"
              data-foco-inicial
              className="m-button m-button--quiet"
              onClick={() => setTelaCheiaAberta(false)}
            >
              {t("livro.leitor.fechar_tela_cheia")}
            </button>
          </div>
          {telaCheiaAberta ? renderizarLeitor() : null}
        </div>
      </Dialogo>

      {/* Celebração da primeira abertura */}
      <CelebracaoEstreia
        visivel={mostrarCelebracao}
        onFechar={() => setMostrarCelebracao(false)}
        textos={textos}
      />
    </div>
  );
}
