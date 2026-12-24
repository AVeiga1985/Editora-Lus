import "server-only";

import {
  normalizarNomeTraduzido,
  normalizarTraducoes,
  type NomeTraduzido,
  type SecaoServico,
  type TraducoesDeServico,
} from "@/lib/dominio/catalogo";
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

export type LinhaRelatorioMensal = {
  mes: string;
  okr1_dentro: number;
  okr1_total: number;
  okr2_dentro: number;
  okr2_total: number;
  okr3_dentro: number;
  okr3_total: number;
  okr5_sem_reclamacao: number;
  okr5_total: number;
  okr5_manual_sim: number;
  okr5_manual_nao: number;
  okr5_plataforma: number;
  avisos_blueprint: number;
  avisos_livro: number;
  avisos_servico: number;
  avisos_total: number;
};

export type LinhaAtrasoRelatorio = {
  pedido_id: string;
  numero: number | string;
  situacao: string;
  blueprint_atraso_ha: string | null;
  livro_atraso_ha: string | null;
  servico_atraso_ha: string | null;
  houve_reclamacao: boolean | null;
  anotado_em: string | null;
  anotado_por: string | null;
  anotado_por_nome: string | null;
};

export function mesAtualSP(): string {
  const agora = new Date();
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(agora);
  const fallback = agora.toISOString().slice(0, 7).split("-");
  const ano = partes.find((p) => p.type === "year")?.value ?? fallback[0];
  const mes = partes.find((p) => p.type === "month")?.value ?? fallback[1];
  return `${ano}-${mes}`;
}

export async function registarAvisosDeAtrasoDoPapel(pedido: {
  pedido_id: string;
  blueprint_atraso_ha: string | null;
  livro_atraso_ha: string | null;
  servico_atraso_ha: string | null;
}): Promise<void> {
  const tipos: Array<"blueprint" | "livro" | "servico"> = [];
  if (pedido.blueprint_atraso_ha) tipos.push("blueprint");
  if (pedido.livro_atraso_ha) tipos.push("livro");
  if (pedido.servico_atraso_ha) tipos.push("servico");
  if (tipos.length === 0) return;

  try {
    const supabase = await criarClienteServidor();
    const resultados = await Promise.all(
      tipos.map((tipo) =>
        supabase.rpc(
          "aviso_atraso_registar",
          { p_pedido_id: pedido.pedido_id, p_tipo: tipo } as never,
        ),
      ),
    );
    for (const r of resultados) {
      if (r.error) {
        console.error("[aviso_atraso_registar]", r.error);
      }
    }
  } catch {
    // Operação idempotente e não bloqueante no carregamento do papel (E05-REQ-57).
  }
}

