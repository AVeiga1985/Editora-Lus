"use client";

import PainelDoPedido from "@/components/pedido/painel";
import { useAcoesDoPagamento } from "@/components/pedido/acoes";
import type { FichaDoPedido } from "@/lib/dominio/pedido";
import type { CredenciaisDoStorage } from "@/lib/pedido/upload";

/**
 * Liga o painel do pedido às Server Actions. É um módulo à parte para que as
 * páginas (`/entrar`, `/pedido/{id}`) continuem a ser Server Components puros:
 * o `"use client"` mora aqui, e não lá, que leem a base e decidem o `notFound()`.
 */
export default function PainelDoPedidoLoader({
  ficha,
  textos,
  credenciais,
}: {
  ficha: FichaDoPedido;
  textos: Record<string, string>;
  /** URL, chave publicável e bucket, lidos da página (servidor). */
  credenciais: CredenciaisDoStorage | null;
}) {
  const acoes = useAcoesDoPagamento(credenciais);
  return (
    <PainelDoPedido
      ficha={ficha}
      textos={textos}
      avisar={acoes.avisar}
      cancelar={acoes.cancelar}
      preparar={acoes.preparar}
      registar={acoes.registar}
      enviar={acoes.enviar}
    />
  );
}
