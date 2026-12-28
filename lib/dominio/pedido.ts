/**
 * O pedido: os tipos do contrato das RPCs (E01-REQ-16..23) e as regras que não
 * dependem de base — o que é um comprovante aceitável, quando se pode avisar e
 * quando se pode cancelar.
 *
 * O JSON aqui é o de `app.pedido_simular`, `app.pedido_criar`,
 * `app.pedido_cancelar`, `app.pedido_avisar_pagamento` e `app.pedido_resumo`
 * (ver `supabase/migrations/20261217000000_composicao_e_pix.sql`). Os tipos
 * são só de leitura: **nada aqui soma preços nem decide o total** — o total é
 * sempre o que a RPC devolveu e o que a base gravou (AD-6, AD-19).
 */

/** O enum `app.estado_pedido`. */
export type EstadoPedido =
  | "pendente"
  | "em_analise"
  | "confirmado"
  | "respondendo"
  | "aguardando_blueprint"
  | "em_revisao"
  | "aprovado"
  | "em_producao"
  | "concluido"
  | "cancelado";

/** As oito etapas derivadas em `app.pedidos_operacao` (AD-3 / AD-25). */
export type Situacao =
  | "pendente_pagamento"
  | "cancelado"
  | "pagamento_realizado"
  | "em_preenchimento"
  | "formulario_enviado"
  | "revisao"
  | "criacao_livro_pendente"
  | "livro_concluido";

/** Os onze filtros da fila (8 etapas + 3 recortes de prazo). */
export type FiltroFila =
  | Situacao
  | "blueprint_atrasado"
  | "criacao_livro_atrasada"
  | "servico_atrasado";

export type GrupoDaFila = {
  id: "antes_dinheiro" | "esperando_editora" | "em_producao" | "fora_do_prazo";
  chaveTitulo: string;
  filtros: readonly FiltroFila[];
};

export const GRUPOS_DA_FILA: readonly GrupoDaFila[] = [
  {
    id: "antes_dinheiro",
    chaveTitulo: "admin.grupo.antes_dinheiro",
    filtros: ["pendente_pagamento", "cancelado"],
  },
  {
    id: "esperando_editora",
    chaveTitulo: "admin.grupo.esperando_editora",
    filtros: ["pagamento_realizado"],
  },
  {
    id: "em_producao",
    chaveTitulo: "admin.grupo.em_producao",
    filtros: [
      "em_preenchimento",
      "formulario_enviado",
      "revisao",
      "criacao_livro_pendente",
      "livro_concluido",
    ],
  },
  {
    id: "fora_do_prazo",
    chaveTitulo: "admin.grupo.fora_do_prazo",
    filtros: ["blueprint_atrasado", "criacao_livro_atrasada", "servico_atrasado"],
  },
] as const;

export const TODOS_FILTROS_FILA: readonly FiltroFila[] = GRUPOS_DA_FILA.flatMap((g) => g.filtros);

export type ContagemDaFila = Record<FiltroFila, number>;

export function filtroValido(valor: string | undefined): FiltroFila {
  if (valor && (TODOS_FILTROS_FILA as readonly string[]).includes(valor)) {
    return valor as FiltroFila;
  }
  return "pagamento_realizado";
}

export function eFiltroDeAtraso(filtro: FiltroFila): boolean {
  return (
    filtro === "blueprint_atrasado" ||
    filtro === "criacao_livro_atrasada" ||
    filtro === "servico_atrasado"
  );
}

import type { NomeTraduzido } from "@/lib/dominio/catalogo";

/** Uma linha escolhida na simulação ou gravada em `app.pedido_itens`. */
export type ItemDoPedido = {
  servico_id: string;
  nome_chave: string;
  nome_i18n?: NomeTraduzido | null;
  valor_centavos: number;
  prazo_horas: number | null;
  ordem: number;
  grupo_chave?: string | null;
  entregue_em?: string | null;
};

