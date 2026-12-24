-- =============================================================================
-- E06/S1 — A conversa do cliente (Suporte em plataforma)
-- Migração aditiva e idempotente.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tipos enumerados (idempotentes via pg_type)
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'app' and t.typname = 'tipo_conversa'
  ) then
    create type app.tipo_conversa as enum ('ajuda', 'duvida', 'reclamacao');
  end if;

  if not exists (
    select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'app' and t.typname = 'estado_conversa'
  ) then
    create type app.estado_conversa as enum ('aberta', 'encerrada');
  end if;

  if not exists (
    select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'app' and t.typname = 'lado_conversa'
  ) then
    create type app.lado_conversa as enum ('cliente', 'admin');
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Tabelas app.conversas e app.conversas_mensagens (AD-37, AD-43, INV-9)
--    - user_id on delete cascade a app.profiles(user_id)
--    - pedido_id on delete set null a app.pedidos(id)
-- -----------------------------------------------------------------------------
create table if not exists app.conversas (
  id                    uuid                primary key default gen_random_uuid(),
  user_id               uuid                not null references app.profiles (user_id) on delete cascade,
  pedido_id             uuid                references app.pedidos (id) on delete set null,
  tipo                  app.tipo_conversa   not null,
  assunto               text                not null check (char_length(assunto) between 1 and 120),
  estado                app.estado_conversa not null default 'aberta',
  ultima_mensagem_de    app.lado_conversa   not null,
  ultima_mensagem_em    timestamptz         not null default now(),
  vista_pelo_cliente_em timestamptz,
  vista_pelo_admin_em   timestamptz,
  encerrada_em          timestamptz,
  criado_em             timestamptz         not null default now()
);

create table if not exists app.conversas_mensagens (
  id          uuid              primary key default gen_random_uuid(),
  conversa_id uuid              not null references app.conversas (id) on delete cascade,
  autor_de    app.lado_conversa not null,
  autor_id    uuid              references auth.users (id) on delete set null,
  texto       text              not null check (char_length(texto) between 1 and 10000),
  criado_em   timestamptz       not null default now()
);

create index if not exists conversas_user_ultima_idx
  on app.conversas (user_id, ultima_mensagem_em desc);

create index if not exists conversas_pedido_id_idx
  on app.conversas (pedido_id)
  where pedido_id is not null;

create index if not exists conversas_mensagens_conversa_criado_idx
  on app.conversas_mensagens (conversa_id, criado_em);

-- -----------------------------------------------------------------------------
-- 3. RLS e permissões (INV-1, INV-2, AD-38)
--    Leitura isolada por dono ou admin; nenhuma escrita direta de authenticated.
-- -----------------------------------------------------------------------------
alter table app.conversas enable row level security;
alter table app.conversas_mensagens enable row level security;

drop policy if exists conversas_dono_le on app.conversas;
create policy conversas_dono_le on app.conversas
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists conversas_admin_le on app.conversas;
create policy conversas_admin_le on app.conversas
  for select to authenticated
  using (app.e_admin());

drop policy if exists conversas_mensagens_dono_le on app.conversas_mensagens;
create policy conversas_mensagens_dono_le on app.conversas_mensagens
  for select to authenticated
  using (
    exists (
      select 1 from app.conversas c
      where c.id = conversas_mensagens.conversa_id
        and c.user_id = auth.uid()
    )
  );

drop policy if exists conversas_mensagens_admin_le on app.conversas_mensagens;
create policy conversas_mensagens_admin_le on app.conversas_mensagens
  for select to authenticated
  using (app.e_admin());

revoke all on app.conversas from public, anon, authenticated;
revoke all on app.conversas_mensagens from public, anon, authenticated;
grant select on app.conversas to authenticated, service_role;
grant select on app.conversas_mensagens to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 4. Vista app.conversas_lista e wrapper public.conversas_lista (AD-39, AD-40)
--    security_invoker = true para respeitar a RLS do chamador.
--    Selos nova_para_cliente e nova_para_admin são sempre derivados.
-- -----------------------------------------------------------------------------
create or replace view app.conversas_lista
with (security_invoker = true) as
select
  c.id as conversa_id,
  c.assunto,
  c.tipo,
  c.estado,
  c.user_id as cliente_user_id,
  coalesce(nullif(trim(p.nome), ''), '') as cliente_nome,
  c.pedido_id,
  ped.numero as pedido_numero,
  um.texto as ultima_mensagem_texto,
  c.ultima_mensagem_em,
  c.ultima_mensagem_de,
  (
    c.ultima_mensagem_de = 'admin'::app.lado_conversa
    and (c.vista_pelo_cliente_em is null or c.ultima_mensagem_em > c.vista_pelo_cliente_em)
  ) as nova_para_cliente,
  (
    c.ultima_mensagem_de = 'cliente'::app.lado_conversa
    and (c.vista_pelo_admin_em is null or c.ultima_mensagem_em > c.vista_pelo_admin_em)
  ) as nova_para_admin,
  c.encerrada_em,
  c.criado_em
