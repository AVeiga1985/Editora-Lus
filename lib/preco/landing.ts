import "server-only";

import { PRECO_POR_OMISSAO_CENTAVOS } from "@/lib/env";
import { reais, type Locale } from "@/lib/i18n";
import { lerPrecoDaCriacao } from "@/lib/pedido/leitura";

/**
 * O preço que a landing mostra (E01-REQ-55, AD-19): o do catálogo de serviços,
 * lido da base e já escrito como a página o mostra — `R$ 147,90` no português,
 * `R$ 147.90` no inglês e no espanhol.
 *
 * Vive num módulo à parte, e não em `lib/i18n`, porque é esta a fronteira: o
 * catálogo de textos chega ao browser (a composição e o `app/error.tsx`), a
 * leitura da base não. Um `server-only` no fim da cadeia é o que garante que
 * nenhum componente de cliente a importe sem falhar a compilação.
 *
 * A leitura falhar não muda a página: cai no preço por omissão e a landing
 * desenha-se igual — sem uma frase nova a pedir desculpa por um número.
 */
export async function lerPrecoDaLanding(locale: Locale): Promise<string> {
  const centavos = (await lerPrecoDaCriacao().catch(() => null)) ?? PRECO_POR_OMISSAO_CENTAVOS;
  return reais(centavos, locale);
}
