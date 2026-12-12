import { redirect } from "next/navigation";

import { contaDoPedido, eAdmin } from "@/lib/auth/guarda";
import { enderecoDeEntrada } from "@/lib/auth/destino";
import type { Perfil } from "@/lib/auth/sessao";
import { registarAcessoNegado } from "@/lib/supabase/admin";

/**
 * A guarda do painel (E01-REQ-28): sem linha ativa em `app.admins`, o acesso é
 * negado **e** a tentativa fica registada em `app.acessos_negados`.
 *
 * Três decisões que valem a pena:
 *
 *   · a negação é um redirect para a entrada, e não um 403: quem não é admin
 *     não ganha uma página a dizer o que existe lá dentro, volta à entrada —
 *     com `/admin` guardado como destino, que a entrada mostra a quem tem
 *     sessão (`?negado=1` acrescenta a frase da negação);
 *   · o registo é escrito **antes** do redirect (é o `redirect()` que atira o
 *     controlo para fora) e a sua falha não impede a negação — a `admin.ts` já
 *     regista no servidor e devolve;
 *   · o IP vem do cabeçalho `x-forwarded-for`, e fica `null` quando não há: é
 *     auditoria, não um dado de que dependa alguma regra.
 */
export async function guardaDoPainel(caminhoComBusca: string): Promise<{
  sessao: { userId: string; email: string | null };
  perfil: Perfil;
}> {
  const conta = await contaDoPedido(caminhoComBusca);

  if (await eAdmin()) {
    return { sessao: conta.sessao, perfil: conta.perfil };
  }

  const { headers } = await import("next/headers");
  const cabecalhos = await headers();
  const encaminhado = cabecalhos.get("x-forwarded-for");

  try {
    await registarAcessoNegado({
      userId: conta.sessao.userId,
      email: conta.perfil.email ?? conta.sessao.email,
      caminho: caminhoComBusca.split("?")[0] || caminhoComBusca,
      userAgent: cabecalhos.get("user-agent"),
      ip: encaminhado ? (encaminhado.split(",")[0]?.trim() ?? null) : null,
    });
  } catch (erro) {
    // A auditoria falhou (sem service role no ambiente, REST em baixo): a
    // negação acontece na mesma. O contrário — deixar passar quem não é admin
    // porque o registo falhou — seria o pior dos dois desfechos.
    console.error("Falha a registar o acesso negado a /admin:", erro);
  }

  // `/admin` fica como destino: `enderecoDeEntrada` aceita-o (só recusa
  // `/entrar` e o complemento), por isso a pessoa volta a ele — e é o próprio
  // painel que decide outra vez.
  const entrada = enderecoDeEntrada(caminhoComBusca);
  redirect(`${entrada}${entrada.includes("?") ? "&" : "?"}negado=1`);
}
