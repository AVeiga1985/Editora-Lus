-- =============================================================================
-- E05/S1 — Valores adicionais para enums existentes (transação própria)
-- =============================================================================
-- O Postgres não permite usar um valor recém-adicionado por `ALTER TYPE ... ADD
-- VALUE` na mesma transação em que é criado. Por isso esta migração contém
-- **apenas** `ADD VALUE IF NOT EXISTS`, sendo comitada em transação própria
-- antes de `20261222000100_operacao.sql`.
-- =============================================================================

alter type app.estado_pedido add value if not exists 'confirmado';
alter type app.estado_pedido add value if not exists 'respondendo';
alter type app.estado_pedido add value if not exists 'aguardando_blueprint';
alter type app.estado_pedido add value if not exists 'em_revisao';
alter type app.estado_pedido add value if not exists 'aprovado';

alter type app.tipo_arquivo add value if not exists 'blueprint';
alter type app.tipo_arquivo add value if not exists 'livro';
