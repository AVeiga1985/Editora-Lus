import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";

import { EstadoCarregandoAdmin } from "@/components/admin/estado-carregando";
import { PapelDoPedido } from "@/components/admin/papel-do-pedido";
import {
  formatarBytes,
  formatarHora,
  formatarReais,
  lerPapelDoPedido,
  notificacaoPendenteHaMaisDe10Min,
  registarAvisosDeAtrasoDoPapel,
} from "@/lib/admin/leitura";
import { lerResumoDoBlueprint } from "@/lib/blueprint/leitura";
import { guardaDoPainel } from "@/lib/auth/painel";
import { textos } from "@/lib/i18n";

type Props = {
  params: Promise<{ id: string }>;
};

export default function PaginaPapelDoPedido({ params }: Props) {
  return (
    <Suspense
      fallback={
        <EstadoCarregandoAdmin maxWidth="max-w-[920px]" mensagem="Carregando pedido…" />
      }
    >
      <PapelConteudo params={params} />
    </Suspense>
  );
}

async function PapelConteudo({ params }: Props) {
  await io();
  const { id } = await params;
  const { perfil } = await guardaDoPainel(`/admin/pedido/${encodeURIComponent(id)}`);
  const catalogo = textos(perfil.idioma);
  const t = (chave: string) => (catalogo as Record<string, string>)[chave] ?? chave;
  const locale = perfil.idioma === "en" ? "en-US" : perfil.idioma === "es" ? "es-ES" : "pt-BR";

  const [{ ok, pedido, itens, respostas, arquivos }, resumoBlueprint] = await Promise.all([
    lerPapelDoPedido(id),
    lerResumoDoBlueprint(id),
  ]);

  if (!ok || !pedido) {
    return (
      <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[920px] px-5 py-8">
        <Link
          href="/admin"
          className="m-label mb-6 inline-block text-ink-3 hover:text-ink"
        >
          ← {t("admin.papel.voltar")}
        </Link>
        <p className="rounded-[2px] border border-rule bg-paper-2 p-6 text-sm text-ink-2">
          {t("admin.papel.nao_encontrado")}
        </p>
      </main>
    );
  }

  // E05-REQ-57: primeiro aviso de atraso idempotente e não bloqueante
  await registarAvisosDeAtrasoDoPapel(pedido);

  const estadoAviso: "enviada" | "pendente" | "na_fila" | "falhou" | null = !pedido.notificacao_id
    ? null
    : pedido.notificacao_estado === "enviada"
      ? "enviada"
      : pedido.notificacao_estado === "falhou"
        ? "falhou"
        : notificacaoPendenteHaMaisDe10Min(
              pedido.notificacao_atualizada_em ?? pedido.criado_em,
            )
          ? "na_fila"
          : "pendente";

  const cancelado = pedido.estado === "cancelado";
  const podeReenviar = !cancelado && (estadoAviso === "falhou" || estadoAviso === "na_fila");

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[920px] px-5 py-8"
      lang={locale}
    >
      <Link
        href="/admin"
        className="m-label mb-6 inline-block text-ink-3 hover:text-ink"
      >
        ← {t("admin.papel.voltar")}
      </Link>

      <PapelDoPedido
        pedido={pedido}
        itens={itens}
        respostas={respostas}
        arquivos={arquivos}
        resumoBlueprint={resumoBlueprint}
        textos={catalogo}
        valorFormatado={formatarReais(pedido.valor_total_centavos, locale)}
        notificacaoHora={
          pedido.notificacao_enviada_em
            ? formatarHora(pedido.notificacao_enviada_em, locale)
            : null
        }
        comprovanteInfo={
          pedido.comprovante_caminho
            ? {
                peso: formatarBytes(pedido.comprovante_tamanho_bytes),
                hora: formatarHora(pedido.comprovante_enviado_em, locale),
              }
            : null
        }
        podeReenviar={podeReenviar}
        estadoAviso={estadoAviso}
      />
    </main>
  );
}
