-- =============================================================================
-- E05/S1 — Operação do painel, vistas derivadas, outbox e RPCs de admin
-- =============================================================================
-- Migração aditiva e idempotente. Depende de 20261222000000_operacao_estados.sql
-- ter sido aplicada e comitada em transação própria antes desta.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Enum novo: tipo_aviso_atraso
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
      from pg_type t
      join pg_namespace n on n.oid = t.typnamespace
     where n.nspname = 'app' and t.typname = 'tipo_aviso_atraso'
  ) then
    create type app.tipo_aviso_atraso as enum ('blueprint', 'livro', 'servico');
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Colunas aditivas nas tabelas existentes de E01
-- -----------------------------------------------------------------------------
alter table app.admins
  add column if not exists criado_por uuid references auth.users (id) on delete set null;

alter table app.pedidos
  add column if not exists respostas_enviadas_em timestamptz,
  add column if not exists aprovado_em timestamptz,
  add column if not exists livro_publicado_em timestamptz;

alter table app.arquivos
  add column if not exists criado_por uuid references auth.users (id) on delete set null;

alter table app.respostas
  add column if not exists pergunta_numero smallint,
  add column if not exists texto text;

alter table app.respostas
  alter column corpo set default '',
  alter column corpo drop not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'respostas_pergunta_numero_valido'
  ) then
    alter table app.respostas
      add constraint respostas_pergunta_numero_valido
      check (pergunta_numero is null or pergunta_numero between 1 and 22);
  end if;
end;
$$;

create unique index if not exists respostas_pedido_pergunta_unico
  on app.respostas (pedido_id, pergunta_numero)
  where pedido_id is not null and pergunta_numero is not null;

alter table app.notificacoes
  add column if not exists atualizada_em timestamptz not null default now();

create unique index if not exists notificacoes_pedido_evento_unico
  on app.notificacoes (pedido_id, evento)
  where pedido_id is not null;

create unique index if not exists notificacoes_consulta_evento_unico
  on app.notificacoes (consulta_id, evento)
  where consulta_id is not null;

create index if not exists notificacoes_falhou_idx
  on app.notificacoes (criado_em desc)
  where estado = 'falhou';

-- -----------------------------------------------------------------------------
-- 3. Tabelas novas: revisoes_blueprint e avisos_atraso_vistos_admin
-- -----------------------------------------------------------------------------
-- Separada de `app.revisoes` (que em E01 é avaliação 1–5 estrelas).
create table if not exists app.revisoes_blueprint (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references app.pedidos (id) on delete cascade,
  comentario text not null default '',
  criado_por uuid references auth.users (id) on delete set null,
  criado_em timestamptz not null default now(),
  atendida_em timestamptz
);

create index if not exists revisoes_blueprint_abertas_idx
  on app.revisoes_blueprint (pedido_id)
  where atendida_em is null;

alter table app.revisoes_blueprint enable row level security;

drop policy if exists "revisoes_blueprint: dono lê" on app.revisoes_blueprint;
create policy "revisoes_blueprint: dono lê" on app.revisoes_blueprint
  for select to authenticated
  using (
    exists (
      select 1 from app.pedidos p
       where p.id = revisoes_blueprint.pedido_id
         and p.cliente_id = (select auth.uid())
    )
  );

drop policy if exists "revisoes_blueprint: admin lê" on app.revisoes_blueprint;
create policy "revisoes_blueprint: admin lê" on app.revisoes_blueprint
  for select to authenticated
  using (app.e_admin());

-- Separada de `app.avisos_atraso_vistos` (que em E01 é dispensa do cliente).
create table if not exists app.avisos_atraso_vistos_admin (
  pedido_id uuid not null references app.pedidos (id) on delete cascade,
  tipo app.tipo_aviso_atraso not null,
  visto_em timestamptz not null default now(),
  visto_por uuid references auth.users (id) on delete set null,
  primary key (pedido_id, tipo)
);

alter table app.avisos_atraso_vistos_admin enable row level security;

drop policy if exists "avisos_atraso_vistos_admin: admin lê" on app.avisos_atraso_vistos_admin;
create policy "avisos_atraso_vistos_admin: admin lê" on app.avisos_atraso_vistos_admin
  for select to authenticated
  using (app.e_admin());

