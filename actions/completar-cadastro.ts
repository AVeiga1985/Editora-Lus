"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { camposComErro, doFormulario, schemaDoComplemento } from "@/lib/auth/validacao";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * O complemento do cadastro (E01-REQ-44, REQ-45): nome, sobrenome e WhatsApp.
 *
 * A escrita passa pela RPC `public.perfil_completar`, que valida outra vez no
 * servidor e devolve `{ ok, codigo, chave_i18n }`. Nada aqui toca a tabela: o
 * e-mail nem sequer vem do formulário — vem do token, dentro da função.
 *
 * Gravar fecha o complemento: `cadastro_completo` é uma coluna gerada, e a
 * próxima visita a esta rota já não a encontra incompleta. Quem está completo
 * é levado à entrada, que reabre o pedido pendente ou a composição.
 */
export type ResultadoDoComplemento =
  | { ok: true; destino: string }
  | { ok: false; erros: Record<string, string>; chave?: string };

export async function completarCadastro(
  _estado: ResultadoDoComplemento | null,
  dados: FormData,
): Promise<ResultadoDoComplemento> {
  const analise = schemaDoComplemento.safeParse(doFormulario(dados));
  if (!analise.success) {
    return { ok: false, erros: camposComErro(analise.error) };
  }

  const { nome, sobrenome, telefone } = analise.data;
  const supabase = await criarClienteServidor();

  const { data, error } = await supabase.rpc("perfil_completar", {
    p_nome: nome,
    p_sobrenome: sobrenome,
    p_telefone: telefone,
  });

  if (error) {
    return { ok: false, erros: {}, chave: "cadastro.erro.sistema" };
  }

  const resposta = data as { ok?: boolean; chave_i18n?: string } | null;
  if (!resposta?.ok) {
    return { ok: false, erros: {}, chave: resposta?.chave_i18n ?? "cadastro.erro.sistema" };
  }

  // O chrome lê o nome do perfil: sem isto, a moldura só mudava na visita
  // seguinte.
  revalidatePath("/", "layout");

  return { ok: true, destino: "/entrar" };
}

/**
 * Deixa o complemento por preencher e sai (a rota não tem outra saída: ver
 * `lib/auth/cadastro.ts`). Existe para a página não ser um beco fechado —
 * quem entrou com a conta errada consegue sair e entrar com a certa.
 */
export async function sairDoComplemento(): Promise<void> {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/entrar");
}
