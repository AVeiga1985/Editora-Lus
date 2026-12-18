-- Verificação do code review de 2026-12-17 da história 1.1.
--
-- Corre com `npm run verificar:review`, que aplica todas as migrações numa
-- transação, executa este bloco e desfaz tudo. O bloco **não** abre transação
-- própria: é o arnês (`scripts/_testes-sql.mjs`) que a governa. Cada ponto
-- falha com `raise exception` e a mensagem é o relatório.
--
-- Um bloco de teste, e não linhas no `rls.test.sql`, porque o `verificar:sql`
-- deixa correr uma parte do SQL **no ponto pedido** da migração: é assim que
-- uma verificação de uma migração N não corre já com a migração N+1 aplicada.
do $$
declare
  v_ok boolean;
  v_n int;
  v_email text;
  v_user uuid;
begin
  -- F2: o expurgo não toca em admins.
  select prosrc like '%app.admins%' into v_ok
    from pg_proc where proname = 'expurgar_sem_pagamento';
  if not v_ok then
    raise exception 'F2: expurgar_sem_pagamento não exclui app.admins';
  end if;

  -- F5: o trigger do rasto só regista quem foi expurgado.
  select prosrc like '%expurgado_em is not null%' into v_ok
    from pg_proc where proname = 'a_registar_expurgo';
  if not v_ok then
    raise exception 'F5: a_registar_expurgo não filtra por expurgado_em';
  end if;

  -- F6: a mudança de e-mail acompanha o perfil.
  select count(*) into v_n from pg_trigger
   where tgname = 'on_auth_user_email_changed' and not tgisinternal;
  if v_n <> 1 then
    raise exception 'F6: falta o trigger on_auth_user_email_changed';
  end if;

  -- F1: a política de insert das revisões fixa publicada = false.
  select coalesce(with_check, '') like '%publicada = false%' into v_ok
    from pg_policies
   where schemaname = 'app' and tablename = 'revisoes'
     and policyname = 'revisoes: dono cria no seu pedido';
  if not v_ok then
    raise exception 'F1: a política de revisões não fixa publicada = false';
  end if;

  -- F33: um evento pertence a um pedido ou a uma consulta.
  select count(*) into v_n from pg_constraint
   where conname = 'pedido_eventos_um_destino';
  if v_n <> 1 then
    raise exception 'F33: falta o check pedido_eventos_um_destino';
  end if;

  -- F32: as chaves do autor não bloqueiam a saída do admin.
  select count(*) into v_n from pg_constraint
   where contype = 'f' and confrelid = 'app.admins'::regclass
     and confdeltype = 'n';
  if v_n <> 2 then
    raise exception 'F32: chaves do autor sem on delete set null (%)', v_n;
  end if;

  -- F34: as políticas de admin têm grant.
  select has_table_privilege('authenticated', 'app.contas_expurgadas', 'select')
     and has_table_privilege('authenticated', 'app.notificacoes', 'select')
     and has_table_privilege('authenticated', 'app.admins', 'select') into v_ok;
  if not v_ok then
    raise exception 'F34: falta o grant de select nas tabelas de admin';
  end if;

  -- F4: conta_expurgada é só da service role.
  if has_function_privilege('anon', 'public.conta_expurgada(text)', 'execute')
     or has_function_privilege('authenticated', 'public.conta_expurgada(text)', 'execute') then
    raise exception 'F4: conta_expurgada ainda é executável por anon/authenticated';
  end if;
  if not has_function_privilege('service_role', 'public.conta_expurgada(text)', 'execute') then
    raise exception 'F4: conta_expurgada deixou de ser executável pela service role';
  end if;

  -- F6 (comportamento): um e-mail novo em auth.users chega ao perfil; uma
  -- conta apagada por fora não deixa rasto em contas_expurgadas.
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
  values (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'muda-email@verificar.local', 'x', now(), now(), now(), '{"provider":"email"}', '{}')
  returning id into v_user;

  update auth.users set email = 'novo-email@verificar.local' where id = v_user;
  select email into v_email from app.profiles where user_id = v_user;
  if v_email is distinct from 'novo-email@verificar.local' then
    raise exception 'F6: o perfil ficou com % depois da mudança de e-mail', coalesce(v_email, '(nulo)');
  end if;

  delete from auth.users where id = v_user;
  select count(*) into v_n from app.contas_expurgadas where user_id = v_user;
  if v_n <> 0 then
    raise exception 'F5: uma conta apagada fora do expurgo ficou no rasto';
  end if;

  raise exception 'OK: os oito pontos do code review estão na base';
end $$;