-- -----------------------------------------------------------------------------
-- 4. Índices de operação
-- -----------------------------------------------------------------------------
create index if not exists arquivos_pedido_tipo_criado_idx
  on app.arquivos (pedido_id, tipo, criado_em desc);

create index if not exists pedidos_estado_idx
  on app.pedidos (estado);

create index if not exists pedido_itens_pedido_id_idx
  on app.pedido_itens (pedido_id);

-- -----------------------------------------------------------------------------
-- 5. Vistas de operação (security_invoker = true)
-- -----------------------------------------------------------------------------
-- AD-3 / AD-4 / AD-25: situação e atrasos derivados sempre de datas gravadas.
create or replace view app.pedidos_operacao
with (security_invoker = true) as
select
  p.id as pedido_id,
  p.numero,
  p.cliente_id as cliente_user_id,
  trim(concat(pr.nome, ' ', pr.sobrenome)) as cliente_nome,
  pr.email as cliente_email,
  pr.telefone as cliente_telefone,
  p.estado,
  case
    when p.estado = 'pendente' then 'pendente_pagamento'
    when p.estado = 'cancelado' then 'cancelado'
    when p.estado = 'em_analise' then 'pagamento_realizado'
    when p.estado in ('confirmado', 'respondendo') then 'em_preenchimento'
    when p.estado = 'aguardando_blueprint' then 'formulario_enviado'
    when p.estado = 'em_revisao' and exists (
      select 1 from app.revisoes_blueprint rb
       where rb.pedido_id = p.id and rb.atendida_em is null
    ) then 'revisao'
    when p.estado = 'em_revisao' then 'formulario_enviado'
    when p.estado in ('aprovado', 'em_producao') then 'criacao_livro_pendente'
    when p.estado = 'concluido' then 'livro_concluido'
    else 'pendente_pagamento'
  end as situacao,
  p.valor_total_centavos,
  p.valor_base_centavos,
  p.inclui_criacao,
  p.criado_em,
  p.pagamento_solicitado_em,
  p.pagamento_confirmado_em,
  p.respostas_enviadas_em,
  p.aprovado_em,
  p.livro_publicado_em,
  p.cancelado_em,
  greatest(
    p.criado_em,
    coalesce(p.pagamento_solicitado_em, p.criado_em),
    coalesce(p.pagamento_confirmado_em, p.criado_em),
    coalesce(p.respostas_enviadas_em, p.criado_em),
    coalesce(p.aprovado_em, p.criado_em),
    coalesce(p.livro_publicado_em, p.criado_em),
    coalesce(p.cancelado_em, p.criado_em),
    coalesce(itens_agg.ultimo_entregue_em, p.criado_em)
  ) as ultimo_evento_em,
  bp.blueprint_criado_em,
  case
    when p.respostas_enviadas_em is not null
      and bp.blueprint_criado_em is null
      and p.estado not in ('cancelado', 'concluido')
      and now() > p.respostas_enviadas_em + interval '24 hours'
    then now() - (p.respostas_enviadas_em + interval '24 hours')
    else null
  end as blueprint_atraso_ha,
  case
    when p.aprovado_em is not null
      and p.livro_publicado_em is null
      and p.estado not in ('cancelado', 'concluido')
      and now() > p.aprovado_em + interval '48 hours'
    then now() - (p.aprovado_em + interval '48 hours')
    else null
  end as livro_atraso_ha,
  srv_atraso.servico_atraso_ha,
  srv_atraso.servico_atraso_item_id,
  srv_atraso.servico_atraso_item_nome,
  srv_atraso.servico_prazo_horas,
  srv_atraso.servico_deadline,
  notif.id as notificacao_id,
  notif.evento as notificacao_fluxo,
  notif.estado as notificacao_estado,
  notif.enviada_em as notificacao_enviada_em,
  notif.atualizada_em as notificacao_atualizada_em,
  notif.erro as notificacao_erro,
  comp.caminho_storage as comprovante_caminho,
  comp.nome_original as comprovante_nome,
  comp.tamanho_bytes as comprovante_tamanho_bytes,
  comp.criado_em as comprovante_enviado_em
