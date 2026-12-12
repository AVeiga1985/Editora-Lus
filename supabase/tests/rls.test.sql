begin;

-- =============================================================================
-- Suíte de RLS — isolamento entre dois clientes e um administrador
-- =============================================================================
-- Story E01/S1, verificação da tabela "Invariants": INV-1 (leitura), INV-2 e
-- INV-3 (escrita), INV-4 (autoridade do admin, REQ-54) e o catálogo público
-- (AD-19, AD-22).
--
-- Como corre: `npm run test:sql` aplica esta suíte numa transação e desfaz tudo
-- no fim (ver `scripts/test-sql.mjs`). Precisa de um Postgres com as migrações
-- aplicadas, `SUPABASE_DB_URL` e da extensão `pgtap`.
--
-- Três sessões:
--   cliente A  (auth.uid() = ⬦a1)
--   cliente B  (auth.uid() = ⬦a2)
--   admin      (auth.uid() = ⬦f1, com linha ativa em app.admins)
-- O papel Postgres é o de `authenticated` em todas — é isso que prova a RLS:
-- as GRANTs são de `authenticated`, a diferença entre ver e não ver é a política.
-- =============================================================================

create extension if not exists pgtap;

select plan(54);

-- -----------------------------------------------------------------------------
-- Preparação (rolada para trás no fim)
-- -----------------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cliente-a@teste.local', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"nome":"Ana","sobrenome":"Lima"}'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cliente-b@teste.local', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{"nome":"Beto","sobrenome":"Souza"}'),
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@teste.local', 'x', now(), now(), now(), '{"provider":"email","providers":["email"]}', '{}')
on conflict (id) do nothing;

insert into app.admins (user_id, ativo) values ('00000000-0000-4000-8000-0000000000f1', true)
on conflict (user_id) do update set ativo = true;

-- Pedidos: A tem um concluído (para a revisão) e um pendente; B tem um
-- pendente. O de A leva `pagamento_confirmado_em` para a prova da REQ-54.
insert into app.pedidos (id, cliente_id, estado, valor_total_centavos, pagamento_confirmado_em)
values
  ('10000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', 'concluido', 9700, now()),
  ('10000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-8000-0000000000a1', 'pendente', 9700, null),
  ('10000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a2', 'pendente', 19700, null)
on conflict (id) do nothing;

insert into app.pedido_itens (pedido_id, servico_id, nome_chave, valor_centavos, prazo_horas)
select p.id, s.id, s.nome_chave, s.valor_centavos, s.prazo_horas
from public.pedidos p
join app.servicos s on s.secao = 'catalogo' and s.nome_chave = 'design_capa_contracapa'
where p.id in ('10000000-0000-4000-8000-0000000000a1', '10000000-0000-4000-8000-0000000000a2')
  and not exists (select 1 from app.pedido_itens i where i.pedido_id = p.id);

-- Metadados dos dois comprovantes do cliente A: um do pedido já pago e outro
-- do pendente. `nome_storage` é o que a política de Storage compara.
insert into app.arquivos (id, pedido_id, tipo, formato, caminho_storage, nome_storage)
values
  ('20000000-0000-4000-8000-0000000000a1', '10000000-0000-4000-8000-0000000000a1', 'comprovante', 'pdf', 'comprovantes/00000000-0000-4000-8000-0000000000a1/10000000-0000-4000-8000-0000000000a1/comprovante.pdf', '00000000-0000-4000-8000-0000000000a1/10000000-0000-4000-8000-0000000000a1/comprovante.pdf'),
  ('20000000-0000-4000-8000-0000000000a3', '10000000-0000-4000-8000-0000000000a3', 'comprovante', 'pdf', 'comprovantes/00000000-0000-4000-8000-0000000000a1/10000000-0000-4000-8000-0000000000a3/comprovante.pdf', '00000000-0000-4000-8000-0000000000a1/10000000-0000-4000-8000-0000000000a3/comprovante.pdf')
on conflict (id) do nothing;

insert into app.revisoes (pedido_id, cliente_id, nota, comentario)
values ('10000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', 5, 'Revisão do cliente A')
on conflict (pedido_id) do nothing;

