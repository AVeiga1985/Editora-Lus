import { io } from "next/cache";
import type { Metadata } from "next";
import { Suspense } from "react";

import MolduraDeErro from "@/components/chrome/moldura-de-erro";
import { chavesDoCromoEm, type ChavesDoCromo, type Locale, CHAVES_DO_ERRO, chavesDaTela } from "@/lib/i18n";
import { idiomaSeguro } from "@/lib/i18n/sessao";

/**
 * O título da aba (R16): a 404 do grupo não exportava `generateMetadata`, e a
 * aba ficava com o título da rota que falhou («Serviços a consultar · Editora
 * LUS»). A frase é a mesma da 404 da raiz — `erro.titulo` + `site.nome`.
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
  // R17/R18: uma só língua para o chrome e para o corpo — a da visita
  // (`idiomaSeguro`), a mesma que o `<html lang>` usa. Duas chamadas davam
  // header numa língua e a moldura noutra quando perfil e cookie discordavam.
  const idioma = await idiomaSeguro();
  return <ConteudoDoErro cromo={chavesDoCromoEm(idioma)} idioma={idioma} />;
}

function ConteudoDoErro({ cromo, idioma = cromo.locale }: { cromo: ChavesDoCromo; idioma?: Locale }) {
  return (
    <MolduraDeErro
      textos={chavesDaTela(idioma, CHAVES_DO_ERRO)}
      idDoTitulo="erro-titulo-grupo"
      comChrome
      lang={cromo.id}
    />
  );
}
