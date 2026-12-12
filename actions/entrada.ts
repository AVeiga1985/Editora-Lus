"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { camposComErro, chaveDoErroDeAutenticacao, doFormulario, schemaDoCadastro, schemaDoLogin } from "@/lib/auth/validacao";
import { destinoValido } from "@/lib/auth/destino";
import { contaEstaExpurgada } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * Cadastro e entrada no mesmo formulário (E01: "Entrada").
 *
 * Criar a conta **não** cria pedido: é essa a diferença que o épico fecha.
 * O `nome`/`sobrenome` vão para `auth.users.user_metadata` para que o
 * trigger `app.a_criar_perfil()` preencha a linha de `app.profiles`; o
 * telefone é gravado em seguida pela RPC `public.perfil_completar`, que é a
 * única porta de escrita do perfil.
 *
 * Devolve sempre `{ ok: true, destino }` ou `{ ok: false, erros, chave? }` —
 * nada de exceções a atravessar a Server Action, que o browser transformaria
 * num erro genérico. Os textos nunca vêm daqui: vêm da chave, que o catálogo
 * resolve. `destino` viaja também na resposta com `chave`, para que um aviso
 * informativo (o expurgo) não deixe a pessoa sem saber para onde ir.
 */
export type ResultadoDaEntrada =
  | { ok: true; destino: string }
  | { ok: false; erros: Record<string, string>; chave?: string; destino?: string };

export async function criarConta(
  _estado: ResultadoDaEntrada | null,
  dados: FormData,
): Promise<ResultadoDaEntrada> {
  const analise = schemaDoCadastro.safeParse(doFormulario(dados));
  if (!analise.success) {
    return { ok: false, erros: camposComErro(analise.error) };
  }

  const { nome, sobrenome, email, telefone, senha } = analise.data;
  const supabase = await criarClienteServidor();

  // REQ-35: quem volta depois da purga de 90 dias não é um cliente novo. A
  // conta é criada na mesma (o e-mail já não existe), mas a resposta é a que a
  // experiência promete — "Não encontramos um pedido em análise" — em vez de
  // "conta criada".
  let expurgada = false;
  try {
    expurgada = await contaEstaExpurgada(email);
  } catch {
    return { ok: false, erros: {}, chave: "entrar.erro.sistema" };
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: { data: { nome, sobrenome } },
  });

  if (error) {
    return { ok: false, erros: {}, chave: chaveDoErroDeAutenticacao(error.message) };
  }

  // Confirmação de e-mail desligada: a sessão já está nos cookies. Se o
  // projeto exigir confirmação, `session` vem nulo e a conta fica à espera —
  // o E01 diz à pessoa o que falta em vez de a deixar numa página vazia.
  if (!data.session) {
    return { ok: false, erros: {}, chave: "entrar.erro.email.nao.confirmado" };
  }

  const { data: perfil, error: erroPerfil } = await supabase.rpc("perfil_completar", {
    p_nome: nome,
    p_sobrenome: sobrenome,
    p_telefone: telefone,
  });

  if (erroPerfil) {
    await supabase.auth.signOut();
    return { ok: false, erros: {}, chave: "entrar.erro.sistema" };
  }

  const resposta = perfil as { ok?: boolean; chave_i18n?: string } | null;
  if (!resposta?.ok) {
    await supabase.auth.signOut();
    return { ok: false, erros: {}, chave: resposta?.chave_i18n ?? "entrar.erro.sistema" };
  }

  revalidatePath("/", "layout");

  // A nota é informativa: a conta está criada e a sessão aberta, por isso
  // continua a haver destino (a composição, quando ela existir no S2).
  if (expurgada) {
    return { ok: false, erros: {}, chave: "entrar.erro.expurgado", destino: "/entrar" };
  }

  const destino = destinoValido(dados.get("destino"));
  return { ok: true, destino: destino ?? "/entrar" };
}

export async function entrarNaConta(
  _estado: ResultadoDaEntrada | null,
  dados: FormData,
): Promise<ResultadoDaEntrada> {
  const analise = schemaDoLogin.safeParse(doFormulario(dados));
  if (!analise.success) {
    return { ok: false, erros: camposComErro(analise.error) };
  }

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: analise.data.email,
    password: analise.data.senha,
  });

  if (error) {
    // `signInWithPassword` só sabe "credenciais inválidas" ou "e-mail por
    // confirmar": distinguir "este e-mail já tem conta" é o `signUp` que o faz.
    return { ok: false, erros: {}, chave: chaveDoErroDeAutenticacao(error.message) };
  }

  revalidatePath("/", "layout");
  const destino = destinoValido(dados.get("destino"));
  return { ok: true, destino: destino ?? "/entrar" };
}

/**
 * Sair. Chamada pelo formulário do chrome e pela ação de `/perfil`; os cookies
 * de sessão são apagados no servidor e a próxima leitura já não vê sessão.
 */
export async function sairDaConta(): Promise<void> {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/entrar");
}
