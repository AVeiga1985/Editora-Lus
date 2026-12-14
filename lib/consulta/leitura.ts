import "server-only";

import type { Servico } from "@/lib/dominio/catalogo";
import type { ConsultaAberta, ConsultaRecebida, ItemDaConsulta } from "@/lib/dominio/consulta";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * As leituras da consulta (E01-REQ-36..40).
 *
 * Duas perguntas, e nenhuma escreve:
 *
 *   1. **O que se pode consultar?** — a secção `consulta` de `public.servicos`,
 *      pela mesma leitura que a composição usa (`lerCatalogo`). O nome e a
 *      descrição não vêm daqui: vêm de `lib/i18n` (AD-13), porque a base guarda
 *      o identificador do texto e não o texto.
 *   2. **Há uma consulta aberta deste cliente?** — para a nota informativa de
 *      `com_aberta`. A vista `public.consultas` (migração da S3) é
 *      `security_invoker` e a RLS de `app.consultas` filtra pelo dono: a mesma
 *      consulta de um id de outro cliente devolve nada (INV-1).
 *
 * A falha de leitura da lista **lança**: uma base em baixo não pode aparecer
 * como "não há serviços a consultar". A da nota **não** lança — a nota é um
 * aviso ("pode pedir outra") e a lista continua a funcionar sem ela.
 */

/** Os serviços da secção `consulta`, por ordem de catálogo. */
export async function lerConsultaveis(): Promise<Servico[]> {
  const { lerCatalogo } = await import("@/lib/pedido/leitura");
  const servicos = await lerCatalogo();
  return servicos
    .filter((servico) => servico.secao === "consulta")
    .sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id));
}

/**
 * A consulta mais recente ainda aberta do próprio cliente (AD-22), ou `null`.
 *
 * `temSessao` vem de quem já a leu (a página): sem sessão não há consultas e a
 * lista não paga uma ida à base para o descobrir. Qualquer erro devolve
 * `null`, e "não consegui ler" nunca se transforma num erro na tela.
 */
export async function lerUltimaConsulta(temSessao: boolean): Promise<ConsultaAberta | null> {
  if (!temSessao) return null;

  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase
      .from("consultas")
      .select("id, criado_em")
      .eq("estado", "aberta")
      .order("criado_em", { ascending: false })
      .limit(1);

    if (error) return null;
    const linha = (data ?? [])[0] as { id?: unknown; criado_em?: unknown } | undefined;
    if (!linha || typeof linha.id !== "string" || typeof linha.criado_em !== "string") return null;
    return { consulta_id: linha.id, criado_em: linha.criado_em };
  } catch {
    return null;
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * O recibo de uma consulta já gravada, para `?consulta=<id>`: a consulta do
 * próprio cliente, com os itens na ordem em que foram pedidos.
 *
 * Duas leituras de vistas `security_invoker` (a RLS filtra pelo dono): a
 * `public.consultas` e a `public.consulta_itens`. A consulta de outro cliente
 * devolve `null` — para quem pergunta, é a mesma coisa que uma consulta que
 * não existe (INV-1, INV-3). Sem sessão também é `null`, sem falar com a
 * base.
 *
 * O nome de cada item não vem daqui: a página troca-o pelo texto da chave de
 * `lib/i18n`, para o recibo falar a língua da visita (AD-13).
 */
export async function lerRecebida(consultaId: string): Promise<ConsultaRecebida | null> {
  if (!UUID_RE.test(consultaId)) return null;

  const supabase = await criarClienteServidor();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return null;

  const id = consultaId.toLowerCase();
  const { data: consulta, error } = await supabase
    .from("consultas")
    .select("id, criado_em")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Ler public.consultas falhou: ${error.message}`);
  if (!consulta) return null;

  const { data: itens, error: erroDosItens } = await supabase
    .from("consulta_itens")
    .select("servico_id, nome_chave, ordem")
    .eq("consulta_id", id)
    .order("ordem");
  if (erroDosItens) throw new Error(`Ler public.consulta_itens falhou: ${erroDosItens.message}`);

  const linhas = (itens ?? []).map<ItemDaConsulta>((item) => ({
    servico_id: item.servico_id as string,
    nome_chave: item.nome_chave as string,
    // Vazio: quem pinta o recibo troca-o pelo texto da chave.
    nome: "",
    grupo_chave: null,
    ordem: Number(item.ordem ?? 0),
  }));

  return {
    consulta_id: consulta.id as string,
    criado_em: consulta.criado_em as string,
    servicos: linhas,
  };
}
