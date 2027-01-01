-- =============================================================================
-- E06/S2 — Testes SQL da caixa de entrada do admin (Suporte em plataforma)
-- Verifica: suporte_contagens, suporte_mensagem_admin_enviar,
--           suporte_conversa_encerrar (idempotente, sem excluir mensagens),
--           reabertura pelo cliente e pelo admin, e negações nao_admin em
--           app.acessos_negados (INV-1, INV-2, INV-4, AD-38..41).
-- =============================================================================
begin;

create extension if not exists pgtap;
select plan(17);

-- Preparar utilizadores de teste: cliente, admin ativo e admin desativado
insert into auth.users (id, email)
values
  ('00000000-0000-0000-0000-00000000e621', 'cliente-e06s2@example.test'),
  ('00000000-0000-0000-0000-00000000e622', 'admin-ativo-e06s2@example.test'),
  ('00000000-0000-0000-0000-00000000e623', 'admin-inativo-e06s2@example.test')
on conflict (id) do nothing;

insert into app.profiles (user_id, nome)
values
  ('00000000-0000-0000-0000-00000000e621', 'Cliente E06S2'),
  ('00000000-0000-0000-0000-00000000e622', 'Admin Ativo E06S2'),
  ('00000000-0000-0000-0000-00000000e623', 'Admin Inativo E06S2')
on conflict (user_id) do nothing;

insert into app.admins (user_id, ativo)
values
  ('00000000-0000-0000-0000-00000000e622', true),
  ('00000000-0000-0000-0000-00000000e623', false)
on conflict (user_id) do update set ativo = excluded.ativo;

-- 1. Cliente cria uma conversa
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000e621","role":"authenticated"}';

select is(
  (public.suporte_conversa_criar('Dúvida sobre prazo', 'duvida', null, 'Quando fica pronto?') ->> 'ok')::boolean,
  true,
  'cliente cria conversa'
);

-- Guardar id da conversa em tabela temporária
reset role;
create temp table _ctx_e06s2 (conversa_id uuid not null);
grant select on _ctx_e06s2 to authenticated;
insert into _ctx_e06s2
select id from app.conversas
where user_id = '00000000-0000-0000-0000-00000000e621'
order by criado_em desc limit 1;

-- 2. Admin vê novas_para_admin = 1
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000e622","role":"authenticated"}';

select is(
  (select novas_para_admin from public.suporte_contagens),
  1,
  'suporte_contagens conta conversa nova para admin'
);

-- 3. Admin abre a conversa -> novas_para_admin zera
select is(
  (public.suporte_conversa_abrir((select conversa_id from _ctx_e06s2)) ->> 'ok')::boolean,
  true,
  'admin abre conversa'
);

select is(
  (select novas_para_admin from public.suporte_contagens),
  0,
  'abrir pelo admin zera novas_para_admin'
);

-- 4. Admin responde -> texto vazio falha
select is(
  public.suporte_mensagem_admin_enviar((select conversa_id from _ctx_e06s2), '   ') ->> 'codigo',
  'texto_obrigatorio',
  'resposta vazia do admin devolve texto_obrigatorio'
);

-- 5. Admin responde com texto válido -> nova_para_cliente = true
select is(
  (public.suporte_mensagem_admin_enviar((select conversa_id from _ctx_e06s2), 'Fica pronto em até 24h.') ->> 'ok')::boolean,
  true,
  'admin envia resposta válida'
);

select is(
  (select nova_para_cliente from public.conversas_lista where conversa_id = (select conversa_id from _ctx_e06s2)),
  true,
  'resposta do admin acende nova_para_cliente'
);

-- 6. Admin encerra conversa -> idempotente e mantém mensagens
select is(
  public.suporte_conversa_encerrar((select conversa_id from _ctx_e06s2)) ->> 'estado',
  'encerrada',
  'admin encerra conversa'
);

select is(
  public.suporte_conversa_encerrar((select conversa_id from _ctx_e06s2)) ->> 'estado',
  'encerrada',
  'encerrar conversa já encerrada é idempotente'
);

reset role;
select is(
  (select count(*)::integer from app.conversas_mensagens where conversa_id = (select conversa_id from _ctx_e06s2)),
  2,
  'encerrar não exclui mensagens'
);

-- 7. Reabertura pelo admin via suporte_mensagem_admin_enviar
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000e622","role":"authenticated"}';

select is(
  public.suporte_mensagem_admin_enviar((select conversa_id from _ctx_e06s2), 'Complementando a resposta.') ->> 'estado_conversa',
  'aberta',
  'admin responder a conversa encerrada reabre internamente'
);

-- 8. Cliente comum e admin desativado são recusados com nao_admin e gravam acessos_negados
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000e621","role":"authenticated"}';
select is(
  public.suporte_mensagem_admin_enviar((select conversa_id from _ctx_e06s2), 'Tentativa indevida') ->> 'codigo',
  'nao_admin',
  'cliente comum não pode enviar como admin'
);

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000e623","role":"authenticated"}';
select is(
  public.suporte_conversa_encerrar((select conversa_id from _ctx_e06s2)) ->> 'codigo',
  'nao_admin',
  'admin desativado não pode encerrar conversa'
);

-- 9. Reabertura pelo cliente via suporte_mensagem_enviar após novo encerramento
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000e622","role":"authenticated"}';
select public.suporte_conversa_encerrar((select conversa_id from _ctx_e06s2));

set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000e621","role":"authenticated"}';
select is(
  public.suporte_mensagem_enviar((select conversa_id from _ctx_e06s2), 'Ainda tenho uma dúvida.') ->> 'estado_conversa',
  'aberta',
  'cliente responder a conversa encerrada reabre internamente'
);

reset role;
select is(
  (select encerrada_em from app.conversas where id = (select conversa_id from _ctx_e06s2)),
  null,
  'reabertura pelo cliente limpa encerrada_em'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000e622","role":"authenticated"}';
select is(
  (select novas_para_admin from public.suporte_contagens),
  1,
  'reabertura pelo cliente volta a subir novas_para_admin'
);

-- 10. Registos em app.acessos_negados (INV-4)
reset role;
select is(
  (select count(*)::integer from app.acessos_negados
    where user_id = '00000000-0000-0000-0000-00000000e621'
      and caminho = 'suporte.mensagem_admin_enviar'),
  1,
  'negação de cliente comum em suporte.mensagem_admin_enviar é registada'
);

select is(
  (select count(*)::integer from app.acessos_negados
    where user_id = '00000000-0000-0000-0000-00000000e623'
      and caminho = 'suporte.conversa_encerrar'),
  1,
  'negação de admin desativado em suporte.conversa_encerrar é registada'
);

-- RLS negativa: cliente comum não vê conversas de outro cliente nem contagens alheias
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000000003', 'role', 'authenticated')::text,
  true
);
select is(
  (select count(*) from public.conversas_lista),
  0::bigint,
  'cliente comum sem conversas vê 0 linhas em conversas_lista'
);
select is(
  (select novas_para_admin from public.suporte_contagens),
  0,
  'cliente comum vê 0 em suporte_contagens'
);

select * from finish();
rollback;