-- -----------------------------------------------------------------------------
-- 1. O papel anónimo (AD-19, AD-22)
-- -----------------------------------------------------------------------------
set local role anon;

select is(
  (select count(*)::int from app.servicos where secao = 'catalogo'),
  11,
  'anon lê os 11 vendáveis'
);

select is(
  (select count(*)::int from app.servicos where secao = 'consulta'),
  8,
  'anon lê as 8 consultáveis'
);

select is(
  (select count(*)::int from app.servicos where not publicado),
  0,
  'anon não vê serviços despublicados'
);

select throws_ok(
  'select 1 from public.profiles',
  '42501',
  null,
  'anon não tem GRANT de leitura em app.profiles'
);

select throws_ok(
  'select 1 from public.pedidos',
  '42501',
  null,
  'anon não tem GRANT de leitura em app.pedidos'
);

-- As portas de serviço (`acesso_negado_registar`, `admin_estado`,
-- `admin_semear`) são `security definer` e só a service role as executa; sem
-- isso, o schema `app` teria de estar exposto no PostgREST.
select throws_ok(
  'select public.admin_semear(gen_random_uuid())',
  '42501',
  null,
  'anon não alcança a porta de serviço admin_semear'
);

reset role;

-- -----------------------------------------------------------------------------
-- 2. Cliente A — só vê o que é seu (INV-1)
-- -----------------------------------------------------------------------------
-- `set local role authenticated` é obrigatório: sem ele a sessão volta a ser a
-- do dono da ligação (que ignora a RLS) e as verificações seguintes passariam
-- a ler todas as linhas.
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}';

select is(
  (select count(*)::int from public.profiles),
  1,
  'cliente A vê um perfil: o próprio'
);

-- O cliente autenticado também não tem a porta: a service role é a única.
select throws_ok(
  'select public.acesso_negado_registar(null, null, ''/admin'', null, null)',
  '42501',
  null,
  'authenticated não alcança a porta de serviço acesso_negado_registar'
);

select is(
  (select email from public.profiles),
  'cliente-a@teste.local',
  'o perfil visível é o do cliente A'
);

-- O cliente A tem dois pedidos (`…a1` concluído e `…a3` pendente, este último
-- para o caso REQ-54 do comprovante). O que a RLS garante é que nenhum deles é
-- do cliente B.
select is(
  (select count(*)::int from public.pedidos),
  2,
  'cliente A vê os seus dois pedidos'
);

select is(
  (select count(*)::int from public.pedidos where cliente_id <> '00000000-0000-4000-8000-0000000000a1'),
  0,
  'nenhum dos pedidos visíveis é de outro cliente'
);

select is(
  (select id::text from public.pedidos where estado = 'concluido'),
  '10000000-0000-4000-8000-0000000000a1',
  'o pedido concluído visível é o do cliente A'
);

select is(
  (select count(*)::int from public.pedido_itens),
  1,
  'cliente A vê um item: o do seu pedido'
);

select is(
  (select count(*)::int from app.revisoes),
  1,
  'cliente A vê a própria revisão'
);

-- `app.admins` não tem GRANT para `authenticated`: o cliente nem consegue
-- contar linhas — o isolamento é mais forte do que uma política.
select throws_ok(
  'select count(*) from app.admins',
  '42501',
  null,
  'cliente A não lê a tabela de admins'
);

select is(
  (select app.e_admin()),
  false,
  'cliente A não é admin'
);

-- A GRANT existe (o admin tem de conseguir ler a fila), mas a única política da
-- tabela é `app.e_admin()`: o cliente recebe zero linhas, não um erro.
select is(
  (select count(*)::int from app.acessos_negados),
  0,
  'cliente A não lê os acessos negados (a política é só do admin)'
);

-- Escrita: o cliente A não tem GRANT direto em `profiles` nem em `pedidos`.
select throws_ok(
  'update app.profiles set nome = ''Hack''',
  '42501',
  null,
  'cliente A não escreve app.profiles por SQL direto (só por RPC)'
);

