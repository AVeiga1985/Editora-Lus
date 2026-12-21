"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  alternarServico,
  apagarServico,
  guardarServico,
  traduzirServicoDeNovo,
} from "@/actions/admin";
import Dialogo from "@/components/chrome/dialogo";
import { type LinhaDoCatalogoPainel } from "@/lib/admin/leitura";
import type { SecaoServico } from "@/lib/dominio/catalogo";

function formatarReais(centavos: number, locale = "pt-BR"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "BRL",
  }).format(centavos / 100);
}

function formatarDataHora(iso: string | null, locale = "pt-BR"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(d);
}
import {
  chaveDoServico,
  descricaoDoServico,
  nomeTraduzido,
  temTextoDeCodigo,
  type Locale,
} from "@/lib/i18n";

type Props = {
  linhasIniciais: LinhaDoCatalogoPainel[];
  okLeitura: boolean;
  locale: Locale;
  textos: Record<string, string>;
};

type FormEstado = {
  id: string | null;
  secao: SecaoServico;
  nomeOriginalChave: string | null;
  descOriginalChave: string | null;
  nomeInicialPt: string;
  descInicialPt: string;
  nome: string;
  descricao: string;
  grupo: string;
  precoReais: string;
  prazoHoras: string;
  ordem: string;
};

type EmUsoEstado = {
  pedidos: number;
  consultas: number;
  ultimo_em: string | null;
};

function precoParaInput(centavos: number | null): string {
  if (centavos === null || centavos === undefined) return "";
  return (centavos / 100).toFixed(2).replace(".", ",");
}

function parsePrecoCentavos(texto: string): number | null {
  const limpo = texto.trim().replace(/\s/g, "").replace(",", ".");
  if (!limpo) return null;
  const num = Number(limpo);
  if (!Number.isFinite(num)) return NaN;
  return Math.round(num * 100);
}