from app.conversas c
left join app.profiles p on p.user_id = c.user_id
left join app.pedidos ped on ped.id = c.pedido_id
left join lateral (
  select m.texto
  from app.conversas_mensagens m
  where m.conversa_id = c.id
  order by m.criado_em desc, m.id desc
  limit 1
) um on true;

create or replace view public.conversas_lista
with (security_invoker = true) as
select
  conversa_id,
  assunto,
  tipo,
  estado,
  cliente_user_id,
  cliente_nome,
  pedido_id,
  pedido_numero,
  ultima_mensagem_texto,
  ultima_mensagem_em,
  ultima_mensagem_de,
  nova_para_cliente,
  nova_para_admin,
  encerrada_em,
  criado_em
from app.conversas_lista;

revoke all on app.conversas_lista from public, anon;
revoke all on public.conversas_lista from public, anon;
grant select on app.conversas_lista to authenticated, service_role;
grant select on public.conversas_lista to authenticated, service_role;

-- Helper SECURITY DEFINER para resolver o nome do autor sem expor app.profiles por RLS
create or replace function app.nome_do_perfil(p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select nullif(trim(p.nome), '') from app.profiles p where p.user_id = p_user_id),
    ''
  );
$$;

revoke all on function app.nome_do_perfil(uuid) from public, anon;
grant execute on function app.nome_do_perfil(uuid) to authenticated, service_role;

-- Vista de leitura pura das mensagens (GET do fio sem efeito colateral)
create or replace view public.conversas_mensagens_lista
with (security_invoker = true) as
select
  m.id,
  m.conversa_id,
  m.autor_de,
  m.autor_id,
  app.nome_do_perfil(m.autor_id) as autor_nome,
  m.texto,
  m.criado_em
from app.conversas_mensagens m;

revoke all on public.conversas_mensagens_lista from public, anon;
grant select on public.conversas_mensagens_lista to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 5. RPCs do cliente (SECURITY DEFINER, AD-37, AD-38, AD-39, AD-41)
-- -----------------------------------------------------------------------------

-- 5.1 Criar conversa + primeira mensagem na mesma transação (AD-37)
create or replace function public.suporte_conversa_criar(
  p_assunto text,
  p_tipo app.tipo_conversa,
  p_pedido_id uuid,
  p_texto text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_assunto text := btrim(coalesce(p_assunto, ''));
  v_texto text := btrim(coalesce(p_texto, ''));
  v_agora timestamptz := now();
  v_conversa_id uuid;
  v_mensagem_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'acesso_negado',
      'chave_i18n', 'erros.acesso_negado'
    );
  end if;

  if char_length(v_assunto) < 1 or char_length(v_assunto) > 120 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'assunto_obrigatorio',
      'chave_i18n', 'erros.assunto_obrigatorio'
    );
  end if;

  if p_tipo is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'campos_obrigatorios',
      'chave_i18n', 'erros.campos_obrigatorios'
    );
  end if;

  if char_length(v_texto) < 1 or char_length(v_texto) > 10000 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'texto_obrigatorio',
      'chave_i18n', 'erros.texto_obrigatorio'
    );
  end if;

  if p_pedido_id is not null then
    if not exists (
      select 1 from app.pedidos ped
      where ped.id = p_pedido_id
        and ped.cliente_id = v_uid
    ) then
      return jsonb_build_object(
        'ok', false,
        'codigo', 'pedido_alheio',
        'chave_i18n', 'erros.pedido_alheio'
      );
    end if;
  end if;

  insert into app.conversas (
    user_id,
    pedido_id,
    tipo,
    assunto,
    estado,
    ultima_mensagem_de,
    ultima_mensagem_em,
    vista_pelo_cliente_em,
    criado_em
  ) values (
    v_uid,
    p_pedido_id,
    p_tipo,
    v_assunto,
    'aberta',
    'cliente',
    v_agora,
    v_agora,
    v_agora
  )
  returning id into v_conversa_id;

  insert into app.conversas_mensagens (
    conversa_id,
    autor_de,
    autor_id,
    texto,
    criado_em
  ) values (
    v_conversa_id,
    'cliente',
    v_uid,
    v_texto,
    v_agora
  )
  returning id into v_mensagem_id;

  return jsonb_build_object(
    'ok', true,
    'conversa_id', v_conversa_id,
    'mensagem_id', v_mensagem_id,
    'criado_em', v_agora
  );
end;
$$;

revoke all on function public.suporte_conversa_criar(text, app.tipo_conversa, uuid, text) from public, anon;
grant execute on function public.suporte_conversa_criar(text, app.tipo_conversa, uuid, text) to authenticated;

