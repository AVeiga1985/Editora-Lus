import { io } from "next/cache";
import { Suspense } from "react";

import { FormularioPrimeiroAcesso } from "@/components/admin/primeiro-acesso";
import { guardaDoPainel } from "@/lib/auth/painel";
import { textos } from "@/lib/i18n";

export default function PaginaPrimeiroAcesso() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[520px] px-5 py-12">
          <p className="m-label text-ink-3">Carregando…</p>
        </main>
      }
    >
      <PrimeiroAcessoConteudo />
    </Suspense>
  );
}

async function PrimeiroAcessoConteudo() {
  await io();
  const { perfil } = await guardaDoPainel("/admin/primeiro-acesso", {
    permitirPrimeiroAcesso: true,
  });
  const catalogo = textos(perfil.idioma);
  const t = (chave: string) => (catalogo as Record<string, string>)[chave] ?? chave;

  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[520px] px-5 py-12">
      <div className="rounded-[2px] border border-rule bg-paper-2 p-6 sm:p-8">
        <p className="m-label mb-2 text-ink-3">{t("admin.rotulo")}</p>
        <h1 className="font-voice text-[clamp(26px,4vw,34px)] leading-[1.08] font-medium tracking-[-0.025em]">
          {t("admin.primeiro_acesso.titulo")}
        </h1>
        <p className="mt-2 mb-6 text-sm text-ink-2">{t("admin.primeiro_acesso.apoio")}</p>
        <FormularioPrimeiroAcesso textos={catalogo} />
      </div>
    </main>
  );
}
