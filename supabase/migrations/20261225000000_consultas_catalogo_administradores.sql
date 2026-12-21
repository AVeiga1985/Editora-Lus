-- =============================================================================
-- E05 S4 — As consultas, o catálogo e os administradores
-- Migração aditiva e idempotente (AD-19, AD-22, AD-23, AD-30, AD-31, AD-33).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Colunas novas
-- -----------------------------------------------------------------------------
alter table app.servicos
  add column if not exists traducoes jsonb not null default '{}'::jsonb;

alter table app.servicos
  add column if not exists atualizado_por uuid references auth.users(id);

alter table app.pedido_itens
  add column if not exists nome_i18n jsonb not null default '{}'::jsonb;

alter table app.consulta_itens
  add column if not exists nome_i18n jsonb not null default '{}'::jsonb;

alter table app.admins
  add column if not exists criado_por uuid references auth.users(id);

-- -----------------------------------------------------------------------------
-- 2. Trigger de snapshot do nome traduzido (AD-19)
-- -----------------------------------------------------------------------------
create or replace function app.congelar_nome_i18n()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_traducoes jsonb;
  v_snapshot jsonb := '{}'::jsonb;
  v_en text;
  v_es text;
begin
  select s.traducoes into v_traducoes
    from app.servicos s
   where s.id = new.servico_id;

  if v_traducoes is not null and jsonb_typeof(v_traducoes) = 'object' then
    v_en := nullif(btrim(coalesce(v_traducoes->'en'->>'nome', '')), '');
    v_es := nullif(btrim(coalesce(v_traducoes->'es'->>'nome', '')), '');
    if v_en is not null then
      v_snapshot := v_snapshot || jsonb_build_object('en', v_en);
    end if;
    if v_es is not null then
      v_snapshot := v_snapshot || jsonb_build_object('es', v_es);
    end if;
  end if;

  new.nome_i18n := v_snapshot;
  return new;
end;
$$;

drop trigger if exists pedido_itens_congelar_nome_i18n on app.pedido_itens;
create trigger pedido_itens_congelar_nome_i18n
  before insert on app.pedido_itens
  for each row execute function app.congelar_nome_i18n();

drop trigger if exists consulta_itens_congelar_nome_i18n on app.consulta_itens;
create trigger consulta_itens_congelar_nome_i18n
  before insert on app.consulta_itens
  for each row execute function app.congelar_nome_i18n();

-- -----------------------------------------------------------------------------
-- 3. Vistas públicas e de painel (security_invoker = true)
-- -----------------------------------------------------------------------------
create or replace view public.servicos
with (security_invoker = true) as
select
  id,
  secao,
  nome_chave,
  grupo_chave,
  descricao_chave,
  valor_centavos,
  prazo_horas,
  ordem,
  publicado,
  traducoes
from app.servicos;

grant select on public.servicos to anon, authenticated;

create or replace view public.pedido_itens
with (security_invoker = true) as
select
  id,
  pedido_id,
  servico_id,
  nome_chave,
  valor_centavos,
  prazo_horas,
  entregue_em,
  ordem,
  criado_em,
  nome_i18n
from app.pedido_itens;

grant select on public.pedido_itens to authenticated;

create or replace view public.consulta_itens
with (security_invoker = true) as
select
  id,
  consulta_id,
  servico_id,
  nome_chave,
  detalhes,
  ordem,
  criado_em,
  nome_i18n
from app.consulta_itens;

grant select on public.consulta_itens to authenticated;

-- Vista do catálogo para o painel: concentra atualizado_por/datas/traducoes
-- e devolve zero linhas para quem não é admin (nunca vaza para anon).
create or replace view app.servicos_painel
with (security_invoker = true) as
select
  s.id,
  s.secao,
  s.nome_chave,
  s.grupo_chave,
  s.descricao_chave,
  s.valor_centavos,
  s.prazo_horas,
  s.ordem,
  s.publicado,
  s.traducoes,
  s.criado_em,
  s.atualizado_em,
  s.atualizado_por
from app.servicos s
where (select app.e_admin());

create or replace view public.servicos_painel
with (security_invoker = true) as
select
  id,
  secao,
  nome_chave,
  grupo_chave,
  descricao_chave,
  valor_centavos,
  prazo_horas,
  ordem,
  publicado,
  traducoes,
  criado_em,
  atualizado_em,
  atualizado_por
from app.servicos_painel;

revoke all on app.servicos_painel from public, anon;
revoke all on public.servicos_painel from public, anon;
grant select on app.servicos_painel to authenticated, service_role;
grant select on public.servicos_painel to authenticated, service_role;