from app.pedidos p
join app.profiles pr on pr.user_id = p.cliente_id
left join lateral (
  select max(pi.entregue_em) as ultimo_entregue_em
    from app.pedido_itens pi
   where pi.pedido_id = p.id
) itens_agg on true
left join lateral (
  select max(a.criado_em) as blueprint_criado_em
    from app.arquivos a
   where a.pedido_id = p.id and a.tipo = 'blueprint'
) bp on true
left join lateral (
  select
    now() - (p.pagamento_confirmado_em + make_interval(hours => pi.prazo_horas)) as servico_atraso_ha,
    pi.id as servico_atraso_item_id,
    pi.nome_chave as servico_atraso_item_nome,
    pi.prazo_horas as servico_prazo_horas,
    p.pagamento_confirmado_em + make_interval(hours => pi.prazo_horas) as servico_deadline
    from app.pedido_itens pi
   where pi.pedido_id = p.id
     and pi.entregue_em is null
     and pi.prazo_horas is not null
     and p.pagamento_confirmado_em is not null
     and p.estado not in ('cancelado', 'concluido')
     and now() > p.pagamento_confirmado_em + make_interval(hours => pi.prazo_horas)
   order by (p.pagamento_confirmado_em + make_interval(hours => pi.prazo_horas)) asc
   limit 1
) srv_atraso on true
left join lateral (
  select n.id, n.evento, n.estado, n.enviada_em, n.atualizada_em, n.erro
    from app.notificacoes n
   where n.pedido_id = p.id
   order by n.criado_em desc
   limit 1
) notif on true
left join lateral (
  select a.caminho_storage, a.nome_original, a.tamanho_bytes, a.criado_em
    from app.arquivos a
   where a.pedido_id = p.id and a.tipo = 'comprovante'
   order by a.criado_em desc
   limit 1
) comp on true;

create or replace view app.fila_contagens
with (security_invoker = true) as
select
  count(*) filter (where situacao = 'pendente_pagamento')::integer as pendente_pagamento,
  count(*) filter (where situacao = 'cancelado')::integer as cancelado,
  count(*) filter (where situacao = 'pagamento_realizado')::integer as pagamento_realizado,
  count(*) filter (where situacao = 'em_preenchimento')::integer as em_preenchimento,
  count(*) filter (where situacao = 'formulario_enviado')::integer as formulario_enviado,
  count(*) filter (where situacao = 'revisao')::integer as revisao,
  count(*) filter (where situacao = 'criacao_livro_pendente')::integer as criacao_livro_pendente,
  count(*) filter (where situacao = 'livro_concluido')::integer as livro_concluido,
  count(*) filter (where blueprint_atraso_ha is not null)::integer as blueprint_atrasado,
  count(*) filter (where livro_atraso_ha is not null)::integer as criacao_livro_atrasada,
  count(*) filter (where servico_atraso_ha is not null)::integer as servico_atrasado
from app.pedidos_operacao;

create or replace view public.pedidos_operacao
with (security_invoker = true) as
select * from app.pedidos_operacao;

create or replace view public.fila_contagens
with (security_invoker = true) as
select * from app.fila_contagens;

revoke all on app.pedidos_operacao, app.fila_contagens, public.pedidos_operacao, public.fila_contagens from anon;
grant select on app.pedidos_operacao, app.fila_contagens, public.pedidos_operacao, public.fila_contagens to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 6. RPCs de operação (SECURITY DEFINER em app.*, invoker wrappers em public.*)
-- -----------------------------------------------------------------------------