select throws_ok(
  'insert into app.pedidos (cliente_id, valor_total_centavos) values (''00000000-0000-4000-8000-0000000000a1'', 100)',
  '42501',
  null,
  'cliente A não cria pedidos por SQL direto (só por RPC)'
);

-- Revisões: o cliente A escreve, mas só no próprio pedido **concluído** (o
-- pedido `…a1` já tem a sua revisão; a segunda tentativa cai na unicidade).
insert into app.revisoes (pedido_id, cliente_id, nota, comentario)
values ('10000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', 4, 'Segunda tentativa')
on conflict (pedido_id) do nothing;

select is(
  (select count(*)::int from app.revisoes),
  1,
  'a segunda revisão do mesmo pedido não entra (unique por pedido)'
);

select throws_ok(
  format(
    'insert into app.revisoes (pedido_id, cliente_id, nota) values (%L, %L, 1)',
    '10000000-0000-4000-8000-0000000000a2',
    '00000000-0000-4000-8000-0000000000a1'
  ),
  '42501',
  null,
  'cliente A não escreve revisão no pedido do cliente B'
);

select throws_ok(
  format(
    'insert into app.revisoes (pedido_id, cliente_id, nota) values (%L, %L, 1)',
    '10000000-0000-4000-8000-0000000000a1',
    '00000000-0000-4000-8000-0000000000a2'
  ),
  '42501',
  null,
  'cliente A não se faz passar pelo cliente B numa revisão'
);

-- A política só aceita pedido `concluido`: num pendente do próprio cliente, a
-- recusa é de RLS, e o código do erro é o mesmo (42501).
select throws_ok(
  format(
    'insert into app.revisoes (pedido_id, cliente_id, nota) values (%L, %L, 1)',
    '10000000-0000-4000-8000-0000000000a3',
    '00000000-0000-4000-8000-0000000000a1'
  ),
  '42501',
  null,
  'nem o dono escreve revisão num pedido ainda pendente'
);

-- REQ-54: o comprovante de um pedido pago não se escreve nem se substitui.
select throws_ok(
  format(
    'insert into storage.objects (bucket_id, name) values (%L, %L)',
    'comprovantes',
    '00000000-0000-4000-8000-0000000000a1/10000000-0000-4000-8000-0000000000a1/comprovante.pdf'
  ),
  '42501',
  null,
  'o cliente dono não substitui o comprovante de um pedido com pagamento confirmado'
);

-- O mesmo cliente, num pedido sem pagamento confirmado, escreve: a política
-- não é uma parede, é uma condição.
select lives_ok(
  format(
    'insert into storage.objects (bucket_id, name) values (%L, %L)',
    'comprovantes',
    '00000000-0000-4000-8000-0000000000a1/10000000-0000-4000-8000-0000000000a3/novo.pdf'
  ),
  'o cliente anexa o comprovante de um pedido ainda por pagar'
);

-- -----------------------------------------------------------------------------
-- 3. Cliente B — o outro lado do isolamento (INV-1)
-- -----------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}';

select is(
  (select count(*)::int from public.profiles),
  1,
  'cliente B vê um perfil: o próprio'
);

select is(
  (select email from public.profiles),
  'cliente-b@teste.local',
  'o perfil visível é o do cliente B'
);

select is(
  (select count(*)::int from public.pedidos),
  1,
  'cliente B vê um pedido: o seu'
);

select is(
  (select count(*)::int from public.pedido_itens),
  1,
  'cliente B vê um item: o do seu pedido'
);

select is(
  (select count(*)::int from app.revisoes),
  0,
  'cliente B não vê a revisão do cliente A enquanto não for publicada'
);

select is(
  (select app.e_admin()),
  false,
  'cliente B não é admin'
);

-- -----------------------------------------------------------------------------
-- 4. Admin — vê tudo e é o único a ler a fila de acessos negados (INV-3, INV-4)
-- -----------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000f1","role":"authenticated"}';

select is(
  (select app.e_admin()),
  true,
  'o admin reconhece-se pela linha ativa em app.admins'
);