-- Vista de consultas para o painel (padrão de pedidos_operacao).
create or replace view app.consultas_operacao
with (security_invoker = true) as
select
  c.id as consulta_id,
  c.cliente_id as cliente_user_id,
  trim(coalesce(p.nome, '') || ' ' || coalesce(p.sobrenome, '')) as cliente_nome,
  p.email as cliente_email,
  p.telefone as cliente_telefone,
  c.estado,
  c.criado_em,
  c.atendida_em,
  coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'servico_id', ci.servico_id,
          'nome_chave', ci.nome_chave,
          'nome_i18n', ci.nome_i18n,
          'ordem', ci.ordem
        ) order by ci.ordem asc
      )
      from app.consulta_itens ci
      where ci.consulta_id = c.id
    ),
    '[]'::jsonb
  ) as itens,
  n.id as notificacao_id,
  n.evento as notificacao_evento,
  n.estado as notificacao_estado,
  n.enviada_em as notificacao_enviada_em,
  n.atualizada_em as notificacao_atualizada_em,
  n.erro as notificacao_erro
from app.consultas c
left join app.profiles p on p.user_id = c.cliente_id
left join lateral (
  select
    nt.id,
    nt.evento,
    nt.estado,
    nt.enviada_em,
    coalesce(nt.enviada_em, nt.criado_em) as atualizada_em,
    nt.erro
  from app.notificacoes nt
  where nt.consulta_id = c.id
  order by nt.criado_em desc
  limit 1
) n on true
where (select app.e_admin());

create or replace view public.consultas_operacao
with (security_invoker = true) as
select
  consulta_id,
  cliente_user_id,
  cliente_nome,
  cliente_email,
  cliente_telefone,
  estado,
  criado_em,
  atendida_em,
  itens,
  notificacao_id,
  notificacao_evento,
  notificacao_estado,
  notificacao_enviada_em,
  notificacao_atualizada_em,
  notificacao_erro
from app.consultas_operacao;

revoke all on app.consultas_operacao from public, anon;
revoke all on public.consultas_operacao from public, anon;
grant select on app.consultas_operacao to authenticated, service_role;
grant select on public.consultas_operacao to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 4. Remover assinaturas antigas de servico_criar e servico_atualizar
-- -----------------------------------------------------------------------------
drop function if exists public.servico_criar(text, text, text, text, integer, integer, integer);
drop function if exists app.servico_criar(text, text, text, text, integer, integer, integer);
drop function if exists public.servico_atualizar(uuid, text, text, text, text, integer, integer, integer, boolean);
drop function if exists app.servico_atualizar(uuid, text, text, text, text, integer, integer, integer, boolean);
drop function if exists public.servico_atualizar(uuid, text, text, text, integer, integer, integer, boolean);
drop function if exists app.servico_atualizar(uuid, text, text, text, integer, integer, integer, boolean);

