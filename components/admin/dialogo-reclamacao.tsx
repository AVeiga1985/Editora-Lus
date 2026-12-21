"use client";

import { useEffect, useRef, useState } from "react";

import { anotarReclamacao } from "@/actions/admin";
import type { LinhaAtrasoRelatorio } from "@/lib/admin/leitura";

type Props = {
  pedido: LinhaAtrasoRelatorio | null;
  mes: string;
  textos: Record<string, string>;
  onFechar: () => void;
  onSalvo: () => void;
};

export function DialogoReclamacao({ pedido, mes, textos, onFechar, onSalvo }: Props) {
  const t = (chave: string) => textos[chave] ?? chave;
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [escolha, setEscolha] = useState<boolean | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pedidoAnteriorId, setPedidoAnteriorId] = useState<string | null>(null);

  const pedidoIdAtual = pedido?.pedido_id ?? null;
  if (pedidoIdAtual !== pedidoAnteriorId) {
    setPedidoAnteriorId(pedidoIdAtual);
    setEscolha(pedido?.houve_reclamacao ?? null);
    setErro(null);
  }

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    if (pedido) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [pedido]);

  async function aoSubmeter(e: React.FormEvent) {
    e.preventDefault();
    if (!pedido) return;
    if (escolha === null) {
      setErro(t("erros.escolha_obrigatoria"));
      return;
    }

    setSalvando(true);
    setErro(null);
    try {
      const res = await anotarReclamacao({
        pedidoId: pedido.pedido_id,
        mes,
        houveReclamacao: escolha,
      });

      if (!res.ok) {
        setErro(t(res.chave));
        return;
      }

      onSalvo();
      onFechar();
    } catch {
      setErro(t("erros.erro_desconhecido"));
    } finally {
      setSalvando(false);
    }
  }

  const numero = pedido ? String(pedido.numero) : "";
  const titulo = t("admin.relatorio.reclamacao.titulo").replace("{numero}", numero);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        if (salvando) e.preventDefault();
      }}
      onClose={() => {
        if (pedido) onFechar();
      }}
      aria-labelledby="dlg-reclamacao-titulo"
      className="w-[min(560px,calc(100vw-32px))] rounded-[2px] border border-ink bg-paper p-0 text-ink shadow-[8px_8px_0_rgba(20,22,26,0.14)] backdrop:bg-ink/40"
    >
      <form onSubmit={aoSubmeter} className="grid gap-4 p-5">
        <div>
          <p className="m-label text-ink-3">{t("admin.relatorio.titulo")}</p>
          <h2 id="dlg-reclamacao-titulo" className="mt-1 text-2xl font-medium leading-tight">
            {titulo}
          </h2>
        </div>

        <fieldset className="grid gap-2">
          <legend className="m-label mb-1 text-ink-3">
            {t("admin.relatorio.reclamacao.pergunta")}
          </legend>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={escolha === true}
              onClick={() => setEscolha(true)}
              className={`min-h-10 rounded-[2px] border px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.08em] ${
                escolha === true
                  ? "border-ink bg-ink text-paper"
                  : "border-rule-2 bg-transparent text-ink-2 hover:border-ink"
              }`}
            >
              {t("admin.relatorio.reclamacao.sim")}
            </button>
            <button
              type="button"
              aria-pressed={escolha === false}
              onClick={() => setEscolha(false)}
              className={`min-h-10 rounded-[2px] border px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.08em] ${
                escolha === false
                  ? "border-ink bg-ink text-paper"
                  : "border-rule-2 bg-transparent text-ink-2 hover:border-ink"
              }`}
            >
              {t("admin.relatorio.reclamacao.nao")}
            </button>
          </div>
        </fieldset>

        <div className="grid gap-1.5">
          <label htmlFor="memoria-reclamacao" className="m-label text-ink-3">
            {t("admin.relatorio.reclamacao.memoria_label")}
          </label>
          <textarea
            id="memoria-reclamacao"
            disabled
            rows={2}
            placeholder={t("admin.relatorio.reclamacao.memoria_placeholder")}
            className="w-full rounded-[2px] border border-rule-2 bg-paper-2 px-3 py-2 text-sm text-ink-3 opacity-75"
          />
        </div>

        {erro ? (
          <p
            role="alert"
            className="rounded-[2px] border border-rule border-s-[3px] border-s-signal bg-paper-2 px-3 py-2 font-mono text-[10.5px] text-signal-text"
          >
            {erro}
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onFechar}
            disabled={salvando}
            className="min-h-10 rounded-[2px] border border-rule-2 bg-transparent px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:border-ink hover:text-ink"
          >
            {t("comum.cancelar")}
          </button>
          <button
            type="submit"
            disabled={salvando}
            className="min-h-10 rounded-[2px] border border-ink bg-ink px-4 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-paper disabled:opacity-60"
          >
            {salvando
              ? t("admin.relatorio.reclamacao.salvando")
              : t("admin.relatorio.reclamacao.salvar")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
