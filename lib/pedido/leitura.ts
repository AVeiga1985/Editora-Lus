import "server-only";

import {
  gruposDoCatalogo,
  normalizarTraducoes,
  type GrupoDeServicos,
  type SecaoServico,
  type Servico,
} from "@/lib/dominio/catalogo";
import type { FichaDoPedido, RespostaJson, Simulacao } from "@/lib/dominio/pedido";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * As leituras do pedido (E01-REQ-10..23), todas por RPC (AD-2, AD-6).
 *
 * Nada aqui calcula preço: o catálogo traz o `valor_centavos` publicado, e o
 * total é sempre o que `pedido_simular` devolveu. É a diferença entre mostrar
 * uma composição e cobrar por ela.
 *
 * Todas as funções devolvem `null` quando o resultado é "não há" e **lançam**
 * quando a leitura falha: uma base em baixo não pode aparecer como "o cliente
 * não tem pedido nenhum".
 */

/** O catálogo inteiro como a vista pública o entrega (19 linhas). */
export async function lerCatalogo(): Promise<Servico[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("servicos")
    .select(
      "id, secao, nome_chave, grupo_chave, descricao_chave, valor_centavos, prazo_horas, ordem, traducoes",
    )
    .eq("publicado", true)
    .order("ordem");
  if (error) throw new Error(`Ler public.servicos falhou: ${error.message}`);

  return (data ?? []).map((linha) => ({
    id: linha.id as string,
    secao: linha.secao as SecaoServico,
    nome_chave: linha.nome_chave as string,
    grupo_chave: (linha.grupo_chave as string | null) ?? null,
    descricao_chave: (linha.descricao_chave as string | null) ?? null,
    valor_centavos: (linha.valor_centavos as number | null) ?? null,
    prazo_horas: (linha.prazo_horas as number | null) ?? null,
    ordem: (linha.ordem as number) ?? 0,
    traducoes: normalizarTraducoes((linha as { traducoes?: unknown }).traducoes),
  }));
}

/** O catálogo já agrupado: o que a composição pinta. */
export async function lerGruposDoCatalogo(): Promise<GrupoDeServicos[]> {
  return gruposDoCatalogo(await lerCatalogo());
}

function fichaDe(bruto: unknown): FichaDoPedido | null {
  if (!bruto || typeof bruto !== "object") return null;
  const bruto2 = bruto as { id?: unknown; estado?: unknown; itens?: unknown };
  if (typeof bruto2.id !== "string" || !Array.isArray(bruto2.itens)) return null;
  const ficha = bruto as FichaDoPedido;
  return {
    ...ficha,
    valor_total_centavos: Number(ficha.valor_total_centavos ?? 0),
    valor_base_centavos:
      ficha.valor_base_centavos === null || ficha.valor_base_centavos === undefined
        ? null
        : Number(ficha.valor_base_centavos),
    inclui_criacao: ficha.inclui_criacao === true,
    itens: ficha.itens.map((item) => ({
      ...item,
      valor_centavos: Number(item.valor_centavos ?? 0),
    })),
  };
}

/**
 * O preço da criação gravado na base (`configuracao.preco_centavos`), pela
 * porta `public.preco_centavos`. `null` quando a migração ainda não subiu ou a
 * linha de configuração não existe: a coluna mostra "—" em vez de um preço
 * inventado.
 *
 * O valor que o pedido cobra é outro: `pedido_simular` devolve a base dentro do
 * total, e é esse número que conta (AD-6). Este serve para a linha da base ter
 * preço antes de haver simulação.
 */
export async function lerPrecoDaCriacao(): Promise<number | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("preco_centavos");
  if (error) return null;
  return typeof data === "number" ? data : null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A ficha de um pedido do próprio cliente; `null` para o de outro ou sem sessão. */