/** A ficha congelada de um pedido (`app.pedido_resumo`). */
export type FichaDoPedido = {
  id: string;
  numero: number | string | null;
  estado: EstadoPedido;
  inclui_criacao: boolean;
  valor_base_centavos: number | null;
  valor_total_centavos: number;
  pix_codigo: string | null;
  criado_em: string;
  pagamento_solicitado_em: string | null;
  pagamento_confirmado_em: string | null;
  cancelado_em: string | null;
  respostas_enviadas_em?: string | null;
  livro_publicado_em?: string | null;
  livro_aberto_em?: string | null;
  link_token?: string | null;
  itens: ItemDoPedido[];
};

/** O que a composição sabe antes de criar o pedido (REQ-12, REQ-14, REQ-23). */
export type Simulacao = {
  ok: true;
  codigo: "composicao";
  chave_i18n: string;
  inclui_criacao: boolean;
  servicos: ItemDoPedido[];
  /** Ids que a URL trazia e o catálogo não tem (REQ-14): saem com nota. */
  removidos: string[];
  /** Serviços agrupados por um pacote também escolhido: fora da soma (REQ-23). */
  cobertos: string[];
  base_centavos: number;
  servicos_centavos: number;
  total_centavos: number;
  /** Instante em que a aplicação recebeu a simulação do servidor. */
  calculado_em?: string;
  /** O id do pendente que bloqueia a criação (REQ-19), quando existe. */
  pedido_pendente: string | null;
};

/** O contrato de recusa comum: `{ ok: false, codigo, chave_i18n }`. */
export type Recusa = {
  ok: false;
  codigo: string;
  chave_i18n: string;
  [extra: string]: unknown;
};

/** A resposta de `pedido_criar` (REQ-16, REQ-18, REQ-19). */
export type Criacao =
  | {
      ok: true;
      codigo: "pedido_criado";
      chave_i18n: string;
      /** O total do ecrã não era o gravado (REQ-18). */
      divergente: boolean;
      total_previsto_centavos: number | null;
      pedido: FichaDoPedido;
    }
  | (Recusa & { codigo: "pedido_pendente_existente"; pedido: FichaDoPedido | null })
  | Recusa;

/** A resposta de `pedido_cancelar` e de `pedido_avisar_pagamento`. */
export type RespostaDoPedido = {
  ok: boolean;
  codigo: string;
  chave_i18n: string;
  pedido?: FichaDoPedido | null;
};

/** Qualquer resposta das RPCs do pedido, antes de a tipar. */
export type RespostaJson = { ok?: boolean; codigo?: string; chave_i18n?: string } & Record<
  string,
  unknown
>;

/** Verdadeiro quando a resposta é uma simulação (a que se pode somar zero). */
export function eSimulacao(resposta: unknown): resposta is Simulacao {
  return (
    typeof resposta === "object" &&
    resposta !== null &&
    (resposta as { ok?: unknown }).ok === true &&
    Array.isArray((resposta as { servicos?: unknown }).servicos)
  );
}

/** Um pedido é o `pendente` que a composição não pode duplicar (REQ-19). */
export function estaPendente(ficha: FichaDoPedido | null | undefined): boolean {
  return ficha?.estado === "pendente";
}

/**
 * O Pix só se paga num pedido pendente; depois do aviso é a equipa que
 * confirma (`em_analise`) e um pedido cancelado ou pago não tem botão.
 */
export function podeAvisarPagamento(ficha: FichaDoPedido | null | undefined): boolean {
  return ficha?.estado === "pendente" && ficha.pagamento_confirmado_em === null;
}

/**
 * AD-20: cancela-se enquanto não houver pagamento confirmado, e um pedido já
 * cancelado não tem o botão. A RPC repete a regra (REQ-21, REQ-22); isto só
 * decide se a tela mostra o botão.
 */
export function podeCancelar(ficha: FichaDoPedido | null | undefined): boolean {
  if (!ficha) return false;
  if (ficha.pagamento_confirmado_em !== null) return false;
  return ficha.estado === "pendente" || ficha.estado === "em_analise";
}