export async function lerRelatorioMensal(mesParam?: string): Promise<{
  ok: boolean;
  mes: string;
  mesesDisponiveis: string[];
  relatorio: LinhaRelatorioMensal;
  atrasos: LinhaAtrasoRelatorio[];
}> {
  const mesValido =
    mesParam && /^\d{4}-(0[1-9]|1[0-2])$/.test(mesParam) ? mesParam : mesAtualSP();
  const mesDate = `${mesValido}-01`;

  const relatorioVazio: LinhaRelatorioMensal = {
    mes: mesDate,
    okr1_dentro: 0,
    okr1_total: 0,
    okr2_dentro: 0,
    okr2_total: 0,
    okr3_dentro: 0,
    okr3_total: 0,
    okr5_sem_reclamacao: 0,
    okr5_total: 0,
    okr5_manual_sim: 0,
    okr5_manual_nao: 0,
    okr5_plataforma: 0,
    avisos_blueprint: 0,
    avisos_livro: 0,
    avisos_servico: 0,
    avisos_total: 0,
  };

  const supabase = await criarClienteServidor();
  const [
    { data: linhasData, error: linhasErro },
    { data: atrasosData, error: atrasosErro },
    { data: reclData, error: reclErro },
  ] = await Promise.all([
      supabase
        .from("relatorio_mensal" as never)
        .select("*")
        .order("mes", { ascending: false }),
      supabase
        .from("pedidos_operacao" as never)
        .select(
          "pedido_id, numero, situacao, blueprint_atraso_ha, livro_atraso_ha, servico_atraso_ha, ultimo_evento_em",
        )
        .or(
          "blueprint_atraso_ha.not.is.null,livro_atraso_ha.not.is.null,servico_atraso_ha.not.is.null",
        )
        .order("ultimo_evento_em", { ascending: true }),
      supabase
        .from("reclamacoes_pedido" as never)
        .select("pedido_id, mes, houve_reclamacao, anotado_em, anotado_por")
        .eq("mes", mesDate),
    ]);

  if (linhasErro || atrasosErro || reclErro) {
    return {
      ok: false,
      mes: mesValido,
      mesesDisponiveis: [mesValido],
      relatorio: relatorioVazio,
      atrasos: [],
    };
  }

  const linhas = (linhasData ?? []) as LinhaRelatorioMensal[];
  const mesesSet = new Set<string>([mesValido]);
  for (const l of linhas) {
    if (l.mes) mesesSet.add(l.mes.slice(0, 7));
  }
  const mesesDisponiveis = Array.from(mesesSet).sort((a, b) => b.localeCompare(a));

  const relatorio =
    linhas.find((l) => l.mes && l.mes.slice(0, 7) === mesValido) ?? relatorioVazio;

  const reclMap = new Map<
    string,
    { houve_reclamacao: boolean; anotado_em: string; anotado_por: string }
  >();
  for (const r of (reclData ?? []) as Array<{
    pedido_id: string;
    houve_reclamacao: boolean;
    anotado_em: string;
    anotado_por: string;
  }>) {
    reclMap.set(r.pedido_id, r);
  }

  const autorIds = Array.from(
    new Set(
      ((reclData ?? []) as Array<{ anotado_por: string | null }>)
        .map((r) => r.anotado_por)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const autoresMap = new Map<string, string>();
  if (autorIds.length > 0) {
    const { data: perfisData } = await supabase
      .from("perfis" as never)
      .select("id, nome")
      .in("id", autorIds);
    for (const p of (perfisData ?? []) as Array<{ id: string; nome: string | null }>) {
      if (p.nome) autoresMap.set(p.id, p.nome);
    }
  }

  const atrasos: LinhaAtrasoRelatorio[] = ((atrasosData ?? []) as Array<{
    pedido_id: string;
    numero: number | string;
    situacao: string;
    blueprint_atraso_ha: string | null;
    livro_atraso_ha: string | null;
    servico_atraso_ha: string | null;
    ultimo_evento_em?: string | null;
  }>)
    .filter((a) => {
      if (!a.ultimo_evento_em) return mesValido === mesAtualSP();
      const mesEvento = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
        year: "numeric",
        month: "2-digit",
      }).format(new Date(a.ultimo_evento_em));
      return mesEvento === mesValido;
    })
    .map((a) => {
      const recl = reclMap.get(a.pedido_id);
      return {
        pedido_id: a.pedido_id,
        numero: a.numero,
        situacao: a.situacao,
        blueprint_atraso_ha: a.blueprint_atraso_ha,
        livro_atraso_ha: a.livro_atraso_ha,
        servico_atraso_ha: a.servico_atraso_ha,
        houve_reclamacao: recl ? recl.houve_reclamacao : null,
        anotado_em: recl ? recl.anotado_em : null,
        anotado_por: recl ? recl.anotado_por : null,
        anotado_por_nome: recl?.anotado_por
          ? (autoresMap.get(recl.anotado_por) ?? null)
          : null,
      };
    });

  return {
    ok: true,
    mes: mesValido,
    mesesDisponiveis,
    relatorio,
    atrasos,
  };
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

export type ItemDaConsultaOperacao = {
  servico_id: string;
  nome_chave: string;
  nome_i18n: NomeTraduzido;
  ordem: number;
};

export type LinhaDaConsulta = {
  consulta_id: string;
  cliente_user_id: string;
  cliente_nome: string;
  cliente_email: string | null;
  cliente_telefone: string | null;
  estado: "aberta" | "atendida";
  criado_em: string;
  atendida_em: string | null;
  itens: ItemDaConsultaOperacao[];
  notificacao_id: string | null;
  notificacao_evento: string | null;
  notificacao_estado: "pendente" | "enviada" | "falhou" | null;
  notificacao_enviada_em: string | null;
  notificacao_atualizada_em: string | null;
  notificacao_erro: string | null;
};

export async function lerConsultasAbertas(): Promise<{
  ok: boolean;
  linhas: LinhaDaConsulta[];
}> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("consultas_operacao" as never)
    .select("*")
    .eq("estado", "aberta")
    .order("criado_em", { ascending: true });

  if (error) {
    return { ok: false, linhas: [] };
  }

  const linhas = ((data ?? []) as Array<Record<string, unknown>>).map<LinhaDaConsulta>((l) => ({
    consulta_id: String(l.consulta_id ?? ""),
    cliente_user_id: String(l.cliente_user_id ?? ""),
    cliente_nome: String(l.cliente_nome ?? ""),
    cliente_email: typeof l.cliente_email === "string" ? l.cliente_email : null,
    cliente_telefone: typeof l.cliente_telefone === "string" ? l.cliente_telefone : null,
    estado: l.estado === "atendida" ? "atendida" : "aberta",
    criado_em: String(l.criado_em ?? ""),
    atendida_em: typeof l.atendida_em === "string" ? l.atendida_em : null,
    itens: Array.isArray(l.itens)
      ? l.itens
          .filter((i): i is Record<string, unknown> => Boolean(i) && typeof i === "object")
          .map((i) => ({
            servico_id: String(i.servico_id ?? ""),
            nome_chave: String(i.nome_chave ?? ""),
            nome_i18n: normalizarNomeTraduzido(i.nome_i18n),
            ordem: Number(i.ordem ?? 0),
          }))
      : [],
    notificacao_id: typeof l.notificacao_id === "string" ? l.notificacao_id : null,
    notificacao_evento: typeof l.notificacao_evento === "string" ? l.notificacao_evento : null,
    notificacao_estado:
      l.notificacao_estado === "pendente" ||
      l.notificacao_estado === "enviada" ||
      l.notificacao_estado === "falhou"
        ? l.notificacao_estado
        : null,
    notificacao_enviada_em:
      typeof l.notificacao_enviada_em === "string" ? l.notificacao_enviada_em : null,
    notificacao_atualizada_em:
      typeof l.notificacao_atualizada_em === "string" ? l.notificacao_atualizada_em : null,
    notificacao_erro: typeof l.notificacao_erro === "string" ? l.notificacao_erro : null,
  }));

  return { ok: true, linhas };
}