-- 6.1 Confirmar pagamento + gravar outbox na mesma transação (AD-26)
create or replace function app.pedido_confirmar_pagamento(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_notificacao_id uuid;
begin
  if not app.e_admin() then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'nao_admin',
      'chave_i18n', 'erros.nao_admin'
    );
  end if;

  select * into v_pedido
    from app.pedidos
   where id = p_pedido_id
     for update;

  if not found or v_pedido.estado <> 'em_analise' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'erros.estado_invalido'
    );
  end if;

  update app.pedidos
     set estado = 'confirmado',
         pagamento_confirmado_em = now(),
         atualizado_em = now()
   where id = p_pedido_id;

  insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
  values (p_pedido_id, 'pedido.evento.pagamento_confirmado', (select auth.uid()));

  insert into app.notificacoes (pedido_id, evento, estado, tentativas, atualizada_em)
  values (p_pedido_id, 'envio_acesso', 'pendente', 1, now())
  on conflict (pedido_id, evento) where pedido_id is not null do nothing
  returning id into v_notificacao_id;

  if v_notificacao_id is null then
    select id into v_notificacao_id
      from app.notificacoes
     where pedido_id = p_pedido_id and evento = 'envio_acesso'
     limit 1;
  end if;

  return jsonb_build_object(
    'ok', true,
    'codigo', 'pagamento_confirmado',
    'chave_i18n', 'admin.confirmacao.sucesso',
    'estado', 'confirmado',
    'notificacao_id', v_notificacao_id
  );
end;
$$;

-- 6.2 Reenviar notificação falhada ou pendente > 10 min (AD-26)
create or replace function app.notificacao_reenviar(p_notificacao_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_notif app.notificacoes%rowtype;
begin
  if not app.e_admin() then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'nao_admin',
      'chave_i18n', 'erros.nao_admin'
    );
  end if;

  select * into v_notif
    from app.notificacoes
   where id = p_notificacao_id
     for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'notificacao_nao_falhou',
      'chave_i18n', 'erros.notificacao_nao_falhou'
    );
  end if;

  if not (
    v_notif.estado = 'falhou'
    or (v_notif.estado = 'pendente' and coalesce(v_notif.atualizada_em, v_notif.criado_em) < now() - interval '10 minutes')
  ) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'notificacao_nao_falhou',
      'chave_i18n', 'erros.notificacao_nao_falhou'
    );
  end if;

  update app.notificacoes
     set estado = 'pendente',
         erro = null,
         tentativas = v_notif.tentativas + 1,
         atualizada_em = now()
   where id = p_notificacao_id;

  return jsonb_build_object(
    'ok', true,
    'codigo', 'notificacao_reenvio',
    'chave_i18n', 'admin.notificacao.reenvio_iniciado',
    'estado', 'pendente',
    'notificacao_id', p_notificacao_id
  );
end;
$$;

-- 6.3 Marcar senha provisória como trocada (AD-31)
create or replace function app.senha_alterada()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_em timestamptz;
begin
  if not app.e_admin() then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'nao_admin',
      'chave_i18n', 'erros.nao_admin'
    );
  end if;

  update app.admins
     set senha_trocada_em = now()
   where user_id = (select auth.uid())
  returning senha_trocada_em into v_em;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'nao_admin',
      'chave_i18n', 'erros.nao_admin'
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'codigo', 'senha_alterada',
    'chave_i18n', 'admin.primeiro_acesso.sucesso',
    'senha_trocada_em', v_em
  );
end;
$$;

