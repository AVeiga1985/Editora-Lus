import "server-only";

import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * Sessão do pedido (AD-13).
 *
 * A fonte da verdade é o cookie de sessão do Supabase, validado no servidor: o
 * endereço nunca decide a sessão (REQ-05..REQ-09). `getClaims()` confirma a
 * assinatura do JWT quando a chave é assimétrica e, na configuração legada,
 * cai para `getUser()` — nos dois casos o resultado é a identidade verificada.
 */
export type Sessao = {
  userId: string;
  email: string | null;
};

export type Perfil = {
  userId: string;
  nome: string;
  sobrenome: string;
  email: string | null;
  telefone: string;
  idioma: "pt" | "en" | "es";
  cadastroCompleto: boolean;
};

/**
 * Quem está autenticado neste pedido, ou `null`.
 *
 * F21: `getClaims()` falha de duas maneiras que não são a mesma. Um erro de
 * **verificação** (assinatura inválida, token expirado) quer dizer «não há
 * sessão». Um erro de **transporte** — o GoTrue não respondeu, o JWKS não
 * chegou — não diz nada sobre a pessoa, e tratá-lo como «anónimo» mandava a
 * `/entrar` quem estava autenticado, no meio de um trabalho, por causa de uma
 * falha de rede. Esse caso lança: as páginas mostram o erro do servidor, e a
 * guarda nunca conclui «não tem sessão» a partir de «não consegui perguntar».
 */
export async function sessaoAtual(): Promise<Sessao | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.getClaims();
  if (error) {
    if (!/fetch|network|timeout|ECONN|socket|ENOTFOUND|503|502|504/i.test(error.message ?? "")) {
      return null;
    }
    throw new Error(`Verificar a sessão falhou por rede: ${error.message}`);
  }
  if (!data?.claims?.sub) return null;
  return {
    userId: data.claims.sub as string,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
}

/** Linha de `app.profiles` do utilizador autenticado, ou `null` sem sessão. */
export async function perfilAtual(): Promise<Perfil | null> {
  const sessao = await sessaoAtual();
  if (!sessao) return null;
  return perfilDe(sessao.userId, sessao.email);
}

/**
 * A linha de perfil de um `userId` já autenticado: uma leitura de sessão em
 * cada guarda, não duas. Sem linha devolve `null`; uma leitura que **falha**
 * lança — "não consegui ler" nunca pode ser confundido com "não tem perfil",
 * que a guarda traduziria em "não tem sessão".
 */
export async function perfilDe(userId: string, email: string | null = null): Promise<Perfil | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("profiles")
    .select("user_id, nome, sobrenome, email, telefone, idioma, cadastro_completo")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Ler app.profiles falhou: ${error.message}`);
  }
  if (!data) return null;

  return {
    userId: data.user_id as string,
    nome: (data.nome as string) ?? "",
    sobrenome: (data.sobrenome as string) ?? "",
    email: (data.email as string | null) ?? email,
    telefone: (data.telefone as string) ?? "",
    idioma: (data.idioma as Perfil["idioma"]) ?? "pt",
    cadastroCompleto: data.cadastro_completo === true,
  };
}
