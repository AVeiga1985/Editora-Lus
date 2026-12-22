"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { aprovarBlueprint, enviarRevisaoBlueprint } from "@/actions/blueprint";
import type { ResumoDoBlueprint } from "@/lib/blueprint/leitura";
import { dataDaEditora, preencher, type ChavesDaTela } from "@/lib/i18n";

import {
  MarkdownBlueprintViewer,
  type MarcacaoLocal,
} from "./markdown-viewer";

export type EspacoDoBlueprintProps = {
  resumo: ResumoDoBlueprint;
  urlAssinada?: string | null;
  textos: ChavesDaTela;
};

const MAX_COMENTARIO = 2000;

/**
 * Etapa Blueprint no Espaço do Autor (E03 S1 + S2).
 * Exibe o Markdown estruturado do blueprint, permite marcações ancoradas,
 * comentário geral, envio de até 2 rodadas de revisão e aprovação via <dialog>.
 */
export function EspacoDoBlueprint({ resumo, textos }: EspacoDoBlueprintProps) {
  const router = useRouter();
  const t = (chave: string) => textos[chave] ?? chave;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const [rascunho, setRascunho] = useState<MarcacaoLocal[]>([]);
  const [mostrarGeral, setMostrarGeral] = useState(false);
  const [comentarioGeral, setComentarioGeral] = useState("");
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [enviando, iniciarEnvio] = useTransition();
  const [aprovando, iniciarAprovacao] = useTransition();

  const aprovado = Boolean(resumo.aprovado_em || resumo.estado === "aprovado");
  const emRevisao = resumo.revisao_aberta;
  const esgotadas = resumo.revisoes_restantes <= 0;
  const podeEditar = !aprovado && !emRevisao && !esgotadas;
  const podeAprovar = !aprovado && !emRevisao;

  const marcacoesHistorico = useMemo<MarcacaoLocal[]>(() => {
    const revisoes = resumo.revisoes ?? [];
    const versaoAtualId = resumo.versao_atual?.id ?? null;
    const lista: MarcacaoLocal[] = [];
    for (const rev of revisoes) {
      for (const a of rev.anotacoes ?? []) {
        if (versaoAtualId && a.versao_id && a.versao_id !== versaoAtualId) continue;
        lista.push({
          ...a,
          chaveLocal: a.id ?? `rev-${rev.rodada}-${a.bloco_indice}-${a.offset_inicio}`,
          rascunho: false,
          rodada: rev.rodada,
        });
      }
    }
    return lista;
  }, [resumo.revisoes, resumo.versao_atual?.id]);

  const todasMarcacoes = useMemo(
    () => [...marcacoesHistorico, ...rascunho],
    [marcacoesHistorico, rascunho],
  );

  const estadoChave = aprovado
    ? "blueprint.estado.aprovado"
    : emRevisao
      ? "blueprint.estado.em_revisao"
      : "blueprint.estado.publicado";

  const textoRevisoes = esgotadas
    ? t("blueprint.revisoes.esgotadas")
    : resumo.revisoes_restantes === 1
      ? t("blueprint.revisoes.restaUma")
      : preencher(t("blueprint.revisoes.restam"), { n: resumo.revisoes_restantes });

  const publicadoEm =
    resumo.versao_atual?.publicado_em ??
    resumo.blueprint_publicado_em ??
    resumo.arquivo?.criado_em ??
    null;

  function aoAdicionar(nova: Omit<MarcacaoLocal, "chaveLocal" | "rascunho">) {
    setRascunho((prev) => [
      ...prev,
      {
        ...nova,
        chaveLocal: `rascunho-${crypto.randomUUID()}`,
        rascunho: true,
      },
    ]);
    setFeedback(null);
  }

  function aoEditar(chaveLocal: string, comentario: string) {
    setRascunho((prev) =>
      prev.map((m) => (m.chaveLocal === chaveLocal ? { ...m, comentario } : m)),
    );
  }

  function aoRemover(chaveLocal: string) {
    setRascunho((prev) => prev.filter((m) => m.chaveLocal !== chaveLocal));
  }

  function aoEnviarRevisao() {
    setFeedback(null);
    const geralLimpo = comentarioGeral.trim();
    if (geralLimpo.length > MAX_COMENTARIO) {
      setFeedback({ tipo: "erro", texto: t("erros.comentario_invalido") });
      return;
    }
    if (rascunho.length === 0 && geralLimpo.length === 0) {
      setFeedback({ tipo: "erro", texto: t("erros.comentario_invalido") });
      return;
    }

    iniciarEnvio(async () => {
      try {
        const res = await enviarRevisaoBlueprint(
          resumo.pedido_id,
          geralLimpo || null,
          rascunho.map((m) => ({
            bloco_indice: m.bloco_indice,
            trecho: m.trecho,
            offset_inicio: m.offset_inicio,
            offset_fim: m.offset_fim,
            comentario: m.comentario,
          })),
        );
        if (!res.ok) {
          setFeedback({ tipo: "erro", texto: t(res.chave) });
          return;
        }
        setRascunho([]);
        setComentarioGeral("");
        setMostrarGeral(false);
        setFeedback({ tipo: "ok", texto: t("blueprint.revisao.enviada") });
        router.refresh();
      } catch {
        setFeedback({ tipo: "erro", texto: t("erros.erro_desconhecido") });
      }
    });
  }

  function aoConfirmarAprovacao() {
    setFeedback(null);
    iniciarAprovacao(async () => {
      try {
        const res = await aprovarBlueprint(resumo.pedido_id);
        dialogRef.current?.close();
        if (!res.ok) {
          setFeedback({ tipo: "erro", texto: t(res.chave) });
          return;
        }
        setFeedback({ tipo: "ok", texto: t("blueprint.aprovacao.sucesso") });
        router.refresh();
      } catch {
        dialogRef.current?.close();
        setFeedback({ tipo: "erro", texto: t("erros.erro_desconhecido") });
      }
    });
  }

  return (
    <section className="flex flex-col gap-6" aria-labelledby="blueprint-secao-titulo">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-[2px] border border-rule bg-paper-2 p-5">
        <div className="flex flex-col gap-1.5">
          <h2
            id="blueprint-secao-titulo"
            className="font-voice text-[clamp(20px,3vw,24px)] font-medium leading-[1.2] tracking-[-0.02em] text-ink"
          >
            {t("blueprint.titulo")}
          </h2>
          <p className="font-voice text-[14px] text-ink-2">{t("blueprint.subtitulo")}</p>
          {publicadoEm ? (
            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-3 tabular-nums">
              {preencher(t("blueprint.publicadoEm"), { data: dataDaEditora(publicadoEm) })}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-rule-2 bg-paper px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                emRevisao ? "bg-signal" : "bg-ink"
              }`}
            />
            {t(estadoChave)}
          </span>
          {!aprovado ? (
            <p className="font-mono text-[12px] text-ink-2 tabular-nums" role="status">
              {textoRevisoes}
            </p>
          ) : null}
        </div>
      </div>

      {aprovado ? (
        <div
          role="status"
          className="rounded-[2px] border border-ink bg-paper-2 p-5 font-voice text-[15px] text-ink"
        >
          <p className="font-medium">{t("blueprint.aprovacao.carimbo")}</p>
          <p className="mt-1 text-[14px] text-ink-2">{t("blueprint.aprovacao.promessa48h")}</p>
        </div>
      ) : null}

      {emRevisao ? (
        <div
          role="status"
          className="rounded-[2px] border border-signal bg-paper-2 p-4 font-voice text-[14px] text-ink"
        >
          {t("blueprint.revisao.aguardandoEquipe")}
        </div>
      ) : null}

      {feedback ? (
        <div
          role={feedback.tipo === "erro" ? "alert" : "status"}
          className={`border-s-[3px] px-4 py-3 text-sm ${
            feedback.tipo === "erro"
              ? "border-signal bg-paper-2 text-signal-text"
              : "border-ink bg-paper-2 text-ink"
          }`}
        >
          {feedback.texto}
        </div>
      ) : null}

      {resumo.versao_atual?.conteudo_md ? (
        <MarkdownBlueprintViewer
          conteudoMd={resumo.versao_atual.conteudo_md}
          modo={podeEditar ? "editar" : "leitura"}
          marcacoes={todasMarcacoes}
          onAdicionar={aoAdicionar}
          onEditar={aoEditar}
          onRemover={aoRemover}
          textos={textos}
        />
      ) : (
        <div
          role="status"
          className="rounded-[2px] border border-dashed border-rule-2 bg-paper-2 p-6 font-voice text-[14px] text-ink-2"
        >
          {t("blueprint.viewer.semArquivo")}
        </div>
      )}

      {!aprovado ? (
        <div className="flex flex-col gap-4 rounded-[2px] border border-rule bg-paper-2 p-5">
          {podeEditar ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-ink-2 tabular-nums">
                  {rascunho.length > 0
                    ? preencher(t("blueprint.rascunho.contagem"), { n: rascunho.length })
                    : t("blueprint.rascunho.vazio")}
                </p>
                <button
                  type="button"
                  onClick={() => setMostrarGeral((prev) => !prev)}
                  className="rounded-[2px] border border-rule-2 bg-paper px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink hover:border-ink"
                >
                  {t("blueprint.revisao.comentarioGeral")}
                </button>
              </div>

              {mostrarGeral ? (
                <div className="flex flex-col gap-1.5">
                  <textarea
                    value={comentarioGeral}
                    onChange={(e) => setComentarioGeral(e.target.value)}
                    rows={3}
                    maxLength={MAX_COMENTARIO + 1}
                    placeholder={t("blueprint.revisao.comentarioGeralPlaceholder")}
                    aria-label={t("blueprint.revisao.comentarioGeral")}
                    className="w-full rounded-[2px] border border-rule-2 bg-paper p-2.5 font-voice text-[14px] text-ink focus:border-ink focus:outline-none"
                  />
                  <span className="self-end font-mono text-[10px] tabular-nums text-ink-3">
                    {comentarioGeral.trim().length}/{MAX_COMENTARIO}
                  </span>
                </div>
              ) : null}
            </>
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-3">
            {podeEditar ? (
              <button
                type="button"
                disabled={enviando || (rascunho.length === 0 && comentarioGeral.trim().length === 0)}
                onClick={aoEnviarRevisao}
                className="min-h-11 rounded-[2px] border border-ink bg-paper px-4 py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink hover:bg-ink hover:text-paper disabled:opacity-50"
              >
                {enviando
                  ? t("blueprint.revisao.enviando")
                  : t("blueprint.revisao.enviar")}
              </button>
            ) : null}

            <button
              ref={triggerRef}
              type="button"
              disabled={!podeAprovar || aprovando}
              onClick={() => dialogRef.current?.showModal()}
              className="min-h-11 rounded-[2px] bg-accent-fill px-5 py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-accent-ink disabled:opacity-50"
            >
              {t("blueprint.aprovacao.botao")}
            </button>
          </div>
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        onClose={() => triggerRef.current?.focus()}
        aria-labelledby="aprovar-blueprint-titulo"
        className="w-full max-w-[440px] rounded-[2px] border border-ink bg-paper p-6 text-ink shadow-[6px_6px_0_var(--ink)] backdrop:bg-ink/40"
      >
        <h3 id="aprovar-blueprint-titulo" className="font-voice text-2xl font-medium">
          {t("blueprint.aprovacao.dialogTitulo")}
        </h3>
        <p className="mt-2 font-voice text-[14px] text-ink-2">
          {t("blueprint.aprovacao.dialogAviso")}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            className="min-h-11 rounded-[2px] border border-rule-2 px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink"
          >
            {t("comum.cancelar")}
          </button>
          <button
            type="button"
            disabled={aprovando}
            onClick={aoConfirmarAprovacao}
            className="min-h-11 rounded-[2px] bg-accent-fill px-4 py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-accent-ink disabled:opacity-55"
          >
            {aprovando
              ? t("blueprint.aprovacao.aprovando")
              : t("blueprint.aprovacao.confirmar")}
          </button>
        </div>
      </dialog>
    </section>
  );
}
