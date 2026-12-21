import "server-only";

import { normalizarNomeTraduzido, type Servico } from "@/lib/dominio/catalogo";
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
 *      `security_invoker` e a RLS de `app.consultas` filtra pelo dono.
 *
 * **A RLS não chega para o dono (R1):** `app.consultas` e `app.consulta_itens`
 * têm também as políticas «admin lê», portanto a RLS deixa passar a consulta de
 * *outro* cliente para quem é admin. Quem é o dono é decidido aqui, com
 * `.eq("cliente_id", userId)` sobre uma sessão já verificada, além da RLS — a
 * mesma defesa em profundidade de `/pedido/{id}` (INV-1, INV-3).
 *
 * A falha de leitura da lista **lança**: uma base em baixo não pode aparecer
 * como "não há serviços a consultar". A da nota **não** lança — a nota é um
 * aviso ("pode pedir outra") e a lista continua a funcionar sem ela. A do
 * recibo devolve os três casos separados (`Lida`): um erro de base não pode
 * aparecer como "esta consulta não existe" (R6).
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
 * `userId` é a sessão já verificada pela página; `null` (sem sessão) não há
 * consultas, e a lista não paga uma ida à base para o descobrir. Qualquer erro
 * devolve `null`, e "não consegui ler" nunca se transforma num erro na tela.
 */
export async function lerUltimaConsulta(userId: string | null): Promise<ConsultaAberta | null> {
  if (!userId) return null;

  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase
      .from("consultas")
      .select("id, criado_em")
      .eq("cliente_id", userId)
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
 * O que uma leitura de recibo respondeu. Três casos distintos, porque a tela
 * responde a cada um de maneira diferente (R5, R6):
 *
 *   * `lida` — a consulta do próprio cliente;
 *   * `nao_existe` — id inválido, sem sessão, ou a consulta de outro cliente:
 *     a mesma resposta para os três (404), como em `/pedido/{id}` (INV-1);
 *   * `falhou` — a base não respondeu. **Não é** "não existe": a página mostra
 *     o erro, e o dono nunca lê que a consulta dele desapareceu.
 */
export type ReciboLido =
  | { estado: "lida"; recibo: ConsultaRecebida }
  | { estado: "nao_existe" }
  | { estado: "falhou"; mensagem: string };

/**
 * O recibo de uma consulta já gravada, para `?consulta=<id>`: a consulta do
 * próprio cliente, com os itens na ordem em que foram pedidos.
 *
 * Duas leituras de vistas `security_invoker` (a RLS filtra pelo dono), e o
 * dono verificado aqui: `userId` é a sessão já lida pela página, e é ela que
 * decide — sem sessão, a resposta é `nao_existe` sem falar com a base (R5: um
 * recarregamento não pode dar 404 a quem criou o recibo). A consulta de outro
 * cliente é filtrada por `.eq("cliente_id", userId)` e devolve `nao_existe`
 * (INV-1, INV-3), mesmo para um admin, a quem a RLS por si só deixaria ler.
 *
 * O nome de cada item não vem daqui: a página troca-o pelo texto da chave de
 * `lib/i18n`, para o recibo falar a língua da visita (AD-13).
 */
export async function lerRecebida(
  consultaId: string,
  userId: string | null,
): Promise<ReciboLido> {
  if (!userId) return { estado: "nao_existe" };
  if (!UUID_RE.test(consultaId)) return { estado: "nao_existe" };

  try {
    const supabase = await criarClienteServidor();
    const id = consultaId.toLowerCase();
    const { data: consulta, error } = await supabase
      .from("consultas")
      .select("id, criado_em")
      .eq("id", id)
      .eq("cliente_id", userId)
      .maybeSingle();
    if (error) return { estado: "falhou", mensagem: `Ler public.consultas falhou: ${error.message}` };
    if (!consulta) return { estado: "nao_existe" };

    const { data: itens, error: erroDosItens } = await supabase
      .from("consulta_itens")
      .select("servico_id, nome_chave, nome_i18n, ordem")
      .eq("consulta_id", id)
      .order("ordem");
    if (erroDosItens) {
      return { estado: "falhou", mensagem: `Ler public.consulta_itens falhou: ${erroDosItens.message}` };
    }

    const linhas = (itens ?? []).map<ItemDaConsulta>((item) => ({
      servico_id: item.servico_id as string,
      nome_chave: item.nome_chave as string,
      nome_i18n: normalizarNomeTraduzido((item as { nome_i18n?: unknown }).nome_i18n),
      // Vazio: quem pinta o recibo troca-o pelo texto da chave.
      nome: "",
      grupo_chave: null,
      ordem: Number(item.ordem ?? 0),
    }));

    return {
      estado: "lida",
      recibo: {
        consulta_id: consulta.id as string,
        criado_em: consulta.criado_em as string,
        servicos: linhas,
      },
    };
  } catch (erro) {
    return { estado: "falhou", mensagem: erro instanceof Error ? erro.message : String(erro) };
  }
}
