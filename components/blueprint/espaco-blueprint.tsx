import type { ResumoDoBlueprint } from "@/lib/blueprint/leitura";
import { dataDaEditora, preencher, type ChavesDaTela } from "@/lib/i18n";

import { PdfBlueprintViewer } from "./pdf-viewer";

export type EspacoDoBlueprintProps = {
  resumo: ResumoDoBlueprint;
  urlAssinada: string | null;
  textos: ChavesDaTela;
};

/**
 * Etapa Blueprint no Espaço do Autor (E03-REQ-02, E03-REQ-04, E03-REQ-19).
 * Exibe o cabeçalho de estado, o contador de revisões restantes e o visualizador PDF.
 */
export function EspacoDoBlueprint({
  resumo,
  urlAssinada,
  textos,
}: EspacoDoBlueprintProps) {
  const t = (chave: string) => textos[chave] ?? chave;

  const estadoChave = resumo.aprovado_em
    ? "blueprint.estado.aprovado"
    : resumo.revisao_aberta
      ? "blueprint.estado.em_revisao"
      : "blueprint.estado.publicado";

  const textoRevisoes =
    resumo.revisoes_restantes <= 0
      ? t("blueprint.revisoes.esgotadas")
      : resumo.revisoes_restantes === 1
        ? t("blueprint.revisoes.restaUma")
        : preencher(t("blueprint.revisoes.restam"), { n: resumo.revisoes_restantes });

  const publicadoEm = resumo.blueprint_publicado_em ?? resumo.arquivo?.criado_em ?? null;

  return (
    <section className="flex flex-col gap-6" aria-labelledby="blueprint-secao-titulo">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-[2px] border border-rule bg-paper-2 p-5">
        <div className="flex flex-col gap-1.5">
          <h2
            id="blueprint-secao-titulo"
            className="font-voice text-[clamp(20px,3vw,24px)] font-medium leading-[1.2] tracking-[-0.02em] text-ink"
          >
            {t("blueprint.titulo")}
          </h2>
          <p className="font-voice text-[14px] text-ink-2">{t("blueprint.subtitulo")}</p>
          {publicadoEm ? (
            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-ink-3 tabular-nums">
              {preencher(t("blueprint.publicadoEm"), { data: dataDaEditora(publicadoEm) })}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-rule-2 bg-paper px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink">
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                resumo.revisao_aberta ? "bg-signal" : "bg-ink"
              }`}
            />
            {t(estadoChave)}
          </span>
          {!resumo.aprovado_em ? (
            <p className="font-mono text-[12px] text-ink-2 tabular-nums" role="status">
              {textoRevisoes}
            </p>
          ) : null}
        </div>
      </div>

      {urlAssinada ? (
        <PdfBlueprintViewer
          pedidoId={resumo.pedido_id}
          urlInicial={urlAssinada}
          textos={textos}
        />
      ) : (
        <div
          role="status"
          className="rounded-[2px] border border-dashed border-rule-2 bg-paper-2 p-6 font-voice text-[14px] text-ink-2"
        >
          {t("blueprint.viewer.semArquivo")}
        </div>
      )}
    </section>
  );
}
