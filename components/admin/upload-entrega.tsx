"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  abrirArquivoEntrega,
  registarEntrega,
  solicitarUploadEntrega,
} from "@/actions/admin";
import type { ArquivoEntrega } from "@/lib/admin/leitura";
import { dataDaEditora, preencher } from "@/lib/i18n";

const LIMITE_BYTES = 50_000_000;

type FormatoEntrega = "pdf" | "epub" | "docx";
type TipoEntrega = "blueprint" | "livro";

type RegistroPendente = {
  pedidoId: string;
  tipo: TipoEntrega;
  formato: FormatoEntrega;
  caminho: string;
  nomeOriginal: string;
  tamanhoBytes: number;
};

const MIME_POR_FORMATO: Record<FormatoEntrega, string> = {
  pdf: "application/pdf",
  epub: "application/epub+zip",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

type Props = {
  pedidoId: string;
  estadoPedido: string;
  incluiCriacao?: boolean;
  livroPublicadoEm: string | null;
  arquivos: ArquivoEntrega[];
  textos: Record<string, string>;
};

function formatarPeso(bytes: number): string {
  if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1_000))} KB`;
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

function extrairExtensao(nome: string): string {
  const partes = nome.trim().toLowerCase().split(".");
  return partes.length >= 2 ? (partes[partes.length - 1] ?? "") : "";
}

export function UploadEntrega({
  pedidoId,
  estadoPedido,
  incluiCriacao = true,
  livroPublicadoEm,
  arquivos,
  textos,
}: Props) {
  const router = useRouter();
  const [pendenteAbrir, iniciarAbrir] = useTransition();
  const [fase, setFase] = useState<"idle" | "enviando" | "registando">("idle");
  const [nomeAtivo, setNomeAtivo] = useState<string>("");
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [registroPendente, setRegistroPendente] = useState<RegistroPendente | null>(null);
  const [publicadoLocal, setPublicadoLocal] = useState<boolean>(Boolean(livroPublicadoEm));
  const inputBlueprintRef = useRef<HTMLInputElement>(null);

  const t = (chave: string) => textos[chave] ?? chave;

  const blueprints = arquivos.filter((a) => a.tipo === "blueprint");
  const livros = arquivos.filter((a) => a.tipo === "livro");
  const cancelado = estadoPedido === "cancelado";
  const antesPagamento = estadoPedido === "pendente" || estadoPedido === "em_analise";
  const aposAprovacao = estadoPedido === "aprovado" || estadoPedido === "concluido";
  const podeEnviarLivro = !cancelado && aposAprovacao && incluiCriacao;

  async function executarRegistro(dados: RegistroPendente) {
    setFase("registando");
    setFeedback(null);
    const jaPublicado = Boolean(livroPublicadoEm) || publicadoLocal;
    try {
      const reg = await registarEntrega(dados);
      if (!reg.ok) {
        setRegistroPendente(dados);
        setFeedback({ tipo: "erro", texto: t(reg.chave) });
        return;
      }
      setRegistroPendente(null);
      if (dados.tipo === "livro" && reg.publicado) {
        setPublicadoLocal(true);
      }
      const mensagem =
        dados.tipo === "livro" && reg.publicado
          ? jaPublicado
            ? t("admin.upload.sucesso_livro_nova_versao")
            : t(reg.chave)
          : t(reg.chave);
      setFeedback({ tipo: "ok", texto: mensagem });
      router.refresh();
    } catch {
      setRegistroPendente(dados);
      setFeedback({ tipo: "erro", texto: t("erros.erro_desconhecido") });
    } finally {
      setFase("idle");
    }
  }

  async function enviarFicheiro(tipo: TipoEntrega, formatoEsperado: FormatoEntrega | null, file: File) {
    setFeedback(null);
    setRegistroPendente(null);

    const ext = extrairExtensao(file.name);
    const aceitos = tipo === "blueprint" ? ["pdf"] : formatoEsperado ? [formatoEsperado] : ["pdf", "epub", "docx"];

    if (!aceitos.includes(ext)) {
      setFeedback({
        tipo: "erro",
        texto: preencher(t("admin.upload.erro_extensao"), { aceites: aceitos.join(", ") }),
      });
      return;
    }

    if (file.size <= 0) {
      setFeedback({
        tipo: "erro",
        texto: t("erros.estado_invalido"),
      });
      return;
    }

    if (file.size > LIMITE_BYTES) {
      setFeedback({
        tipo: "erro",
        texto: preencher(t("admin.upload.erro_tamanho"), { peso: formatarPeso(file.size) }),
      });
      return;
    }

    setNomeAtivo(file.name);
    setFase("enviando");

    try {
      const auth = await solicitarUploadEntrega({
        pedidoId,
        tipo,
        formato: ext,
        tamanhoBytes: file.size,
        nomeOriginal: file.name,
      });

      if (!auth.ok) {
        setFase("idle");
        setFeedback({ tipo: "erro", texto: t(auth.chave) });
        return;
      }

      const putRes = await fetch(auth.signedUrl, {
        method: "PUT",
        headers: {
          "Content-Type": MIME_POR_FORMATO[auth.formato],
        },
        body: file,
      });

      if (!putRes.ok) {
        setFase("idle");
        setFeedback({ tipo: "erro", texto: t("admin.upload.erro_put") });
        return;
      }

      await executarRegistro({
        pedidoId,
        tipo,
        formato: auth.formato,
        caminho: auth.caminho,
        nomeOriginal: file.name,
        tamanhoBytes: file.size,
      });
    } catch {
      setFase("idle");
      setFeedback({ tipo: "erro", texto: t("admin.upload.erro_put") });
    }
  }

  function aoAbrir(arquivoId: string) {
    setFeedback(null);
    iniciarAbrir(async () => {
      try {
        const res = await abrirArquivoEntrega(arquivoId);
        if (!res.ok || !res.url) {
          setFeedback({ tipo: "erro", texto: t(res.chave) });
          return;
        }
        window.open(res.url, "_blank", "noopener,noreferrer");
      } catch {
        setFeedback({ tipo: "erro", texto: t("erros.erro_desconhecido") });
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {feedback ? (
        <div
          role={feedback.tipo === "erro" ? "alert" : "status"}
          className={`flex flex-wrap items-center justify-between gap-3 border-s-[3px] px-4 py-3 text-sm ${
            feedback.tipo === "erro"
              ? "border-signal bg-paper-2 text-signal-text"
              : "border-ink bg-paper-2 text-ink"
          }`}
        >
          <span>{feedback.texto}</span>
          {registroPendente ? (
            <button
              type="button"
              onClick={() => executarRegistro(registroPendente)}
              disabled={fase !== "idle"}
              className="min-h-9 rounded-[2px] border border-ink px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink hover:bg-ink hover:text-paper disabled:opacity-55"
            >
              {t("admin.upload.tentar_registar")}
            </button>
          ) : null}
        </div>
      ) : null}

      {fase !== "idle" ? (
        <div role="status" className="rounded-[2px] border border-rule bg-paper-2 px-4 py-3 font-mono text-xs text-ink-2">
          {fase === "enviando"
            ? preencher(t("admin.upload.enviando"), { nome: nomeAtivo })
            : t("admin.upload.registando")}
        </div>
      ) : null}

      <section className="rounded-[2px] border border-rule bg-paper-2 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-label text-ink-3">{t("admin.upload.titulo_blueprint")}</h2>
          {!cancelado && !aposAprovacao && !antesPagamento ? (
            <>
              <input
                ref={inputBlueprintRef}
                type="file"
                accept=".pdf,application/pdf"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void enviarFicheiro("blueprint", "pdf", f);
                }}
              />
              <button
                type="button"
                disabled={fase !== "idle"}
                onClick={() => inputBlueprintRef.current?.click()}
                className="min-h-10 rounded-[2px] border border-ink px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink hover:bg-ink hover:text-paper disabled:opacity-55"
              >
                {t("admin.upload.escolher_pdf")}
              </button>
            </>
          ) : aposAprovacao ? (
            <span className="font-mono text-[10.5px] text-ink-3">{t("admin.upload.apos_aprovacao")}</span>
          ) : null}
        </div>

        {blueprints.length === 0 ? (
          <p className="font-mono text-sm text-ink-3">{t("admin.upload.sem_blueprint")}</p>
        ) : (
          <ul className="divide-y divide-rule">
            {blueprints.map((arq, idx) => (
              <li key={arq.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="flex flex-col gap-0.5">
                  <span className={`font-mono text-sm ${idx === 0 ? "font-medium text-ink" : "text-ink-3"}`}>
                    {arq.nome_original}
                  </span>
                  <span className="font-mono text-[11px] text-ink-3">
                    {idx === 0 ? t("admin.upload.versao_atual") : t("admin.upload.versao_anterior")} ·{" "}
                    {dataDaEditora(arq.criado_em)} · {formatarPeso(arq.tamanho_bytes)}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={pendenteAbrir}
                  onClick={() => aoAbrir(arq.id)}
                  className="min-h-9 rounded-[2px] border border-rule-2 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink hover:border-ink disabled:opacity-55"
                >
                  {t("admin.upload.abrir")}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {podeEnviarLivro ? (
        <section className="rounded-[2px] border border-rule bg-paper-2 p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-label text-ink-3">{t("admin.upload.titulo_livro")}</h2>
            <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2">
              {livroPublicadoEm
                ? `${t("admin.upload.livro_publicado")} · ${dataDaEditora(livroPublicadoEm)}`
                : t("admin.upload.livro_incompleto")}
            </span>
          </div>
          <ul className="divide-y divide-rule">
            {(["pdf", "epub", "docx"] as const).map((fmt) => {
              const arq = livros.find((l) => l.formato === fmt);
              return (
                <li key={fmt} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-ink">
                      {fmt}
                    </span>
                    <span className="font-mono text-[11px] text-ink-3">
                      {arq ? `${arq.nome_original} · ${formatarPeso(arq.tamanho_bytes)}` : t("admin.upload.formato_pendente")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {arq ? (
                      <button
                        type="button"
                        disabled={pendenteAbrir}
                        onClick={() => aoAbrir(arq.id)}
                        className="min-h-9 rounded-[2px] border border-rule-2 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink hover:border-ink disabled:opacity-55"
                      >
                        {t("admin.upload.abrir")}
                      </button>
                    ) : null}
                    <label
                      className={`min-h-9 rounded-[2px] border border-ink px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink ${
                        fase !== "idle"
                          ? "cursor-not-allowed opacity-55"
                          : "cursor-pointer hover:bg-ink hover:text-paper"
                      }`}
                    >
                      {preencher(t("admin.upload.escolher_formato"), { formato: fmt.toUpperCase() })}
                      <input
                        type="file"
                        accept={`.${fmt}`}
                        disabled={fase !== "idle"}
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (f) void enviarFicheiro("livro", fmt, f);
                        }}
                      />
                    </label>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
