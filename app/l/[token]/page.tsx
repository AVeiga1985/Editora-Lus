import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import Chrome from "@/components/chrome/chrome";
import LeitorPublico, {
  type FormatoPublicoDisponivel,
} from "@/components/livro/leitor-publico";
import {
  CHAVES_DO_LIVRO_PUBLICO,
  chavesDaTela,
  chavesDoCromoEm,
  idiomaDoDocumento,
} from "@/lib/i18n";
import { idiomaSeguro } from "@/lib/i18n/sessao";
import { lerLivroPublico } from "@/lib/livro/publico";

type PageProps = {
  params: Promise<{ token: string }>;
};

const lerLivroPublicoComCache = cache((token: string) => lerLivroPublico(token));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const idioma = await idiomaSeguro();
  const t = chavesDaTela(idioma, CHAVES_DO_LIVRO_PUBLICO);
  let livro = null;
  try {
    livro = await lerLivroPublicoComCache(token);
  } catch {
    livro = null;
  }

  if (!livro) {
    return {
      title: t["site.nome"],
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${livro.titulo || t["livro.publico.titulo"]} · ${t["site.nome"]}`,
    robots: { index: false, follow: false },
  };
}

export default async function PaginaLivroPublico({ params }: PageProps) {
  const { token } = await params;
  let livro;
  let erroLeitura = false;
  try {
    livro = await lerLivroPublicoComCache(token);
  } catch {
    erroLeitura = true;
  }

  if (erroLeitura) {
    const idioma = await idiomaSeguro();
    const cromo = chavesDoCromoEm(idioma);
    const textos = chavesDaTela(idioma, CHAVES_DO_LIVRO_PUBLICO);
    return (
      <div className="flex min-h-dvh flex-col bg-paper text-ink">
        <Chrome cromo={cromo} perfil={null} publica />
        <main className="mx-auto flex w-full max-w-[1140px] flex-1 flex-col gap-6 px-4 py-8 sm:px-5 sm:py-10">
          <div
            role="alert"
            className="border-l-[3px] border-signal bg-paper-2 p-4 text-[13.5px] text-ink"
          >
            {textos["erros.storage_indisponivel"]}
          </div>
        </main>
        <footer className="border-t border-rule">
          <div className="mx-auto w-full max-w-[1140px] px-5 py-4">
            <span className="m-label">{cromo.rodape}</span>
          </div>
        </footer>
      </div>
    );
  }

  if (!livro) {
    notFound();
  }

  const idioma = await idiomaSeguro();
  const cromo = chavesDoCromoEm(idioma);
  const textos = chavesDaTela(idioma, CHAVES_DO_LIVRO_PUBLICO);

  const formatosDisponiveis: FormatoPublicoDisponivel[] = [];
  if (livro.formatos.pdf) formatosDisponiveis.push("pdf");
  if (livro.formatos.epub) formatosDisponiveis.push("epub");

  const dataFormatada = new Intl.DateTimeFormat(idiomaDoDocumento(idioma), {
    dateStyle: "long",
  }).format(new Date(livro.publicado_em));

  const publicadoEmLabel = (textos["livro.publico.publicado_em"] ?? "{data}").replace(
    "{data}",
    dataFormatada,
  );

  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      <Chrome cromo={cromo} perfil={null} publica />
      <LeitorPublico
        token={livro.token}
        titulo={livro.titulo}
        publicadoEmLabel={publicadoEmLabel}
        formatosDisponiveis={formatosDisponiveis}
        textos={textos}
      />
      <footer className="border-t border-rule">
        <div className="mx-auto w-full max-w-[1140px] px-5 py-4">
          <span className="m-label">{cromo.rodape}</span>
        </div>
      </footer>
    </div>
  );
}
