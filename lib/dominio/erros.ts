/**
 * Mapa central de códigos de erro de RPC/ação para chaves i18n.
 * Nenhuma mensagem crua da base ou do n8n chega à tela (INV-6, AD-24).
 */
export const MAPA_DE_ERROS: Record<string, string> = {
  nao_admin: "erros.nao_admin",
  estado_invalido: "erros.estado_invalido",
  notificacao_nao_falhou: "erros.notificacao_nao_falhou",
  senha_curta: "erros.senha_curta",
  senha_diferente: "erros.senha_diferente",
  senha_atual_invalida: "erros.senha_atual_invalida",
  comprovante_ausente: "erros.comprovante_ausente",
  comprovante_falhou: "erros.comprovante_falhou",
  extensao: "erros.extensao",
  ficheiro_grande: "erros.ficheiro_grande",
  objeto_ausente: "erros.objeto_ausente",
  tamanho_divergente: "erros.tamanho_divergente",
  apos_aprovacao: "erros.apos_aprovacao",
  item_entregue: "erros.item_entregue",
  entrega_ausente: "erros.entrega_ausente",
  entrega_falhou: "erros.entrega_falhou",
  escolha_obrigatoria: "erros.escolha_obrigatoria",
  dia_futuro: "erros.dia_futuro",
  pedido_fora_do_mes: "erros.pedido_fora_do_mes",
  pedido_inexistente: "erros.pedido_inexistente",
  secao_preco: "erros.secao_preco",
  nome_repetido: "erros.nome_repetido",
  em_uso: "erros.em_uso",
  auto_desativacao: "erros.auto_desativacao",
  ultimo_admin: "erros.ultimo_admin",
  consulta_fechada: "erros.consulta_fechada",
  consulta_nao_encontrada: "erros.consulta_nao_encontrada",
  servico_existente: "erros.servico_existente",
  servico_ausente: "erros.servico_ausente",
  campos_obrigatorios: "erros.campos_obrigatorios",
  secao_invalida: "erros.secao_invalida",
  valor_invalido: "erros.valor_invalido",
  prazo_invalido: "erros.prazo_invalido",
  traducoes_invalidas: "erros.traducoes_invalidas",
  traducao_falhou: "erros.traducao_falhou",
  admin_existente: "erros.admin_existente",
  admin_ausente: "erros.admin_ausente",
  utilizador_ausente: "erros.utilizador_ausente",
  email_obrigatorio: "erros.email_obrigatorio",
  email_invalido: "erros.email_invalido",
  email_em_uso: "erros.email_em_uso",
  nome_obrigatorio: "erros.nome_obrigatorio",
  assunto_obrigatorio: "erros.assunto_obrigatorio",
  texto_obrigatorio: "erros.texto_obrigatorio",
  pedido_alheio: "erros.pedido_alheio",
  acesso_negado: "erros.acesso_negado",
  erro_desconhecido: "erros.erro_desconhecido",
};

export function chaveDeErro(codigo: string | null | undefined): string {
  if (!codigo) return "erros.erro_desconhecido";
  return MAPA_DE_ERROS[codigo] ?? "erros.erro_desconhecido";
}