export async function lerPedido(pedidoId: string): Promise<FichaDoPedido | null> {
  if (!UUID_RE.test(pedidoId)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("pedido_resumo", { p_pedido_id: pedidoId } as never);
  if (error) throw new Error(`Ler pedido_resumo falhou: ${error.message}`);
  return fichaDe(data);
}

/** As respostas das RPCs do pedido, sem tipar à força. */
export function respostaDe(bruto: unknown): RespostaJson {
  if (!bruto || typeof bruto !== "object") return { ok: false, codigo: "sistema" };
  return bruto as RespostaJson;
}

/**
 * A simulação da composição: o que vai no pedido, o que a URL trazia e o
 * catálogo já não tem (`removidos`), o que um pacote cobre (`cobertos`) e o
 * total calculado no servidor. `null` quando a RPC não respondeu com uma
 * composição (erro de base, sessão caducada): a tela mostra a nota de erro e
 * não inventa um total.
 */
export async function simularComposicao(
  escolha: { incluiCriacao: boolean; servicos: string[] },
): Promise<Simulacao | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("pedido_simular", {
    p_inclui_criacao: escolha.incluiCriacao,
    p_servicos: escolha.servicos,
  } as never);
  if (error) return null;
  const resposta = respostaDe(data);
  if (resposta.ok !== true || !Array.isArray((resposta as { servicos?: unknown }).servicos)) {
    return null;
  }
  const simulacao = resposta as unknown as Simulacao;
  return {
    ...simulacao,
    calculado_em: new Date().toISOString(),
    base_centavos: Number(simulacao.base_centavos ?? 0),
    servicos_centavos: Number(simulacao.servicos_centavos ?? 0),
    total_centavos: Number(simulacao.total_centavos ?? 0),
    removidos: simulacao.removidos ?? [],
    cobertos: simulacao.cobertos ?? [],
    pedido_pendente: simulacao.pedido_pendente ?? null,
  };
}

/**
 * O pendente do cliente (REQ-19), se houver. É a única razão pela qual a
 * composição não se cria — e é o que `/entrar` mostra no lugar do catálogo
 * (decisão 2 do party mode).
 */
export async function lerPedidoPendente(): Promise<FichaDoPedido | null> {
  const simulacao = await simularComposicao({ incluiCriacao: true, servicos: [] });
  const id = simulacao?.pedido_pendente;
  if (!id) return null;
  // A simulação traz o id; a ficha vem da mesma RPC que `/pedido/{id}` usa.
  return lerPedido(id);
}

/** O Pix que a base guarda (decisão 1): a chave que recebe, o nome e o banco. */
export type PixDaBase = { chave: string; nome: string; banco: string | null };

/**
 * O Pix gravado, lido do lado do servidor. A tabela `app.configuracao` não é
 * exposta; quem a lê é a porta `public.configuracao_pix`, que é só da service
 * role — por isso esta função vive num módulo `server-only` e o resultado
 * atravessa a fronteira como texto, nunca como chave de ambiente.
 */
export async function lerPixDaBase(): Promise<PixDaBase | null> {
  const { criarClienteAdmin } = await import("@/lib/supabase/admin");
  const admin = criarClienteAdmin();
  const { data, error } = await admin.rpc("configuracao_pix");
  if (error) return null;
  const bruto = data as { pix_chave?: unknown; pix_nome?: unknown; pix_banco?: unknown } | null;
  const pixChave = typeof bruto?.pix_chave === "string" ? bruto.pix_chave.trim() : "";
  const pixNome = typeof bruto?.pix_nome === "string" ? bruto.pix_nome.trim() : "";
  const pixBanco =
    typeof bruto?.pix_banco === "string" && bruto.pix_banco.trim() ? bruto.pix_banco.trim() : null;
  if (!pixChave) return null;
  return { chave: pixChave, nome: pixNome, banco: pixBanco };
}

/**
 * As credenciais do Storage para o browser enviar o comprovante. `null` quando
 * faltam os factos no ambiente — o campo do comprovante mostra o erro em vez
 * de um botão que não faz nada.
 *
 * A chave publishable não é um segredo (é a que o browser já usa para tudo) e
 * viaja como prop, nunca como `NEXT_PUBLIC_*` (ver Change Log da história).
 */
export async function credenciaisDoStorage(): Promise<{
  url: string;
  chave: string;
  bucket: string;
} | null> {
  const { env } = await import("@/lib/env");
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = env();
  const bucket = (process.env.SUPABASE_BUCKET ?? "comprovantes")
    .split(",")
    .map((nome) => nome.trim())
    .find((nome) => nome === "comprovantes");
  if (!bucket) return null;
  return { url: SUPABASE_URL, chave: SUPABASE_PUBLISHABLE_KEY, bucket };
}