-- -----------------------------------------------------------------------------
-- 5. RPCs de consultas (AD-33)
-- -----------------------------------------------------------------------------
create or replace function app.consulta_atender(p_consulta_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_consulta app.consultas%rowtype;
begin
  -- AIDEV-SECURITY: autoridade exclusiva do admin (INV-4)
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  select * into v_consulta from app.consultas where id = p_consulta_id for update;
  if not found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'consulta_nao_encontrada',
      'chave_i18n', 'erros.consulta_nao_encontrada'
    );
  end if;

  if v_consulta.estado = 'atendida' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'consulta_fechada',
      'chave_i18n', 'erros.consulta_fechada'
    );
  end if;

  update app.consultas
     set estado = 'atendida',
         atendida_em = now()
   where id = p_consulta_id;

  return jsonb_build_object(
    'ok', true,
    'codigo', 'consulta_atendida',
    'estado', 'atendida'
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. RPCs do catálogo (AD-23, AD-30)
-- -----------------------------------------------------------------------------
create or replace function app.servico_criar(
  p_secao text,
  p_nome_chave text,
  p_grupo_chave text,
  p_descricao_chave text,
  p_valor_centavos integer,
  p_prazo_horas integer,
  p_ordem integer,
  p_traducoes jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secao text := lower(btrim(coalesce(p_secao, '')));
  v_nome text := btrim(coalesce(p_nome_chave, ''));
  v_grupo text := nullif(btrim(coalesce(p_grupo_chave, '')), '');
  v_desc text := nullif(btrim(coalesce(p_descricao_chave, '')), '');
  v_traducoes jsonb := coalesce(p_traducoes, '{}'::jsonb);
  v_servico_id uuid;
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  if v_nome = '' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'campos_obrigatorios',
      'chave_i18n', 'erros.campos_obrigatorios'
    );
  end if;

  if v_secao not in ('catalogo', 'consulta') then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'secao_invalida',
      'chave_i18n', 'erros.secao_invalida'
    );
  end if;

  if v_secao = 'consulta' and p_valor_centavos is not null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'secao_preco',
      'chave_i18n', 'erros.secao_preco'
    );
  end if;

  if v_secao = 'catalogo' and (p_valor_centavos is null or p_valor_centavos <= 0) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'valor_invalido',
      'chave_i18n', 'erros.valor_invalido'
    );
  end if;

  if p_prazo_horas is not null and p_prazo_horas <= 0 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'prazo_invalido',
      'chave_i18n', 'erros.prazo_invalido'
    );
  end if;

  if jsonb_typeof(v_traducoes) <> 'object' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'traducoes_invalidas',
      'chave_i18n', 'erros.traducoes_invalidas'
    );
  end if;

  if exists (
    select 1
      from app.servicos s
     where s.secao::text = v_secao
       and lower(btrim(s.nome_chave)) = lower(v_nome)
  ) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'nome_repetido',
      'chave_i18n', 'erros.nome_repetido'
    );
  end if;

  insert into app.servicos (
    secao, nome_chave, grupo_chave, descricao_chave,
    valor_centavos, prazo_horas, ordem, publicado,
    traducoes, atualizado_por, atualizado_em
  ) values (
    v_secao,
    v_nome,
    v_grupo,
    v_desc,
    case when v_secao = 'consulta' then null else p_valor_centavos end,
    p_prazo_horas,
    coalesce(p_ordem, 0),
    true,
    v_traducoes,
    (select auth.uid()),
    now()
  )
  returning id into v_servico_id;

  return jsonb_build_object(
    'ok', true,
    'codigo', 'servico_criado',
    'servico_id', v_servico_id,
    'estado', 'ativo'
  );
end;
$$;

create or replace function app.servico_editar(
  p_id uuid,
  p_secao text,
  p_nome_chave text,
  p_grupo_chave text,
  p_descricao_chave text,
  p_valor_centavos integer,
  p_prazo_horas integer,
  p_ordem integer,
  p_traducoes jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secao text := lower(btrim(coalesce(p_secao, '')));
  v_nome text := btrim(coalesce(p_nome_chave, ''));
  v_grupo text := nullif(btrim(coalesce(p_grupo_chave, '')), '');
  v_desc text := nullif(btrim(coalesce(p_descricao_chave, '')), '');
  v_traducoes jsonb := coalesce(p_traducoes, '{}'::jsonb);
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  if not exists (select 1 from app.servicos where id = p_id) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'servico_ausente',
      'chave_i18n', 'erros.servico_ausente'
    );
  end if;

  if v_nome = '' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'campos_obrigatorios',
      'chave_i18n', 'erros.campos_obrigatorios'
    );
  end if;

  if v_secao not in ('catalogo', 'consulta') then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'secao_invalida',
      'chave_i18n', 'erros.secao_invalida'
    );
  end if;

  if v_secao = 'consulta' and p_valor_centavos is not null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'secao_preco',
      'chave_i18n', 'erros.secao_preco'
    );
  end if;

  if v_secao = 'catalogo' and (p_valor_centavos is null or p_valor_centavos <= 0) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'valor_invalido',
      'chave_i18n', 'erros.valor_invalido'
    );
  end if;

  if p_prazo_horas is not null and p_prazo_horas <= 0 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'prazo_invalido',
      'chave_i18n', 'erros.prazo_invalido'
    );
  end if;

  if jsonb_typeof(v_traducoes) <> 'object' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'traducoes_invalidas',
      'chave_i18n', 'erros.traducoes_invalidas'
    );
  end if;

  if exists (
    select 1
      from app.servicos s
     where s.id <> p_id
       and s.secao::text = v_secao
       and lower(btrim(s.nome_chave)) = lower(v_nome)
  ) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'nome_repetido',
      'chave_i18n', 'erros.nome_repetido'
    );
  end if;

  update app.servicos
     set secao = v_secao,
         nome_chave = v_nome,
         grupo_chave = v_grupo,
         descricao_chave = v_desc,
         valor_centavos = case when v_secao = 'consulta' then null else p_valor_centavos end,
         prazo_horas = p_prazo_horas,
         ordem = coalesce(p_ordem, 0),
         traducoes = v_traducoes,
         atualizado_por = (select auth.uid()),
         atualizado_em = now()
   where id = p_id;

  return jsonb_build_object(
    'ok', true,
    'codigo', 'servico_editado',
    'servico_id', p_id
  );
