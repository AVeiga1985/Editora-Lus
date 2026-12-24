-- =============================================================================
-- E06/S2 — A caixa de entrada do admin (Suporte em plataforma)
-- Migração aditiva e idempotente.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Vista app.suporte_contagens e wrapper public.suporte_contagens (AD-40)
--    security_invoker = true para respeitar a RLS do chamador.
--    Uma linha com novas_para_admin (conversas com mensagem nova do cliente).
-- -----------------------------------------------------------------------------
create or replace view app.suporte_contagens
with (security_invoker = true) as
select
  count(*) filter (where l.nova_para_admin)::integer as novas_para_admin
from app.conversas_lista l;

create or replace view public.suporte_contagens
with (security_invoker = true) as
select
  novas_para_admin
from app.suporte_contagens;

revoke all on app.suporte_contagens from public, anon;
revoke all on public.suporte_contagens from public, anon;
grant select on app.suporte_contagens to authenticated, service_role;
grant select on public.suporte_contagens to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. RPC public.suporte_mensagem_admin_enviar(p_conversa_id, p_texto)
--    SECURITY DEFINER; confirma app.e_admin() (INV-4, AD-38).
--    Reabre conversa encerrada internamente (AD-41).
-- -----------------------------------------------------------------------------
create or replace function public.suporte_mensagem_admin_enviar(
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
  if v_uid is null or not app.e_admin() then
    if v_uid is not null then
      insert into app.acessos_negados (user_id, caminho)
      values (v_uid, 'suporte.mensagem_admin_enviar');
    end if;

    return jsonb_build_object(
      'ok', false,
      'codigo', 'nao_admin',
      'chave_i18n', 'erros.nao_admin'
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
  where c.id = p_conversa_id
  for update;

  if not found then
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
    'admin',
    v_uid,
    v_texto,
    v_agora
  )
  returning id into v_mensagem_id;

  update app.conversas
  set estado = 'aberta',
      encerrada_em = null,
      ultima_mensagem_de = 'admin',
      ultima_mensagem_em = v_agora,
      vista_pelo_admin_em = v_agora
  where id = v_conversa.id;

  return jsonb_build_object(
    'ok', true,
    'mensagem_id', v_mensagem_id,
    'estado_conversa', 'aberta',
    'criado_em', v_agora
  );
end;
$$;

revoke all on function public.suporte_mensagem_admin_enviar(uuid, text) from public, anon;
grant execute on function public.suporte_mensagem_admin_enviar(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 3. RPC public.suporte_conversa_encerrar(p_conversa_id)
--    SECURITY DEFINER; confirma app.e_admin() (INV-4, AD-38).
--    Idempotente e não exclui nenhuma mensagem (AD-41).
-- -----------------------------------------------------------------------------
create or replace function public.suporte_conversa_encerrar(
  p_conversa_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_conversa app.conversas%rowtype;
  v_agora timestamptz := now();
begin
  if v_uid is null or not app.e_admin() then
    if v_uid is not null then
      insert into app.acessos_negados (user_id, caminho)
      values (v_uid, 'suporte.conversa_encerrar');
    end if;

    return jsonb_build_object(
      'ok', false,
      'codigo', 'nao_admin',
      'chave_i18n', 'erros.nao_admin'
    );
  end if;

  select * into v_conversa
  from app.conversas c
  where c.id = p_conversa_id
  for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'acesso_negado',
      'chave_i18n', 'erros.acesso_negado'
    );
  end if;

  if v_conversa.estado = 'encerrada' then
    return jsonb_build_object(
      'ok', true,
      'estado', 'encerrada',
      'encerrada_em', v_conversa.encerrada_em
    );
  end if;

  update app.conversas
  set estado = 'encerrada',
      encerrada_em = v_agora
  where id = v_conversa.id;

  return jsonb_build_object(
    'ok', true,
    'estado', 'encerrada',
    'encerrada_em', v_agora
  );
end;
$$;

revoke all on function public.suporte_conversa_encerrar(uuid) from public, anon;
grant execute on function public.suporte_conversa_encerrar(uuid) to authenticated;
