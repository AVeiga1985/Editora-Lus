"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import FioConversaAdmin from "@/components/admin/fio-conversa-admin";
import EtiquetaTipo from "@/components/suporte/etiqueta-tipo";
import type { ConversaDetalhe, ConversaResumo, MensagemSuporte } from "@/lib/dominio/suporte";
import type { ChavesDaTela, Locale } from "@/lib/i18n";

type FiltroEstado = "todas" | "abertas" | "encerradas";

function codigoLocale(locale: Locale): string {
  if (locale === "en") return "en-US";
  if (locale === "es") return "es-ES";
  return "pt-BR";
}

function formatarDataCurta(iso: string | null | undefined, locale: Locale): string {
  if (!iso) return "";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "";
  return new Intl.DateTimeFormat(codigoLocale(locale), {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(data);
}

function formatarDataHora(iso: string | null | undefined, locale: Locale): string {
  if (!iso) return "";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "";
  return new Intl.DateTimeFormat(codigoLocale(locale), {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(data);
}

type Props = {
  conversas: ConversaResumo[];
  okLeitura: boolean;
  conversaSelecionada: ConversaDetalhe | null;
  mensagensSelecionadas: MensagemSuporte[];
  textos: ChavesDaTela;
  locale: Locale;
};

export default function SuporteInbox({
  conversas,
  okLeitura,
  conversaSelecionada,
  mensagensSelecionadas,
  textos,
  locale,
}: Props) {
  const router = useRouter();
  const [filtro, setFiltro] = useState<FiltroEstado>("todas");

  const filtradas = useMemo(() => {
    if (filtro === "abertas") return conversas.filter((c) => c.estado === "aberta");
    if (filtro === "encerradas") return conversas.filter((c) => c.estado === "encerrada");
    return conversas;
  }, [conversas, filtro]);

  const opcoes: Array<{ id: FiltroEstado; label: string }> = [
    { id: "todas", label: textos["admin.suporte.filtro.todas"] },
    { id: "abertas", label: textos["admin.suporte.filtro.abertas"] },
    { id: "encerradas", label: textos["admin.suporte.filtro.encerradas"] },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div
        className={`flex-wrap items-center justify-between gap-3 ${conversaSelecionada ? "hidden min-[1080px]:flex" : "flex"}`}
      >
        <div
          role="group"
          aria-label={textos["admin.suporte.filtro.rotulo"]}
          className="inline-flex rounded-[2px] border border-rule-2 bg-paper-2 p-0.5"
        >
          {opcoes.map((opcao) => {
            const ativo = filtro === opcao.id;
            return (
              <button
                key={opcao.id}
                type="button"
                aria-pressed={ativo}
                onClick={() => setFiltro(opcao.id)}
                className={`min-h-9 rounded-[1px] px-3 font-mono text-[10.5px] uppercase tracking-[0.1em] transition-colors ${
                  ativo ? "bg-paper text-ink" : "text-ink-2 hover:text-ink"
                }`}
              >
                {opcao.label}
              </button>
            );
          })}
        </div>
      </div>

      {!okLeitura ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-[2px] border border-signal-text bg-paper p-5"
        >
          <p className="font-serif text-[16px] text-ink">{textos["admin.suporte.erro_leitura"]}</p>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="min-h-10 rounded-[2px] border border-rule px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink hover:bg-paper-3"
          >
            {textos["admin.suporte.tentar_novamente"]}
          </button>
        </div>
      ) : conversas.length === 0 ? (
        <div className="rounded-[2px] border border-rule-2 bg-paper p-8 text-center">
          <p className="font-serif text-[16px] text-ink-2">{textos["admin.suporte.vazio"]}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 min-[1080px]:grid-cols-[minmax(320px,420px)_1fr]">
          <ul
            className={`flex-col gap-2 ${conversaSelecionada ? "hidden min-[1080px]:flex" : "flex"}`}
          >
            {filtradas.length === 0 ? (
              <li className="rounded-[2px] border border-rule-2 bg-paper p-6 text-center">
                <p className="font-serif text-[15px] text-ink-2">
                  {textos["admin.suporte.vazio_filtro"]}
                </p>
              </li>
            ) : (
              filtradas.map((conversa) => {
                const selecionada = conversaSelecionada?.conversa_id === conversa.conversa_id;
                const dataEncerrada = formatarDataCurta(conversa.encerrada_em, locale);
                const classeCartao = `flex min-h-11 flex-col gap-1.5 rounded-[2px] border p-4 transition-colors ${
                  selecionada
                    ? "border-ink bg-paper"
                    : "border-rule-2 bg-paper hover:border-rule"
                }`;
                const conteudoCartao = (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-2">
                        {conversa.nova_para_admin ? (
                          <span
                            aria-label={textos["admin.suporte.nova_aria"]}
                            className="inline-block h-2 w-2 shrink-0 rounded-full bg-signal-text"
                          />
                        ) : null}
                        <span className="truncate">{conversa.cliente_nome || "—"}</span>
                      </span>
                      <time
                        dateTime={conversa.ultima_mensagem_em}
                        className="shrink-0 font-mono text-[10px] tabular-nums text-ink-3"
                      >
                        {formatarDataHora(conversa.ultima_mensagem_em, locale)}
                      </time>
                    </div>
                    <p className="truncate font-serif text-[16px] font-medium text-ink">
                      {conversa.assunto}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <EtiquetaTipo tipo={conversa.tipo} textos={textos} />
                      {conversa.pedido_numero !== null && conversa.pedido_numero !== undefined ? (
                        <span className="font-mono text-[10px] text-ink-3">
                          {(textos["suporte.pedido_prefixo"] ?? "pedido {numero}").replace(
                            "{numero}",
                            String(conversa.pedido_numero),
                          )}
                        </span>
                      ) : null}
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-3">
                        {conversa.estado === "encerrada"
                          ? (textos["admin.suporte.estado_encerrada_data"] ?? "encerrada · {data}").replace(
                              "{data}",
                              dataEncerrada,
                            )
                          : textos["admin.suporte.estado_aberta"]}
                      </span>
                    </div>
                    {conversa.ultima_mensagem_texto ? (
                      <p className="truncate font-serif text-[13.5px] text-ink-2">
                        <span className="font-mono text-[10.5px] text-ink-3">
                          {conversa.ultima_mensagem_de === "admin"
                            ? textos["suporte.lado_equipe"]
                            : conversa.cliente_nome || textos["suporte.lado_cliente"]}
                          {": "}
                        </span>
                        {conversa.ultima_mensagem_texto}
                      </p>
                    ) : null}
                  </>
                );
                return (
                  <li key={conversa.conversa_id}>
                    <Link
                      href={`/admin/suporte/${conversa.conversa_id}`}
                      aria-current={selecionada ? "page" : undefined}
                      className={`${classeCartao} min-[1080px]:hidden`}
                    >
                      {conteudoCartao}
                    </Link>
                    <Link
                      href={`/admin/suporte?conversa=${conversa.conversa_id}`}
                      aria-current={selecionada ? "page" : undefined}
                      className={`${classeCartao} hidden min-[1080px]:flex`}
                    >
                      {conteudoCartao}
                    </Link>
                  </li>
                );
              })
            )}
          </ul>

          <div className={conversaSelecionada ? "block" : "hidden min-[1080px]:block"}>
            {conversaSelecionada ? (
              <>
                <Link
                  href="/admin/suporte"
                  className="mb-3 inline-flex min-h-11 items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:text-ink min-[1080px]:hidden"
                >
                  <span aria-hidden="true">←</span>
                  <span>{textos["admin.suporte.voltar"]}</span>
                </Link>
                <FioConversaAdmin
                  key={conversaSelecionada.conversa_id}
                  conversaInicial={conversaSelecionada}
                  mensagensIniciais={mensagensSelecionadas}
                  textos={textos}
                  locale={locale}
                />
              </>
            ) : (
              <div className="flex min-h-[260px] items-center justify-center rounded-[2px] border border-rule-2 bg-paper p-8 text-center">
                <p className="font-serif text-[16px] text-ink-3">
                  {textos["admin.suporte.selecione"]}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
