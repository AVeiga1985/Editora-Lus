-- -----------------------------------------------------------------------------
-- Portas de serviço: o que só o servidor faz, sem expor o schema `app`.
-- -----------------------------------------------------------------------------
-- Duas operações nunca nascem num browser: semear o primeiro admin e registar
-- uma visita negada a `/admin`. A tentação era pôr `app` na lista de schemas
-- expostos do PostgREST; a superfície fica antes em `public`, com três funções
-- `security definer` que **só a service role** executa. Assim o PostgREST
-- continua a mostrar o que a app usa — as vistas e as RPCs finas — e `app`
-- fica onde sempre esteve: dentro da base.
--
-- Porque não se expõe `app`: o schema guarda 16 tabelas e 29 políticas; expô-lo
-- dava ao anon e ao authenticated uma porta a mais para tentar. A RLS fecharia,
-- mas a superfície mínima é mais fácil de provar e de auditar.

-- 1. A nota de auditoria da negação de `/admin` (REQ-28, AD-7).
create or replace function public.acesso_negado_registar(
  p_user_id uuid,
  p_email text,
  p_caminho text,
  p_user_agent text,
  p_ip text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into app.acessos_negados (user_id, email, caminho, user_agent, ip)
  values (p_user_id, p_email, p_caminho, p_user_agent, p_ip);
$$;

revoke all on function public.acesso_negado_registar(uuid, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.acesso_negado_registar(uuid, text, text, text, text)
  to service_role;

-- 2. A semente pergunta se a linha de admin já existe (npm run seed --check).
create or replace function public.admin_estado(p_user_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select coalesce((select ativo from app.admins where user_id = p_user_id), false);
$$;

revoke all on function public.admin_estado(uuid) from public, anon, authenticated;
grant execute on function public.admin_estado(uuid) to service_role;

-- 3. A semente promove a conta a admin. `senha_trocada_em` fica de fora de
--    propósito: se a linha já existe, uma data de troca já gravada não se
--    reescreve porque se voltou a correr a semente.
create or replace function public.admin_semear(p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_user_id is null then
    return 'dados_invalidos';
  end if;

  insert into app.admins (user_id, ativo)
  values (p_user_id, true)
  on conflict (user_id) do update set ativo = true;

  return 'ok';
end;
$$;

revoke all on function public.admin_semear(uuid) from public, anon, authenticated;
grant execute on function public.admin_semear(uuid) to service_role;
