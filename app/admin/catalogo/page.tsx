import { io } from "next/cache";
import { Suspense } from "react";

import { PainelDoCatalogo } from "@/components/admin/catalogo";
import { TrilhaDaFila } from "@/components/admin/trilha";
import {
  lerCatalogoDoPainel,
  lerContagemDeConsultasAbertas,
  lerContagensDaFila,
  lerSuporteContagens,
} from "@/lib/admin/leitura";
import { guardaDoPainel } from "@/lib/auth/painel";
import { textos } from "@/lib/i18n";

export default function PaginaDoCatalogo() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1280px] px-5 py-8" aria-busy="true">
          <p className="m-label text-ink-3">…</p>
        </main>
      }
    >
      <CatalogoConteudo />
    </Suspense>
  );
}

async function CatalogoConteudo() {
  await io();
  const { perfil } = await guardaDoPainel("/admin/catalogo");
  const catalogo = textos(perfil.idioma) as Record<string, string>;
  const [{ contagens }, consultasAbertas, suporteNovas, { ok, linhas }] = await Promise.all([
    lerContagensDaFila(),
    lerContagemDeConsultasAbertas(),
    lerSuporteContagens(),
    lerCatalogoDoPainel(),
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
        filtroAtivo="pagamento_realizado"
        contagens={contagens}
        consultasAbertas={consultasAbertas}
        suporteNovas={suporteNovas}
        rotaAtiva="/admin/catalogo"
        textos={catalogo}
      />

      <section className="min-w-0 flex-1">
        <PainelDoCatalogo
          linhasIniciais={linhas}
          okLeitura={ok}
          locale={perfil.idioma}
          textos={catalogo}
        />
      </section>
    </main>
  );
}