end;
$$;

create or replace function app.servico_alternar(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_novo boolean;
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  update app.servicos
     set publicado = not publicado,
         atualizado_por = (select auth.uid()),
         atualizado_em = now()
   where id = p_id
  returning publicado into v_novo;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'servico_ausente',
      'chave_i18n', 'erros.servico_ausente'
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'codigo', case when v_novo then 'servico_ativado' else 'servico_desativado' end,
    'servico_id', p_id,
    'estado', case when v_novo then 'ativo' else 'desativado' end
  );
end;
$$;

create or replace function app.servico_apagar(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedidos integer := 0;
  v_consultas integer := 0;
  v_ultimo_pedido timestamptz;
  v_ultima_consulta timestamptz;
  v_ultimo_em timestamptz;
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  if not exists (select 1 from app.servicos where id = p_id) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'servico_ausente',
      'chave_i18n', 'erros.servico_ausente'
    );
  end if;

  select count(*)::integer, max(criado_em)
    into v_pedidos, v_ultimo_pedido
    from app.pedido_itens
   where servico_id = p_id;

  select count(*)::integer, max(criado_em)
    into v_consultas, v_ultima_consulta
    from app.consulta_itens
   where servico_id = p_id;

  if v_pedidos > 0 or v_consultas > 0 then
    v_ultimo_em := greatest(v_ultimo_pedido, v_ultima_consulta);
    return jsonb_build_object(
      'ok', false,
      'codigo', 'em_uso',
      'chave_i18n', 'erros.em_uso',
      'pedidos', v_pedidos,
      'consultas', v_consultas,
      'ultimo_em', v_ultimo_em
    );
  end if;

  delete from app.servicos where id = p_id;

  return jsonb_build_object(
    'ok', true,
    'codigo', 'servico_apagado'
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 7. RPCs de administradores (AD-7, AD-31)
-- -----------------------------------------------------------------------------
create or replace function app.admin_registar(p_user_id uuid, p_nome text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nome text := nullif(btrim(coalesce(p_nome, '')), '');
  v_existente app.admins%rowtype;
begin
  -- AIDEV-SECURITY: autoridade exclusiva do admin (INV-4)
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  if p_user_id is null or not exists (select 1 from auth.users where id = p_user_id) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'utilizador_ausente',
      'chave_i18n', 'erros.utilizador_ausente'
    );
  end if;

  select * into v_existente from app.admins where user_id = p_user_id for update;
  if found and v_existente.ativo then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'admin_existente',
      'chave_i18n', 'erros.admin_existente'
    );
  end if;

  insert into app.admins (user_id, ativo, senha_trocada_em, criado_por)
  values (p_user_id, true, null, (select auth.uid()))
  on conflict (user_id) do update
    set ativo = true,
        senha_trocada_em = null,
        criado_por = (select auth.uid());

  if v_nome is not null then
    update app.profiles
       set nome = case when btrim(coalesce(nome, '')) = '' then v_nome else nome end
     where user_id = p_user_id;
  end if;

  return jsonb_build_object(
    'ok', true,
    'codigo', 'admin_registado',
    'estado', 'ativo'
  );
end;
$$;

create or replace function app.admin_desativar(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ativos integer;
  v_admin app.admins%rowtype;
begin
  -- AIDEV-SECURITY: autoridade exclusiva do admin (INV-4)
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  if p_user_id = (select auth.uid()) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'auto_desativacao',
      'chave_i18n', 'erros.auto_desativacao'
    );
  end if;

  select * into v_admin from app.admins where user_id = p_user_id for update;
  if not found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'admin_ausente',
      'chave_i18n', 'erros.admin_ausente'
    );
  end if;

  select count(*)::integer into v_ativos
    from app.admins
   where ativo = true
     and user_id <> p_user_id;

  if v_ativos < 1 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'ultimo_admin',
      'chave_i18n', 'erros.ultimo_admin'
    );
  end if;

  update app.admins
     set ativo = false
   where user_id = p_user_id;

  return jsonb_build_object(
    'ok', true,
    'codigo', 'admin_desativado',
    'estado', 'desativado'
  );
end;
$$;

