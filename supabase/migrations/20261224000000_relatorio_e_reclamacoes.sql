-- =============================================================================
-- E05/S3 — Relatório mensal, reclamações manuais e fonte secundária E06
-- Migração aditiva e idempotente.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tabela app.reclamacoes_pedido (AD-35, AD-36)
--    Uma linha por (pedido_id, mes), escrita exclusiva via app.reclamacao_anotar.
--    Sem coluna para texto livre ("Memória do que ouviu").
-- -----------------------------------------------------------------------------
create table if not exists app.reclamacoes_pedido (
  pedido_id uuid not null references app.pedidos (id) on delete cascade,
  mes date not null,
  houve_reclamacao boolean not null,
  anotado_em timestamptz not null default now(),
  anotado_por uuid references auth.users (id) on delete set null,
  primary key (pedido_id, mes),
  constraint reclamacoes_pedido_mes_primeiro_dia check (extract(day from mes) = 1)
);

alter table app.reclamacoes_pedido enable row level security;

drop policy if exists "reclamacoes_pedido: admin lê" on app.reclamacoes_pedido;
create policy "reclamacoes_pedido: admin lê" on app.reclamacoes_pedido
  for select to authenticated
  using (app.e_admin());

revoke all on app.reclamacoes_pedido from public, anon;
grant select on app.reclamacoes_pedido to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. Helper app.reclamacoes_plataforma() (E05-REQ-77)
--    Lê app.conversas (E06) como segunda fonte do OKR-5 quando existir,
--    sem quebrar antes de E06 ser aplicada.
-- -----------------------------------------------------------------------------
create or replace function app.reclamacoes_plataforma()
returns table (pedido_id uuid, criado_em timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.e_admin() then
    return;
  end if;

  if to_regclass('app.conversas') is null then
    return;
  end if;

  return query execute
    'select c.pedido_id, c.criado_em from app.conversas c where c.tipo = ''reclamacao'' and c.pedido_id is not null';
end;
$$;

revoke all on function app.reclamacoes_plataforma() from public, anon;
grant execute on function app.reclamacoes_plataforma() to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 3. Vista app.relatorio_mensal e wrapper public.relatorio_mensal
--    Mês fechado em America/Sao_Paulo (AD-32, E05-REQ-79).
--    Consultas não entram (apenas pedidos e seus itens).
-- -----------------------------------------------------------------------------
create or replace view app.relatorio_mensal
with (security_invoker = true) as
with bp_first as (
  select
    a.pedido_id,
    min(a.criado_em) as entregue_em
  from app.arquivos a
  where a.tipo = 'blueprint'
  group by a.pedido_id
),
janelas_okr1 as (
  select
    date_trunc('month', bp.entregue_em at time zone 'America/Sao_Paulo')::date as mes,
    p.id as pedido_id,
    (bp.entregue_em <= p.respostas_enviadas_em + interval '24 hours') as dentro
  from app.pedidos p
  join bp_first bp on bp.pedido_id = p.id
  where p.respostas_enviadas_em is not null
    and p.estado <> 'cancelado'
),
janelas_okr2 as (
  select
    date_trunc('month', p.livro_publicado_em at time zone 'America/Sao_Paulo')::date as mes,
    p.id as pedido_id,
    (p.livro_publicado_em <= p.aprovado_em + interval '48 hours') as dentro
  from app.pedidos p
  where p.aprovado_em is not null
    and p.livro_publicado_em is not null
    and p.estado <> 'cancelado'
),
janelas_okr3 as (
  select
    date_trunc('month', pi.entregue_em at time zone 'America/Sao_Paulo')::date as mes,
    pi.pedido_id,
    (pi.entregue_em <= p.pagamento_confirmado_em + make_interval(hours => pi.prazo_horas)) as dentro
  from app.pedido_itens pi
  join app.pedidos p on p.id = pi.pedido_id
  where pi.prazo_horas is not null
    and pi.entregue_em is not null
    and p.pagamento_confirmado_em is not null
    and p.estado <> 'cancelado'
),
avisos_mes as (
  select
    date_trunc('month', av.visto_em at time zone 'America/Sao_Paulo')::date as mes,
    count(*) filter (where av.tipo = 'blueprint')::integer as avisos_blueprint,
    count(*) filter (where av.tipo = 'livro')::integer as avisos_livro,
    count(*) filter (where av.tipo = 'servico')::integer as avisos_servico,
    count(*)::integer as avisos_total
  from app.avisos_atraso_vistos_admin av
  group by 1
),
recl_plat as (
  select
    date_trunc('month', rp.criado_em at time zone 'America/Sao_Paulo')::date as mes,
    rp.pedido_id
  from app.reclamacoes_plataforma() rp
  group by 1, 2
),
recl_man as (
  select
    rm.mes,
    rm.pedido_id,
    rm.houve_reclamacao
  from app.reclamacoes_pedido rm
  join app.pedidos p on p.id = rm.pedido_id
  where p.estado <> 'cancelado'
),
pedidos_mes as (
  select
    date_trunc('month', coalesce(p.pagamento_confirmado_em, p.criado_em) at time zone 'America/Sao_Paulo')::date as mes,
    p.id as pedido_id
  from app.pedidos p
  where p.estado <> 'cancelado'
),
meses as (
  select mes from janelas_okr1
  union
  select mes from janelas_okr2
  union
  select mes from janelas_okr3
  union
  select mes from avisos_mes
  union
  select mes from recl_plat
  union
  select mes from recl_man
  union
  select mes from pedidos_mes
),
okr5_universo as (
  select mes, pedido_id from janelas_okr1
  union
  select mes, pedido_id from janelas_okr2
  union
  select mes, pedido_id from janelas_okr3
  union
  select mes, pedido_id from recl_plat
  union
  select mes, pedido_id from recl_man
  union
  select mes, pedido_id from pedidos_mes
),
okr5_flags as (
  select
    u.mes,
    u.pedido_id,
    coalesce(rm.houve_reclamacao, false) as manual_sim,
    (rm.houve_reclamacao is false) as manual_nao,
    (rp.pedido_id is not null) as plat_sim,
    (coalesce(rm.houve_reclamacao, false) or rp.pedido_id is not null) as com_reclamacao
  from okr5_universo u
  left join recl_man rm on rm.mes = u.mes and rm.pedido_id = u.pedido_id
  left join recl_plat rp on rp.mes = u.mes and rp.pedido_id = u.pedido_id
),
agg_okr1 as (
  select mes, count(*) filter (where dentro)::integer as dentro, count(*)::integer as total
  from janelas_okr1 group by 1
),
agg_okr2 as (
  select mes, count(*) filter (where dentro)::integer as dentro, count(*)::integer as total
  from janelas_okr2 group by 1
),
agg_okr3 as (
  select mes, count(*) filter (where dentro)::integer as dentro, count(*)::integer as total
  from janelas_okr3 group by 1
),
agg_okr5 as (
  select
    mes,
    count(*) filter (where not com_reclamacao)::integer as sem_reclamacao,
    count(*)::integer as total,
    count(*) filter (where manual_sim)::integer as manual_sim,
    count(*) filter (where manual_nao)::integer as manual_nao,
    count(*) filter (where plat_sim)::integer as plataforma
  from okr5_flags group by 1
)
select
  m.mes,
  coalesce(o1.dentro, 0) as okr1_dentro,
  coalesce(o1.total, 0) as okr1_total,
  coalesce(o2.dentro, 0) as okr2_dentro,
  coalesce(o2.total, 0) as okr2_total,
  coalesce(o3.dentro, 0) as okr3_dentro,
  coalesce(o3.total, 0) as okr3_total,
  coalesce(o5.sem_reclamacao, 0) as okr5_sem_reclamacao,
  coalesce(o5.total, 0) as okr5_total,
  coalesce(o5.manual_sim, 0) as okr5_manual_sim,
  coalesce(o5.manual_nao, 0) as okr5_manual_nao,
  coalesce(o5.plataforma, 0) as okr5_plataforma,
  coalesce(av.avisos_blueprint, 0) as avisos_blueprint,
  coalesce(av.avisos_livro, 0) as avisos_livro,
  coalesce(av.avisos_servico, 0) as avisos_servico,
  coalesce(av.avisos_total, 0) as avisos_total
from meses m
left join agg_okr1 o1 on o1.mes = m.mes
left join agg_okr2 o2 on o2.mes = m.mes
left join agg_okr3 o3 on o3.mes = m.mes
left join agg_okr5 o5 on o5.mes = m.mes
left join avisos_mes av on av.mes = m.mes
order by m.mes desc;

create or replace view public.relatorio_mensal
with (security_invoker = true) as
select * from app.relatorio_mensal;

revoke all on app.relatorio_mensal, public.relatorio_mensal from public, anon;
grant select on app.relatorio_mensal, public.relatorio_mensal to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 4. RPC app.reclamacao_anotar / public.reclamacao_anotar (E05-REQ-76, 78, 80)
-- -----------------------------------------------------------------------------
create or replace function app.reclamacao_anotar(
  p_pedido_id uuid,
  p_mes date,
  p_houve_reclamacao boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mes date;
  v_mes_atual date;
  v_pedido_no_mes boolean := false;
  v_anotado_em timestamptz;
begin
  -- AIDEV-SECURITY: autoridade exclusiva do admin (INV-4)
  if not app.e_admin() then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'nao_admin',
      'chave_i18n', 'erros.nao_admin'
    );
  end if;

  if p_houve_reclamacao is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'escolha_obrigatoria',
      'chave_i18n', 'erros.escolha_obrigatoria'
    );
  end if;

  if p_mes is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_fora_do_mes',
      'chave_i18n', 'erros.pedido_fora_do_mes'
    );
  end if;

  v_mes := date_trunc('month', p_mes::timestamp)::date;
  v_mes_atual := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;

  if v_mes > v_mes_atual then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'dia_futuro',
      'chave_i18n', 'erros.dia_futuro'
    );
  end if;

  if not exists (
    select 1 from app.pedidos where id = p_pedido_id
  ) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_inexistente',
      'chave_i18n', 'erros.pedido_inexistente'
    );
  end if;

  select exists (
    select 1 from app.pedidos p
     where p.id = p_pedido_id
       and (
         date_trunc('month', p.criado_em at time zone 'America/Sao_Paulo')::date = v_mes
         or (p.pagamento_confirmado_em is not null and date_trunc('month', p.pagamento_confirmado_em at time zone 'America/Sao_Paulo')::date = v_mes)
         or (p.respostas_enviadas_em is not null and date_trunc('month', p.respostas_enviadas_em at time zone 'America/Sao_Paulo')::date = v_mes)
         or (p.aprovado_em is not null and date_trunc('month', p.aprovado_em at time zone 'America/Sao_Paulo')::date = v_mes)
         or (p.livro_publicado_em is not null and date_trunc('month', p.livro_publicado_em at time zone 'America/Sao_Paulo')::date = v_mes)
       )
  ) into v_pedido_no_mes;

  if not v_pedido_no_mes then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_fora_do_mes',
      'chave_i18n', 'erros.pedido_fora_do_mes'
    );
  end if;

  insert into app.reclamacoes_pedido (
    pedido_id, mes, houve_reclamacao, anotado_em, anotado_por
  ) values (
    p_pedido_id, v_mes, p_houve_reclamacao, now(), (select auth.uid())
  )
  on conflict (pedido_id, mes) do update
    set houve_reclamacao = excluded.houve_reclamacao,
        anotado_em = now(),
        anotado_por = (select auth.uid())
  returning anotado_em into v_anotado_em;

  return jsonb_build_object(
    'ok', true,
    'codigo', 'reclamacao_anotada',
    'pedido_id', p_pedido_id,
    'mes', v_mes,
    'houve_reclamacao', p_houve_reclamacao,
    'anotado_em', v_anotado_em,
    'anotado_por', (select auth.uid())
  );
end;
$$;

create or replace function public.reclamacao_anotar(
  p_pedido_id uuid,
  p_mes date,
  p_houve_reclamacao boolean
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.reclamacao_anotar(p_pedido_id, p_mes, p_houve_reclamacao);
$$;

revoke all on function
  app.reclamacao_anotar(uuid, date, boolean),
  public.reclamacao_anotar(uuid, date, boolean)
from public, anon;

grant execute on function
  app.reclamacao_anotar(uuid, date, boolean),
  public.reclamacao_anotar(uuid, date, boolean)
to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 5. Recriar policy entregas_dono_select (corrige user_id -> cliente_id sem alterar migração antiga)
-- -----------------------------------------------------------------------------
do $$
begin
  drop policy if exists entregas_dono_select on storage.objects;
  create policy entregas_dono_select on storage.objects
    for select to authenticated
    using (
      bucket_id = 'entregas'
      and exists (
        select 1
          from app.arquivos a
          join app.pedidos p on p.id = a.pedido_id
         where a.caminho_storage = storage.objects.name
           and p.cliente_id = (select auth.uid())
           and (
             a.tipo = 'blueprint'
             or (a.tipo = 'livro' and p.livro_publicado_em is not null)
           )
      )
    );
end $$;
