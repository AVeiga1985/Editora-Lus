import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import Chrome from "@/components/chrome/chrome";
import MolduraDeErro from "@/components/chrome/moldura-de-erro";
import {
  CHAVES_DO_ERRO,
  chavesDaTela,
  chavesDoCromo,
  chavesDoCromoEm,
  type ChavesDoCromo,
  type Locale,
} from "@/lib/i18n";
import { idiomaSeguro } from "@/lib/i18n/sessao";

/**
 * O título da aba (E01-REQ-58) na língua da visita: sem uma frase solta no
 * ficheiro — `erro.titulo` é a mesma frase que a página mostra, e `site.nome`
 * é o nome da casa —, a aba e o `<h1>` nunca dizem coisas diferentes, nem em
 * línguas diferentes.
 */
export async function generateMetadata(): Promise<Metadata> {
  const idioma = await idiomaSeguro();
  const t = chavesDaTela(idioma, [...CHAVES_DO_ERRO, "site.nome"]);
  return {
    title: `${t["erro.titulo"]} · ${t["site.nome"]}`,
    robots: { index: false, follow: false },
  };
}

/**
 * A 404 de uma rota que não existe (E01-REQ-58) — `/pedidos` incluído, que a
 * lista de E02/E05 ainda não escreve.
 *
 * O Next desenha esta página **só no layout raiz**, mesmo quando o caminho
 * parece ser de um grupo: o layout do grupo fica de fora. Por isso a moldura
 * pública (`Chrome` em modo `publica` — logotipo → `/entrar`, bandeiras e tema,
 * sem rótulo de espaço nem links de sessão) é desenhada aqui, com o **mesmo**
 * componente da landing e do resto do sítio: uma única arte, sem um segundo
 * header a divergir.
 *
 * Os `notFound()` de páginas dentro do grupo (`/consultar?consulta=<id alheio>`,
 * `/pedido/{id}`) também acabam aqui: é esta a 404 do sítio, na língua do
 * chrome, e não a do Next em inglês.
 *
 * A língua só existe no pedido (cookie `lang` ou perfil), daí o `<Suspense>`
 * com `await io()`; a reserva estática é o português, como em todas as rotas.
 */
export default function PaginaNaoEncontrada() {
  return (
    <Suspense fallback={<NaoEncontrada cromo={chavesDoCromoEm("pt")} />}>
      <NaoEncontradaDoPedido />
    </Suspense>
  );
}

async function NaoEncontradaDoPedido() {
  await io();
  const [cromo, idioma] = await Promise.all([chavesDoCromo(), idiomaSeguro()]);
  return <NaoEncontrada cromo={cromo} idioma={idioma} />;
}

function NaoEncontrada({ cromo, idioma = cromo.locale }: { cromo: ChavesDoCromo; idioma?: Locale }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      <Chrome cromo={cromo} perfil={null} publica />
      <MolduraDeErro textos={chavesDaTela(idioma, CHAVES_DO_ERRO)} />
      <footer className="border-t border-rule">
        <div className="mx-auto w-full max-w-[1140px] px-5 py-4">
          <span className="m-label">{cromo.rodape}</span>
        </div>
      </footer>
    </div>
  );
}
