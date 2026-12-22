"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  abrirComprovante,
  confirmarPagamento,
  entregarServico,
  reenviarAviso,
} from "@/actions/admin";
import { publicarBlueprintMarkdown } from "@/actions/blueprint";
import { UploadEntrega } from "@/components/admin/upload-entrega";
import {
  MarkdownBlueprintViewer,
  type MarcacaoLocal,
} from "@/components/blueprint/markdown-viewer";
import type {
  ArquivoEntrega,
  ItemOperacao,
  LinhaOperacao,
  RespostaDoBriefing,
} from "@/lib/admin/leitura";
import type { ResumoDoBlueprint } from "@/lib/blueprint/leitura";
import { dataDaEditora, preencher } from "@/lib/i18n";

type Props = {
  pedido: LinhaOperacao;
  itens: ItemOperacao[];
  respostas: RespostaDoBriefing[];
  arquivos?: ArquivoEntrega[];
  resumoBlueprint?: ResumoDoBlueprint | null;
  textos: Record<string, string>;
  valorFormatado: string;
  notificacaoHora: string | null;
  comprovanteInfo: { peso: string; hora: string } | null;
  podeReenviar: boolean;
  estadoAviso: "enviada" | "pendente" | "na_fila" | "falhou" | null;
};

export function PapelDoPedido({
  pedido,
  itens,
  respostas,
  arquivos = [],
  resumoBlueprint = null,
  textos,
  valorFormatado,
  notificacaoHora,
  comprovanteInfo,
  podeReenviar,
  estadoAviso,
}: Props) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [pendenteConfirmar, iniciarConfirmar] = useTransition();
  const [pendenteReenviar, iniciarReenviar] = useTransition();
  const [pendenteComprovante, iniciarComprovante] = useTransition();
  const [pendenteEntregar, iniciarEntregar] = useTransition();
  const [pendenteBlueprint, iniciarBlueprint] = useTransition();
  const [itemEntregando, setItemEntregando] = useState<string | null>(null);
  const [markdownRascunho, setMarkdownRascunho] = useState("");
  const [feedback, setFeedback] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  const t = (chave: string) => textos[chave] ?? chave;

  function abrirDialogo() {
    setFeedback(null);
    dialogRef.current?.showModal();
  }

  function fecharDialogo() {
    dialogRef.current?.close();
    triggerRef.current?.focus();
  }

  function aoConfirmar() {
    setFeedback(null);
    iniciarConfirmar(async () => {
      try {
        const res = await confirmarPagamento(pedido.pedido_id);
        fecharDialogo();
        if (!res.ok) {
          setFeedback({ tipo: "erro", texto: t(res.chave) });
          return;
        }
        if (res.aviso === "falhou") {
          setFeedback({ tipo: "erro", texto: t("admin.confirmacao.sucesso_falha_aviso") });
        } else {
          setFeedback({ tipo: "ok", texto: t("admin.confirmacao.sucesso") });
        }
        router.refresh();
      } catch {
        fecharDialogo();
        setFeedback({ tipo: "erro", texto: t("erros.erro_desconhecido") });
      }
    });
  }

  function aoReenviar() {
    if (!pedido.notificacao_id) return;
    setFeedback(null);
    iniciarReenviar(async () => {
      try {
        const res = await reenviarAviso(pedido.notificacao_id as string, pedido.pedido_id);
        if (!res.ok) {
          setFeedback({ tipo: "erro", texto: t(res.chave) });
          return;
        }
        setFeedback({
          tipo: res.aviso === "falhou" ? "erro" : "ok",
          texto: t(res.chave),
        });
        router.refresh();
      } catch {
        setFeedback({ tipo: "erro", texto: t("erros.erro_desconhecido") });
      }
    });
  }

  function aoAbrirComprovante() {
    setFeedback(null);
    iniciarComprovante(async () => {
      try {
        const res = await abrirComprovante(pedido.pedido_id);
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

  function aoEntregarServico(itemId: string) {
    setFeedback(null);
    setItemEntregando(itemId);
    iniciarEntregar(async () => {
      try {
        const res = await entregarServico(itemId, pedido.pedido_id);
        if (!res.ok) {
          setFeedback({ tipo: "erro", texto: t(res.chave) });
          return;
        }
        setFeedback({ tipo: "ok", texto: t(res.chave) });
        router.refresh();
      } catch {
        setFeedback({ tipo: "erro", texto: t("erros.erro_desconhecido") });
      } finally {
        setItemEntregando(null);
      }
    });
  }

  const cancelado = pedido.estado === "cancelado";
  const podeConfirmar = pedido.estado === "em_analise";
  const blueprintAprovado = Boolean(
    resumoBlueprint?.aprovado_em || pedido.aprovado_em || pedido.estado === "aprovado",
  );
  const versaoAtualId = resumoBlueprint?.versao_atual?.id ?? null;
  const marcacoesBlueprint: MarcacaoLocal[] = (resumoBlueprint?.revisoes ?? []).flatMap((rev) =>
    (rev.anotacoes ?? [])
      .filter((a) => !versaoAtualId || !a.versao_id || a.versao_id === versaoAtualId)
      .map((a) => ({
        ...a,
        chaveLocal: a.id ?? `rev-${rev.rodada}-${a.bloco_indice}-${a.offset_inicio}`,
        rascunho: false,
        rodada: rev.rodada,
      })),
  );

  function aoCarregarArquivoMd(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 512 * 1024) {
      setFeedback({ tipo: "erro", texto: t("erros.comentario_invalido") });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setMarkdownRascunho(reader.result);
      }
    };
    reader.onerror = () => {
      setFeedback({ tipo: "erro", texto: t("erros.erro_desconhecido") });
    };
    reader.readAsText(file, "utf-8");
  }

  function aoPublicarMarkdown() {
    setFeedback(null);
    const limpo = markdownRascunho.trim();
    if (!limpo) {
      setFeedback({ tipo: "erro", texto: t("erros.comentario_invalido") });
      return;
    }
    iniciarBlueprint(async () => {
      try {
        const res = await publicarBlueprintMarkdown(pedido.pedido_id, limpo);
        if (!res.ok) {
          setFeedback({ tipo: "erro", texto: t(res.chave) });
          return;
        }
        setMarkdownRascunho("");
        setFeedback({ tipo: "ok", texto: t("pedido.evento.blueprint_publicado") });
        router.refresh();
      } catch {
        setFeedback({ tipo: "erro", texto: t("erros.erro_desconhecido") });
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2 border-b border-rule pb-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-voice text-[clamp(26px,4vw,36px)] leading-[1.08] font-medium tracking-[-0.025em]">
            #{pedido.numero}
          </h1>
          <span className="rounded-[2px] border border-rule-2 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-2">
            {t(`admin.filtro.${pedido.situacao}`)}
          </span>
          {pedido.blueprint_atraso_ha ? (
            <span className="rounded-[2px] border border-signal-text px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-signal-text">
              {t("admin.papel.atraso.blueprint")}
            </span>
          ) : null}
          {pedido.livro_atraso_ha ? (
            <span className="rounded-[2px] border border-signal-text px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-signal-text">
              {t("admin.papel.atraso.livro")}
            </span>
          ) : null}
          {pedido.servico_atraso_ha && pedido.servico_atraso_item_nome ? (
            <span className="rounded-[2px] border border-signal-text px-2 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-signal-text">
              {pedido.servico_atraso_item_nome}
            </span>
          ) : null}
        </div>
        <p className="text-ink-2">
          {pedido.cliente_nome || "—"}
          {pedido.cliente_email ? ` · ${pedido.cliente_email}` : ""}
        </p>
      </header>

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

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-[2px] border border-rule bg-paper-2 p-5">
          <h2 className="m-label mb-3 text-ink-3">{t("admin.papel.secao.valor")}</h2>
          <p className="font-mono text-2xl font-medium tabular-nums text-ink">{valorFormatado}</p>
          <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-3">
            {cancelado ? t("admin.fila.nao_entrou") : t("admin.papel.valor_nota")}
          </p>
        </section>

        <section className="rounded-[2px] border border-rule bg-paper-2 p-5">
          <h2 className="m-label mb-3 text-ink-3">{t("admin.papel.secao.comprovante")}</h2>
          {pedido.comprovante_caminho && comprovanteInfo ? (
            <div className="flex flex-col gap-2">
              <p className="font-mono text-sm text-ink">{pedido.comprovante_nome ?? t("admin.comprovante.padrao")}</p>
              <p className="font-mono text-[11px] text-ink-3">
                {comprovanteInfo.peso} · {comprovanteInfo.hora}
              </p>
              <button
                type="button"
                onClick={aoAbrirComprovante}
                disabled={pendenteComprovante}
                className="min-h-10 self-start rounded-[2px] border border-ink px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink hover:bg-ink hover:text-paper disabled:opacity-55"
              >
                {t("admin.comprovante.abrir")}
              </button>
            </div>
          ) : (
            <p className="font-mono text-sm text-ink-3">{t("admin.comprovante.sem")}</p>
          )}
        </section>
      </div>

      {podeConfirmar ? (
        <section className="rounded-[2px] border border-rule bg-paper-2 p-5">
          <button
            ref={triggerRef}
            type="button"
            onClick={abrirDialogo}
            className="min-h-11 rounded-[2px] bg-accent-fill px-5 py-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-accent-ink"
          >
            {t("admin.confirmacao.botao")}
          </button>
        </section>
      ) : null}

      <section className="rounded-[2px] border border-rule bg-paper-2 p-5">
        <h2 className="m-label mb-3 text-ink-3">{t("admin.papel.secao.notificacao")}</h2>
        {!estadoAviso ? (
          <p className="font-mono text-sm text-ink-3">{t("admin.notificacao.nenhuma")}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-[2px] border px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.1em] ${
                estadoAviso === "falhou"
                  ? "border-signal-text text-signal-text"
                  : "border-rule-2 text-ink"
              }`}
            >
              {estadoAviso === "enviada"
                ? `${t("admin.notificacao.enviado")}${notificacaoHora ? ` ${notificacaoHora}` : ""}`
                : estadoAviso === "falhou"
                  ? t("admin.notificacao.falhou")
                  : estadoAviso === "na_fila"
                    ? t("admin.notificacao.na_fila")
                    : t("admin.notificacao.pendente")}
            </span>

            {podeReenviar && pedido.notificacao_id ? (
              <button
                type="button"
                onClick={aoReenviar}
                disabled={pendenteReenviar}
                className="min-h-10 rounded-[2px] border border-ink px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink hover:bg-ink hover:text-paper disabled:opacity-55"
              >
                {pendenteReenviar ? t("admin.notificacao.reenviando") : t("admin.notificacao.reenviar")}
              </button>
            ) : null}
          </div>
        )}
      </section>

      <UploadEntrega
        pedidoId={pedido.pedido_id}
        estadoPedido={pedido.estado}
        incluiCriacao={pedido.inclui_criacao}
        livroPublicadoEm={pedido.livro_publicado_em}
        arquivos={arquivos}
        textos={textos}
      />

      {pedido.inclui_criacao ? (
        <section className="flex flex-col gap-4 rounded-[2px] border border-rule bg-paper-2 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-label text-ink-3">{t("blueprint.titulo")}</h2>
            {resumoBlueprint?.versao_atual ? (
              <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-3 tabular-nums">
                v{resumoBlueprint.versao_atual.versao}
              </span>
            ) : null}
          </div>

          {!blueprintAprovado && !cancelado ? (
            <div className="flex flex-col gap-3 rounded-[2px] border border-rule bg-paper p-4">
              <label className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2">
                {t("blueprint.admin.publicarMd")}
                <input
                  type="file"
                  accept=".md,text/markdown,text/plain"
                  onChange={aoCarregarArquivoMd}
                  className="mt-2 block w-full text-xs text-ink-2 file:me-3 file:rounded-[2px] file:border file:border-rule-2 file:bg-paper-2 file:px-3 file:py-1.5 file:font-mono file:text-[10px] file:uppercase"
                />
              </label>
              <textarea
                value={markdownRascunho}
                onChange={(e) => setMarkdownRascunho(e.target.value)}
                rows={6}
                placeholder={t("blueprint.admin.colarMd")}
                aria-label={t("blueprint.admin.colarMd")}
                className="w-full rounded-[2px] border border-rule-2 bg-paper p-2.5 font-mono text-[12px] text-ink focus:border-ink focus:outline-none"
              />
              <button
                type="button"
                disabled={pendenteBlueprint || !markdownRascunho.trim()}
                onClick={aoPublicarMarkdown}
                className="min-h-10 self-start rounded-[2px] bg-accent-fill px-4 py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-accent-ink disabled:opacity-50"
              >
                {pendenteBlueprint
                  ? t("blueprint.admin.publicando")
                  : t("blueprint.admin.publicarBotao")}
              </button>
            </div>
          ) : null}

          {resumoBlueprint?.versao_atual?.conteudo_md ? (
            <MarkdownBlueprintViewer
              conteudoMd={resumoBlueprint.versao_atual.conteudo_md}
              modo="leitura"
              marcacoes={marcacoesBlueprint}
              textos={textos}
            />
          ) : null}

          {(resumoBlueprint?.revisoes ?? []).length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-3">
                {t("blueprint.admin.revisoes")}
              </h3>
              {(resumoBlueprint?.revisoes ?? []).map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-[2px] border border-rule bg-paper p-3 text-sm text-ink"
                >
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                    {preencher(t("blueprint.admin.rodada"), { n: rev.rodada })} ·{" "}
                    {rev.atendida_em ? t("blueprint.admin.atendida") : t("blueprint.admin.aberta")}
                  </p>
                  {rev.comentario_geral ? (
                    <p className="mt-1 font-voice text-[14px] text-ink">{rev.comentario_geral}</p>
                  ) : null}
                  {(rev.anotacoes ?? []).length > 0 ? (
                    <ul className="mt-2 flex flex-col gap-1.5 border-t border-rule pt-2">
                      {(rev.anotacoes ?? []).map((a) => (
                        <li
                          key={a.id ?? `${rev.rodada}-${a.bloco_indice}-${a.offset_inicio}`}
                          className="text-[13px] text-ink-2"
                        >
                          <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-3">
                            &ldquo;{a.trecho}&rdquo;
                          </span>{" "}
                          — {a.comentario}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="rounded-[2px] border border-rule bg-paper-2 p-5">
        <h2 className="m-label mb-3 text-ink-3">{t("admin.papel.secao.servicos")}</h2>
        {itens.length === 0 ? (
          <p className="font-mono text-sm text-ink-3">{t("admin.papel.sem_servicos")}</p>
        ) : (
          <ul className="divide-y divide-rule">
            {itens.map((item) => {
              const podeEntregar =
                !cancelado &&
                !item.entregue_em &&
                pedido.estado !== "pendente" &&
                pedido.estado !== "em_analise";
              const semPrazo = item.prazo_horas === null;
              const basePrazo = pedido.aprovado_em ?? pedido.pagamento_confirmado_em;
              const deadline =
                !semPrazo && basePrazo
                  ? new Date(new Date(basePrazo).getTime() + (item.prazo_horas ?? 0) * 3_600_000)
                  : null;
              const atrasado = Boolean(
                deadline &&
                  !item.entregue_em &&
                  pedido.servico_atraso_ha &&
                  pedido.servico_atraso_item_id === item.id,
              );
              const tempoAtraso = pedido.servico_atraso_ha ?? "";
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-sm text-ink">{t(item.nome_chave)}</span>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-ink-3">
                      <span>
                        {semPrazo
                          ? t("admin.servicos.sem_prazo")
                          : deadline
                            ? preencher(t("admin.servicos.prazo_ate"), {
                                data: dataDaEditora(deadline),
                              })
                            : `${item.prazo_horas}h`}
                      </span>
                      {atrasado ? (
                        <span className="rounded-[2px] border border-signal px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] text-signal-text">
                          {preencher(t("admin.servicos.atrasado_ha"), { tempo: tempoAtraso })}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-3">
                      {item.entregue_em ? t("admin.papel.item_entregue") : t("admin.papel.item_pendente")}
                    </span>
                    {podeEntregar ? (
                      <button
                        type="button"
                        disabled={pendenteEntregar}
                        onClick={() => aoEntregarServico(item.id)}
                        className="min-h-9 rounded-[2px] border border-ink px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink hover:bg-ink hover:text-paper disabled:opacity-55"
                      >
                        {pendenteEntregar && itemEntregando === item.id
                          ? t("admin.servicos.marcando")
                          : t("admin.servicos.marcar_entregue")}
                      </button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="rounded-[2px] border border-rule bg-paper-2 p-5">
        <h2 className="m-label mb-3 text-ink-3">{t("admin.papel.secao.respostas")}</h2>
        {respostas.length === 0 ? (
          <p className="font-mono text-sm text-ink-3">{t("admin.papel.sem_respostas")}</p>
        ) : (
          <dl className="divide-y divide-rule">
            {Array.from({ length: 22 }, (_, i) => i + 1).map((num) => {
              const resp = respostas.find((r) => r.pergunta_numero === num);
              return (
                <div key={num} className="grid gap-1 py-3 sm:grid-cols-[200px_1fr] sm:gap-4">
                  <dt className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-3">
                    {String(num).padStart(2, "0")} · {t(`admin.pergunta.${num}`)}
                  </dt>
                  <dd className="max-w-[72ch] text-sm text-ink">{resp?.texto || "—"}</dd>
                </div>
              );
            })}
          </dl>
        )}
      </section>

      <dialog
        ref={dialogRef}
        onClose={() => triggerRef.current?.focus()}
        className="w-full max-w-[440px] rounded-[2px] border border-ink bg-paper p-6 text-ink shadow-[6px_6px_0_var(--ink)] backdrop:bg-ink/40"
        aria-labelledby="confirmar-pagamento-titulo"
      >
        <h2 id="confirmar-pagamento-titulo" className="font-voice text-2xl font-medium">
          {t("admin.confirmacao.titulo")}
        </h2>
        <p className="mt-2 text-sm text-ink-2">{t("admin.confirmacao.aviso")}</p>
        <dl className="mt-4 divide-y divide-rule border-y border-rule font-mono text-xs">
          <div className="flex justify-between py-2">
            <dt className="text-ink-3">{t("admin.fila.col.pedido")}</dt>
            <dd>#{pedido.numero}</dd>
          </div>
          <div className="flex justify-between py-2">
            <dt className="text-ink-3">{t("admin.fila.col.cliente")}</dt>
            <dd>{pedido.cliente_nome || "—"}</dd>
          </div>
          <div className="flex justify-between py-2">
            <dt className="text-ink-3">{t("admin.fila.col.valor")}</dt>
            <dd className="tabular-nums">{valorFormatado}</dd>
          </div>
        </dl>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={fecharDialogo}
            className="min-h-11 rounded-[2px] border border-rule-2 px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink"
          >
            {t("comum.cancelar")}
          </button>
          <button
            type="button"
            onClick={aoConfirmar}
            disabled={pendenteConfirmar}
            className="min-h-11 rounded-[2px] bg-accent-fill px-4 py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-accent-ink disabled:opacity-55"
          >
            {pendenteConfirmar
              ? t("admin.confirmacao.confirmando")
              : t("admin.confirmacao.botao")}
          </button>
        </div>
      </dialog>
    </div>
  );
}
