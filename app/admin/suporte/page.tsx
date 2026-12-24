import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import SuporteInbox from "@/components/admin/suporte-inbox";
import { TrilhaDaFila } from "@/components/admin/trilha";
import {
  lerContagemDeConsultasAbertas,
  lerContagensDaFila,
  lerConversaAdminPorId,
  lerConversasAdmin,
  lerSuporteContagens,
} from "@/lib/admin/leitura";
import { guardaDoPainel } from "@/lib/auth/painel";
import { textos } from "@/lib/i18n";

type Props = {
  searchParams: Promise<{ conversa?: string }>;
};

export default function PaginaDeSuporteAdmin({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1280px] px-5 py-8" aria-busy="true">
          <p className="m-label text-ink-3">…</p>
        </main>
      }
    >
      <SuporteAdminConteudo searchParams={searchParams} />
    </Suspense>
  );
}

async function SuporteAdminConteudo({ searchParams }: Props) {
  await io();
  const { perfil } = await guardaDoPainel("/admin/suporte");
  const catalogo = textos(perfil.idioma) as Record<string, string>;
  const params = await searchParams;

  const [{ contagens }, consultasAbertas, suporteNovas, { ok, conversas }] = await Promise.all([
    lerContagensDaFila(),
    lerContagemDeConsultasAbertas(),
    lerSuporteContagens(),
    lerConversasAdmin(),
  ]);

  const idSelecionado =
    typeof params.conversa === "string" && params.conversa.length > 0
      ? params.conversa
      : null;

  const detalhe = idSelecionado ? await lerConversaAdminPorId(idSelecionado) : null;
  if (idSelecionado && (!detalhe?.ok || !detalhe.conversa)) {
    notFound();
  }
  const locale = perfil.idioma === "en" ? "en-US" : perfil.idioma === "es" ? "es-ES" : "pt-BR";

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-5 py-8 lg:flex-row lg:gap-8"
      lang={locale}
    >
      <TrilhaDaFila
        filtroAtivo="pagamento_realizado"
        contagens={contagens}
        consultasAbertas={consultasAbertas}
        suporteNovas={suporteNovas}
        rotaAtiva="/admin/suporte"
        textos={catalogo}
      />

      <section className="min-w-0 flex-1">
        <header className="mb-5 flex flex-col gap-1 border-b border-rule-2 pb-4">
          <h1 className="font-serif text-[28px] font-medium leading-tight text-ink">
            {catalogo["admin.suporte.titulo"]}
          </h1>
          <p className="font-mono text-[11px] text-ink-2">
            {catalogo["admin.suporte.subtitulo"]}
          </p>
        </header>

        <SuporteInbox
          conversas={conversas}
          okLeitura={ok}
          conversaSelecionada={detalhe?.ok ? detalhe.conversa : null}
          mensagensSelecionadas={detalhe?.ok ? detalhe.mensagens : []}
          textos={catalogo}
          locale={perfil.idioma}
        />
      </section>
    </main>
  );
}
