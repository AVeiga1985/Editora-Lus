"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { atenderConsulta, reenviarAviso } from "@/actions/admin";
import Dialogo from "@/components/chrome/dialogo";
import { type LinhaDaConsulta } from "@/lib/admin/leitura";
import { nomeDoItem, type Locale } from "@/lib/i18n";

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

type Props = {
  linhasIniciais: LinhaDaConsulta[];
  okLeitura: boolean;
  locale: Locale;
  textos: Record<string, string>;
};

export function PainelDeConsultas({
  linhasIniciais,
  okLeitura,
  locale,
  textos,
}: Props) {
  const router = useRouter();
  const [linhas, setLinhas] = useState<LinhaDaConsulta[]>(linhasIniciais);
  const [selecionada, setSelecionada] = useState<LinhaDaConsulta | null>(null);
  const [aAtender, setAAtender] = useState(false);
  const [reenviandoId, setReenviandoId] = useState<string | null>(null);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [errosPorConsulta, setErrosPorConsulta] = useState<Record<string, string>>({});
  const [avisoSucesso, setAvisoSucesso] = useState<string | null>(null);
  const [saindoId, setSaindoId] = useState<string | null>(null);

  const origemRef = useRef<HTMLButtonElement | null>(null);
  const fallbackRef = useRef<HTMLDivElement | null>(null);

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

  const textoContagem =
    linhas.length === 0
      ? t("admin.consultas.contagem.zero")
      : linhas.length === 1
        ? t("admin.consultas.contagem.um")
        : t("admin.consultas.contagem.varias", { n: linhas.length });

  async function aoConfirmarAtender() {
    if (!selecionada || aAtender) return;
    const alvo = selecionada;
    setAAtender(true);
    setErroGeral(null);
    setAvisoSucesso(null);

    const res = await atenderConsulta(alvo.consulta_id);
    setAAtender(false);

    if (!res.ok) {
      setSelecionada(null);
      if (res.codigo === "consulta_fechada") {
        setErroGeral(t(res.chave));
        setLinhas((atual) => atual.filter((l) => l.consulta_id !== alvo.consulta_id));
        router.refresh();
      } else {
        setErroGeral(t(res.chave));
      }
      return;
    }

    setSelecionada(null);
    setAvisoSucesso(t("admin.consultas.atendida"));
    setSaindoId(alvo.consulta_id);
    window.setTimeout(() => {
      setLinhas((atual) => atual.filter((l) => l.consulta_id !== alvo.consulta_id));
      setSaindoId(null);
    }, 180);
  }

  async function aoReenviar(linha: LinhaDaConsulta) {
    if (!linha.notificacao_id || reenviandoId) return;
    setReenviandoId(linha.notificacao_id);
    setErrosPorConsulta((atual) => {
      const copia = { ...atual };
      delete copia[linha.consulta_id];
      return copia;
    });

    const res = await reenviarAviso(linha.notificacao_id, undefined, linha.consulta_id);
    setReenviandoId(null);

    if (!res.ok || res.aviso === "falhou") {
      setErrosPorConsulta((atual) => ({
        ...atual,
        [linha.consulta_id]: t("admin.consultas.continua_a_falhar"),
      }));
      return;
    }

    setLinhas((atual) =>
      atual.map((l) =>
        l.consulta_id === linha.consulta_id
          ? { ...l, notificacao_estado: "enviada", notificacao_erro: null }
          : l,
      ),
    );
  }

  return (
    <div ref={fallbackRef} tabIndex={-1} className="space-y-5 outline-none">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-rule pb-3">
        <div>
          <h1 className="font-voice text-[clamp(24px,3.5vw,32px)] leading-[1.1] font-medium tracking-[-0.025em]">
            {t("admin.consultas.titulo")}
          </h1>
          <p className="mt-1 text-sm text-ink-3">{t("admin.consultas.subtitulo")}</p>
        </div>
        <span
          role="status"
          className="rounded-full border border-rule-2 px-2.5 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.08em] tabular-nums text-ink-2"
        >
          {textoContagem}
        </span>
      </div>

      <p className="rounded-[2px] border border-rule border-s-[3px] border-s-ink-2 bg-paper-2 px-4 py-2.5 text-sm text-ink-2">
        {t("admin.consultas.nota")}
      </p>

      {erroGeral ? (
        <div
          role="alert"
          className="rounded-[2px] border border-rule border-s-[3px] border-s-signal bg-paper-2 px-4 py-3 text-sm text-signal-text"
        >
          {erroGeral}
        </div>
      ) : null}

      {avisoSucesso ? (
        <div
          role="status"
          className="rounded-[2px] border border-rule bg-paper-2 px-4 py-2.5 font-mono text-xs text-ink"
        >
          {avisoSucesso}
        </div>
      ) : null}

      {!okLeitura ? (
        <div
          role="alert"
          className="space-y-3 rounded-[2px] border border-rule border-s-[3px] border-s-signal bg-paper-2 px-4 py-4 text-sm text-signal-text"
        >
          <p>{t("admin.consultas.erro")}</p>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="min-h-10 rounded-[2px] border border-ink px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink hover:bg-ink hover:text-paper"
          >
            {t("admin.consultas.tentar")}
          </button>
        </div>
      ) : linhas.length === 0 ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-[2px] border border-dashed border-rule-2 bg-paper-2 p-8 text-center text-sm text-ink-2"
        >
          {t("admin.consultas.vazia")}
        </p>
      ) : (
        <ul className="grid gap-3">
          {linhas.map((linha) => {
            const falhou = linha.notificacao_estado === "falhou";
            const pendente = linha.notificacao_estado === "pendente";
            const reenviando = Boolean(
              linha.notificacao_id && reenviandoId === linha.notificacao_id,
            );
            const saindo = saindoId === linha.consulta_id;

            return (
              <li
                key={linha.consulta_id}
                className={`consulta-card rounded-[2px] border border-rule border-s-[3px] border-s-rule-2 bg-paper-2 p-4 transition-opacity duration-180 motion-reduce:transition-none ${
                  saindo ? "opacity-0" : "opacity-100"
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[2px] border border-dashed border-rule-2 px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink-3">
                      {t("admin.consultas.tag")}
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-ink-3">
                      {formatarDataHora(linha.criado_em, intlLocale)}
                    </span>
                  </div>
                  <span className="rounded-[2px] border border-rule px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-ink-3">
                    {t("admin.consultas.sem_valor")}
                  </span>
                </div>

                <div className="mt-3">
                  <h2 className="font-voice text-xl font-medium tracking-[-0.015em] text-ink">
                    {linha.cliente_nome || "—"}
                  </h2>
                  {linha.cliente_email ? (
                    <p className="font-mono text-[11px] text-ink-3">{linha.cliente_email}</p>
                  ) : null}
                </div>

                {linha.itens.length > 0 ? (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {linha.itens.map((item) => (
                      <li
                        key={`${linha.consulta_id}-${item.servico_id}-${item.ordem}`}
                        className="rounded-[2px] border border-rule-2 bg-paper px-2 py-0.5 font-mono text-[10.5px] text-ink-2"
                      >
                        {nomeDoItem(locale, item)}
                      </li>
                    ))}
                  </ul>
                ) : null}

                {errosPorConsulta[linha.consulta_id] ? (
                  <p role="alert" className="mt-3 font-mono text-xs text-signal-text">
                    {errosPorConsulta[linha.consulta_id]}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {falhou ? (
                      <span
                        role="status"
                        className="inline-flex items-center gap-2 font-mono text-[10.5px] text-signal-text"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-signal"
                          aria-hidden="true"
                        />
                        {t("admin.consultas.aviso.falhou")}
                        {linha.notificacao_id ? (
                          <button
                            type="button"
                            disabled={reenviando}
                            onClick={() => void aoReenviar(linha)}
                            className="underline underline-offset-2 hover:opacity-80 disabled:opacity-55"
                          >
                            {reenviando
                              ? t("admin.consultas.reenviando")
                              : t("admin.consultas.reenviar")}
                          </button>
                        ) : null}
                      </span>
                    ) : pendente ? (
                      <span
                        role="status"
                        className="inline-flex items-center gap-2 font-mono text-[10.5px] text-ink-3"
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-ink-3"
                          aria-hidden="true"
                        />
                        {t("admin.consultas.aviso.pendente")}
                      </span>
                    ) : linha.notificacao_estado === "enviada" ? (
                      <span
                        role="status"
                        className="inline-flex items-center gap-2 font-mono text-[10.5px] text-ink-2"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden="true" />
                        {t("admin.consultas.aviso.enviado")}
                      </span>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    aria-label={t("admin.consultas.atender.a11y", {
                      nome: linha.cliente_nome || "—",
                    })}
                    onClick={(ev) => {
                      origemRef.current = ev.currentTarget;
                      setSelecionada(linha);
                    }}
                    className="min-h-10 rounded-[2px] border border-ink bg-transparent px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink transition-colors hover:bg-ink hover:text-paper"
                  >
                    {t("admin.consultas.atender")}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialogo
        aberto={Boolean(selecionada)}
        onFechar={() => {
          if (!aAtender) setSelecionada(null);
        }}
        rotuloId="dialog-atender-titulo"
        origem={origemRef}
        destinoFallback={fallbackRef}
        fechavel={!aAtender}
      >
        <div className="p-5">
          <h2 id="dialog-atender-titulo" className="font-voice text-2xl font-medium text-ink">
            {t("admin.consultas.dialog.titulo", {
              nome: selecionada?.cliente_nome || "—",
            })}
          </h2>
          <p className="mt-2 text-sm text-ink-2">{t("admin.consultas.dialog.corpo")}</p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              data-foco-inicial
              disabled={aAtender}
              onClick={() => setSelecionada(null)}
              className="min-h-10 rounded-[2px] border border-rule-2 px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:text-ink"
            >
              {t("comum.cancelar")}
            </button>
            <button
              type="button"
              disabled={aAtender}
              onClick={() => void aoConfirmarAtender()}
              className="min-h-10 rounded-[2px] border border-accent-fill bg-accent-fill px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent-ink disabled:opacity-55"
            >
              {aAtender
                ? t("admin.consultas.dialog.confirmando")
                : t("admin.consultas.dialog.confirmar")}
            </button>
          </div>
        </div>
      </Dialogo>
    </div>
  );
}
