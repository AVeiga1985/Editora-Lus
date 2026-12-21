import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";

import { RelatorioMensal } from "@/components/admin/relatorio-mensal";
import { lerRelatorioMensal } from "@/lib/admin/leitura";
import { guardaDoPainel } from "@/lib/auth/painel";
import { textos } from "@/lib/i18n";

type Props = {
  searchParams: Promise<{ mes?: string }>;
};

export default function PaginaRelatorioMensal({ searchParams }: Props) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-[1120px] px-5 py-8" aria-busy="true">
          <div className="h-6 w-48 animate-pulse rounded-[2px] bg-paper-3" />
        </main>
      }
    >
      <RelatorioConteudo searchParams={searchParams} />
    </Suspense>
  );
}

async function RelatorioConteudo({ searchParams }: Props) {
  await io();
  const { mes: mesParam } = await searchParams;
  const { perfil } = await guardaDoPainel("/admin/relatorio");
  const catalogo = textos(perfil.idioma);
  const t = (chave: string) => (catalogo as Record<string, string>)[chave] ?? chave;

  const { ok, mes, mesesDisponiveis, relatorio, atrasos } =
    await lerRelatorioMensal(mesParam);

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[1120px] px-5 py-8"
      lang={perfil.idioma === "en" ? "en-US" : perfil.idioma === "es" ? "es-ES" : "pt-BR"}
    >
      <Link
        href="/admin"
        className="m-label mb-6 inline-block text-ink-3 hover:text-ink"
      >
        ← {t("admin.relatorio.voltar")}
      </Link>

      {!ok ? (
        <p
          role="alert"
          className="rounded-[2px] border border-rule bg-paper-2 p-6 text-sm text-ink-2"
        >
          {t("admin.relatorio.erro_leitura")}
        </p>
      ) : (
        <RelatorioMensal
          mes={mes}
          mesesDisponiveis={mesesDisponiveis}
          relatorio={relatorio}
          atrasos={atrasos}
          textos={catalogo}
        />
      )}
    </main>
  );
}
