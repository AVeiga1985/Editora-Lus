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
 * O chrome não é guarda: cada página do grupo decide (a entrada e o perfil têm
 * regra própria; ver `lib/auth/guarda.ts`).
 */
export default function LayoutDoChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      <Suspense fallback={<Chrome cromo={chavesDoCromoEm("pt")} perfil={null} />}>
        <ChromeDoPedido />
      </Suspense>
      <main id="conteudo" className="flex-1">
        {children}
      </main>
      <Suspense fallback={<Rodape cromo={chavesDoCromoEm("pt")} />}>
        <RodapeDoPedido />
      </Suspense>
    </div>
  );
}

async function ChromeDoPedido() {
  const [cromo, perfil] = await Promise.all([chavesDoCromo(), perfilAtual()]);
  return <Chrome cromo={cromo} perfil={perfil} />;
}

async function RodapeDoPedido() {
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
