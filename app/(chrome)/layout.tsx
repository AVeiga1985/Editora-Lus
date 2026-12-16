import { io } from "next/cache";
import { Suspense } from "react";

import Chrome from "@/components/chrome/chrome";
import { perfilAtual } from "@/lib/auth/sessao";
import { chavesDoCromo, chavesDoCromoEm, type ChavesDoCromo } from "@/lib/i18n";

/**
 * Grupo de rotas com o chrome da plataforma.
 *
 * O chrome lê a sessão e a língua da visita — dados que só existem no pedido.
 * Com `cacheComponents` ligado, um acesso desses fora de `<Suspense>` impede o
 * pré-render da rota (Next: `blocking-prerender-dynamic`). Por isso os rótulos
 * (já na língua, ver `chavesDoCromo`) e a identidade chegam em `<Suspense>`:
 * a moldura aparece no primeiro pixel e só o nome espera pelo servidor.
 *
 * O `await io()` antes de cada leitura diz o mesmo ao Next.js 16.3+: durante o
 * pré-render, a secção espera pelo pedido em vez de ler o relógio. Sem ele o
 * servidor de desenvolvimento aborta o pré-render com `blocking-prerender-
 * current-time` — uma leitura de `Date.now()` dentro de `perfilAtual()`
 * (`@supabase/ssr` a falar com o GoTrue) não é capturável num documento que
 * pode ser servido outra vez a outro visitante.
 *
 * O chrome não é guarda: cada página do grupo decide (a entrada e o perfil têm
 * regra própria; ver `lib/auth/guarda.ts`).
 */
export default function LayoutDoChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      <Suspense fallback={<Chrome cromo={chavesDoCromoEm("pt")} perfil={null} />}>
        <ChromeDoPedido />
      </Suspense>
      {/*
       * O `<main id="conteudo">` é de cada página do grupo, não da moldura: o
       * salto «Ir para o conteúdo» vive no <body> do layout raiz e alcança
       * todas as rotas, por isso o destino tem de existir na landing e na 404
       * (que não passam por aqui) **e** em cada página com chrome. Cada uma
       * desenha `<main id="conteudo" tabIndex={-1}>` com o seu próprio
       * conteúdo e o seu padding (ver `app/page.tsx`).
       */}
      {children}
      <Suspense fallback={<Rodape cromo={chavesDoCromoEm("pt")} />}>
        <RodapeDoPedido />
      </Suspense>
    </div>
  );
}

async function ChromeDoPedido() {
  await io();
  const [cromo, perfil] = await Promise.all([chavesDoCromo(), perfilAtual()]);
  return <Chrome cromo={cromo} perfil={perfil} />;
}

async function RodapeDoPedido() {
  await io();
  return <Rodape cromo={await chavesDoCromo()} />;
}

/** Rodapé: o filete e o nome da editora, na língua da visita. */
function Rodape({ cromo }: { cromo: ChavesDoCromo }) {
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto w-full max-w-[1140px] px-5 py-4">
        <span className="m-label">{cromo.rodape}</span>
      </div>
    </footer>
  );
}