-- 6.4 Registar primeiro aviso de atraso visto pelo admin (AD-32)
create or replace function app.aviso_atraso_registar(
  p_pedido_id uuid,
  p_tipo app.tipo_aviso_atraso
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_atrasado boolean := false;
begin
  if not app.e_admin() then
    raise exception 'nao_admin';
  end if;

  select
    case p_tipo
      when 'blueprint' then blueprint_atraso_ha is not null
      when 'livro' then livro_atraso_ha is not null
      when 'servico' then servico_atraso_ha is not null
    end
    into v_atrasado
    from app.pedidos_operacao
   where pedido_id = p_pedido_id;

  if coalesce(v_atrasado, false) then
    insert into app.avisos_atraso_vistos_admin (pedido_id, tipo, visto_em, visto_por)
    values (p_pedido_id, p_tipo, now(), (select auth.uid()))
    on conflict (pedido_id, tipo) do nothing;
  end if;
end;
$$;

-- 6.5 Costura: blueprint_publicado (ponto de extensão para E03)
create or replace function app.blueprint_publicado(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  return jsonb_build_object('ok', true, 'pedido_id', p_pedido_id);
end;
$$;

-- 6.6 Costura: pedido_fechar (AD-29)
create or replace function app.pedido_fechar(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_pendentes integer;
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  select * into v_pedido from app.pedidos where id = p_pedido_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  select count(*)::integer into v_pendentes
    from app.pedido_itens
   where pedido_id = p_pedido_id and entregue_em is null;

  if (not v_pedido.inclui_criacao or v_pedido.livro_publicado_em is not null)
     and v_pendentes = 0
     and v_pedido.estado not in ('cancelado', 'concluido') then
    update app.pedidos
       set estado = 'concluido', atualizado_em = now()
     where id = p_pedido_id;
    insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
    values (p_pedido_id, 'pedido.evento.concluido', (select auth.uid()));
    return jsonb_build_object('ok', true, 'estado', 'concluido');
  end if;

  return jsonb_build_object('ok', true, 'estado', v_pedido.estado);
end;
$$;

-- 6.7 Costura: arquivo_registar (contrato SQL de E05-REQ-70, sem UI/action em S1)
create or replace function app.arquivo_registar(
  p_pedido_id uuid,
  p_tipo app.tipo_arquivo,
  p_formato app.formato_arquivo,
  p_caminho text,
  p_nome_original text,
  p_tamanho_bytes bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_arquivo_id uuid;
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  select * into v_pedido from app.pedidos where id = p_pedido_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  if p_tipo = 'blueprint' then
    if v_pedido.estado not in ('aguardando_blueprint', 'em_revisao') then
      return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
    end if;
    if exists (select 1 from app.arquivos where pedido_id = p_pedido_id and tipo = 'blueprint') then
      return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
    end if;
  end if;

  insert into app.arquivos (pedido_id, tipo, formato, caminho_storage, nome_storage, nome_original, tamanho_bytes, criado_por)
  values (p_pedido_id, p_tipo, p_formato, p_caminho, p_caminho, p_nome_original, p_tamanho_bytes, (select auth.uid()))
  returning id into v_arquivo_id;

  if p_tipo = 'blueprint' then
    perform app.blueprint_publicado(p_pedido_id);
  end if;

  return jsonb_build_object(
    'ok', true,
    'arquivo_id', v_arquivo_id,
    'publicado', true,
    'estado_pedido', v_pedido.estado
  );
end;
$$;

-- 6.8 Wrappers públicos (security invoker)
create or replace function public.pedido_confirmar_pagamento(p_pedido_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.pedido_confirmar_pagamento(p_pedido_id);
$$;

create or replace function public.notificacao_reenviar(p_notificacao_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.notificacao_reenviar(p_notificacao_id);
$$;

create or replace function public.senha_alterada()
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.senha_alterada();
$$;

create or replace function public.aviso_atraso_registar(
  p_pedido_id uuid,
  p_tipo app.tipo_aviso_atraso
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select app.aviso_atraso_registar(p_pedido_id, p_tipo);
$$;

-- -----------------------------------------------------------------------------
-- 7. Permissões
-- -----------------------------------------------------------------------------
revoke all on function
  app.pedido_confirmar_pagamento(uuid),
  app.notificacao_reenviar(uuid),
  app.senha_alterada(),
  app.aviso_atraso_registar(uuid, app.tipo_aviso_atraso),
  app.blueprint_publicado(uuid),
  app.pedido_fechar(uuid),
  app.arquivo_registar(uuid, app.tipo_arquivo, app.formato_arquivo, text, text, bigint),
  public.pedido_confirmar_pagamento(uuid),
  public.notificacao_reenviar(uuid),
  public.senha_alterada(),
  public.aviso_atraso_registar(uuid, app.tipo_aviso_atraso)
from public, anon;

grant execute on function
  app.pedido_confirmar_pagamento(uuid),
  app.notificacao_reenviar(uuid),
  app.senha_alterada(),
  app.aviso_atraso_registar(uuid, app.tipo_aviso_atraso),
  app.arquivo_registar(uuid, app.tipo_arquivo, app.formato_arquivo, text, text, bigint),
  public.pedido_confirmar_pagamento(uuid),
  public.notificacao_reenviar(uuid),
  public.senha_alterada(),
  public.aviso_atraso_registar(uuid, app.tipo_aviso_atraso)
to authenticated, service_role;
