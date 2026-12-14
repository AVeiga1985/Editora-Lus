import "server-only";

import { montarBrcode } from "@/lib/pix/brcode";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import type { FichaDoPedido } from "@/lib/dominio/pedido";

/**
 * Monta o BR Code para o total gravado e grava-o em `app.pedidos.pix_codigo`.
 *
 * As duas chamadas — ler a configuração do Pix e gravar o código — são portas
 * de serviço (`public.configuracao_pix`, `public.pedido_pix_gravar`): só a
 * service role as executa, e a chave nunca vai para o browser. A porta de
 * escrita aceita só um código cujo campo de valor seja o total gravado, por
 * isso um Pix de outro valor não passa (REQ-17).
 *
 * Quem falhar aqui não perde o pedido: a ficha volta como veio e as páginas
 * (que leem com `lerPedido`) chamam-na outra vez no servidor, sempre com o
 * total da base — nunca o simulado.
 */
export async function montarOGravarPix(ficha: FichaDoPedido): Promise<FichaDoPedido> {
  if (ficha.pix_codigo) return ficha;

  try {
    const admin = criarClienteAdmin();
    const { data: configuracao, error: erroConfig } = await admin.rpc("configuracao_pix" as never);
    const pix = configuracao as { pix_chave?: string; pix_nome?: string } | null;
    if (erroConfig || !pix?.pix_chave) {
      if (erroConfig) console.error(`Falha a ler a configuração do Pix: ${erroConfig.message}`);
      return ficha;
    }

    const codigo = montarBrcode({
      chave: pix.pix_chave,
      nome: pix.pix_nome ?? "",
      valorCentavos: ficha.valor_total_centavos,
    });

    const { data: gravado, error } = await admin.rpc(
      "pedido_pix_gravar",
      { p_pedido_id: ficha.id, p_pix_codigo: codigo } as never,
    );
    if (error) {
      console.error(`Falha a gravar o BR Code do pedido ${ficha.id}: ${error.message}`);
      return ficha;
    }
    if (gravado !== "ok" && gravado !== "ja_gravado") {
      // A porta recusou o código (valor fora do total, pedido pago). A ficha
      // devolve o `pix_codigo` nulo e a tela diz que o Pix é montado na leitura.
      console.error(`BR Code do pedido ${ficha.id} recusado: ${String(gravado)}`);
      return ficha;
    }

    return { ...ficha, pix_codigo: codigo };
  } catch (erro) {
    console.error(`Falha a montar o BR Code do pedido ${ficha.id}:`, erro);
    return ficha;
  }
}