-- Só as três contas do fixture: a base gerida pode ter a conta do admin
-- semeada, e essa linha não é desta transação. O que se prova é que o admin vê
-- os três perfis do teste, incluindo o do cliente B.
select is(
  (select count(*)::int from public.profiles
    where user_id in (
      '00000000-0000-4000-8000-0000000000a1',
      '00000000-0000-4000-8000-0000000000a2',
      '00000000-0000-4000-8000-0000000000f1'
    )),
  3,
  'o admin vê os três perfis'
);

select is(
  (select count(*)::int from public.pedidos),
  3,
  'o admin vê os três pedidos: dois do cliente A e um do cliente B'
);

select is(
  (select count(*)::int from public.pedido_itens),
  2,
  'o admin vê os itens dos dois pedidos'
);

select is(
  (select count(*)::int from app.revisoes),
  1,
  'o admin vê as revisões ainda não publicadas'
);

select is(
  (select count(*)::int from app.acessos_negados),
  0,
  'o admin lê app.acessos_negados (vazia nesta transação)'
);

select throws_ok(
  'update app.servicos set valor_centavos = 1',
  '42501',
  null,
  'o admin também não escreve o catálogo por SQL direto: a escrita é a RPC public.servico_atualizar'
);

-- -----------------------------------------------------------------------------
-- 5. RPCs de perfil — validação no servidor (REQ-43..REQ-50)
-- -----------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}';

select is(
  (perfil_completar('Ana', 'Lima', '(11) 98765-4321') ->> 'codigo'),
  'cadastro_completo',
  'public.perfil_completar aceita o telefone com máscara e grava o cadastro'
);

select is(
  (select telefone from public.profiles),
  '+5511987654321',
  'o telefone fica em E.164'
);

select is(
  (select cadastro_completo from public.profiles),
  true,
  'cadastro_completo passa a verdadeiro'
);

select is(
  (perfil_completar('', 'Lima', '(11) 98765-4321') ->> 'codigo'),
  'nome_incompleto',
  'public.perfil_completar recusa o nome vazio'
);

select is(
  (perfil_completar('Ana', 'Lima', '123') ->> 'codigo'),
  'telefone_invalido',
  'public.perfil_completar recusa um telefone que não é brasileiro'
);

select is(
  (perfil_atualizar(null, null, null, 'es') ->> 'codigo'),
  'perfil_atualizado',
  'public.perfil_atualizar grava só o idioma quando os outros campos vêm a null'
);

select is(
  (select idioma from public.profiles),
  'es',
  'o idioma ficou em espanhol'
);

select is(
  (select email from public.profiles),
  'cliente-a@teste.local',
  'nenhuma RPC toca no e-mail'
);

select is(
  (perfil_atualizar(null, null, null, 'fr') ->> 'codigo'),
  'idioma_invalido',
  'public.perfil_atualizar recusa um idioma que não é pt/en/es'
);

select is(
  (perfil_atualizar('Ana', null, null, null) ->> 'codigo'),
  'perfil_atualizado',
  'public.perfil_atualizar muda o nome sem tocar nos restantes campos'
);

select is(
  (select nome from public.profiles),
  'Ana',
  'o nome novo ficou gravado'
);

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}';

-- Cliente B tenta escrever o perfil de A: a RPC só alcança a linha de quem
-- tem sessão, por isso o que muda é o perfil de B — nunca o de A.
select is(
  (perfil_atualizar('Intruso', null, null, null) ->> 'codigo'),
  'perfil_atualizado',
  'public.perfil_atualizar não recusa a chamada, mas grava só na linha da sessão'
);

select is(
  (select email from public.profiles),
  'cliente-b@teste.local',
  'depois da atualização do cliente A, o cliente B continua a ver o próprio perfil'
);

select is(
  (select nome from public.profiles where user_id = '00000000-0000-4000-8000-0000000000a1'),
  null,
  'o cliente B não alcança o perfil do cliente A'
);

set local role service_role;

select is(
  (select nome from public.profiles where user_id = '00000000-0000-4000-8000-0000000000a1'),
  'Ana',
  'a escrita do cliente B não tocou no nome do cliente A'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}';

select is(
  (select app.e_admin()),
  false,
  'o cliente B não herda a autoridade do admin'
);

reset role;

select * from finish();

rollback;
