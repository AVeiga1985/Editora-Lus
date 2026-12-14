"use client";

import Consulta from "@/components/consulta/consulta";
import { useAcoesDaConsulta } from "@/components/pedido/acoes";
import type { ConsultaRecebida, GrupoDaConsulta } from "@/lib/dominio/consulta";
import type { Locale } from "@/lib/i18n";

/**
 * Liga a consulta à Server Action de `actions/consultar.ts`.
 *
 * Existe pela mesma razão que `composicao-loader.tsx`: `/consultar` é um
 * Server Component que lê a base e decide o que mostrar, e não pode ter
 * `"use client"`. O `"use client"` da lista mora aqui, no fio entre os dois.
 */
type Props = {
  grupos: GrupoDaConsulta[];
  escolhidos: string[];
  /** Ids que a URL trazia e o catálogo já não tem (a nota informativa). */
  indisponiveis: number;
  outros: Record<string, string | undefined>;
  comSessao: boolean;
  aberta: { consulta_id: string; criado_em: string } | null;
  recibo: ConsultaRecebida | null;
  locale: Locale;
  textos: Record<string, string>;
};

export default function ConsultaLoader({ grupos, recibo, ...props }: Props) {
  const { enviar } = useAcoesDaConsulta();

  return (
    <Consulta
      {...props}
      grupos={grupos}
      recibo={recibo}
      enviar={enviar}
    />
  );
}