export async function lerContagemDeConsultasAbertas(): Promise<number> {
  const supabase = await criarClienteServidor();
  const { count, error } = await supabase
    .from("consultas_operacao" as never)
    .select("consulta_id", { count: "exact", head: true })
    .eq("estado", "aberta");

  if (error || typeof count !== "number") return 0;
  return count;
}

export type LinhaDoCatalogoPainel = {
  id: string;
  secao: SecaoServico;
  nome_chave: string;
  grupo_chave: string | null;
  descricao_chave: string | null;
  valor_centavos: number | null;
  prazo_horas: number | null;
  ordem: number;
  publicado: boolean;
  traducoes: TraducoesDeServico;
  criado_em: string | null;
  atualizado_em: string | null;
  atualizado_por: string | null;
};

export async function lerCatalogoDoPainel(): Promise<{
  ok: boolean;
  linhas: LinhaDoCatalogoPainel[];
}> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("servicos_painel" as never)
    .select(
      "id, secao, nome_chave, grupo_chave, descricao_chave, valor_centavos, prazo_horas, ordem, publicado, traducoes, criado_em, atualizado_em, atualizado_por",
    )
    .order("secao", { ascending: true })
    .order("ordem", { ascending: true });

  if (error) {
    return { ok: false, linhas: [] };
  }

  const linhas = ((data ?? []) as Array<Record<string, unknown>>).map<LinhaDoCatalogoPainel>(
    (l) => ({
      id: String(l.id ?? ""),
      secao: l.secao === "consulta" ? "consulta" : "catalogo",
      nome_chave: String(l.nome_chave ?? ""),
      grupo_chave: typeof l.grupo_chave === "string" ? l.grupo_chave : null,
      descricao_chave: typeof l.descricao_chave === "string" ? l.descricao_chave : null,
      valor_centavos:
        typeof l.valor_centavos === "number" ? l.valor_centavos : null,
      prazo_horas: typeof l.prazo_horas === "number" ? l.prazo_horas : null,
      ordem: Number(l.ordem ?? 0),
      publicado: l.publicado === true,
      traducoes: normalizarTraducoes(l.traducoes),
      criado_em: typeof l.criado_em === "string" ? l.criado_em : null,
      atualizado_em: typeof l.atualizado_em === "string" ? l.atualizado_em : null,
      atualizado_por: typeof l.atualizado_por === "string" ? l.atualizado_por : null,
    }),
  );

  return { ok: true, linhas };
}

