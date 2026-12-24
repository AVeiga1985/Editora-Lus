"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  encerrarConversaAdminAction,
  marcarConversaLidaAdminAction,
  responderConversaAdminAction,
} from "@/app/admin/suporte/acoes";
import DialogoEncerrar from "@/components/admin/dialogo-encerrar";
import EtiquetaTipo from "@/components/suporte/etiqueta-tipo";
import type { ConversaDetalhe, MensagemSuporte } from "@/lib/dominio/suporte";
import { LIMITE_MENSAGEM } from "@/lib/dominio/suporte";
import type { ChavesDaTela, Locale } from "@/lib/i18n";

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

function formatarDataHora(iso: string, locale: Locale): string {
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
  conversaInicial: ConversaDetalhe;
  mensagensIniciais: MensagemSuporte[];
  textos: ChavesDaTela;
  locale: Locale;
  mostrarVoltar?: boolean;
};

export default function FioConversaAdmin({
  conversaInicial,
  mensagensIniciais,
  textos,
  locale,
  mostrarVoltar = false,
}: Props) {
  const router = useRouter();
  const [conversa, setConversa] = useState<ConversaDetalhe>(conversaInicial);
  const [mensagens, setMensagens] = useState<MensagemSuporte[]>(mensagensIniciais);
  const [resposta, setResposta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [encerrando, setEncerrando] = useState(false);
  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const botaoEncerrarRef = useRef<HTMLButtonElement | null>(null);
  const cabecalhoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (conversaInicial.ultima_mensagem_de !== "cliente") return;
    let ativo = true;
    void marcarConversaLidaAdminAction(conversaInicial.conversa_id)
      .then((res) => {
        if (!ativo || !res.ok) return;
        setConversa(res.conversa);
        setMensagens(res.mensagens);
        router.refresh();
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [conversaInicial.conversa_id, conversaInicial.ultima_mensagem_de, router]);

  async function handleResponder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const textoLimpo = resposta.trim();
    if (!textoLimpo) {
      setErro(textos["erros.texto_obrigatorio"] ?? textos["admin.suporte.erro_resposta"]);
      return;
    }

    setEnviando(true);
    setErro(null);
    try {
      const res = await responderConversaAdminAction(conversa.conversa_id, textoLimpo);
      if (!res.ok) {
        setErro(textos[res.chaveI18n] ?? textos["admin.suporte.erro_resposta"]);
        return;
      }

      setResposta("");
      setConversa((prev) => ({
        ...prev,
        estado: "aberta",
        encerrada_em: null,
        ultima_mensagem_de: "admin",
        ultima_mensagem_em: res.criadoEm,
      }));
      const atualizada = await marcarConversaLidaAdminAction(conversa.conversa_id);
      if (atualizada.ok) {
        setConversa(atualizada.conversa);
        setMensagens(atualizada.mensagens);
      }
      router.refresh();
    } catch {
      setErro(textos["admin.suporte.erro_resposta"]);
    } finally {
      setEnviando(false);
    }
  }

  async function handleConfirmarEncerrar() {
    setEncerrando(true);
    setErro(null);
    try {
      const res = await encerrarConversaAdminAction(conversa.conversa_id);
      if (!res.ok) {
        setErro(textos[res.chaveI18n] ?? textos["admin.suporte.erro_encerrar"]);
        requestAnimationFrame(() => {
          botaoEncerrarRef.current?.focus();
        });
        return;
      }

      setConversa((prev) => ({
        ...prev,
        estado: "encerrada",
        encerrada_em: res.encerradaEm,
      }));
      router.refresh();
      requestAnimationFrame(() => {
        cabecalhoRef.current?.focus();
      });
    } catch {
      setErro(textos["admin.suporte.erro_encerrar"]);
      requestAnimationFrame(() => {
        botaoEncerrarRef.current?.focus();
      });
    } finally {
      setEncerrando(false);
      setDialogoAberto(false);
    }
  }

  function handleCancelarEncerrar() {
    setDialogoAberto(false);
    requestAnimationFrame(() => {
      botaoEncerrarRef.current?.focus();
    });
  }

  const dataEncerrada = formatarDataCurta(conversa.encerrada_em, locale);
  const restantes = Math.max(0, LIMITE_MENSAGEM - resposta.length);

  return (
    <section className="flex flex-col gap-5 rounded-[2px] border border-rule bg-paper p-5">
      {mostrarVoltar ? (
        <Link
          href="/admin/suporte"
          className="inline-flex min-h-9 w-fit items-center font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:text-ink"
        >
          ← {textos["admin.suporte.voltar"]}
        </Link>
      ) : null}

      <div
        ref={cabecalhoRef}
        tabIndex={-1}
        className="flex flex-col gap-2 border-b border-rule-2 pb-4 outline-none"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2">
            {conversa.cliente_nome || "—"}
          </span>
          <EtiquetaTipo tipo={conversa.tipo} textos={textos} />
          {conversa.pedido_numero !== null && conversa.pedido_numero !== undefined ? (
            <span className="font-mono text-[10.5px] text-ink-3">
              {(textos["suporte.pedido_prefixo"] ?? "pedido {numero}").replace(
                "{numero}",
                String(conversa.pedido_numero),
              )}
            </span>
          ) : null}
          <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-3">
            {conversa.estado === "encerrada"
              ? (textos["admin.suporte.estado_encerrada_data"] ?? "encerrada · {data}").replace(
                  "{data}",
                  dataEncerrada,
                )
              : textos["admin.suporte.estado_aberta"]}
          </span>
        </div>
        <h2 className="font-serif text-[22px] font-medium leading-snug text-ink">
          {conversa.assunto}
        </h2>
        {conversa.estado === "encerrada" && dataEncerrada ? (
          <p className="font-mono text-[11px] text-ink-2">
            {(textos["admin.suporte.encerrada_nota"] ?? "").replace("{data}", dataEncerrada)}
          </p>
        ) : null}
      </div>

      <ol className="flex flex-col gap-4">
        {mensagens.map((msg) => {
          const eEquipe = msg.autor_de === "admin";
          const ladoLabel = eEquipe ? textos["suporte.lado_equipe"] : textos["suporte.lado_cliente"];
          return (
            <li
              key={msg.id}
              className={`flex flex-col gap-1.5 ${eEquipe ? "border-l-2 border-ink pl-4" : ""}`}
            >
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-ink-3">
                <span className="font-medium text-ink-2">{msg.autor_nome || ladoLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{ladoLabel}</span>
                <span aria-hidden="true">·</span>
                <time dateTime={msg.criado_em}>{formatarDataHora(msg.criado_em, locale)}</time>
              </div>
              <p className="whitespace-pre-wrap font-serif text-[16px] leading-relaxed text-ink">
                {msg.texto}
              </p>
            </li>
          );
        })}
      </ol>

      <form onSubmit={handleResponder} className="mt-2 flex flex-col gap-3 border-t border-rule-2 pt-4">
        {conversa.estado === "encerrada" ? (
          <p className="font-mono text-[10.5px] text-ink-2">
            {textos["admin.suporte.reabre_aviso"]}
          </p>
        ) : null}

        <label
          htmlFor={`resposta-admin-${conversa.conversa_id}`}
          className="m-label text-ink-2"
        >
          {textos["admin.suporte.responder_label"]}
        </label>
        <textarea
          id={`resposta-admin-${conversa.conversa_id}`}
          value={resposta}
          onChange={(e) => setResposta(e.target.value)}
          maxLength={LIMITE_MENSAGEM}
          rows={4}
          placeholder={textos["admin.suporte.responder_placeholder"]}
          className="min-h-24 w-full rounded-[2px] border border-rule bg-paper-2 p-3 font-serif text-[15px] text-ink placeholder:text-ink-3 focus:border-ink focus:outline-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-[10.5px] tabular-nums text-ink-3">
            {(textos["suporte.carateres_restantes"] ?? "{n}").replace("{n}", String(restantes))}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {conversa.estado !== "encerrada" ? (
              <button
                ref={botaoEncerrarRef}
                type="button"
                onClick={() => setDialogoAberto(true)}
                className="min-h-10 rounded-[2px] border border-rule-2 bg-transparent px-3.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:bg-paper-3"
              >
                {textos["admin.suporte.encerrar"]}
              </button>
            ) : null}
            <button
              type="submit"
              disabled={enviando}
              className="min-h-11 rounded-[2px] border border-ink bg-ink px-5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-paper hover:opacity-90 disabled:opacity-50"
            >
              {enviando ? textos["admin.suporte.enviando"] : textos["admin.suporte.responder"]}
            </button>
          </div>
        </div>
        {erro ? (
          <p role="alert" className="font-mono text-[11px] text-signal-text">
            {erro}
          </p>
        ) : null}
      </form>

      <DialogoEncerrar
        aberto={dialogoAberto}
        clienteNome={conversa.cliente_nome}
        enviando={encerrando}
        textos={textos}
        onCancelar={handleCancelarEncerrar}
        onConfirmar={handleConfirmarEncerrar}
      />
    </section>
  );
}
