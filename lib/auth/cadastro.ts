/**
 * O bloqueio do cadastro incompleto (E01-REQ-44, REQ-46).
 *
 * Quem entra por Google chega sem nome, sobrenome e WhatsApp; enquanto os três
 * não estiverem gravados, **nenhuma** outra rota do cliente abre. A regra vive
 * aqui, pura, por duas razões:
 *
 *   · é a mesma nos dois lados — a guarda do servidor (`lib/auth/guarda.ts`) e a
 *     barreira do formulário do chrome, que não pode deixar a pessoa navegar
 *     para fora do complemento e só depois ser devolvida;
 *   · é uma tabela, não uma frase: um teste prova-a sem Supabase nem browser.
 *
 * A cópia que vale é a do servidor. A do cliente só evita o vaivém.
 */

/** A rota onde o complemento vive. */
export const ROTA_DO_COMPLEMENTO = "/completar-cadastro";

/**
 * Rotas que continuam abertas com o cadastro incompleto, para a página não
 * ser um beco: sair (a entrada encerra a sessão), o próprio complemento, a
 * moldura pública e as ações de API.
 *
 * `/perfil` **não** está aqui: editar o perfil é ver o resto do produto, e a
 * experiência é explícita — "nem rota, nem endereço, nem aba nova".
 */
const ABERTAS_SEM_CADASTRO = ["/entrar", "/completar-cadastro", "/", "/api"];

/**
 * O caminho pedido tem de parar no complemento? `true` quando há sessão, o
 * perfil está incompleto e a rota não é uma das exceções.
 */
export function exigeComplemento(
  caminho: string,
  perfil: { cadastroCompleto: boolean } | null,
): boolean {
  if (!perfil || perfil.cadastroCompleto) return false;
  const rota = caminho.split("?")[0] || "/";
  return !ABERTAS_SEM_CADASTRO.some((aberta) => rota === aberta || rota.startsWith(`${aberta}/`));
}
