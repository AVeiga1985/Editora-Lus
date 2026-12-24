/**
 * Tipos e regras de domínio para o suporte em plataforma (E06).
 * Espelha app.tipo_conversa, app.estado_conversa e app.lado_conversa.
 */

export type TipoConversa = "ajuda" | "duvida" | "reclamacao";
export type EstadoConversa = "aberta" | "encerrada";
export type LadoConversa = "cliente" | "admin";

export const TIPOS_CONVERSA: readonly TipoConversa[] = ["ajuda", "duvida", "reclamacao"] as const;

export const LIMITE_ASSUNTO = 120;
export const LIMITE_MENSAGEM = 10_000;

export type ConversaResumo = {
  conversa_id: string;
  assunto: string;
  tipo: TipoConversa;
  estado: EstadoConversa;
  cliente_user_id: string;
  cliente_nome: string;
  pedido_id: string | null;
  pedido_numero: number | null;
  ultima_mensagem_texto: string | null;
  ultima_mensagem_em: string;
  ultima_mensagem_de: LadoConversa;
  nova_para_cliente: boolean;
  nova_para_admin: boolean;
  encerrada_em: string | null;
  criado_em: string;
};

export type MensagemSuporte = {
  id: string;
  conversa_id: string;
  autor_de: LadoConversa;
  autor_id: string;
  autor_nome: string;
  texto: string;
  criado_em: string;
};

export type ConversaDetalhe = {
  conversa_id: string;
  assunto: string;
  tipo: TipoConversa;
  estado: EstadoConversa;
  cliente_user_id: string;
  cliente_nome: string;
  pedido_id: string | null;
  pedido_numero: number | null;
  ultima_mensagem_de: LadoConversa;
  ultima_mensagem_em: string;
  vista_pelo_cliente_em?: string | null;
  vista_pelo_admin_em?: string | null;
  encerrada_em: string | null;
  criado_em: string;
};

export type PedidoReferenciavel = {
  id: string;
  numero: number;
};

export function eTipoConversa(valor: unknown): valor is TipoConversa {
  return valor === "ajuda" || valor === "duvida" || valor === "reclamacao";
}
