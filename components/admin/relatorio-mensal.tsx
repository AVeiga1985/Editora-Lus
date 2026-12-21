"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { DialogoReclamacao } from "@/components/admin/dialogo-reclamacao";
import type { LinhaAtrasoRelatorio, LinhaRelatorioMensal } from "@/lib/admin/leitura";

type Props = {
  mes: string;
  mesesDisponiveis: string[];
  relatorio: LinhaRelatorioMensal;
  atrasos: LinhaAtrasoRelatorio[];
  textos: Record<string, string>;
};

function calcularPercentagem(dentro: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((dentro / total) * 100);
}

function LinhaOkr({
  nome,
  desc,
  dentro,
  total,
  semJanelas,
}: {
  nome: string;
  desc: string;
  dentro: number;
  total: number;
  semJanelas: string;
}) {
  const pct = calcularPercentagem(dentro, total);
  const faixa = pct === null ? -1 : pct >= 90 ? 2 : pct >= 70 ? 1 : 0;

  return (
    <div className="grid grid-cols-1 gap-2 border-b border-rule py-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div>
        <p className="text-[15px] font-medium leading-snug text-ink">{nome}</p>
        <p className="mt-0.5 max-w-[62ch] text-[13px] leading-snug text-ink-3">{desc}</p>
        <div className="mt-2.5 grid max-w-[420px] grid-cols-3 gap-1" aria-hidden="true">
          {[0, 1, 2].map((idx) => (
            <span
              key={idx}
              className={`block h-1 border ${
                idx <= faixa
                  ? "border-ink bg-ink"
                  : "border-rule-2 bg-paper-3"
              }`}
            />
          ))}
        </div>
      </div>
      <div className="flex items-baseline gap-3 self-center whitespace-nowrap font-mono tabular-nums">
        {pct === null ? (
          <span className="text-[11px] uppercase tracking-[0.08em] text-ink-3">
            {semJanelas}
          </span>
        ) : (
          <>
            <span className="text-[28px] font-medium leading-none tracking-[-0.04em] text-ink">
              {pct}%
            </span>
            <span className="text-xs text-ink-2">
              <strong className="font-semibold text-ink">{dentro}</strong> / {total}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

export function RelatorioMensal({
  mes,
  mesesDisponiveis,
  relatorio,
  atrasos,
  textos,
}: Props) {
  const t = (chave: string) => textos[chave] ?? chave;
  const router = useRouter();
  const [pedidoAberto, setPedidoAberto] = useState<LinhaAtrasoRelatorio | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const botaoOrigemRef = useRef<HTMLButtonElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const okr5Pct = calcularPercentagem(
    relatorio.okr5_sem_reclamacao,
    relatorio.okr5_total,
  );

  function abrirDialogo(pedido: LinhaAtrasoRelatorio, btn: HTMLButtonElement) {
    botaoOrigemRef.current = btn;
    setPedidoAberto(pedido);
  }

  function fecharDialogo() {
    setPedidoAberto(null);
    requestAnimationFrame(() => {
      botaoOrigemRef.current?.focus();
    });
  }

  function aoSalvar() {
    setToast(t("admin.relatorio.reclamacao.sucesso"));
    router.refresh();
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }

  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="m-label text-ink-3">{t("admin.trilha.fora_do_pedido")}</p>
          <h1 className="mt-1 text-[clamp(30px,5vw,44px)] font-medium leading-[1.05] tracking-[-0.03em] text-ink">
            {t("admin.relatorio.titulo")}
          </h1>
          <p className="mt-2 font-mono text-[11px] text-ink-3">
            {t("admin.relatorio.subtitulo")}
          </p>
        </div>

        <form action="/admin/relatorio" method="get" className="flex items-end gap-2">
          <div className="grid gap-1">
            <label htmlFor="filtro-mes" className="m-label text-ink-3">
              {t("admin.relatorio.filtro.mes")}
            </label>
            <select
              key={mes}
              id="filtro-mes"
              name="mes"
              defaultValue={mes}
              className="min-h-10 rounded-[2px] border border-rule-2 bg-paper px-2.5 font-mono text-xs text-ink"
            >
              {mesesDisponiveis.map((m) => {
                const [anoStr, mesStr] = m.split("-");
                const dataRef = new Date(Date.UTC(Number(anoStr), Number(mesStr) - 1, 15));
                const rotulo = Number.isNaN(dataRef.getTime())
                  ? m
                  : new Intl.DateTimeFormat(undefined, {
                      month: "long",
                      year: "numeric",
                      timeZone: "UTC",
                    }).format(dataRef);
                return (
                  <option key={m} value={m}>
                    {rotulo}
                  </option>
                );
              })}
            </select>
          </div>
          <button
            type="submit"
            className="min-h-10 rounded-[2px] border border-ink bg-transparent px-3 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink hover:bg-ink hover:text-paper"
          >
            {t("admin.relatorio.filtro.aplicar")}
          </button>
        </form>
      </header>

      <section aria-labelledby="sec-okrs">
        <h2 id="sec-okrs" className="border-b border-rule-2 pb-2 text-xl font-medium text-ink">
          {t("admin.relatorio.okr.titulo")}
        </h2>
        <LinhaOkr
          nome={t("admin.relatorio.okr1.nome")}
          desc={t("admin.relatorio.okr1.desc")}
          dentro={relatorio.okr1_dentro}
          total={relatorio.okr1_total}
          semJanelas={t("admin.relatorio.sem_janelas")}
        />
        <LinhaOkr
          nome={t("admin.relatorio.okr2.nome")}
          desc={t("admin.relatorio.okr2.desc")}
          dentro={relatorio.okr2_dentro}
          total={relatorio.okr2_total}
          semJanelas={t("admin.relatorio.sem_janelas")}
        />
        <LinhaOkr
          nome={t("admin.relatorio.okr3.nome")}
          desc={t("admin.relatorio.okr3.desc")}
          dentro={relatorio.okr3_dentro}
          total={relatorio.okr3_total}
          semJanelas={t("admin.relatorio.sem_janelas")}
        />
      </section>

      <section
        aria-labelledby="sec-okr5"
        className="grid max-w-[780px] gap-3 rounded-[2px] border border-rule bg-paper-2 p-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="sec-okr5" className="text-lg font-medium text-ink">
              {t("admin.relatorio.okr5.nome")}
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-3">{t("admin.relatorio.okr5.desc")}</p>
          </div>
          <div className="flex items-baseline gap-3 font-mono tabular-nums">
            {okr5Pct === null ? (
              <span className="text-[11px] uppercase tracking-[0.08em] text-ink-3">
                {t("admin.relatorio.sem_janelas")}
              </span>
            ) : (
              <>
                <span className="text-[30px] font-medium leading-none tracking-[-0.04em] text-ink">
                  {okr5Pct}%
                </span>
                <span className="text-xs text-ink-2">
                  <strong className="font-semibold text-ink">
                    {relatorio.okr5_sem_reclamacao}
                  </strong>{" "}
                  / {relatorio.okr5_total}
                </span>
              </>
            )}
          </div>
        </div>

        <dl className="grid border-t border-rule text-sm">
          <div className="flex justify-between border-b border-rule py-1.5">
            <dt className="text-ink-2">{t("admin.relatorio.okr5.manual_sim")}</dt>
            <dd className="font-mono tabular-nums text-ink">{relatorio.okr5_manual_sim}</dd>
          </div>
          <div className="flex justify-between border-b border-rule py-1.5">
            <dt className="text-ink-2">{t("admin.relatorio.okr5.manual_nao")}</dt>
            <dd className="font-mono tabular-nums text-ink">{relatorio.okr5_manual_nao}</dd>
          </div>
          <div className="flex justify-between border-b border-rule py-1.5">
            <dt className="text-ink-2">{t("admin.relatorio.okr5.plataforma")}</dt>
            <dd className="font-mono tabular-nums text-ink">{relatorio.okr5_plataforma}</dd>
          </div>
          <div className="flex justify-between pt-2 font-medium">
            <dt className="text-ink">{t("admin.relatorio.okr5.total")}</dt>
            <dd className="font-mono tabular-nums text-ink">{relatorio.okr5_total}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="sec-avisos">
        <h2 id="sec-avisos" className="border-b border-rule-2 pb-2 text-xl font-medium text-ink">
          {t("admin.relatorio.avisos.titulo")}
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: t("admin.relatorio.avisos.blueprint"), val: relatorio.avisos_blueprint },
            { label: t("admin.relatorio.avisos.livro"), val: relatorio.avisos_livro },
            { label: t("admin.relatorio.avisos.servico"), val: relatorio.avisos_servico },
            { label: t("admin.relatorio.avisos.total"), val: relatorio.avisos_total },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-[2px] border border-rule bg-paper-2 p-3"
            >
              <p className="m-label text-ink-3">{item.label}</p>
              <p className="mt-1 font-mono text-2xl font-medium tabular-nums text-ink">
                {item.val}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="sec-atrasos">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule-2 pb-2">
          <h2 id="sec-atrasos" className="text-xl font-medium text-ink">
            {t("admin.relatorio.atrasos.titulo")}
          </h2>
          <p className="font-mono text-[10.5px] text-ink-3">
            {t("admin.relatorio.atrasos.sem_pii")}
          </p>
        </div>

        {atrasos.length === 0 ? (
          <p className="mt-4 rounded-[2px] border border-rule bg-paper-2 p-4 text-sm text-ink-2">
            {t("admin.relatorio.atrasos.vazio")}
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-rule text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-3">
                  <th className="py-2 pr-3">{t("admin.relatorio.atrasos.col.pedido")}</th>
                  <th className="py-2 pr-3">{t("admin.relatorio.atrasos.col.situacao")}</th>
                  <th className="py-2 pr-3">{t("admin.relatorio.atrasos.col.atraso")}</th>
                  <th className="py-2">{t("admin.relatorio.atrasos.col.reclamacao")}</th>
                </tr>
              </thead>
              <tbody>
                {atrasos.map((linha) => {
                  const tiposAtraso: string[] = [];
                  if (linha.blueprint_atraso_ha) tiposAtraso.push(t("admin.relatorio.avisos.blueprint"));
                  if (linha.livro_atraso_ha) tiposAtraso.push(t("admin.relatorio.avisos.livro"));
                  if (linha.servico_atraso_ha) tiposAtraso.push(t("admin.relatorio.avisos.servico"));

                  const estadoTexto =
                    linha.houve_reclamacao === true
                      ? t("admin.relatorio.reclamacao.sim")
                      : linha.houve_reclamacao === false
                        ? t("admin.relatorio.reclamacao.nao")
                        : t("admin.relatorio.reclamacao.pendente");

                  const autor = linha.anotado_por_nome ?? linha.anotado_por;

                  return (
                    <tr key={linha.pedido_id} className="border-b border-rule">
                      <td className="py-3 pr-3 font-mono tabular-nums">
                        <Link
                          href={`/admin/pedido/${linha.pedido_id}`}
                          className="underline decoration-rule-2 underline-offset-2 hover:text-signal-text"
                        >
                          #{linha.numero}
                        </Link>
                      </td>
                      <td className="py-3 pr-3 text-ink-2">
                        {textos[`admin.filtro.${linha.situacao}`] ?? linha.situacao}
                      </td>
                      <td className="py-3 pr-3 font-mono text-xs text-signal-text">
                        {tiposAtraso.join(" · ")}
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-ink-2">{estadoTexto}</span>
                          {autor ? (
                            <span className="font-mono text-[10px] text-ink-3">({autor})</span>
                          ) : null}
                          <button
                            type="button"
                            onClick={(e) => abrirDialogo(linha, e.currentTarget)}
                            className="min-h-8 rounded-[2px] border border-rule-2 px-2.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-2 hover:border-ink hover:text-ink"
                          >
                            {linha.houve_reclamacao === null
                              ? t("admin.relatorio.reclamacao.anotar")
                              : t("admin.relatorio.reclamacao.editar")}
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

      <DialogoReclamacao
        pedido={pedidoAberto}
        mes={mes}
        textos={textos}
        onFechar={fecharDialogo}
        onSalvo={aoSalvar}
      />

      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 rounded-[2px] bg-ink px-4 py-2 font-mono text-[11px] text-paper"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
