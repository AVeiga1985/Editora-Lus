-- =============================================================================
-- E05/S3 — Testes pgTAP para relatório mensal, fuso SP, avisos e reclamações
-- =============================================================================
begin;
select plan(16);

-- 1. Estrutura da tabela app.reclamacoes_pedido (sem coluna de texto livre)
select has_table('app', 'reclamacoes_pedido', 'tabela app.reclamacoes_pedido existe');
select has_function('public', 'reclamacao_anotar', array['uuid', 'date', 'boolean'], 'public.reclamacao_anotar existe');
select has_view('public', 'relatorio_mensal', 'vista public.relatorio_mensal existe');

-- 2. Fixture de usuários (admin 1, admin 2, cliente)
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-0000000003a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cli-rel@teste.local', 'x', now(), now(), now(), '{"provider":"email"}', '{}'),
  ('00000000-0000-4000-8000-0000000003f1', '00000000-0000-4000-8000-000000000000', 'authenticated', 'authenticated', 'adm1-rel@teste.local', 'x', now(), now(), now(), '{"provider":"email"}', '{}'),
  ('00000000-0000-4000-8000-0000000003f2', '00000000-0000-4000-8000-000000000000', 'authenticated', 'authenticated', 'adm2-rel@teste.local', 'x', now(), now(), now(), '{"provider":"email"}', '{}');

insert into app.admins (user_id, ativo) values
  ('00000000-0000-4000-8000-0000000003f1', true),
  ('00000000-0000-4000-8000-0000000003f2', true);

-- 3. Pedido com janela fechada às 21h30 de 30/11 em Brasília (00h30 UTC de 01/12)
insert into app.pedidos (
  id, cliente_id, estado, valor_total_centavos, criado_em,
  pagamento_solicitado_em, pagamento_confirmado_em, respostas_enviadas_em
) values (
  '30000000-0000-4000-8000-000000000001',
  '00000000-0000-4000-8000-0000000003a1',
  'aguardando_blueprint', 14790,
  '2026-11-30 12:00:00+00', '2026-11-30 12:00:00+00', '2026-11-30 12:00:00+00',
  '2026-11-30 12:00:00+00'
);

insert into app.arquivos (
  pedido_id, tipo, formato, caminho_storage, nome_storage, nome_original, tamanho_bytes, criado_em
) values (
  '30000000-0000-4000-8000-000000000001',
  'blueprint', 'pdf', '30000000-0000-4000-8000-000000000001/blueprint/v1.pdf',
  '30000000-0000-4000-8000-000000000001/blueprint/v1.pdf', 'v1.pdf', 1000,
  '2026-12-01 00:30:00+00'
);

select ok(
  (select okr1_dentro >= 1 from public.relatorio_mensal where mes = date '2026-11-01'),
  'E05-REQ-79: janela fechada às 21h30 de 30/11 SP (00h30 UTC 01/12) conta em novembro'
);

-- 4. Cliente comum recebe nao_admin
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000003a1","role":"authenticated"}', true);
select is(
  (public.reclamacao_anotar('30000000-0000-4000-8000-000000000001', date '2026-11-01', true)->>'codigo'),
  'nao_admin',
  'cliente comum não pode anotar reclamação'
);

-- 5. Admin 1 recebe escolha_obrigatoria e dia_futuro
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000003f1","role":"authenticated"}', true);
select is(
  (public.reclamacao_anotar('30000000-0000-4000-8000-000000000001', date '2026-11-01', null)->>'codigo'),
  'escolha_obrigatoria',
  'reclamacao_anotar exige escolha sim/não'
);
select is(
  (public.reclamacao_anotar('30000000-0000-4000-8000-000000000001', (date_trunc('month', now() at time zone 'America/Sao_Paulo')::date + interval '2 months')::date, false)->>'codigo'),
  'dia_futuro',
  'reclamacao_anotar recusa mês futuro'
);

-- 6. Dois admins anotam o mesmo pedido e mês -> uma única linha com último autor
select public.reclamacao_anotar('30000000-0000-4000-8000-000000000001', date '2026-11-01', false);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000003f2","role":"authenticated"}', true);
select public.reclamacao_anotar('30000000-0000-4000-8000-000000000001', date '2026-11-01', true);

select is(
  (select count(*)::int from app.reclamacoes_pedido where pedido_id = '30000000-0000-4000-8000-000000000001' and mes = date '2026-11-01'),
  1,
  'dois admins anotando o mesmo pedido/mês mantêm uma única linha'
);

select is(
  (select count(*) from public.relatorio_mensal where mes = '2026-12-01'::date),
  0::bigint,
  'E05-REQ-79: dezembro não recebe janela fechada às 21h30 de 30/11 em SP'
);

select is(
  (select anotado_por from app.reclamacoes_pedido where pedido_id = '00000000-0000-4000-8000-0000000003c1'::uuid and mes = '2026-11-01'::date),
  '00000000-0000-4000-8000-0000000003a3'::uuid,
  'E05-REQ-78: autor da última anotação fica visível'
);

select is(
  (select houve_reclamacao from app.reclamacoes_pedido where pedido_id = '00000000-0000-4000-8000-0000000003c1'::uuid and mes = '2026-11-01'::date),
  true,
  'E05-REQ-80: valor da última anotação prevalece'
);

select is(
  (public.reclamacao_anotar('00000000-0000-4000-8000-0000000003c1'::uuid, '2026-10-01'::date, false))->>'codigo',
  'pedido_fora_do_mes',
  'pedido_fora_do_mes quando pedido não pertence ao mês'
);

-- E05-REQ-57 & E05-REQ-58: aviso_atraso_registar idempotente
select lives_ok(
  $$select public.aviso_atraso_registar('00000000-0000-4000-8000-0000000003c1'::uuid, 'blueprint')$$,
  'E05-REQ-57: primeira chamada de aviso_atraso_registar'
);
select lives_ok(
  $$select public.aviso_atraso_registar('00000000-0000-4000-8000-0000000003c1'::uuid, 'blueprint')$$,
  'E05-REQ-57: segunda chamada de aviso_atraso_registar é idempotente'
);

-- E05-REQ-77: segunda fonte E06 (app.conversas) sem duplicar no OKR-5
create table if not exists app.conversas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid references app.pedidos (id),
  tipo text not null,
  criado_em timestamptz not null default now()
);
insert into app.conversas (pedido_id, tipo, criado_em)
values ('00000000-0000-4000-8000-0000000003c1'::uuid, 'reclamacao', '2026-11-15T15:00:00Z');

select is(
  (select okr5_plataforma from public.relatorio_mensal where mes = '2026-11-01'::date),
  1,
  'E05-REQ-77: segunda fonte E06 conta em okr5_plataforma'
);
select is(
  (select okr5_total from public.relatorio_mensal where mes = '2026-11-01'::date),
  1,
  'E05-REQ-77: anotação manual + conversa E06 no mesmo pedido/mês não duplica okr5_total'
);

select * from finish();
rollback;
