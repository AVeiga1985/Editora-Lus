"use client";

import { useRouter } from "next/navigation";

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
 */
type Props = {
  escolha: Escolha;
  leitura: Pick<LeituraDaEscolha, "invalidos" | "repetidos" | "excedentes">;
  servicos: Servico[];
  precoCentavos: number | null;
  inicial: Simulacao | null;
  locale: Locale;
  textos: Record<string, string>;
  chavePix: string | null;
  favorecido: string | null;
  outros: Record<string, string | undefined>;
  /** Sem sessão: catálogo legível, sem total e sem «Criar pedido» (REQ-10). */
  apenasCatalogo?: boolean;
};

export default function ComposicaoLoader({ apenasCatalogo = false, ...props }: Props) {
  const { simular, criar } = useAcoesDaComposicao();
  const router = useRouter();

  return (
    <Composicao
      {...props}
      simular={simular}
      criar={criar}
      apenasCatalogo={apenasCatalogo}
      // O pedido nasceu: a visita recarrega para que `/entrar` já traga o
      // pendente (decisão 2), e o Pix fica no mesmo ecrã.
      onCriado={() => router.refresh()}
    />
  );
}
