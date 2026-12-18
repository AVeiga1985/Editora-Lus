"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { camposComErro, doFormulario, schemaDoPerfil } from "@/lib/auth/validacao";
import { COOKIE_DO_IDIOMA } from "@/lib/i18n";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * Gravar o perfil (E01-REQ-49, REQ-50): nome, sobrenome, WhatsApp e língua.
 *
 * A escrita passa **só** pela RPC `public.perfil_atualizar`
 * (`security definer`, valida outra vez no servidor e nunca toca no e-mail).
 * Nada aqui escreve na tabela: a RLS de `app.profiles` não dá `update` a
 * ninguém, e é essa a garantia, não uma promessa de código.
 *
 * Recusa com qualquer campo vazio ou um WhatsApp inválido, sem alterar nada
 * (REQ-50) — a RPC devolve a chave do erro e o formulário mostra-a.
 */
export type ResultadoDoPerfil =
  | { ok: true; chave: string }
  | { ok: false; erros: Record<string, string>; chave?: string };

export async function guardarPerfil(
  _estado: ResultadoDoPerfil | null,
  dados: FormData,
): Promise<ResultadoDoPerfil> {
  const analise = schemaDoPerfil.safeParse(doFormulario(dados));
  if (!analise.success) {
    return { ok: false, erros: camposComErro(analise.error) };
  }

  const { nome, sobrenome, telefone, idioma } = analise.data;
  const supabase = await criarClienteServidor();

  const { data, error } = await supabase.rpc("perfil_atualizar", {
    p_nome: nome,
    p_sobrenome: sobrenome,
    p_telefone: telefone,
    p_idioma: idioma,
  });

  if (error) {
    return { ok: false, erros: {}, chave: "perfil.erro.sistema" };
  }

  const resposta = data as { ok?: boolean; chave_i18n?: string } | null;
  if (!resposta?.ok) {
    return { ok: false, erros: {}, chave: resposta?.chave_i18n ?? "perfil.erro.sistema" };
  }

  // F20: a língua do perfil também é a do chrome, e o chrome lê o cookie
  // (`chavesDoCromo` → `idiomaDoPedido` em vários sítios, como a casca e a
  // reserva estática). Gravá-la só em `app.profiles` deixava o perfil em `en` e
  // a moldura em `pt` até o cookie ser tocado noutro ecrã.
  const jarro = await cookies();
  jarro.set(COOKIE_DO_IDIOMA, idioma, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  // O nome vive no chrome: sem isto, a moldura só se corrigia na visita
  // seguinte.
  revalidatePath("/", "layout");

  return { ok: true, chave: resposta.chave_i18n ?? "perfil.sucesso" };
}