export function PainelDoCatalogo({
  linhasIniciais,
  okLeitura,
  locale,
  textos,
}: Props) {
  const router = useRouter();
  const [linhas, setLinhas] = useState<LinhaDoCatalogoPainel[]>(linhasIniciais);
  const [form, setForm] = useState<FormEstado | null>(null);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [campoInvalido, setCampoInvalido] = useState<string | null>(null);
  const [aGuardar, setAGuardar] = useState(false);

  const [alvoExcluir, setAlvoExcluir] = useState<LinhaDoCatalogoPainel | null>(null);
  const [emUso, setEmUso] = useState<EmUsoEstado | null>(null);
  const [aExcluir, setAExcluir] = useState(false);
  const [aTraduzirId, setATraduzirId] = useState<string | null>(null);
  const [aAlternarId, setAAlternarId] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  const origemRef = useRef<HTMLButtonElement | null>(null);
  const fallbackRef = useRef<HTMLDivElement | null>(null);
  const nomeInputRef = useRef<HTMLInputElement | null>(null);
  const precoInputRef = useRef<HTMLInputElement | null>(null);

  const t = (chave: string, params?: Record<string, string | number>) => {
    let texto = textos[chave] ?? chave;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        texto = texto.replaceAll(`{${k}}`, String(v));
      }
    }
    return texto;
  };

  const intlLocale = locale === "en" ? "en-US" : locale === "es" ? "es-ES" : "pt-BR";

  const vendaveis = linhas.filter((l) => l.secao === "catalogo");
  const consultas = linhas.filter((l) => l.secao === "consulta");

  function abrirNovo(ev: React.MouseEvent<HTMLButtonElement>) {
    origemRef.current = ev.currentTarget;
    setErroForm(null);
    setCampoInvalido(null);
    setForm({
      id: null,
      secao: "catalogo",
      nomeOriginalChave: null,
      descOriginalChave: null,
      nomeInicialPt: "",
      descInicialPt: "",
      nome: "",
      descricao: "",
      grupo: "",
      precoReais: "",
      prazoHoras: "",
      ordem: String((linhas.length + 1) * 10),
    });
  }

  function abrirEditar(ev: React.MouseEvent<HTMLButtonElement>, linha: LinhaDoCatalogoPainel) {
    origemRef.current = ev.currentTarget;
    setErroForm(null);
    setCampoInvalido(null);
    const ehCodigo = temTextoDeCodigo(linha.nome_chave);
    const nomePt = ehCodigo ? chaveDoServico("pt", linha.nome_chave) : linha.nome_chave;
    const descPt = ehCodigo
      ? descricaoDoServico("pt", linha.nome_chave)
      : (linha.descricao_chave ?? "");
    setForm({
      id: linha.id,
      secao: linha.secao,
      nomeOriginalChave: linha.nome_chave,
      descOriginalChave: linha.descricao_chave,
      nomeInicialPt: nomePt,
      descInicialPt: descPt,
      nome: nomePt,
      descricao: descPt,
      grupo: linha.grupo_chave ?? "",
      precoReais: linha.secao === "consulta" ? "" : precoParaInput(linha.valor_centavos),
      prazoHoras: linha.prazo_horas !== null ? String(linha.prazo_horas) : "",
      ordem: String(linha.ordem ?? 0),
    });
  }

  async function aoSubmeterForm(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!form || aGuardar) return;
    setErroForm(null);
    setCampoInvalido(null);
    setErroGeral(null);
    setMensagem(null);

    const nomeDigitado = form.nome.trim();
    if (!nomeDigitado) {
      setErroForm(t("erros.campos_obrigatorios"));
      setCampoInvalido("nome");
      nomeInputRef.current?.focus();
      return;
    }

    let valorCentavos: number | null = null;
    if (form.secao === "catalogo") {
      const parsed = parsePrecoCentavos(form.precoReais);
      if (parsed === null || Number.isNaN(parsed) || parsed <= 0) {
        setErroForm(t("erros.valor_invalido"));
        setCampoInvalido("preco");
        precoInputRef.current?.focus();
        return;
      }
      valorCentavos = parsed;
    }

    const prazoTrim = form.prazoHoras.trim();
    const prazoHoras = prazoTrim ? Number(prazoTrim) : null;
    if (prazoHoras !== null && (!Number.isFinite(prazoHoras) || prazoHoras <= 0)) {
      setErroForm(t("erros.prazo_invalido"));
      setCampoInvalido("prazo");
      return;
    }

    const ordemNum = Number(form.ordem.trim() || "0");
    // Preserva as chaves originais de serviços semeados se o texto pt não mudou.
    const nomeChave =
      form.id && form.nomeOriginalChave && nomeDigitado === form.nomeInicialPt.trim()
        ? form.nomeOriginalChave
        : nomeDigitado;
    const descDigitada = form.descricao.trim();
    const descricaoChave =
      form.id && descDigitada === form.descInicialPt.trim()
        ? form.descOriginalChave
        : descDigitada || null;

    setAGuardar(true);
    const res = await guardarServico({
      id: form.id,
      secao: form.secao,
      nomeChave,
      grupoChave: form.grupo.trim() || null,
      descricaoChave,
      valorCentavos,
      prazoHoras,
      ordem: Number.isFinite(ordemNum) ? ordemNum : 0,
    });
    setAGuardar(false);

    if (!res.ok) {
      setErroForm(t(res.chave));
      if (res.codigo === "nome_repetido") {
        setCampoInvalido("nome");
        nomeInputRef.current?.focus();
      } else if (res.codigo === "secao_preco" || res.codigo === "valor_invalido") {
        setCampoInvalido("preco");
        precoInputRef.current?.focus();
      }
      return;
    }

    setForm(null);
    setMensagem(
      res.traducaoPendente
        ? `${t("admin.catalogo.guardado")} ${t("admin.catalogo.traducao_pendente")}`
        : t("admin.catalogo.guardado"),
    );
    router.refresh();
    if (res.servicoId) {
      setLinhas((atual) => {
        const existe = atual.some((l) => l.id === res.servicoId);
        if (existe) {
          return atual.map((l) =>
            l.id === res.servicoId
              ? {
                  ...l,
                  secao: form.secao,
                  nome_chave: nomeChave,
                  grupo_chave: form.grupo.trim() || null,
                  descricao_chave: descricaoChave,
                  valor_centavos: valorCentavos,
                  prazo_horas: prazoHoras,
                  ordem: Number.isFinite(ordemNum) ? ordemNum : 0,
                  traducoes: res.traducoes ?? l.traducoes,
                }
              : l,
          );
        }
        return [
          ...atual,
          {
            id: res.servicoId as string,
            secao: form.secao,
            nome_chave: nomeChave,
            grupo_chave: form.grupo.trim() || null,
            descricao_chave: descricaoChave,
            valor_centavos: valorCentavos,
            prazo_horas: prazoHoras,
            ordem: Number.isFinite(ordemNum) ? ordemNum : 0,
            publicado: true,
            traducoes: res.traducoes ?? {},
            criado_em: new Date().toISOString(),
            atualizado_em: new Date().toISOString(),
            atualizado_por: null,
          },
        ];
      });
    }
  }

  async function aoAlternar(linha: LinhaDoCatalogoPainel) {
    if (aAlternarId) return;
    setAAlternarId(linha.id);
    setErroGeral(null);
    setMensagem(null);

    const res = await alternarServico(linha.id);
    setAAlternarId(null);

    if (!res.ok) {
      setErroGeral(t(res.chave));
      return;
    }

    setMensagem(t(res.chave));
    setLinhas((atual) =>
      atual.map((l) =>
        l.id === linha.id ? { ...l, publicado: res.estado === "ativo" } : l,
      ),
    );
    router.refresh();
  }

  async function aoConfirmarExcluir() {
    if (!alvoExcluir || aExcluir) return;
    setAExcluir(true);
    setErroGeral(null);
    setMensagem(null);

    const res = await apagarServico(alvoExcluir.id);
    setAExcluir(false);

    if (!res.ok) {
      if (res.codigo === "em_uso" && res.emUso) {
        setEmUso(res.emUso);
        return;
      }
      setAlvoExcluir(null);
      setEmUso(null);
      setErroGeral(t(res.chave));
      return;
    }

    const removidoId = alvoExcluir.id;
    setAlvoExcluir(null);
    setEmUso(null);
    setMensagem(t("admin.catalogo.apagado"));
    setLinhas((atual) => atual.filter((l) => l.id !== removidoId));
    router.refresh();
  }

  async function aoDesativarEmVezDeExcluir() {
    if (!alvoExcluir) return;
    const alvo = alvoExcluir;
    setAlvoExcluir(null);
    setEmUso(null);
    if (alvo.publicado) {
      await aoAlternar(alvo);
    }
  }

  async function aoTraduzirNovamente(linha: LinhaDoCatalogoPainel) {
    if (aTraduzirId) return;
    setATraduzirId(linha.id);
    setErroGeral(null);
    setMensagem(null);

    const res = await traduzirServicoDeNovo(linha.id);
    setATraduzirId(null);

    if (!res.ok) {
      setErroGeral(t(res.chave));
      return;
    }

    setMensagem(
      res.traducaoPendente
        ? t("admin.catalogo.traducao_pendente")
        : t("admin.catalogo.traducao_guardada"),
    );
    setLinhas((atual) =>
      atual.map((l) =>
        l.id === linha.id ? { ...l, traducoes: res.traducoes ?? l.traducoes } : l,
      ),
    );
    router.refresh();
  }

  function renderTabela(secao: SecaoServico, itens: LinhaDoCatalogoPainel[]) {
    const titulo =
      secao === "catalogo"
        ? t("admin.catalogo.secao.catalogo")
        : t("admin.catalogo.secao.consulta");

    return (
      <section className="mt-7" aria-labelledby={`catalogo-secao-${secao}`}>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-rule-2 pb-2">
          <h2
            id={`catalogo-secao-${secao}`}
            className="font-voice text-xl font-medium tracking-[-0.01em] text-ink"
          >
            {titulo} ({itens.length})
          </h2>
        </div>

        {itens.length === 0 ? (
          <p className="rounded-[2px] border border-dashed border-rule-2 bg-paper-2 p-5 text-sm text-ink-3">
            {t("admin.catalogo.vazio")}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-[2px] border border-rule bg-paper">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-rule bg-paper-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-3">
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.catalogo.col.servico")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.catalogo.col.preco")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.catalogo.col.prazo")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.catalogo.col.ordem")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.catalogo.col.estado")}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right">
                    {t("admin.catalogo.col.acoes")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule text-sm">
                {itens.map((linha) => {
                  const nome = nomeTraduzido(locale, linha);
                  const faltaTraducao =
                    !temTextoDeCodigo(linha.nome_chave) &&
                    (!linha.traducoes.en?.nome || !linha.traducoes.es?.nome);
                  const traduzindo = aTraduzirId === linha.id;

                  return (
                    <tr key={linha.id} className="hover:bg-paper-2">
                      <td className="px-3 py-3">
                        <div className="font-medium text-ink">{nome}</div>
                        {faltaTraducao ? (
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="rounded-[2px] border border-dashed border-rule-2 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-ink-3">
                              {t("admin.catalogo.traducao_pendente")}
                            </span>
                            <button
                              type="button"
                              disabled={traduzindo}
                              onClick={() => void aoTraduzirNovamente(linha)}
                              className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink underline underline-offset-2 disabled:opacity-55"
                            >
                              {traduzindo
                                ? t("admin.catalogo.traduzindo")
                                : t("admin.catalogo.traduzir_novamente")}
                            </button>
                          </div>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs tabular-nums text-ink">
                        {secao === "consulta" || linha.valor_centavos === null
                          ? t("admin.catalogo.sob_consulta")
                          : formatarReais(linha.valor_centavos, intlLocale)}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs tabular-nums text-ink-2">
                        {linha.prazo_horas !== null
                          ? `${linha.prazo_horas}h`
                          : t("admin.catalogo.sem_prazo")}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs tabular-nums text-ink-2">
                        {linha.ordem}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] ${
                            linha.publicado
                              ? "border-rule-2 text-ink-2"
                              : "border-dashed border-rule-2 text-ink-3"
                          }`}
                        >
                          {linha.publicado
                            ? t("admin.catalogo.estado.ativo")
                            : t("admin.catalogo.estado.desativado")}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {!linha.publicado ? (
                            <button
                              type="button"
                              disabled={aAlternarId === linha.id}
                              aria-label={t("admin.catalogo.reativar.a11y", { nome })}
                              onClick={() => void aoAlternar(linha)}
                              className="min-h-8 rounded-[2px] border border-rule-2 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink hover:bg-paper-3 disabled:opacity-55"
                            >
                              {t("admin.catalogo.reativar")}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            aria-label={t("admin.catalogo.editar.a11y", { nome })}
                            onClick={(ev) => abrirEditar(ev, linha)}
                            className="min-h-8 rounded-[2px] border border-rule-2 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-2 hover:text-ink"
                          >
                            {t("admin.catalogo.editar")}
                          </button>
                          <button
                            type="button"
                            aria-label={t("admin.catalogo.excluir.a11y", { nome })}
                            onClick={(ev) => {
                              origemRef.current = ev.currentTarget;
                              setEmUso(null);
                              setAlvoExcluir(linha);
                            }}
                            className="min-h-8 rounded-[2px] border border-rule-2 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-2 hover:text-ink"
                          >
                            {t("admin.catalogo.excluir")}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }

  return (
    <div ref={fallbackRef} tabIndex={-1} className="outline-none">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-3">
        <div>
          <h1 className="font-voice text-[clamp(24px,3.5vw,32px)] leading-[1.1] font-medium tracking-[-0.025em]">
            {t("admin.catalogo.titulo")}
          </h1>
          <p className="mt-1 text-sm text-ink-3">{t("admin.catalogo.subtitulo")}</p>
        </div>
        <button
          type="button"
          onClick={abrirNovo}
          className="min-h-10 rounded-[2px] border border-accent-fill bg-accent-fill px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent-ink"
        >
          {t("admin.catalogo.novo")}
        </button>
      </div>

      <p className="mt-4 rounded-[2px] border border-rule border-s-[3px] border-s-ink-2 bg-paper-2 px-4 py-2.5 text-sm text-ink-2">
        {t("admin.catalogo.nota")}
      </p>

      {erroGeral ? (
        <div
          role="alert"
          className="mt-4 rounded-[2px] border border-rule border-s-[3px] border-s-signal bg-paper-2 px-4 py-3 text-sm text-signal-text"
        >
          {erroGeral}
        </div>
      ) : null}

      {mensagem ? (
        <div
          role="status"
          className="mt-4 rounded-[2px] border border-rule bg-paper-2 px-4 py-2.5 font-mono text-xs text-ink"
        >
          {mensagem}
        </div>
      ) : null}

      {!okLeitura ? (
        <div
          role="alert"
          className="mt-4 rounded-[2px] border border-rule border-s-[3px] border-s-signal bg-paper-2 px-4 py-4 text-sm text-signal-text"
        >
          {t("admin.catalogo.erro")}
        </div>
      ) : (
        <>
          {renderTabela("catalogo", vendaveis)}
          {renderTabela("consulta", consultas)}
        </>
      )}

      <Dialogo
        aberto={Boolean(form)}
        onFechar={() => {
          if (!aGuardar) setForm(null);
        }}
        rotuloId="dialog-servico-titulo"
        origem={origemRef}
        destinoFallback={fallbackRef}
        fechavel={!aGuardar}
      >
        {form ? (
          <form onSubmit={(ev) => void aoSubmeterForm(ev)} className="p-5">
            <h2 id="dialog-servico-titulo" className="font-voice text-2xl font-medium text-ink">
              {form.id
                ? t("admin.catalogo.form.titulo.editar")
                : t("admin.catalogo.form.titulo.novo")}
            </h2>
            <p className="mt-1 font-mono text-[10px] text-ink-3">
              {t("admin.catalogo.nome_original_nota")} {t("admin.catalogo.traducao_nota")}
            </p>

            {erroForm ? (
              <div
                role="alert"
                className="mt-3 rounded-[2px] border border-rule border-s-[3px] border-s-signal bg-paper-2 px-3 py-2 font-mono text-xs text-signal-text"
              >
                {erroForm}
              </div>
            ) : null}

            <div className="mt-4 grid gap-3">
              <div className="grid gap-1">
                <label
                  htmlFor="srv-nome"
                  className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
                >
                  {t("admin.catalogo.form.nome")}
                </label>
                <input
                  ref={nomeInputRef}
                  id="srv-nome"
                  data-foco-inicial
                  type="text"
                  value={form.nome}
                  aria-invalid={campoInvalido === "nome" || undefined}
                  onChange={(ev) => setForm({ ...form, nome: ev.target.value })}
                  className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 text-sm text-ink"
                />
              </div>

              <div className="grid gap-1">
                <label
                  htmlFor="srv-desc"
                  className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
                >
                  {t("admin.catalogo.form.descricao")}
                </label>
                <textarea
                  id="srv-desc"
                  rows={2}
                  value={form.descricao}
                  onChange={(ev) => setForm({ ...form, descricao: ev.target.value })}
                  className="rounded-[2px] border border-ink bg-paper px-3 py-2 text-sm text-ink"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="grid gap-1">
                  <label
                    htmlFor="srv-secao"
                    className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
                  >
                    {t("admin.catalogo.form.secao")}
                  </label>
                  <select
                    id="srv-secao"
                    value={form.secao}
                    onChange={(ev) => {
                      const nova = ev.target.value as SecaoServico;
                      setForm({
                        ...form,
                        secao: nova,
                        precoReais: nova === "consulta" ? "" : form.precoReais,
                      });
                    }}
                    className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 text-sm text-ink"
                  >
                    <option value="catalogo">{t("admin.catalogo.form.secao.catalogo")}</option>
                    <option value="consulta">{t("admin.catalogo.form.secao.consulta")}</option>
                  </select>
                </div>

                <div className="grid gap-1">
                  <label
                    htmlFor="srv-preco"
                    className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
                  >
                    {t("admin.catalogo.form.preco")}
                  </label>
                  <input
                    ref={precoInputRef}
                    id="srv-preco"
                    type="text"
                    inputMode="decimal"
                    disabled={form.secao === "consulta"}
                    value={form.secao === "consulta" ? "" : form.precoReais}
                    aria-invalid={campoInvalido === "preco" || undefined}
                    onChange={(ev) => setForm({ ...form, precoReais: ev.target.value })}
                    className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 font-mono text-sm text-ink disabled:opacity-55"
                  />
                  {form.secao === "consulta" ? (
                    <span className="font-mono text-[10px] text-ink-3">
                      {t("admin.catalogo.form.preco.nota_consulta")}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="grid gap-1">
                  <label
                    htmlFor="srv-prazo"
                    className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
                  >
                    {t("admin.catalogo.form.prazo")}
                  </label>
                  <input
                    id="srv-prazo"
                    type="number"
                    min={1}
                    value={form.prazoHoras}
                    aria-invalid={campoInvalido === "prazo" || undefined}
                    onChange={(ev) => setForm({ ...form, prazoHoras: ev.target.value })}
                    className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 font-mono text-sm text-ink"
                  />
                </div>

                <div className="grid gap-1">
                  <label
                    htmlFor="srv-ordem"
                    className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
                  >
                    {t("admin.catalogo.form.ordem")}
                  </label>
                  <input
                    id="srv-ordem"
                    type="number"
                    value={form.ordem}
                    onChange={(ev) => setForm({ ...form, ordem: ev.target.value })}
                    className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 font-mono text-sm text-ink"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={aGuardar}
                onClick={() => setForm(null)}
                className="min-h-10 rounded-[2px] border border-rule-2 px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:text-ink"
              >
                {t("comum.cancelar")}
              </button>
              <button
                type="submit"
                disabled={aGuardar}
                className="min-h-10 rounded-[2px] border border-accent-fill bg-accent-fill px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent-ink disabled:opacity-55"
              >
                {aGuardar ? t("admin.catalogo.form.guardando") : t("admin.catalogo.form.guardar")}
              </button>
            </div>
          </form>
        ) : null}
      </Dialogo>

      <Dialogo
        aberto={Boolean(alvoExcluir)}
        onFechar={() => {
          if (!aExcluir) {
            setAlvoExcluir(null);
            setEmUso(null);
          }
        }}
        rotuloId="dialog-excluir-titulo"
        origem={origemRef}
        destinoFallback={fallbackRef}
        fechavel={!aExcluir}
      >
        {alvoExcluir ? (
          <div className="p-5">
            {emUso ? (
              <>
                <h2 id="dialog-excluir-titulo" className="font-voice text-2xl font-medium text-ink">
                  {t("admin.catalogo.recusa.titulo")}
                </h2>
                <p className="mt-2 text-sm text-ink-2">
                  {emUso.ultimo_em
                    ? t("admin.catalogo.recusa.resumo", {
                        pedidos: emUso.pedidos,
                        consultas: emUso.consultas,
                        data: formatarDataHora(emUso.ultimo_em, intlLocale),
                      })
                    : t("admin.catalogo.recusa.resumo_sem_data", {
                        pedidos: emUso.pedidos,
                        consultas: emUso.consultas,
                      })}
                </p>
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    data-foco-inicial
                    onClick={() => {
                      setAlvoExcluir(null);
                      setEmUso(null);
                    }}
                    className="min-h-10 rounded-[2px] border border-rule-2 px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:text-ink"
                  >
                    {t("comum.fechar")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void aoDesativarEmVezDeExcluir()}
                    className="min-h-10 rounded-[2px] border border-accent-fill bg-accent-fill px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent-ink"
                  >
                    {t("admin.catalogo.recusa.desativar")}
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 id="dialog-excluir-titulo" className="font-voice text-2xl font-medium text-ink">
                  {t("admin.catalogo.excluir.titulo", {
                    nome: nomeTraduzido(locale, alvoExcluir),
                  })}
                </h2>
                <p className="mt-2 text-sm text-ink-2">{t("admin.catalogo.excluir.corpo")}</p>
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    data-foco-inicial
                    disabled={aExcluir}
                    onClick={() => setAlvoExcluir(null)}
                    className="min-h-10 rounded-[2px] border border-rule-2 px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:text-ink"
                  >
                    {t("comum.cancelar")}
                  </button>
                  <button
                    type="button"
                    disabled={aExcluir}
                    onClick={() => void aoConfirmarExcluir()}
                    className="min-h-10 rounded-[2px] border border-accent-fill bg-accent-fill px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent-ink disabled:opacity-55"
                  >
                    {t("admin.catalogo.excluir.confirmar")}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : null}
      </Dialogo>
    </div>
  );
}
