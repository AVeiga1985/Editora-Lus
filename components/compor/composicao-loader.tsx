"use client";

import Composicao from "@/components/compor/composicao";
import { useAcoesDaComposicao } from "@/components/pedido/acoes";
import type { Escolha, LeituraDaEscolha, Servico } from "@/lib/dominio/catalogo";
import type { Simulacao } from "@/lib/dominio/pedido";
import type { Locale } from "@/lib/i18n";

/**
 * Liga a composição às Server Actions de `actions/compor.ts`.
 *
 * Existe por uma razão só: a página `/entrar` é um Server Component que lê a
 * base e decide o que mostrar — não pode ter `"use client"`. O `"use client"`
 * da composição mora aqui, no fio entre os dois.
 *
 * Sem `router.refresh()` depois de criar: a página que já tem sessão lê o
 * pendente no servidor (decisão 2). Recarregar a partir do cliente era um
 * segundo desenho da composição depois do mesmo servidor que acabou de dizer
 * quais são os pendentes — nenhum, no caso de quem tinha criado o primeiro — e
 * esse desenho chegava com a simulação por resolver (ver `onCriado` em
 * `composicao.tsx`).
 */
type Props = {
  escolha: Escolha;
  leitura: Pick<LeituraDaEscolha, "invalidos" | "repetidos" | "excedentes">;
  servicos: Servico[];
  precoCentavos: number | null;
  inicial: Simulacao | null;
  locale: Locale;
  textos: Record<string, string>;
  /**
   * R10 (code review 2026-12-18): o loader da composição não desenha Pix — o
   * pedido criado recebe a chave na resposta do POST. Ficam opcionais de
   * propósito, para a página nunca precisar de mandar a chave real aqui.
   */
  chavePix?: string | null;
  favorecido?: string | null;
  banco?: string | null;
  outros: Record<string, string | undefined>;
  /** Sem sessão: catálogo legível, sem total e sem «Criar pedido» (REQ-10). */
  apenasCatalogo?: boolean;
};

export default function ComposicaoLoader({ apenasCatalogo = false, ...props }: Props) {
  const { simular, criar } = useAcoesDaComposicao();

  return (
    <Composicao
      {...props}
      chavePix={props.chavePix ?? null}
      favorecido={props.favorecido ?? null}
      banco={props.banco ?? null}
      simular={simular}
      criar={criar}
      apenasCatalogo={apenasCatalogo}
    />
  );
}
