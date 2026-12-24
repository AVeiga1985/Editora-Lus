import { io } from "next/cache";
import { Suspense } from "react";

import { PainelDeConsultas } from "@/components/admin/consultas";
import { TrilhaDaFila } from "@/components/admin/trilha";
import { lerConsultasAbertas, lerContagensDaFila, lerSuporteContagens } from "@/lib/admin/leitura";
import { guardaDoPainel } from "@/lib/auth/painel";
import { textos } from "@/lib/i18n";

export default function PaginaDeConsultas() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1280px] px-5 py-8" aria-busy="true">
          <p className="m-label text-ink-3">…</p>
        </main>
      }
    >
      <ConsultasConteudo />
    </Suspense>
  );
}

async function ConsultasConteudo() {
  await io();
  const { perfil } = await guardaDoPainel("/admin/consultas");
  const catalogo = textos(perfil.idioma) as Record<string, string>;
  const [{ contagens }, { ok, linhas }, suporteNovas] = await Promise.all([
    lerContagensDaFila(),
    lerConsultasAbertas(),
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
        filtroAtivo="pagamento_realizado"
        contagens={contagens}
        consultasAbertas={linhas.length}
        suporteNovas={suporteNovas}
        rotaAtiva="/admin/consultas"
        textos={catalogo}
      />

      <section className="min-w-0 flex-1">
        <PainelDeConsultas
          linhasIniciais={linhas}
          okLeitura={ok}
          locale={perfil.idioma}
          textos={catalogo}
        />
      </section>
    </main>
  );
}