// -----------------------------------------------------------------------------
// O comprovante (REQ-51, REQ-52, REQ-53)
// -----------------------------------------------------------------------------
/**
 * Os três formatos que a equipe aceita. O `.docx` e o resto ficam de fora: o
 * comprovativo é o papel do banco, e um extrato em Word não serve de prova.
 */
export const FORMATOS_DO_COMPROVANTE = ["application/pdf", "image/jpeg", "image/png"] as const;

export type FormatoDoComprovante = (typeof FORMATOS_DO_COMPROVANTE)[number];

/** 10 MB — o limite de `SUPABASE_BUCKET` para um comprovativo. */
export const LIMITE_DO_COMPROVANTE_BYTES = 10 * 1024 * 1024;

/** O `app.formato_arquivo` que corresponde a cada MIME aceite. */
export const FORMATO_DO_ARQUIVO: Record<FormatoDoComprovante, "pdf" | "jpg" | "png"> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

/** O código do erro de validação local (REQ-53), antes de qualquer pedido. */
export type RecusaDeFicheiro = "comprovante.tipo" | "comprovante.tamanho";

export type ValidacaoDeFicheiro =
  | { ok: true; formato: FormatoDoComprovante }
  | { ok: false; erro: RecusaDeFicheiro };

/**
 * Valida antes de se pedir a URL assinada (REQ-53): um ficheiro de 12 MB não
 * deve sequer começar a viagem. O MIME vem do browser e não é prova —
 * `registarComprovante` volta a validar no servidor — mas aqui basta para
 * recusar com o motivo por escrito.
 */
export function validarComprovante(ficheiro: { type: string; size: number }): ValidacaoDeFicheiro {
  const tipo = (ficheiro.type || "").toLowerCase().split(";")[0].trim();
  if (!(FORMATOS_DO_COMPROVANTE as readonly string[]).includes(tipo)) {
    return { ok: false, erro: "comprovante.tipo" };
  }
  // Um ficheiro de 0 bytes é um download falhado, não um comprovante.
  if (
    !Number.isInteger(ficheiro.size) ||
    ficheiro.size <= 0 ||
    ficheiro.size > LIMITE_DO_COMPROVANTE_BYTES
  ) {
    return { ok: false, erro: "comprovante.tamanho" };
  }
  return { ok: true, formato: tipo as FormatoDoComprovante };
}

/**
 * A extensão do ficheiro a partir do MIME validado — não do nome que o cliente
 * escolheu. Assim `comprovante.docx` enviado como PDF guarda-se `.pdf`, e um
 * nome com `..` nunca chega ao caminho do Storage.
 */
export function extensaoDoComprovante(formato: FormatoDoComprovante): string {
  return FORMATO_DO_ARQUIVO[formato];
}

/**
 * O caminho do objeto no bucket `comprovantes` (REQ-51): `<uid>/<pedido_id>/…`,
 * que é o prefixo que as políticas de `storage.objects` e de `app.arquivos`
 * leem. O nome leva um UUID novo para que dois envios nunca se sobreponham.
 */
export function caminhoDoComprovante(uid: string, pedidoId: string, extensao: string): string {
  return `${uid}/${pedidoId}/comprovante/${crypto.randomUUID()}.${extensao}`;
}

/**
 * A linha de resumo do que o pedido contém ("Criação do livro + 2 serviços").
 * A tela de uma linha (`/entrar` com pedido pendente) usa isto e o `itens`
 * para escrever "Criação do livro + 2 serviços" sem contar preços.
 */
export function resumoDaComposicao(
  ficha: FichaDoPedido,
): "livro" | "livro_servicos" | "servicos" | "vazio" {
  if (ficha.inclui_criacao && ficha.itens.length === 0) return "livro";
  if (ficha.inclui_criacao) return "livro_servicos";
  if (ficha.itens.length === 0) return "vazio";
  return "servicos";
}
