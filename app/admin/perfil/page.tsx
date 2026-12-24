import { io } from "next/cache";
import { Suspense } from "react";

import { PerfilDoAdmin } from "@/components/admin/perfil-admin";
import { TrilhaDaFila } from "@/components/admin/trilha";
import {
  lerAdministradores,
  lerContagemDeConsultasAbertas,
  lerContagensDaFila,
  lerSuporteContagens,
} from "@/lib/admin/leitura";
import { guardaDoPainel } from "@/lib/auth/painel";
import { textos } from "@/lib/i18n";

export default function PaginaDePerfilAdmin() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1280px] px-5 py-8" aria-busy="true">
          <p className="m-label text-ink-3">…</p>
        </main>
      }
    >
      <PerfilAdminConteudo />
    </Suspense>
  );
}

async function PerfilAdminConteudo() {
  await io();
  const { sessao, perfil } = await guardaDoPainel("/admin/perfil");
  const catalogo = textos(perfil.idioma) as Record<string, string>;
  const [{ contagens }, consultasAbertas, suporteNovas, { administradores }] = await Promise.all([
    lerContagensDaFila(),
    lerContagemDeConsultasAbertas(),
    lerSuporteContagens(),
    lerAdministradores(),
  ]);
  const minhaLinha = administradores.find((a) => a.user_id === sessao.userId);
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
        rotaAtiva="/admin/perfil"
        textos={catalogo}
      />

      <section className="min-w-0 flex-1">
        <PerfilDoAdmin
          email={minhaLinha?.email ?? sessao.email ?? ""}
          nomeInicial={perfil.nome ?? minhaLinha?.nome ?? ""}
          senhaTrocadaEm={minhaLinha?.senha_trocada_em ?? null}
          locale={perfil.idioma}
          textos={catalogo}
        />
      </section>
    </main>
  );
}
