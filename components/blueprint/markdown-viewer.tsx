"use client";

import { useMemo, useState } from "react";

import type { AnotacaoDoBlueprint } from "@/lib/blueprint/leitura";
import { preencher, type ChavesDaTela } from "@/lib/i18n";

export type MarcacaoLocal = AnotacaoDoBlueprint & {
  chaveLocal: string;
  rascunho?: boolean;
  rodada?: number;
};

export type MarkdownBlueprintViewerProps = {
  conteudoMd: string;
  modo: "editar" | "leitura";
  marcacoes: MarcacaoLocal[];
  onAdicionar?: (nova: Omit<MarcacaoLocal, "chaveLocal" | "rascunho">) => void;
  onEditar?: (chaveLocal: string, comentario: string) => void;
  onRemover?: (chaveLocal: string) => void;
  textos: ChavesDaTela;
};

type BlocoMd = {
  indice: number;
  tipo: "h1" | "h2" | "h3" | "li" | "blockquote" | "p";
  texto: string;
};

export function parsearBlocosMarkdown(md: string): BlocoMd[] {
  const linhas = md.replace(/\r\n/g, "\n").split("\n");
  const blocos: BlocoMd[] = [];
  let paragrafo: string[] = [];

  const fecharParagrafo = () => {
    const unido = paragrafo.join(" ").trim();
    if (unido) {
      blocos.push({ indice: blocos.length, tipo: "p", texto: unido });
    }
    paragrafo = [];
  };

  for (const linhaRaw of linhas) {
    const linha = linhaRaw.trim();
    if (!linha) {
      fecharParagrafo();
      continue;
    }
    if (linha.startsWith("### ")) {
      fecharParagrafo();
      blocos.push({ indice: blocos.length, tipo: "h3", texto: linha.slice(4).trim() });
    } else if (linha.startsWith("## ")) {
      fecharParagrafo();
      blocos.push({ indice: blocos.length, tipo: "h2", texto: linha.slice(3).trim() });
    } else if (linha.startsWith("# ")) {
      fecharParagrafo();
      blocos.push({ indice: blocos.length, tipo: "h1", texto: linha.slice(2).trim() });
    } else if (linha.startsWith("> ")) {
      fecharParagrafo();
      blocos.push({ indice: blocos.length, tipo: "blockquote", texto: linha.slice(2).trim() });
    } else if (/^[-*]\s+/.test(linha) || /^\d+\.\s+/.test(linha)) {
      fecharParagrafo();
      blocos.push({
        indice: blocos.length,
        tipo: "li",
        texto: linha.replace(/^([-*]|\d+\.)\s+/, "").trim(),
      });
    } else {
      paragrafo.push(linha);
    }
  }
  fecharParagrafo();
  return blocos;
}

const MAX_COMENTARIO = 2000;

/**
 * Visualizador estruturado de Markdown do blueprint com marcações ancoradas por bloco.
 */