export type LinhaAdministrador = {
  user_id: string;
  nome: string;
  email: string;
  ativo: boolean;
  senha_trocada_em: string | null;
  ultimo_acesso_em: string | null;
  criado_em: string | null;
  criado_por: string | null;
};

export async function lerAdministradores(): Promise<{
  ok: boolean;
  administradores: LinhaAdministrador[];
}> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("admin_listar" as never);

  if (error || !data || typeof data !== "object") {
    return { ok: false, administradores: [] };
  }

  const resposta = data as { ok?: boolean; administradores?: unknown };
  if (resposta.ok !== true || !Array.isArray(resposta.administradores)) {
    return { ok: false, administradores: [] };
  }

  const administradores = resposta.administradores
    .filter((a): a is Record<string, unknown> => Boolean(a) && typeof a === "object")
    .map<LinhaAdministrador>((a) => ({
      user_id: String(a.user_id ?? ""),
      nome: String(a.nome ?? ""),
      email: String(a.email ?? ""),
      ativo: a.ativo === true,
      senha_trocada_em: typeof a.senha_trocada_em === "string" ? a.senha_trocada_em : null,
      ultimo_acesso_em: typeof a.ultimo_acesso_em === "string" ? a.ultimo_acesso_em : null,
      criado_em: typeof a.criado_em === "string" ? a.criado_em : null,
      criado_por: typeof a.criado_por === "string" ? a.criado_por : null,
    }));

  return { ok: true, administradores };
}

export async function lerSuporteContagens(): Promise<number | undefined> {
  try {
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase
      .from("suporte_contagens" as never)
      .select("novas_para_admin")
      .maybeSingle();

    if (error || !data) return undefined;
    const valor = (data as { novas_para_admin?: unknown }).novas_para_admin;
    return typeof valor === "number" ? valor : undefined;
  } catch {
    // Falha na vista de contagens de suporte não pode bloquear o painel do admin.
    return undefined;
  }
}

export async function lerConversasAdmin(): Promise<{
  ok: boolean;
  conversas: import("@/lib/dominio/suporte").ConversaResumo[];
}> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("conversas_lista" as never)
    .select("*")
    .order("ultima_mensagem_em", { ascending: false });

  if (error) {
    return { ok: false, conversas: [] };
  }

  return {
    ok: true,
    conversas: (data ?? []) as import("@/lib/dominio/suporte").ConversaResumo[],
  };
}

export async function lerConversaAdminPorId(conversaId: string): Promise<{
  ok: boolean;
  conversa: import("@/lib/dominio/suporte").ConversaDetalhe | null;
  mensagens: import("@/lib/dominio/suporte").MensagemSuporte[];
}> {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(conversaId)) {
    return { ok: false, conversa: null, mensagens: [] };
  }

  const supabase = await criarClienteServidor();
  const [{ data: conversaData, error: conversaErro }, { data: mensagensData, error: msgErro }] =
    await Promise.all([
      supabase
        .from("conversas_lista" as never)
        .select("*")
        .eq("conversa_id", conversaId)
        .maybeSingle(),
      supabase
        .from("conversas_mensagens_lista" as never)
        .select("*")
        .eq("conversa_id", conversaId)
        .order("criado_em", { ascending: true }),
    ]);

  if (conversaErro || msgErro || !conversaData) {
    return { ok: false, conversa: null, mensagens: [] };
  }

  return {
    ok: true,
    conversa: conversaData as import("@/lib/dominio/suporte").ConversaDetalhe,
    mensagens: (mensagensData ?? []) as import("@/lib/dominio/suporte").MensagemSuporte[],
  };
}