create or replace function app.admin_listar()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lista jsonb;
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'user_id', a.user_id,
        'nome', coalesce(nullif(btrim(p.nome), ''), ''),
        'email', u.email,
        'ativo', a.ativo,
        'senha_trocada_em', a.senha_trocada_em,
        'ultimo_acesso_em', u.last_sign_in_at,
        'criado_em', a.criado_em,
        'criado_por', a.criado_por
      ) order by a.ativo desc, a.criado_em asc
    ),
    '[]'::jsonb
  ) into v_lista
  from app.admins a
  left join auth.users u on u.id = a.user_id
  left join app.profiles p on p.user_id = a.user_id;

  return jsonb_build_object(
    'ok', true,
    'administradores', v_lista
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 8. Wrappers públicos (security invoker) e permissões
-- -----------------------------------------------------------------------------
create or replace function public.consulta_atender(p_consulta_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select app.consulta_atender(p_consulta_id); $$;

create or replace function public.servico_criar(
  p_secao text,
  p_nome_chave text,
  p_grupo_chave text,
  p_descricao_chave text,
  p_valor_centavos integer,
  p_prazo_horas integer,
  p_ordem integer,
  p_traducoes jsonb default '{}'::jsonb
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.servico_criar(
    p_secao, p_nome_chave, p_grupo_chave, p_descricao_chave,
    p_valor_centavos, p_prazo_horas, p_ordem, p_traducoes
  );
$$;

create or replace function public.servico_editar(
  p_id uuid,
  p_secao text,
  p_nome_chave text,
  p_grupo_chave text,
  p_descricao_chave text,
  p_valor_centavos integer,
  p_prazo_horas integer,
  p_ordem integer,
  p_traducoes jsonb default '{}'::jsonb
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.servico_editar(
    p_id, p_secao, p_nome_chave, p_grupo_chave, p_descricao_chave,
    p_valor_centavos, p_prazo_horas, p_ordem, p_traducoes
  );
$$;

create or replace function public.servico_alternar(p_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select app.servico_alternar(p_id); $$;

create or replace function public.servico_apagar(p_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select app.servico_apagar(p_id); $$;

create or replace function public.admin_registar(p_user_id uuid, p_nome text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select app.admin_registar(p_user_id, p_nome); $$;

create or replace function public.admin_desativar(p_user_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select app.admin_desativar(p_user_id); $$;

create or replace function public.admin_listar()
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select app.admin_listar(); $$;

revoke all on function app.congelar_nome_i18n() from public, anon, authenticated;

revoke all on function app.consulta_atender(uuid) from public, anon;
revoke all on function app.servico_criar(text, text, text, text, integer, integer, integer, jsonb) from public, anon;
revoke all on function app.servico_editar(uuid, text, text, text, text, integer, integer, integer, jsonb) from public, anon;
revoke all on function app.servico_alternar(uuid) from public, anon;
revoke all on function app.servico_apagar(uuid) from public, anon;
revoke all on function app.admin_registar(uuid, text) from public, anon;
revoke all on function app.admin_desativar(uuid) from public, anon;
revoke all on function app.admin_listar() from public, anon;

grant execute on function app.consulta_atender(uuid) to authenticated, service_role;
grant execute on function app.servico_criar(text, text, text, text, integer, integer, integer, jsonb) to authenticated, service_role;
grant execute on function app.servico_editar(uuid, text, text, text, text, integer, integer, integer, jsonb) to authenticated, service_role;
grant execute on function app.servico_alternar(uuid) to authenticated, service_role;
grant execute on function app.servico_apagar(uuid) to authenticated, service_role;
grant execute on function app.admin_registar(uuid, text) to authenticated, service_role;
grant execute on function app.admin_desativar(uuid) to authenticated, service_role;
grant execute on function app.admin_listar() to authenticated, service_role;

revoke all on function public.consulta_atender(uuid) from public, anon;
revoke all on function public.servico_criar(text, text, text, text, integer, integer, integer, jsonb) from public, anon;
revoke all on function public.servico_editar(uuid, text, text, text, text, integer, integer, integer, jsonb) from public, anon;
revoke all on function public.servico_alternar(uuid) from public, anon;
revoke all on function public.servico_apagar(uuid) from public, anon;
revoke all on function public.admin_registar(uuid, text) from public, anon;
revoke all on function public.admin_desativar(uuid) from public, anon;
revoke all on function public.admin_listar() from public, anon;

grant execute on function public.consulta_atender(uuid) to authenticated, service_role;
grant execute on function public.servico_criar(text, text, text, text, integer, integer, integer, jsonb) to authenticated, service_role;
grant execute on function public.servico_editar(uuid, text, text, text, text, integer, integer, integer, jsonb) to authenticated, service_role;
grant execute on function public.servico_alternar(uuid) to authenticated, service_role;
grant execute on function public.servico_apagar(uuid) to authenticated, service_role;
grant execute on function public.admin_registar(uuid, text) to authenticated, service_role;
grant execute on function public.admin_desativar(uuid) to authenticated, service_role;
grant execute on function public.admin_listar() to authenticated, service_role;
