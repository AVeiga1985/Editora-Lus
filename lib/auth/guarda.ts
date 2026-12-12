import { redirect } from "next/navigation";

import { exigeComplemento, ROTA_DO_COMPLEMENTO } from "@/lib/auth/cadastro";
import { enderecoDeEntrada, exigeSessao, isentaDeEntrada } from "@/lib/auth/destino";
import { perfilDe, sessaoAtual, type Perfil, type Sessao } from "@/lib/auth/sessao";
import { criarClienteServidor } from "@/lib/supabase/server";

type Conta = { sessao: Sessao; perfil: Perfil };

/**
 * A guarda de uma rota protegida (E01-REQ-05..09, REQ-28, REQ-44). Não é um
 * componente: é o primeiro `await` de cada página protegida, e devolve o
 * perfil quando a rota pode ser desenhada — a página já o tem, não volta a
 * ler a base.
 *
 * Vive aqui, e não no `proxy.ts`, porque com `cacheComponents` o Next.js
 * resolve a rota em cache **antes** de correr o proxy: um redirect do proxy
 * para uma rota sem página responde 404 em vez de redirecionar (visto a
 * 2026-12-13 com `/admin/primeiro-acesso`). Dentro da página, o `search` da
 * visita está à mão e o redirect funciona em qualquer das duas vias.
 *
 * A ordem das perguntas é a da experiência, e não a do código:
 *   1. há sessão? sem ela, `/entrar` com o destino guardado;
 *   2. o cadastro está completo? não estando, só o complemento abre — o
 *      destino guardado espera por ele (REQ-44);
 *   3. a rota é do painel? então exige linha ativa em `app.admins`. A
 *      negação e o registo em `app.acessos_negados` são de quem chama
 *      (`lib/auth/painel.ts`), porque só ela conhece o pedido HTTP.
 *
 * A sessão é lida **uma** vez por guarda: `sessaoAtual()` verifica o JWT e
 * `perfilDe(userId)` lê a linha de perfis. Um perfil que não se consegue ler
 * **lança** — nunca se confunde com "sem sessão", que mandaria à entrada quem
 * está autenticado e apagaria a causa do problema.
 *
 * Um `redirect()` em Next 16 lança; a função declara-se sem retorno no ramo
 * do redirect para o TypeScript não ter de o saber.
 */
export async function sessaoDoPedido(caminhoComBusca: string): Promise<Conta | null> {
  const caminho = caminhoComBusca.split("?")[0] || caminhoComBusca;
  if (isentaDeEntrada(caminho)) return null;

  const conta = await contaDoPedido(caminhoComBusca);
  if (exigeComplemento(caminho, conta.perfil)) redirect(ROTA_DO_COMPLEMENTO);
  if (exigeSessao(caminho)) return conta;

  // Uma sessão aberta que pede a composição, a lista ou o Pix é levada para a
  // entrada, que reabre o pedido pendente ou a composição com a mesma conta.
  redirect("/entrar");
}

/**
 * Só a sessão e o perfil, sem impor o cadastro completo. É a guarda do
 * complemento — a única rota que pode abrir com o perfil incompleto —, e da
 * rota de documento que o painel usa (`/admin`), que tem a sua própria
 * decisão. Tudo o resto passa por `sessaoDoPedido`, que fecha a porta a quem
 * falta os três dados (REQ-44).
 */
export async function contaDoPedido(caminhoComBusca: string): Promise<Conta> {
  const sessao = await sessaoAtual();
  if (!sessao) redirect(enderecoDeEntrada(caminhoComBusca) ?? "/entrar");

  const perfil = await perfilDe(sessao.userId, sessao.email);
  if (!perfil) {
    // Sessão sem linha de perfil: o trigger ainda não gravou, ou a conta está
    // a meio. Tratar como "sem entrada" é a única resposta honesta.
    redirect(enderecoDeEntrada(caminhoComBusca) ?? "/entrar");
  }

  return { sessao, perfil };
}

/**
 * A guarda de uma rota do cliente: sessão **e** cadastro completo, ou a
 * pessoa vai para o complemento. `/perfil` usa esta e não `contaDoPedido`:
 * quem tem o perfil incompleto completa-o no complemento, e não aqui — é a
 * regra da experiência ("nem rota, nem endereço, nem aba nova").
 */
export async function guardaDeConta(caminhoComBusca: string): Promise<Conta> {
  const conta = await contaDoPedido(caminhoComBusca);
  const caminho = caminhoComBusca.split("?")[0] || caminhoComBusca;
  if (exigeComplemento(caminho, conta.perfil)) redirect(ROTA_DO_COMPLEMENTO);
  return conta;
}

/**
 * Verdadeiro quando a sessão tem linha ativa em `app.admins` (REQ-28). A
 * pergunta é feita à base, pela RPC `app.e_admin()` exposta como
 * `public.e_admin()` — a resposta chega sempre, mesmo a quem não é admin.
 */
export async function eAdmin(): Promise<boolean> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("e_admin");
  if (error) return false;
  return data === true;
}
