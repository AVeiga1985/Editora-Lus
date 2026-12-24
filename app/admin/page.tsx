import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";

import { TrilhaDaFila } from "@/components/admin/trilha";
import {
  formatarDataHora,
  formatarHoras,
  formatarReais,
  lerContagemDeConsultasAbertas,
  lerContagensDaFila,
  lerFila,
  lerSuporteContagens,
} from "@/lib/admin/leitura";
import { guardaDoPainel } from "@/lib/auth/painel";
import { filtroValido } from "@/lib/dominio/pedido";
import { textos } from "@/lib/i18n";

type Props = {
  searchParams: Promise<{ filtro?: string }>;
};

export default function PaginaDaFila({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1280px] px-5 py-8" aria-busy="true">
          <p className="m-label text-ink-3">…</p>
        </main>
      }
    >
      <FilaDoPedido searchParams={searchParams} />
    </Suspense>
  );
}

async function FilaDoPedido({ searchParams }: Props) {
  await io();
  const params = await searchParams;
  const filtro = filtroValido(params.filtro);
  const { perfil } = await guardaDoPainel(
    params.filtro ? `/admin?filtro=${encodeURIComponent(params.filtro)}` : "/admin",
  );
  const catalogo = textos(perfil.idioma);
  const t = (chave: string, params?: Record<string, string | number>) => {
    let texto = (catalogo as Record<string, string>)[chave] ?? chave;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        texto = texto.replaceAll(`{${k}}`, String(v));
      }
    }
    return texto;
  };

  const [{ ok: okContagens, contagens }, { ok: okFila, linhas }, consultasAbertas, suporteNovas] =
    await Promise.all([
      lerContagensDaFila(),
      lerFila(filtro),
      lerContagemDeConsultasAbertas(),
      lerSuporteContagens(),
    ]);

  const locale = perfil.idioma === "en" ? "en-US" : perfil.idioma === "es" ? "es-ES" : "pt-BR";

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-5 py-8 lg:flex-row lg:gap-8"
      lang={locale}
    >
      <TrilhaDaFila
        filtroAtivo={filtro}
        contagens={contagens}
        consultasAbertas={consultasAbertas}
        suporteNovas={suporteNovas}
        textos={catalogo}
      />

      <section className="min-w-0 flex-1" aria-labelledby="fila-titulo">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-rule pb-3">
          <h1
            id="fila-titulo"
            className="font-voice text-[clamp(24px,3.5vw,32px)] leading-[1.1] font-medium tracking-[-0.025em]"
          >
            {t(`admin.filtro.${filtro}`)}
          </h1>
          <span className="font-mono text-xs tabular-nums text-ink-3" role="status">
            {linhas.length}
          </span>
        </div>

        {!okContagens || !okFila ? (
          <div
            role="alert"
            className="border-s-[3px] border-signal bg-paper-2 px-4 py-3 text-sm text-signal-text"
          >
            {t("admin.fila.erro")}
          </div>
        ) : linhas.length === 0 ? (
          <p
            role="status"
            aria-live="polite"
            className="rounded-[2px] border border-rule bg-paper-2 p-6 text-sm text-ink-2"
          >
            {t("admin.fila.vazia")}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-[2px] border border-rule bg-paper">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-rule bg-paper-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-3">
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.fila.col.pedido")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.fila.col.cliente")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.fila.col.situacao")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.fila.col.valor")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.fila.col.ultimo_evento")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.fila.col.prazo")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.fila.col.deadline")}
                  </th>
                  <th scope="col" className="px-3 py-2.5">
                    {t("admin.fila.col.comprovante")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule text-sm">
                {linhas.map((linha) => {
                  const cancelado = linha.estado === "cancelado";
                  return (
                    <tr key={linha.pedido_id} className="hover:bg-paper-2">
                      <td className="px-3 py-3 font-mono font-medium tabular-nums">
                        <Link
                          href={`/admin/pedido/${linha.pedido_id}`}
                          className="underline decoration-rule-2 underline-offset-4 hover:decoration-ink"
                        >
                          #{linha.numero}
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-ink">{linha.cliente_nome || "—"}</td>
                      <td className="px-3 py-3">
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          <span className="rounded-[2px] border border-rule-2 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-2">
                            {t(`admin.filtro.${linha.situacao}`)}
                          </span>
                          {linha.blueprint_atraso_ha ? (
                            <span className="font-mono text-[10px] uppercase text-signal-text" title={t("admin.papel.atraso.blueprint_ha", { h: formatarHoras(linha.blueprint_atraso_ha) })}>
                              {t("admin.papel.atraso.blueprint_ha", { h: formatarHoras(linha.blueprint_atraso_ha) })}
                            </span>
                          ) : null}
                          {linha.livro_atraso_ha ? (
                            <span className="font-mono text-[10px] uppercase text-signal-text" title={t("admin.papel.atraso.livro_ha", { h: formatarHoras(linha.livro_atraso_ha) })}>
                              {t("admin.papel.atraso.livro_ha", { h: formatarHoras(linha.livro_atraso_ha) })}
                            </span>
                          ) : null}
                          {linha.servico_atraso_ha && linha.servico_atraso_item_nome ? (
                            <span className="font-mono text-[10px] uppercase text-signal-text" title={t("admin.papel.atraso.servico", { item: linha.servico_atraso_item_nome, h: formatarHoras(linha.servico_atraso_ha) })}>
                              <span className="hidden sm:inline">{t("admin.papel.atraso.servico", { item: linha.servico_atraso_item_nome, h: formatarHoras(linha.servico_atraso_ha) })}</span>
                              <span className="sm:hidden">{linha.servico_atraso_item_nome} ({formatarHoras(linha.servico_atraso_ha)})</span>
                            </span>
                          ) : null}
                        </span>
                      </td>
                      <td className="px-3 py-3 font-mono tabular-nums text-ink">
                        {formatarReais(linha.valor_total_centavos, locale)}
                        {cancelado ? (
                          <span className="ml-2 font-mono text-[10px] uppercase text-ink-3">
                            {t("admin.fila.nao_entrou")}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs tabular-nums text-ink-2">
                        {formatarDataHora(linha.ultimo_evento_em, locale)}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs tabular-nums text-ink-2">
                        {linha.servico_prazo_horas !== null ? formatarHoras(String(linha.servico_prazo_horas)) : "—"}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs tabular-nums text-ink-2">
                        {linha.servico_deadline ? formatarDataHora(linha.servico_deadline, locale) : "—"}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs text-ink-3">
                        {linha.comprovante_caminho
                          ? linha.comprovante_nome ?? t("admin.comprovante.padrao")
                          : t("admin.fila.sem_comprovante")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
