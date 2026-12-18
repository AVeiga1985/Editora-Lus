-- Code review de 2026-12-17 da história 1.1: o que o `create table` não podia
-- ganhar sem apagar dados. O resto das correções foi para `fundacao` (políticas,
-- triggers, funções e comentários, que `create or replace` já leva); o que fica
-- aqui é o que exige um `alter table` sobre a base que já está no projeto
-- gerido — e o mesmo `alter` corre numa base nova, depois das migrações todas.
--
-- Cada bloco é `if not exists`, para a migração poder ser reaplicada.

-- -----------------------------------------------------------------------------
-- 1. F32: apagar um administrador não pode ser bloqueado por quem ele respondeu
-- -----------------------------------------------------------------------------
-- O `drop` antes do `add` é o que torna o bloco reaplicável: sem ele, a
-- segunda passagem encontra a chave já lá e recusa.
alter table app.respostas
  drop constraint if exists respostas_autor_id_fkey;
alter table app.respostas
  add constraint respostas_autor_id_fkey
  foreign key (autor_id) references app.admins (user_id) on delete set null;

alter table app.pedido_eventos
  drop constraint if exists pedido_eventos_autor_id_fkey;
alter table app.pedido_eventos
  add constraint pedido_eventos_autor_id_fkey
  foreign key (autor_id) references app.admins (user_id) on delete set null;

-- -----------------------------------------------------------------------------
-- 2. F33: um evento pertence a um pedido **ou** a uma consulta
-- -----------------------------------------------------------------------------
-- O evento de uma consulta não tinha destino (o `pedido_id` era obrigatório) e
-- um evento com os dois ficava ambíguo.
alter table app.pedido_eventos
  drop constraint if exists pedido_eventos_um_destino;
alter table app.pedido_eventos
  add constraint pedido_eventos_um_destino
  check (num_nonnulls(pedido_id, consulta_id) = 1);

-- -----------------------------------------------------------------------------
-- 3. F7: a consulta volta a poder ser criada
-- -----------------------------------------------------------------------------
-- O check `servicos_preco_por_secao` nasceu antes das RPCs aceitarem consultas
-- sem preço: uma consulta tinha de vir com um valor entre 1 e 10 000, e o
-- `servico_criar` recusava a consulta sem preço. Os dois lados da regra não se
-- encontravam — nenhuma consulta nova entrava, e o catálogo semeado só existia
-- porque a semente usa `insert` direto (que o check deixava passar com 0).
-- A regra passa a ser a do domínio: **preço só na vitrine**, nunca na consulta.
-- O valor de uma consulta sai **antes** de o check novo entrar: se a base
-- tiver consultas com preço (o catálogo semeado), a restrição recusaria a
-- migração. Na coluna, o valor numa consulta nunca quis dizer nada.
alter table app.servicos
  drop constraint if exists servicos_preco_por_secao;
update app.servicos
   set valor_centavos = null
 where secao = 'consulta'
   and valor_centavos is not null;
alter table app.servicos
  add constraint servicos_preco_por_secao
  check (
    (secao = 'catalogo' and valor_centavos is not null and valor_centavos > 0)
    or (secao = 'consulta' and valor_centavos is null)
  );

-- -----------------------------------------------------------------------------
-- 4. F5: `expurgado_em` passa a ter leitor
-- -----------------------------------------------------------------------------
-- A coluna existia sem ninguém a ler — a marca que o expurgo grava e que o
-- trigger `on_auth_user_deleted` passa a consultar antes de deixar rasto.
-- F34: as políticas de admin (nomeadamente a de `app.contas_expurgadas`) só
-- passavam a valer com o `select` do papel. Sem este `grant`, a política existia
-- e o admin lia zero linhas.
grant select on app.notificacoes, app.admins, app.contas_expurgadas to authenticated;

comment on column app.profiles.expurgado_em is
  'Marca do expurgo de 90 dias (AD-16). O trigger on_auth_user_deleted só regista o e-mail em app.contas_expurgadas quando esta coluna não é nula.';