export function MarkdownBlueprintViewer({
  conteudoMd,
  modo,
  marcacoes,
  onAdicionar,
  onEditar,
  onRemover,
  textos,
}: MarkdownBlueprintViewerProps) {
  const t = (chave: string) => textos[chave] ?? chave;

  const blocos = useMemo(() => parsearBlocosMarkdown(conteudoMd), [conteudoMd]);

  const [blocoAtivo, setBlocoAtivo] = useState<number | null>(null);
  const [trechoNovo, setTrechoNovo] = useState("");
  const [offsetInicioNovo, setOffsetInicioNovo] = useState(0);
  const [offsetFimNovo, setOffsetFimNovo] = useState(0);
  const [comentarioNovo, setComentarioNovo] = useState("");
  const [erroNovo, setErroNovo] = useState<string | null>(null);

  const [marcacaoAberta, setMarcacaoAberta] = useState<string | null>(null);
  const [editandoChave, setEditandoChave] = useState<string | null>(null);
  const [textoEdicao, setTextoEdicao] = useState("");
  const [erroEdicao, setErroEdicao] = useState<string | null>(null);

  const marcacoesPorBloco = useMemo(() => {
    const mapa = new Map<number, MarcacaoLocal[]>();
    for (const m of marcacoes) {
      const lista = mapa.get(m.bloco_indice) ?? [];
      lista.push(m);
      mapa.set(m.bloco_indice, lista);
    }
    return mapa;
  }, [marcacoes]);

  function abrirComposerParaBloco(bloco: BlocoMd) {
    if (modo !== "editar") return;
    let trecho = bloco.texto.slice(0, Math.min(80, bloco.texto.length));
    let inicio = 0;
    let fim = trecho.length;

    if (typeof window !== "undefined") {
      const selection = window.getSelection();
      const sel = selection?.toString().trim() ?? "";
      if (sel.length >= 1 && sel.length <= 500) {
        const rangeOffset = selection && selection.rangeCount > 0 ? selection.getRangeAt(0).startOffset : -1;
        const idx =
          rangeOffset >= 0 && bloco.texto.slice(rangeOffset, rangeOffset + sel.length) === sel
            ? rangeOffset
            : bloco.texto.indexOf(sel);
        if (idx >= 0) {
          trecho = sel;
          inicio = idx;
          fim = idx + sel.length;
        }
      }
    }

    setBlocoAtivo(bloco.indice);
    setTrechoNovo(trecho);
    setOffsetInicioNovo(inicio);
    setOffsetFimNovo(Math.max(inicio + 1, fim));
    setComentarioNovo("");
    setErroNovo(null);
    setMarcacaoAberta(null);
  }

  function confirmarNovaMarcacao() {
    if (blocoAtivo === null) return;
    const limpo = comentarioNovo.trim();
    const trechoLimpo = trechoNovo.trim().slice(0, 500);
    if (limpo.length === 0 || limpo.length > MAX_COMENTARIO || trechoLimpo.length === 0) {
      setErroNovo(t("erros.comentario_invalido"));
      return;
    }
    onAdicionar?.({
      bloco_indice: blocoAtivo,
      trecho: trechoLimpo,
      offset_inicio: offsetInicioNovo,
      offset_fim: Math.max(offsetInicioNovo + 1, offsetFimNovo),
      comentario: limpo,
    });
    setBlocoAtivo(null);
    setComentarioNovo("");
    setErroNovo(null);
  }

  function salvarEdicao(chaveLocal: string) {
    const limpo = textoEdicao.trim();
    if (limpo.length === 0 || limpo.length > MAX_COMENTARIO) {
      setErroEdicao(t("erros.comentario_invalido"));
      return;
    }
    onEditar?.(chaveLocal, limpo);
    setEditandoChave(null);
    setTextoEdicao("");
    setErroEdicao(null);
  }

  function renderizarConteudoBloco(bloco: BlocoMd) {
    const classesBase =
      bloco.tipo === "h1"
        ? "font-voice text-[clamp(22px,3.2vw,28px)] font-medium leading-[1.2] tracking-[-0.02em] text-ink"
        : bloco.tipo === "h2"
          ? "font-voice text-[clamp(18px,2.4vw,22px)] font-medium leading-[1.25] tracking-[-0.015em] text-ink"
          : bloco.tipo === "h3"
            ? "font-voice text-[16px] font-medium leading-[1.3] text-ink"
            : bloco.tipo === "blockquote"
              ? "border-s-[3px] border-rule-2 ps-4 font-voice text-[15px] italic leading-[1.6] text-ink-2"
              : bloco.tipo === "li"
                ? "ps-4 font-voice text-[15px] leading-[1.65] text-ink before:me-2 before:content-['•']"
                : "font-voice text-[15px] leading-[1.7] text-ink";

    if (bloco.tipo === "h1") return <h3 className={classesBase}>{bloco.texto}</h3>;
    if (bloco.tipo === "h2") return <h4 className={classesBase}>{bloco.texto}</h4>;
    if (bloco.tipo === "h3") return <h5 className={classesBase}>{bloco.texto}</h5>;
    if (bloco.tipo === "blockquote") return <blockquote className={classesBase}>{bloco.texto}</blockquote>;
    if (bloco.tipo === "li") return <p className={classesBase}>{bloco.texto}</p>;
    return <p className={classesBase}>{bloco.texto}</p>;
  }

  return (
    <div
      className="flex flex-col gap-3 rounded-[2px] border border-rule bg-paper p-5 sm:p-7"
      aria-label={t("blueprint.md.ariaLabel")}
    >
      {modo === "editar" ? (
        <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-3">
          {t("blueprint.md.dicaMarcar")}
        </p>
      ) : null}

      <div className="flex flex-col gap-4">
        {blocos.map((bloco) => {
          const lista = marcacoesPorBloco.get(bloco.indice) ?? [];
          const temMarcacao = lista.length > 0;

          return (
            <div
              key={bloco.indice}
              data-bloco-indice={bloco.indice}
              className={`group relative rounded-[2px] px-3 py-2 transition-colors ${
                temMarcacao
                  ? "border border-signal/50 bg-paper-2"
                  : modo === "editar"
                    ? "border border-transparent hover:border-rule hover:bg-paper-2/60"
                    : "border border-transparent"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">{renderizarConteudoBloco(bloco)}</div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {lista.map((m, idx) => {
                    const aberta = marcacaoAberta === m.chaveLocal;
                    return (
                      <button
                        key={m.chaveLocal}
                        type="button"
                        aria-expanded={aberta}
                        aria-label={`${t("blueprint.marcacao.abrir")} ${idx + 1}`}
                        onClick={() =>
                          setMarcacaoAberta((prev) =>
                            prev === m.chaveLocal ? null : m.chaveLocal,
                          )
                        }
                        className={`min-h-7 min-w-7 rounded-[2px] border px-1.5 font-mono text-[10px] font-medium tabular-nums ${
                          m.rascunho
                            ? "border-signal bg-signal/10 text-signal-text"
                            : "border-ink bg-paper text-ink"
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}

                  {modo === "editar" ? (
                    <button
                      type="button"
                      onClick={() => abrirComposerParaBloco(bloco)}
                      className="rounded-[2px] border border-rule-2 bg-paper px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-2 hover:border-ink hover:text-ink"
                    >
                      {t("blueprint.marcacao.marcar")}
                    </button>
                  ) : null}
                </div>
              </div>

              {blocoAtivo === bloco.indice && modo === "editar" ? (
                <div className="mt-3 flex flex-col gap-2 rounded-[2px] border border-ink bg-paper p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                    {t("blueprint.marcacao.trechoSelecionado")}: &ldquo;{trechoNovo}&rdquo;
                  </p>
                  <textarea
                    value={comentarioNovo}
                    onChange={(e) => {
                      setComentarioNovo(e.target.value);
                      if (erroNovo) setErroNovo(null);
                    }}
                    rows={3}
                    maxLength={MAX_COMENTARIO + 1}
                    placeholder={t("blueprint.marcacao.placeholder")}
                    aria-label={t("blueprint.marcacao.placeholder")}
                    className="w-full rounded-[2px] border border-rule-2 bg-paper p-2 font-voice text-[14px] text-ink focus:border-ink focus:outline-none"
                  />
                  {erroNovo ? (
                    <p role="alert" className="font-mono text-[11px] text-signal-text">
                      {erroNovo}
                    </p>
                  ) : null}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] tabular-nums text-ink-3">
                      {comentarioNovo.trim().length}/{MAX_COMENTARIO}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setBlocoAtivo(null)}
                        className="rounded-[2px] border border-rule-2 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-2"
                      >
                        {t("comum.cancelar")}
                      </button>
                      <button
                        type="button"
                        onClick={confirmarNovaMarcacao}
                        className="rounded-[2px] bg-accent-fill px-3 py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-accent-ink"
                      >
                        {t("blueprint.marcacao.salvar")}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              {lista.map((m) =>
                marcacaoAberta === m.chaveLocal ? (
                  <div
                    key={`caixa-${m.chaveLocal}`}
                    role="region"
                    aria-label={t("blueprint.marcacao.caixaLabel")}
                    className="mt-3 flex flex-col gap-2 rounded-[2px] border border-rule-2 bg-paper p-3"
                  >
                    <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-3">
                      {m.rodada ? `${preencher(t("blueprint.admin.rodada"), { n: m.rodada })} · ` : ""}
                      &ldquo;{m.trecho}&rdquo;
                    </p>

                    {editandoChave === m.chaveLocal && m.rascunho && modo === "editar" ? (
                      <div className="flex flex-col gap-2">
                        <textarea
                          value={textoEdicao}
                          onChange={(e) => {
                            setTextoEdicao(e.target.value);
                            if (erroEdicao) setErroEdicao(null);
                          }}
                          rows={3}
                          className="w-full rounded-[2px] border border-rule-2 bg-paper p-2 font-voice text-[14px] text-ink"
                        />
                        {erroEdicao ? (
                          <p role="alert" className="font-mono text-[11px] text-signal-text">
                            {erroEdicao}
                          </p>
                        ) : null}
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditandoChave(null)}
                            className="rounded-[2px] border border-rule-2 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink-2"
                          >
                            {t("comum.cancelar")}
                          </button>
                          <button
                            type="button"
                            onClick={() => salvarEdicao(m.chaveLocal)}
                            className="rounded-[2px] bg-accent-fill px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-accent-ink"
                          >
                            {t("blueprint.marcacao.salvar")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="font-voice text-[14px] leading-[1.55] text-ink">
                          {m.comentario}
                        </p>
                        {m.rascunho && modo === "editar" ? (
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditandoChave(m.chaveLocal);
                                setTextoEdicao(m.comentario);
                                setErroEdicao(null);
                              }}
                              className="rounded-[2px] border border-rule-2 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink"
                            >
                              {t("blueprint.marcacao.editar")}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onRemover?.(m.chaveLocal);
                                setMarcacaoAberta(null);
                              }}
                              className="rounded-[2px] border border-signal-text px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-signal-text"
                            >
                              {t("blueprint.marcacao.remover")}
                            </button>
                          </div>
                        ) : null}
                      </>
                    )}
                  </div>
                ) : null,
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
