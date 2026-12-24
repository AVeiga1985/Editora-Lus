import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import FioConversaAdmin from "@/components/admin/fio-conversa-admin";
import { TrilhaDaFila } from "@/components/admin/trilha";
import {
  lerContagemDeConsultasAbertas,
  lerContagensDaFila,
  lerConversaAdminPorId,
  lerSuporteContagens,
} from "@/lib/admin/leitura";
import { guardaDoPainel } from "@/lib/auth/painel";
import { textos } from "@/lib/i18n";

type Props = {
  params: Promise<{ id: string }>;
};

export default function PaginaConversaAdmin({ params }: Props) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1280px] px-5 py-8" aria-busy="true">
          <p className="m-label text-ink-3">…</p>
        </main>
      }
    >
      <ConversaAdminConteudo params={params} />
    </Suspense>
  );
}

async function ConversaAdminConteudo({ params }: Props) {
  await io();
  const { id } = await params;
  const { perfil } = await guardaDoPainel(`/admin/suporte/${id}`);
  const catalogo = textos(perfil.idioma) as Record<string, string>;

  const [{ contagens }, consultasAbertas, suporteNovas, detalhe] = await Promise.all([
    lerContagensDaFila(),
    lerContagemDeConsultasAbertas(),
    lerSuporteContagens(),
    lerConversaAdminPorId(id),
  ]);

  if (!detalhe.ok || !detalhe.conversa) {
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
        <FioConversaAdmin
          conversaInicial={detalhe.conversa}
          mensagensIniciais={detalhe.mensagens}
          textos={catalogo}
          locale={perfil.idioma}
          mostrarVoltar
        />
      </section>
    </main>
  );
}