-- 5.2 Abrir conversa: confirma posse/admin, marca leitura do lado e devolve fio
create or replace function public.suporte_conversa_abrir(
  p_conversa_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_e_admin boolean := app.e_admin();
  v_conversa app.conversas%rowtype;
  v_pedido_numero integer;
  v_cliente_nome text;
  v_mensagens jsonb;
  v_agora timestamptz := now();
begin
  if v_uid is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'acesso_negado',
      'chave_i18n', 'erros.acesso_negado'
    );
  end if;

  select * into v_conversa
  from app.conversas c
  where c.id = p_conversa_id;

  if not found or (v_conversa.user_id <> v_uid and not v_e_admin) then
    insert into app.acessos_negados (user_id, caminho)
    values (v_uid, 'suporte.conversa_abrir');

    return jsonb_build_object(
      'ok', false,
      'codigo', 'acesso_negado',
      'chave_i18n', 'erros.acesso_negado'
    );
  end if;

  if v_e_admin and v_conversa.user_id <> v_uid then
    update app.conversas
    set vista_pelo_admin_em = v_agora
    where id = v_conversa.id;
    v_conversa.vista_pelo_admin_em := v_agora;
  else
    update app.conversas
    set vista_pelo_cliente_em = v_agora
    where id = v_conversa.id;
    v_conversa.vista_pelo_cliente_em := v_agora;
  end if;

  select ped.numero into v_pedido_numero
  from app.pedidos ped
  where ped.id = v_conversa.pedido_id;

  select coalesce(nullif(trim(p.nome), ''), '') into v_cliente_nome
  from app.profiles p
  where p.user_id = v_conversa.user_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', m.id,
        'conversa_id', m.conversa_id,
        'autor_de', m.autor_de,
        'autor_id', m.autor_id,
        'autor_nome', coalesce(nullif(trim(p.nome), ''), ''),
        'texto', m.texto,
        'criado_em', m.criado_em
      )
      order by m.criado_em asc, m.id asc
    ),
    '[]'::jsonb
  ) into v_mensagens
  from app.conversas_mensagens m
  left join app.profiles p on p.user_id = m.autor_id
  where m.conversa_id = v_conversa.id;

  return jsonb_build_object(
    'ok', true,
    'conversa', jsonb_build_object(
      'conversa_id', v_conversa.id,
      'assunto', v_conversa.assunto,
      'tipo', v_conversa.tipo,
      'estado', v_conversa.estado,
      'cliente_user_id', v_conversa.user_id,
      'cliente_nome', coalesce(v_cliente_nome, ''),
      'pedido_id', v_conversa.pedido_id,
      'pedido_numero', v_pedido_numero,
      'ultima_mensagem_de', v_conversa.ultima_mensagem_de,
      'ultima_mensagem_em', v_conversa.ultima_mensagem_em,
      'vista_pelo_cliente_em', v_conversa.vista_pelo_cliente_em,
      'vista_pelo_admin_em', v_conversa.vista_pelo_admin_em,
      'encerrada_em', v_conversa.encerrada_em,
      'criado_em', v_conversa.criado_em
    ),
    'mensagens', v_mensagens
  );
end;
$$;

revoke all on function public.suporte_conversa_abrir(uuid) from public, anon;
grant execute on function public.suporte_conversa_abrir(uuid) to authenticated;

-- 5.3 Enviar mensagem do cliente: reabre conversa encerrada internamente (AD-41)
create or replace function public.suporte_mensagem_enviar(
  p_conversa_id uuid,
  p_texto text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_texto text := btrim(coalesce(p_texto, ''));
  v_conversa app.conversas%rowtype;
  v_mensagem_id uuid;
  v_agora timestamptz := now();
begin
  if v_uid is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'acesso_negado',
      'chave_i18n', 'erros.acesso_negado'
    );
  end if;

  if char_length(v_texto) < 1 or char_length(v_texto) > 10000 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'texto_obrigatorio',
      'chave_i18n', 'erros.texto_obrigatorio'
    );
  end if;

  select * into v_conversa
  from app.conversas c
  where c.id = p_conversa_id;

  if not found or v_conversa.user_id <> v_uid then
    insert into app.acessos_negados (user_id, caminho)
    values (v_uid, 'suporte.mensagem_enviar');

    return jsonb_build_object(
      'ok', false,
      'codigo', 'acesso_negado',
      'chave_i18n', 'erros.acesso_negado'
    );
  end if;

  insert into app.conversas_mensagens (
    conversa_id,
    autor_de,
    autor_id,
    texto,
    criado_em
  ) values (
    v_conversa.id,
    'cliente',
    v_uid,
    v_texto,
    v_agora
  )
  returning id into v_mensagem_id;

  update app.conversas
  set estado = 'aberta',
      encerrada_em = null,
      ultima_mensagem_de = 'cliente',
      ultima_mensagem_em = v_agora,
      vista_pelo_cliente_em = v_agora
  where id = v_conversa.id;

  return jsonb_build_object(
    'ok', true,
    'mensagem_id', v_mensagem_id,
    'estado_conversa', 'aberta',
    'criado_em', v_agora
  );
end;
$$;

revoke all on function public.suporte_mensagem_enviar(uuid, text) from public, anon;
grant execute on function public.suporte_mensagem_enviar(uuid, text) to authenticated;
