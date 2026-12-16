import { io } from "next/cache";
import { Suspense } from "react";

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
 * A 404 de uma rota **dentro** do grupo (E01-REQ-58): o `notFound()` de uma
 * página que vive sob `(chrome)` — por exemplo `/perfil/qualquer-coisa`.
 *
 * A moldura é a do grupo, não a do sítio: o `header` e o rodapé já vêm do
 * `app/(chrome)/layout.tsx`, e esta página só desenha o `<main id="conteudo">`
 * que o salto «Ir para o conteúdo» procura. Por isso a `MolduraDeErro` entra
 * em modo de grupo (`comChrome`): sem um segundo logotipo nem uma segunda
 * navegação a repetir o header que está dois pixels acima.
 *
 * A língua vem da mesma função que o chrome usa (`idiomaSeguro()`), dentro de
 * `<Suspense>` com `await io()` — a leitura de cookie fora da fronteira
 * impediria o pré-render com `cacheComponents`. A reserva estática é o
 * português, como em todas as rotas.
 *
 * Os caminhos que **não** casam com nenhuma rota do grupo (como `/pedidos`,
 * ainda sem página) não chegam aqui: caem na 404 do sítio, `app/not-found.tsx`,
 * que traz a sua própria moldura pública.
 */
export default function NaoEncontradaDoGrupo() {
  return (
    <Suspense fallback={<ConteudoDoErro cromo={chavesDoCromoEm("pt")} />}>
      <ConteudoDoPedido />
    </Suspense>
  );
}

async function ConteudoDoPedido() {
  await io();
  const [cromo, idioma] = await Promise.all([chavesDoCromo(), idiomaSeguro()]);
  return <ConteudoDoErro cromo={cromo} idioma={idioma} />;
}

function ConteudoDoErro({ cromo, idioma = cromo.locale }: { cromo: ChavesDoCromo; idioma?: Locale }) {
  return (
    <MolduraDeErro
      textos={chavesDaTela(idioma, CHAVES_DO_ERRO)}
      idDoTitulo="erro-titulo-grupo"
      comChrome
    />
  );
}
