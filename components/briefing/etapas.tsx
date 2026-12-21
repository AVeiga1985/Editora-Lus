import type { ChavesDaTela } from "@/lib/i18n";

export type EtapaDoPedido = "pedido" | "briefing" | "blueprint" | "producao";

const ETAPAS: readonly { id: EtapaDoPedido; chave: string }[] = [
  { id: "pedido", chave: "briefing.etapas.pedido" },
  { id: "briefing", chave: "briefing.etapas.briefing" },
  { id: "blueprint", chave: "briefing.etapas.blueprint" },
  { id: "producao", chave: "briefing.etapas.producao" },
] as const;

/**
 * Régua de 4 etapas do Espaço do autor (E02-REQ-68).
 * Marca a etapa atual com `aria-current="step"`.
 */
export function EtapasDoPedido({
  atual = "briefing",
  textos,
}: {
  atual?: EtapaDoPedido;
  textos: ChavesDaTela;
}) {
  const t = (chave: string) => textos[chave] ?? chave;
  const indiceAtual = ETAPAS.findIndex((e) => e.id === atual);

  return (
    <nav aria-label={t("briefing.etapas.nav")} className="w-full">
      <ol className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em]">
        {ETAPAS.map((etapa, indice) => {
          const eAtual = etapa.id === atual;
          const concluida = indice < indiceAtual;
          const numero = String(indice + 1).padStart(2, "0");

          return (
            <li
              key={etapa.id}
              aria-current={eAtual ? "step" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1.5 ${
                eAtual
                  ? "border-ink bg-ink text-paper font-medium"
                  : concluida
                    ? "border-rule-2 bg-paper-2 text-ink-2"
                    : "border-rule bg-paper text-ink-3"
              }`}
            >
              <span className="tabular-nums opacity-75">{numero}</span>
              <span>{t(etapa.chave)}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
