import { redirect } from "next/navigation";

import { contaDoPedido } from "@/lib/auth/guarda";
import { enderecoDeEntrada } from "@/lib/auth/destino";
import type { Perfil } from "@/lib/auth/sessao";
import { registarAcessoNegado } from "@/lib/supabase/admin";

export type EstadoAdmin = {
  eAdmin: boolean;
  ativo: boolean;
  senhaTrocadaEm: string | null;
};

/**
 * A guarda do painel (E01-REQ-28, E05-REQ-40/41/46, INV-4):
 * - sem sessão → redireciona para `/entrar`;
 * - sem linha ativa em `app.admins` → regista em `app.acessos_negados` e
 *   redireciona limpo para `/entrar` (sem `?negado=1`);
 * - admin com `senha_trocada_em` nulo → redireciona para `/admin/primeiro-acesso`
 *   (exceto quando já está nessa rota).
 */
export async function estadoDoAdmin(userId?: string): Promise<EstadoAdmin> {
  const { criarClienteServidor } = await import("@/lib/supabase/server");
  const supabase = await criarClienteServidor();
  const consulta = supabase
    .from("admins" as never)
    .select("ativo, senha_trocada_em");
  const { data, error } = await (userId
    ? consulta.eq("user_id", userId)
    : consulta
  ).maybeSingle();

  if (error || !data) {
    return { eAdmin: false, ativo: false, senhaTrocadaEm: null };
  }

  const linha = data as { ativo: boolean; senha_trocada_em: string | null };
  return {
    eAdmin: Boolean(linha.ativo),
    ativo: Boolean(linha.ativo),
    senhaTrocadaEm: linha.senha_trocada_em ?? null,
  };
}

export async function guardaDoPainel(
  caminhoComBusca: string,
  opcoes?: { permitirPrimeiroAcesso?: boolean },
): Promise<{
  sessao: { userId: string; email: string | null };
  perfil: Perfil;
  estadoAdmin: EstadoAdmin;
}> {
  const conta = await contaDoPedido(caminhoComBusca);

  const estado = await estadoDoAdmin(conta.sessao.userId);
  if (estado.eAdmin && estado.ativo) {
    const caminhoBase = caminhoComBusca.split("?")[0] || caminhoComBusca;
    const estaNoPrimeiroAcesso = caminhoBase === "/admin/primeiro-acesso";
    if (!estado.senhaTrocadaEm && !estaNoPrimeiroAcesso && !opcoes?.permitirPrimeiroAcesso) {
      redirect("/admin/primeiro-acesso");
    }
    return { sessao: conta.sessao, perfil: conta.perfil, estadoAdmin: estado };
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
    console.error("Falha a registar o acesso negado a /admin:", erro);
  }

  // Redirecionamento limpo para /entrar, sem ?negado=1 (E05-REQ-46).
  redirect(enderecoDeEntrada(null));
}
