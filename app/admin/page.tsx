import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import { guardaDoPainel } from "@/lib/auth/painel";
import { CHAVES_DO_PAINEL, chavesDoEcra, type ChavesDoEcra } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Painel · Editora LUS",
  robots: { index: false, follow: false },
};

/**
 * O painel (`/admin`, E01-REQ-28) — neste épico, a porta com a fechadura, não
 * o painel: a tela em si é do E05.
 *
 * A guarda é `lib/auth/painel.ts` e corre no servidor, antes de desenhar
 * qualquer coisa: sem linha ativa em `app.admins`, o acesso é negado **e** a
 * tentativa fica em `app.acessos_negados` (escrita com a service role, de
 * `lib/supabase/admin.ts`, que é `server-only`). Um cliente com sessão mas sem
 * papel nunca vê nem o placeholder.
 *
 * A coluna é uma secção em `<Suspense>` pela mesma razão que as outras: a
 * língua só existe no pedido, e o `await io()` marca o começo do pedido.
 */
export default function PaginaDoPainel() {
  return (
    <Suspense fallback={<PortaDoPainel chaves={chavesDoEcra("pt", CHAVES_DO_PAINEL)} />}>
      <PainelDoPedido />
    </Suspense>
  );
}

async function PainelDoPedido() {
  await io();
  const { perfil } = await guardaDoPainel("/admin");
  return <PortaDoPainel chaves={chavesDoEcra(perfil.idioma, CHAVES_DO_PAINEL)} />;
}

/** O placeholder do E05: o painel chega no épico seguinte; a porta já fecha. */
function PortaDoPainel({ chaves }: { chaves: ChavesDoEcra }) {
  const t = (chave: string) => chaves.textos[chave] ?? chave;

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[720px] px-5 py-10 sm:py-14"
      lang={chaves.locale}
    >
      <section className="flex flex-col gap-3" aria-labelledby="painel-titulo">
        <p className="m-label">{t("admin.rotulo")}</p>
        <h1
          id="painel-titulo"
          className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
        >
          {t("admin.placeholder.titulo")}
        </h1>
        <p className="text-ink-2">{t("admin.placeholder.apoio")}</p>
      </section>
      <hr className="my-8 border-0 border-t border-rule" />
      <p className="m-label">{chaves.rodape}</p>
    </main>
  );
}
