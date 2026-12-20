import "server-only";

import type { ContagemDaFila, FiltroFila, Situacao } from "@/lib/dominio/pedido";
import { criarClienteServidor } from "@/lib/supabase/server";

export type LinhaOperacao = {
  pedido_id: string;
  numero: number | string;
  cliente_user_id: string;
  cliente_nome: string;
  cliente_email: string | null;
  cliente_telefone: string | null;
  estado: string;
  situacao: Situacao;
  valor_total_centavos: number;
  valor_base_centavos: number | null;
  inclui_criacao: boolean;
  criado_em: string;
  pagamento_solicitado_em: string | null;
  pagamento_confirmado_em: string | null;
  respostas_enviadas_em: string | null;
  aprovado_em: string | null;
  livro_publicado_em: string | null;
  cancelado_em: string | null;
  ultimo_evento_em: string;
  blueprint_criado_em: string | null;
  blueprint_atraso_ha: string | null;
  livro_atraso_ha: string | null;
  servico_atraso_ha: string | null;
  servico_atraso_item_id: string | null;
  servico_atraso_item_nome: string | null;
  servico_prazo_horas: number | null;
  servico_deadline: string | null;
  notificacao_id: string | null;
  notificacao_fluxo: string | null;
  notificacao_estado: "pendente" | "enviada" | "falhou" | null;
  notificacao_enviada_em: string | null;
  notificacao_atualizada_em: string | null;
  notificacao_erro: string | null;
  comprovante_caminho: string | null;
  comprovante_nome: string | null;
  comprovante_tamanho_bytes: number | null;
  comprovante_enviado_em: string | null;
};

export type RespostaDoBriefing = {
  pergunta_numero: number;
  texto: string;
};

export type ItemOperacao = {
  id: string;
  nome_chave: string;
  valor_centavos: number;
  prazo_horas: number | null;
  entregue_em: string | null;
  ordem: number;
};

export type ArquivoEntrega = {
  id: string;
  tipo: "blueprint" | "livro";
  formato: "pdf" | "epub" | "docx";
  caminho_storage: string;
  nome_original: string;
  tamanho_bytes: number;
  criado_em: string;
};

export const CONTAGENS_VAZIAS: ContagemDaFila = {
  pendente_pagamento: 0,
  cancelado: 0,
  pagamento_realizado: 0,
  em_preenchimento: 0,
  formulario_enviado: 0,
  revisao: 0,
  criacao_livro_pendente: 0,
  livro_concluido: 0,
  blueprint_atrasado: 0,
  criacao_livro_atrasada: 0,
  servico_atrasado: 0,
};

export async function lerContagensDaFila(): Promise<{
  ok: boolean;
  contagens: ContagemDaFila;
}> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("fila_contagens" as never)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, contagens: CONTAGENS_VAZIAS };
  }

  return { ok: true, contagens: data as ContagemDaFila };
}

export async function lerFila(filtro: FiltroFila): Promise<{
  ok: boolean;
  linhas: LinhaOperacao[];
}> {
  const supabase = await criarClienteServidor();
  let query = supabase
    .from("pedidos_operacao" as never)
    .select("*")
    .order("ultimo_evento_em", { ascending: true });

  if (filtro === "blueprint_atrasado") {
    query = query.not("blueprint_atraso_ha", "is", null);
  } else if (filtro === "criacao_livro_atrasada") {
    query = query.not("livro_atraso_ha", "is", null);
  } else if (filtro === "servico_atrasado") {
    query = query.not("servico_atraso_ha", "is", null);
  } else {
    query = query.eq("situacao", filtro);
  }

  const { data, error } = await query;
  if (error) {
    return { ok: false, linhas: [] };
  }

  return { ok: true, linhas: (data ?? []) as LinhaOperacao[] };
}

export async function lerPapelDoPedido(pedidoId: string): Promise<{
  ok: boolean;
  pedido: LinhaOperacao | null;
  itens: ItemOperacao[];
  respostas: RespostaDoBriefing[];
  arquivos: ArquivoEntrega[];
}> {
  const supabase = await criarClienteServidor();
  const { data: pedidoData, error: pedidoErro } = await supabase
    .from("pedidos_operacao" as never)
    .select("*")
    .eq("pedido_id", pedidoId)
    .maybeSingle();

  if (pedidoErro || !pedidoData) {
    return { ok: false, pedido: null, itens: [], respostas: [], arquivos: [] };
  }

  const [{ data: itensData }, { data: respostasData }, { data: arquivosData }] =
    await Promise.all([
      supabase
        .from("pedido_itens" as never)
        .select("id, nome_chave, valor_centavos, prazo_horas, entregue_em, ordem")
        .eq("pedido_id", pedidoId)
        .order("ordem", { ascending: true }),
      supabase
        .from("respostas" as never)
        .select("pergunta_numero, texto, corpo")
        .eq("pedido_id", pedidoId)
        .order("pergunta_numero", { ascending: true }),
      supabase
        .from("arquivos" as never)
        .select("id, tipo, formato, caminho_storage, nome_original, tamanho_bytes, criado_em")
        .eq("pedido_id", pedidoId)
        .in("tipo", ["blueprint", "livro"])
        .order("criado_em", { ascending: false }),
    ]);

  const respostas: RespostaDoBriefing[] = ((respostasData ?? []) as Array<{
    pergunta_numero: number | null;
    texto: string | null;
    corpo: string | null;
  }>)
    .filter((r) => typeof r.pergunta_numero === "number")
    .map((r) => ({
      pergunta_numero: r.pergunta_numero as number,
      texto: r.texto ?? r.corpo ?? "",
    }));

  return {
    ok: true,
    pedido: pedidoData as LinhaOperacao,
    itens: (itensData ?? []) as ItemOperacao[],
    respostas,
    arquivos: (arquivosData ?? []) as ArquivoEntrega[],
  };
}

export function formatarReais(centavos: number, locale = "pt-BR"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "BRL",
  }).format(centavos / 100);
}

export function formatarHora(iso: string | null, locale = "pt-BR"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(d);
}

export function formatarDataHora(iso: string | null, locale = "pt-BR"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(d);
}

export function formatarBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function notificacaoPendenteHaMaisDe10Min(iso: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return Date.now() - d.getTime() > 10 * 60 * 1000;
}

/**
 * Formata o tempo decorrido em horas para exibição (E05-REQ-24).
 * Ex: "2h", "5h", "12h", "2d 3h"
 */
export function formatarHoras(horas: string | null): string {
  if (!horas) return "";
  const texto = horas.trim();
  let numHoras = NaN;

  // Postgres interval: "1 day 02:30:00", "2 days", "03:15:00"
  const matchInterval = texto.match(
    /^(?:(\d+)\s+days?\s*)?(?:(\d{1,3}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/i,
  );
  if (matchInterval && (matchInterval[1] !== undefined || matchInterval[2] !== undefined)) {
    const dias = matchInterval[1] ? Number(matchInterval[1]) : 0;
    const hh = matchInterval[2] ? Number(matchInterval[2]) : 0;
    const mm = matchInterval[3] ? Number(matchInterval[3]) : 0;
    numHoras = dias * 24 + hh + mm / 60;
  } else {
    numHoras = parseFloat(texto);
  }

  if (Number.isNaN(numHoras)) return "";
  if (numHoras < 24) {
    return `${Math.floor(numHoras)}h`;
  }
  const dias = Math.floor(numHoras / 24);
  const restantesHoras = Math.floor(numHoras % 24);
  return `${dias}d ${restantesHoras}h`;
}
