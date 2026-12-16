import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import { ROTA_DO_COMPLEMENTO } from "@/lib/auth/cadastro";
import { contaDoPedido } from "@/lib/auth/guarda";
import { telefoneDoE164 } from "@/lib/dominio/telefone";
import { CHAVES_DO_COMPLEMENTO, chavesDoEcra, type ChavesDoEcra } from "@/lib/i18n";
import FormularioDoComplemento from "@/components/entrada/complemento";

export const metadata: Metadata = {
  title: "Só mais três dados · Editora LUS",
};

/**
 * O complemento do cadastro (E01-REQ-44, REQ-45): "Só mais três dados".
 *
 * A guarda é do servidor e a primeira coisa que corre: sem sessão, esta rota
 * não existe; com o cadastro já completo, também não (é levada à entrada, que
 * reabre o que a pessoa estava a fazer). O que se vê aqui não abre mais nada:
 * `lib/auth/cadastro.ts` fecha todas as outras rotas do cliente enquanto
 * `profiles.cadastro_completo` for falso.
 *
 * A coluna inteira é uma secção em `<Suspense>`: a língua, o e-mail e os
 * valores do formulário só existem no pedido, e um `cookies()` fora do
 * `<Suspense>` quebraria o pré-render (`blocking-prerender-dynamic`).
 */
export default function PaginaDoComplemento() {
  return (
    <Suspense
      fallback={
        <ColunaDoComplemento chaves={chavesDoEcra("pt", CHAVES_DO_COMPLEMENTO)} conta={null} />
      }
    >
      <ComplementoDoPedido />
    </Suspense>
  );
}

async function ComplementoDoPedido() {
  await io();
  const conta = await contaDoPedido(ROTA_DO_COMPLEMENTO);
  if (conta.perfil.cadastroCompleto) {
    const { redirect } = await import("next/navigation");
    redirect("/entrar");
  }

  const chaves = chavesDoEcra(conta.perfil.idioma, CHAVES_DO_COMPLEMENTO);
  return <ColunaDoComplemento chaves={chaves} conta={conta.perfil} />;
}

function ColunaDoComplemento({
  chaves,
  conta,
}: {
  chaves: ChavesDoEcra;
  conta: { email: string | null; nome: string; sobrenome: string; telefone: string } | null;
}) {
  const t = (chave: string) => chaves.textos[chave] ?? chave;

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[720px] px-5 py-10 sm:py-14"
      lang={chaves.locale}
    >
      <section className="flex flex-col gap-3" aria-labelledby="complemento-titulo">
        <p className="m-label">{chaves.rotulo}</p>
        <h1
          id="complemento-titulo"
          className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
        >
          {t("cadastro.titulo")}
        </h1>
        <p className="text-ink-2">{t("cadastro.apoio")}</p>
      </section>

      <hr className="my-8 border-0 border-t border-rule" />

      {conta ? (
        <section aria-labelledby="complemento-titulo">
          <FormularioDoComplemento
            textos={chaves.textos}
            email={conta.email}
            nomeInicial={conta.nome}
            sobrenomeInicial={conta.sobrenome}
            telefoneInicial={telefoneDoE164(conta.telefone)}
          />
        </section>
      ) : null}

      <hr className="my-8 border-0 border-t border-rule" />

      <p className="m-label">{chaves.rodape}</p>
    </main>
  );
}
