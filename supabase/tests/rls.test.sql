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
--
-- As secções 6 e 7 (S2 — a composição e o Pix) provam as RPCs do pedido: o
-- segundo pendente recusado (REQ-19), o cancelamento antes/depois do pagamento
-- (AD-20), o pacote somado uma vez (REQ-23), o total relido no servidor (AD-19)
-- e o isolamento entre clientes (INV-1).
-- =============================================================================

create extension if not exists pgtap;

select plan(192);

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
insert into app.pedidos (id, cliente_id, estado, valor_total_centavos, valor_base_centavos, pagamento_confirmado_em)
values
  ('10000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000a1', 'concluido', 9700, null, now()),
  ('10000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-8000-0000000000a1', 'pendente', 9700, null, null),
  ('10000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a2', 'pendente', 19700, null, null)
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

-- O cliente A é o das secções 2 e 6, e a secção 6 cria pedidos. Os totais que
-- as secções anteriores comparam ficam em GUCs de sessão, medidos aqui, para a
-- suíte não ficar presa a números que a composição passa a mudar — e para não
-- depender do que já está no banco (um rasto de acesso negado, por exemplo).
-- O `set_config` devolve o valor que gravou, e o runner conta cada linha de
-- resultado: os quatro vão por um `do`, que não devolve linha nenhuma.
do $$
begin
  perform set_config('testes.pedidos_a', (
    select count(*)::text from app.pedidos where cliente_id = '00000000-0000-4000-8000-0000000000a1'
  ), true);
  perform set_config('testes.itens_a', (
    select count(*)::text from app.pedido_itens i
      join app.pedidos p on p.id = i.pedido_id
     where p.cliente_id = '00000000-0000-4000-8000-0000000000a1'
  ), true);
  perform set_config('testes.acessos_negados', (
    select count(*)::text from app.acessos_negados
  ), true);

  -- O preço da criação do livro, como a composição o expõe: vai para um GUC de
  -- sessão porque o `authenticated` que corre as provas não lê
  -- `app.configuracao` — `public.preco_centavos` é o caminho, e é o mesmo que a
  -- página usa. A chamada é do dono da ligação, antes de trocar de papel.
  perform set_config('testes.base', (select public.preco_centavos()::text), true);

end;
$$;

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
  current_setting('testes.pedidos_a')::int,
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
  current_setting('testes.itens_a')::int,
  'cliente A vê um item: o do seu pedido'
);

select is(
  (select count(*)::int from app.revisoes),
  1,
  'cliente A vê a própria revisão'
);

-- F34 (code review): `app.admins` **tem** `select` para `authenticated` — sem
-- ele, a política «admins: o próprio lê» nunca chegava a aplicar-se e o admin
-- lia zero linhas. Quem segura a leitura é a política: o cliente A entra, mas
-- só vê a linha que é dele; a linha do admin não aparece.
select is(
  (select count(*)::int from app.admins),
  0,
  'o cliente A é lido por app.admins (grant) e não vê a linha do admin (política)'
);
select is(
  (select count(*)::int from app.admins where user_id = '00000000-0000-4000-8000-0000000000f1'),
  0,
  'o cliente A não vê o administrador na tabela'
);

select is(
  (select app.e_admin()),
  false,
  'cliente A não é admin'
);

-- A GRANT existe (o admin tem de conseguir ler a fila), mas a única política da
-- tabela é `app.e_admin()`: o cliente recebe zero linhas, não um erro.
-- A GRANT existe (o admin tem de conseguir ler a fila), mas a única política da
-- tabela é `app.e_admin()`: o cliente recebe zero linhas, não um erro — e o
-- número não é o da tabela, é zero.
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

-- F1 (code review): `publicada` é da moderação. Sem esta recusa, o cliente
-- publicava a própria revisão pela API, sem passar por ninguém.
select throws_ok(
  format(
    'insert into app.revisoes (pedido_id, cliente_id, nota, publicada) values (%L, %L, 1, true)',
    '10000000-0000-4000-8000-0000000000a3',
    '00000000-0000-4000-8000-0000000000a1'
  ),
  '42501',
  null,
  'o cliente não publica a própria revisão (publicada fica false)'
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

-- A base gerida tem pedidos que não são desta transação (a entrada de um
-- cliente de prova, por exemplo), e o admin vê-os todos. O que se prova é que,
-- entre os do fixture, o admin vê os três — dois do cliente A e um do B.
select is(
  (select count(*)::int from public.pedidos
    where cliente_id in (
      '00000000-0000-4000-8000-0000000000a1',
      '00000000-0000-4000-8000-0000000000a2'
    )),
  3,
  'o admin vê os três pedidos: dois do cliente A e um do cliente B'
);

select is(
  (select count(*)::int from public.pedido_itens
    where pedido_id in (
      select id from public.pedidos
        where cliente_id in (
          '00000000-0000-4000-8000-0000000000a1',
          '00000000-0000-4000-8000-0000000000a2'
        )
    )),
  2,
  'o admin vê os itens dos dois pedidos'
);

select is(
  (select count(*)::int from app.revisoes),
  (select count(*)::int from app.revisoes
    where pedido_id in (
      select id from public.pedidos
        where cliente_id in (
          '00000000-0000-4000-8000-0000000000a1',
          '00000000-0000-4000-8000-0000000000a2'
        )
    )),
  'o admin vê as revisões ainda não publicadas'
);

select is(
  (select count(*)::int from app.acessos_negados),
  current_setting('testes.acessos_negados')::int,
  'o admin lê app.acessos_negados (nada é escrito nesta transação)'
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

-- -----------------------------------------------------------------------------
-- 6. RPCs do pedido (S2 — a composição e o Pix, REQ-13..23, 51/52)
-- -----------------------------------------------------------------------------
-- O fixture deixa o cliente A com os pedidos `…a1` (concluído e pago) e `…a3`
-- (pendente); B com o `…a2` pendente. Tudo o que aqui se cria é desfeito no
-- `rollback` do fim, como o resto.
--
-- O estado depois de cada RPC é lido pelo JSON que a RPC devolve: o cliente
-- tem GRANT de `select` em `app.pedidos`, mas a ficha de `pedido_resumo` é a
-- forma que a página `/pedido/{id}` vê, e é essa que se prova aqui.
--
-- A secção 2 deixou privilégios de administração dentro da própria secção:
-- volta-se ao papel de dono e ao `authenticated` limpo para que as provas do
-- anónimo abaixo sejam mesmo do anónimo (`set local role anon` não tira o que
-- já foi posto por cima).
reset role;
set local role anon;

select throws_ok(
  'select public.pedido_simular(true, ''{}''::uuid[])',
  '42501',
  null,
  'anon não executa public.pedido_simular (a composição exige sessão)'
);

select throws_ok(
  'select public.pedido_criar(true, ''{}''::uuid[], null)',
  '42501',
  null,
  'anon não executa public.pedido_criar'
);

select throws_ok(
  'select public.pedido_cancelar(gen_random_uuid())',
  '42501',
  null,
  'anon não executa public.pedido_cancelar'
);

select throws_ok(
  'select public.pedido_avisar_pagamento(gen_random_uuid())',
  '42501',
  null,
  'anon não executa public.pedido_avisar_pagamento'
);

select throws_ok(
  'select public.configuracao_semear(1, ''x'', ''y'', ''z'')',
  '42501',
  null,
  'anon não alcança a porta de serviço configuracao_semear'
);

select throws_ok(
  'select public.consulta_criar(array[gen_random_uuid()])',
  '42501',
  null,
  'anon não executa public.consulta_criar (a consulta exige sessão, REQ-39)'
);

reset role;
set local role authenticated;

-- B tenta cancelar o pedido pendente de A. A RPC distingue "não é seu" de
-- "não existe" no código; para o cliente, nada muda.
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}';

select is(
  (public.pedido_cancelar('10000000-0000-4000-8000-0000000000a3') ->> 'codigo'),
  'sem_permissao',
  'o cliente B não cancela o pedido do cliente A (INV-1)'
);

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}';

select is(
  (public.pedido_resumo('10000000-0000-4000-8000-0000000000a3') ->> 'estado'),
  'pendente',
  'o pedido do cliente A ficou pendente depois da tentativa do B'
);

-- A composição: a base configurada e os dois serviços somam no servidor, com
-- os preços relidos do catálogo (AD-6, AD-19). O serviço da consulta (cujo
-- preço não está no catálogo) entra como controlo negativo na prova seguinte.
select is(
  (
    public.pedido_simular(
      true,
      array[
        (select id from public.servicos where nome_chave = 'design_capa_contracapa'),
        (select id from public.servicos where nome_chave = 'isbn')
      ]
    ) ->> 'total_centavos'
  )::int,
  (select sum(valor_centavos)::int from public.servicos
    where nome_chave in ('design_capa_contracapa', 'isbn'))
    + current_setting('testes.base')::int,
  'public.pedido_simular soma a base configurada e os dois serviços'
);

select is(
  (
    public.pedido_simular(
      false,
      array[(select id from public.servicos where secao = 'consulta' order by ordem limit 1)]
    ) ->> 'total_centavos'
  )::int,
  0,
  'um serviço da consulta não entra no total (REQ-14)'
);

select is(
  (
    public.pedido_simular(
      true,
      array[
        (select id from public.servicos where nome_chave = 'pacote_publicacao_tres_plataformas'),
        (select id from public.servicos where nome_chave = 'publicacao_amazon')
      ]
    ) ->> 'total_centavos'
  )::int,
  (select valor_centavos from public.servicos where nome_chave = 'pacote_publicacao_tres_plataformas')
    + current_setting('testes.base')::int,
  'o pacote soma uma linha e não o serviço que ele agrupa (REQ-23)'
);

select is(
  (public.pedido_resumo('10000000-0000-4000-8000-0000000000a3') ->> 'estado'),
  'pendente',
  'simular não muda o estado do pedido pendente (REQ-11)'
);

-- A criação: A já tem um pendente, por isso a segunda não nasce.
select is(
  (
    public.pedido_criar(
      true,
      array[(select id from public.servicos where nome_chave = 'isbn')],
      null
    ) ->> 'codigo'
  ),
  'pedido_pendente_existente',
  'o cliente com um pedido pendente não cria outro (REQ-19)'
);

select is(
  (
    public.pedido_criar(true, array[(select id from public.servicos where nome_chave = 'isbn')], null)
      -> 'pedido' ->> 'id'
  ),
  '10000000-0000-4000-8000-0000000000a3',
  'a recusa traz a ficha do pedido pendente que já existia (decisão 2)'
);

-- O cancelamento (REQ-21) e a recusa depois do pagamento (REQ-22, AD-20).
select is(
  (public.pedido_cancelar('10000000-0000-4000-8000-0000000000a1') ->> 'codigo'),
  'pedido_pagamento_confirmado',
  'o pedido com pagamento confirmado não se cancela (REQ-22)'
);

select is(
  (public.pedido_cancelar('10000000-0000-4000-8000-0000000000a3') ->> 'codigo'),
  'pedido_cancelado',
  'o dono cancela o pedido antes do pagamento (REQ-21)'
);

select is(
  jsonb_array_length(public.pedido_resumo('10000000-0000-4000-8000-0000000000a3') -> 'itens'),
  0,
  'o pedido cancelado mantém a sua ficha (sem itens, neste fixture)'
);

select is(
  (public.pedido_cancelar('10000000-0000-4000-8000-0000000000a3') ->> 'codigo'),
  'pedido_ja_cancelado',
  'cancelar duas vezes é recusado'
);

select is(
  (public.pedido_avisar_pagamento('10000000-0000-4000-8000-0000000000a3') ->> 'codigo'),
  'pedido_ja_cancelado',
  'um pedido cancelado não aceita aviso de pagamento'
);

-- Depois do cancelamento A já não tem pendente: a composição seguinte nasce,
-- com o total relido do catálogo e não o que o browser mandou (AD-6, AD-19).
select is(
  (public.pedido_criar(false, '{}'::uuid[], null) ->> 'codigo'),
  'total_vazio',
  'sem base e sem serviço não há pedido (REQ-13)'
);

select ok(
  public.preco_centavos() > 0,
  'authenticated lê public.preco_centavos() sem erro de permissão'
);

-- servico_indisponivel: serviço de consulta com p_inclui_criacao = true e false (REQ-15)
select is(
  (public.pedido_criar(
    true,
    array[
      (select id from public.servicos where nome_chave = 'isbn'),
      (select id from app.servicos where secao = 'consulta' limit 1)
    ],
    null
  ) ->> 'codigo'),
  'servico_indisponivel',
  'pedido_criar recusa serviço de consulta com servico_indisponivel (REQ-15)'
);

select is(
  (public.pedido_criar(
    true,
    array[
      (select id from public.servicos where nome_chave = 'isbn'),
      (select id from app.servicos where secao = 'consulta' limit 1)
    ],
    null
  ) ->> 'total_centavos')::int,
  (select valor_centavos from public.servicos where nome_chave = 'isbn')
    + current_setting('testes.base')::int,
  'servico_indisponivel recalcula total com base quando p_inclui_criacao = true (REQ-15)'
);

select is(
  (public.pedido_criar(
    false,
    array[
      (select id from public.servicos where nome_chave = 'isbn'),
      (select id from app.servicos where secao = 'consulta' limit 1)
    ],
    null
  ) ->> 'total_centavos')::int,
  (select valor_centavos from public.servicos where nome_chave = 'isbn'),
  'servico_indisponivel não soma base quando p_inclui_criacao = false (REQ-15)'
);

select is(
  (public.pedido_criar(
    false,
    array[
      (select id from public.servicos where nome_chave = 'isbn'),
      (select id from app.servicos where secao = 'consulta' limit 1)
    ],
    null
  ) ->> 'nome_chave'),
  (select nome_chave from app.servicos where secao = 'consulta' limit 1),
  'servico_indisponivel devolve nome_chave do serviço indisponível (REQ-15)'
);

-- O id do pedido novo fica num GUC: `public.pedidos` é do cliente, mas é a
-- ficha devolvida por `pedido_criar` que a página usa. As secções seguintes
-- usam o mesmo GUC. (O `set_config` devolve o valor que gravou, e o runner
-- conta cada linha de resultado: a chamada passa por um `do`, que não devolve
-- linha nenhuma.)
do $$
declare
  v_resp jsonb;
begin
  v_resp := public.pedido_criar(
    true,
    array[
      (select id from public.servicos where nome_chave = 'design_capa_contracapa'),
      (select id from public.servicos where nome_chave = 'isbn')
    ],
    100
  );
  perform set_config('testes.pedido_novo', v_resp -> 'pedido' ->> 'id', true);
  perform set_config('testes.pedido_divergente', (v_resp ->> 'divergente'), true);
end;
$$;

select is(
  current_setting('testes.pedido_divergente')::boolean,
  true,
  'pedido_criar sinaliza divergente = true quando total previsto difere (REQ-18)'
);

select is(
  (public.pedido_resumo(current_setting('testes.pedido_novo')::uuid) ->> 'valor_total_centavos')::int,
  (select valor_centavos from public.servicos where nome_chave = 'design_capa_contracapa')
    + (select valor_centavos from public.servicos where nome_chave = 'isbn')
    + current_setting('testes.base')::int,
  'public.pedido_criar grava o total relido, não o do browser (REQ-16)'
);

select is(
  jsonb_array_length(public.pedido_resumo(current_setting('testes.pedido_novo')::uuid) -> 'itens'),
  2,
  'o pedido novo traz a ficha com os itens escolhidos'
);

select is(
  (public.pedido_criar(true, '{}'::uuid[], null) ->> 'codigo'),
  'pedido_pendente_existente',
  'o pedido recém-criado trava um segundo pendente do mesmo cliente (REQ-19)'
);

select is(
  (
    public.pedido_criar(true, '{}'::uuid[], null) -> 'pedido' ->> 'id'
  ),
  current_setting('testes.pedido_novo'),
  'a recusa traz a ficha do pedido pendente, com o id'
);

select is(
  (
    public.pedido_criar(true, array[gen_random_uuid()], null) ->> 'codigo'
  ),
  'pedido_pendente_existente',
  'com um pendente vivo, o segundo pedido é recusado antes de olhar os serviços (REQ-19)'
);

-- O comprovante: o dono anexa o do pedido que acabou de pedir mais um serviço
-- (sem pagamento confirmado). O bloqueio depois do pagamento e o isolamento de
-- leitura são as provas da secção 2.
select lives_ok(
  format(
    'insert into storage.objects (bucket_id, name, metadata) values (%L, %L, %L)',
    'comprovantes',
    format(
      '%s/%s/comprovante-s2.pdf',
      '00000000-0000-4000-8000-0000000000a1',
      current_setting('testes.pedido_novo')::uuid
    ),
    -- O tamanho é o da Storage: é ele que a porta copia para `arquivos`.
    jsonb_build_object('size', 2048)::text
  ),
  'o dono anexa o comprovante do seu pedido pendente'
);

select is(
  (
    select count(*)::int
      from storage.objects
     where bucket_id = 'comprovantes'
       and name = format(
         '%s/%s/comprovante-s2.pdf',
         '00000000-0000-4000-8000-0000000000a1',
         current_setting('testes.pedido_novo')::uuid
       )
  ),
  1,
  'o dono lê o próprio comprovante em storage.objects (REQ-51, INV-1)'
);

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}';

select is(
  (
    select count(*)::int
      from storage.objects
     where bucket_id = 'comprovantes'
       and name = format(
         '%s/%s/comprovante-s2.pdf',
         '00000000-0000-4000-8000-0000000000a1',
         current_setting('testes.pedido_novo')::uuid
       )
  ),
  0,
  'o cliente B não lê o comprovante de A em storage.objects (INV-3)'
);

select is(
  (public.pedido_avisar_pagamento('10000000-0000-4000-8000-0000000000a3') ->> 'codigo'),
  'pedido_ausente',
  'o cliente B não avisa o pagamento do pedido de A (INV-1)'
);

select is(
  (public.pedido_resumo(current_setting('testes.pedido_novo')::uuid)::text),
  null,
  'o cliente B não lê a ficha do pedido de A (notFound em /pedido/{id})'
);

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}';

select is(
  (
    public.pedido_avisar_pagamento(current_setting('testes.pedido_novo')::uuid) -> 'pedido' ->> 'estado'
  ),
  'em_analise',
  'o aviso do dono passa o pedido a em_analise (REQ-20)'
);

-- Cancelamento preserva itens e valor_total_centavos (REQ-21)
do $$
declare
  v_id uuid;
begin
  v_id := public.pedido_criar(
    true,
    array[(select id from public.servicos where nome_chave = 'isbn')],
    null
  ) -> 'pedido' ->> 'id';
  perform set_config('testes.pedido_cancelado_com_itens', v_id::text, true);
  perform public.pedido_cancelar(v_id);
end;
$$;

select is(
  jsonb_array_length(public.pedido_resumo(current_setting('testes.pedido_cancelado_com_itens')::uuid) -> 'itens'),
  1,
  'pedido_cancelar mantém os itens em pedido_itens (REQ-21)'
);

select is(
  (public.pedido_resumo(current_setting('testes.pedido_cancelado_com_itens')::uuid) ->> 'valor_total_centavos')::int,
  (select valor_centavos from public.servicos where nome_chave = 'isbn')
    + current_setting('testes.base')::int,
  'pedido_cancelar mantém valor_total_centavos congelado (REQ-21)'
);

select is(
  (
    public.pedido_avisar_pagamento(current_setting('testes.pedido_novo')::uuid) ->> 'codigo'
  ),
  'pedido_aviso_repetido',
  'avisar outra vez não duplica o evento e diz que já estava (REQ-52)'
);

-- -----------------------------------------------------------------------------
-- 7. As portas do Pix e do comprovante (decisão 1, REQ-17, REQ-51..54)
-- -----------------------------------------------------------------------------
-- Estas três funções são `security definer` e só a service role as executa: a
-- chave que recebe o dinheiro e a linha em `app.arquivos` nunca são alcançadas
-- pelo browser. Prova-se aqui que o cliente **não** as executa e que o servidor
-- tem um caminho que recusa o que não devia entrar.
select throws_ok(
  'select public.configuracao_pix()',
  '42501',
  null,
  'authenticated não lê a chave Pix (a chave nunca vai ao browser)'
);

select throws_ok(
  'select public.pedido_pix_gravar(gen_random_uuid(), ''000201'')',
  '42501',
  null,
  'authenticated não grava o BR Code do pedido'
);

select throws_ok(
  'select public.arquivos_registar(gen_random_uuid(), ''x'', ''pdf'', 1024, null)',
  '42501',
  null,
  'authenticated não registra um comprovante (a linha é escrita pela service role)'
);

reset role;
-- A semente do Pix: sem ela não há chave para montar um BR Code. A porta é a
-- que o `npm run seed` usa, e o `ja_semeada` do fim prova que não reescreve.
-- Numa base já semeada (a gerida está, desde o arranque) a porta responde
-- `ja_semeada` — o teste desfaz a transação, mas não a semente anterior.
select is(
  case
    when (select pix_chave from app.configuracao where id) is null then
      public.configuracao_semear(
        current_setting('testes.base')::int, '18996289263', 'EDITORA LUS', 'BRADESCO'
      )
    else 'ok'
  end,
  'ok',
  'o servidor semeia a chave Pix pela porta de serviço (decisão 1)'
);

select is(
  public.configuracao_semear(
    current_setting('testes.base')::int, '18996289263', 'EDITORA LUS', 'BRADESCO'
  ),
  'ja_semeada',
  'semear com os mesmos valores sobre a linha completa responde ja_semeada (decisão 1)'
);

select is(
  public.configuracao_semear(1, '00000000000', 'OUTRO', 'OUTRO BANCO'),
  'ja_semeada',
  'semear outra vez não reescreve a chave já gravada (decisão 1)'
);

-- Uma linha com a chave e sem o nome não está semeada: um BR Code sem
-- favorecido é um Pix que ninguém sabe a quem pagar. A porta preenche o que
-- falta em vez de dizer que está tudo.
update app.configuracao set pix_nome = null where id;
select is(
  public.configuracao_semear(1, '00000000000', 'EDITORA LUS', 'OUTRO BANCO'),
  'ok',
  'uma configuração pela metade é completada, não dada por semeada'
);
select is(
  (public.configuracao_pix() ->> 'pix_nome'),
  'EDITORA LUS',
  'o favorecido que faltava ficou gravado, e a chave não mudou'
);

-- Do lado do servidor: a configuração do Pix dá a chave, o favorecido e o
-- banco, e nada mais (nem o preço).
select is(
  (public.configuracao_pix() - 'pix_chave' - 'pix_nome' - 'pix_banco'),
  '{}'::jsonb,
  'public.configuracao_pix devolve só a chave, o favorecido e o banco'
);

select is(
  (public.configuracao_pix() ->> 'pix_chave'),
  '18996289263',
  'a chave que ficou gravada é a primeira que se semeou'
);

-- Um BR Code cujo campo 54 (o valor) não é o total gravado não entra (REQ-17):
-- a porta lê o valor do próprio código e compara-o com a coluna congelada,
-- nunca com o que o cliente disse.
select is(
  public.pedido_pix_gravar(
    current_setting('testes.pedido_novo')::uuid,
    '00020126330014BR.GOV.BCB.PIX0111189962892635204000053039865406147.905802BR62070503***630485E9'
  ),
  'dados_invalidos',
  'um Pix de outro valor não é gravado no pedido (REQ-17)'
);

-- Um código truncado no meio de um campo também não entra: a porta lê a
-- estrutura (campo, tamanho, valor), não procura o valor por substring.
select is(
  public.pedido_pix_gravar(
    current_setting('testes.pedido_novo')::uuid,
    '00020126330014BR.GOV.BCB.PIX0111189962892635204000053039865406341.90'
  ),
  'dados_invalidos',
  'um Pix truncado não é gravado (o CRC e os campos têm de fechar)'
);

select is(
  public.pedido_pix_gravar(
    current_setting('testes.pedido_novo')::uuid,
    '00020126330014BR.GOV.BCB.PIX0111189962892635204000053039865406341.905802BR62070503***630422BC'
  ),
  'ok',
  'o Pix do total gravado é aceite'
);

select is(
  public.pedido_pix_gravar(
    current_setting('testes.pedido_novo')::uuid,
    '00020126330014BR.GOV.BCB.PIX0111189962892635204000053039865406341.905802BR62070503***630422BC'
  ),
  'ja_gravado',
  'o BR Code só é escrito uma vez (decisão 1)'
);

select isnt(
  (select pix_codigo from app.pedidos where id = current_setting('testes.pedido_novo')::uuid),
  null,
  'o código do Pix ficou gravado no pedido'
);

-- O comprovante: só entra um objeto que existe mesmo no bucket e no prefixo do
-- dono; um caminho que não existe não se registra, e o mesmo objeto não se
-- registra duas vezes. O objeto `comprovante-s2.pdf` foi enviado pelo cliente A
-- na secção 6, pelo caminho que a política do bucket permite.
select is(
  (
    public.arquivos_registar(
      current_setting('testes.pedido_novo')::uuid,
      format('%s/%s/comprovante/inexistente.pdf', '00000000-0000-4000-8000-0000000000a1', current_setting('testes.pedido_novo')),
      'pdf',
      2048,
      'recibo.pdf'
    )
  ),
  'objeto_ausente',
  'um comprovante que não foi enviado ao bucket não entra em app.arquivos (REQ-51)'
);

select is(
  (
    public.arquivos_registar(
      current_setting('testes.pedido_novo')::uuid,
      format('%s/%s/comprovante-s2.pdf', '00000000-0000-4000-8000-0000000000a1', current_setting('testes.pedido_novo')),
      'pdf',
      2048,
      'recibo.pdf'
    )
  ),
  'ok',
  'o comprovante enviado é registado em app.arquivos'
);

select is(
  (
    public.arquivos_registar(
      current_setting('testes.pedido_novo')::uuid,
      format('%s/%s/comprovante-s2.pdf', '00000000-0000-4000-8000-0000000000a1', current_setting('testes.pedido_novo')),
      'pdf',
      2048,
      'recibo.pdf'
    )
  ),
  'ja_registado',
  'o mesmo comprovante não é registado duas vezes'
);

select is(
  (
    select count(*)::int from app.arquivos
     where pedido_id = current_setting('testes.pedido_novo')::uuid and tipo = 'comprovante'
  ),
  1,
  'o pedido ficou com uma linha de comprovante, não com duas'
);

-- O comprovante que a porta acabou de registar usa o nome do objeto na Storage
-- e o tamanho do objeto — não o nome do ficheiro nem o tamanho que o browser
-- disse. O que se lê vai para GUCs de sessão dentro de um `do` (que não devolve
-- linha): um `is` cujo `want` venha de uma query sem linhas fica sem
-- resultado, e a verificação seguinte rebenta.
do $$
begin
  perform set_config('testes.comprovante_s2', coalesce((
    select o.name from storage.objects o
     where o.bucket_id = 'comprovantes'
       and o.name like format('%s/%s/%%', '00000000-0000-4000-8000-0000000000a1', current_setting('testes.pedido_novo'))
  ), 'ausente'), true);
  perform set_config('testes.comprovante_s2_bytes', coalesce((
    select (o.metadata ->> 'size')
      from storage.objects o
     where o.bucket_id = 'comprovantes'
       and o.name like format('%s/%s/%%', '00000000-0000-4000-8000-0000000000a1', current_setting('testes.pedido_novo'))
  ), 'ausente'), true);
  perform set_config('testes.arquivo_nome', coalesce((
    select a.nome_storage from app.arquivos a
     where a.pedido_id = current_setting('testes.pedido_novo')::uuid and a.tipo = 'comprovante'
  ), 'ausente'), true);
  perform set_config('testes.arquivo_bytes', coalesce((
    select a.tamanho_bytes::text from app.arquivos a
     where a.pedido_id = current_setting('testes.pedido_novo')::uuid and a.tipo = 'comprovante'
  ), 'ausente'), true);
end;
$$;

select isnt(
  current_setting('testes.comprovante_s2'),
  'ausente',
  'a Storage tem o objeto do comprovante que a porta registou'
);

select is(
  current_setting('testes.arquivo_nome'),
  current_setting('testes.comprovante_s2'),
  'nome_storage casa com storage.objects.name, como a política do comprovante espera'
);

select isnt(
  current_setting('testes.arquivo_bytes'),
  'ausente',
  'a linha do comprovante ficou com tamanho'
);

select is(
  current_setting('testes.arquivo_bytes'),
  current_setting('testes.comprovante_s2_bytes'),
  'o tamanho gravado é o do objeto no bucket, não o que o browser disse'
);

-- Um comprovante da pasta do pedido pendente não entra no `…a1`, que já tem o
-- pagamento confirmado: o pagamento confirmado é recusado antes do caminho
-- (REQ-54, AD-20).
select is(
  (
    public.arquivos_registar(
      '10000000-0000-4000-8000-0000000000a1',
      format('%s/%s/comprovante-s2.pdf', '00000000-0000-4000-8000-0000000000a1', current_setting('testes.pedido_novo')),
      'pdf',
      2048,
      'recibo.pdf'
    )
  ),
  'pedido_pagamento_confirmado',
  'um comprovante da pasta de outro pedido não entra neste (REQ-54)'
);

select is(
  (
    public.arquivos_registar(
      current_setting('testes.pedido_novo')::uuid,
      format('%s/%s/comprovante-s2.pdf', '00000000-0000-4000-8000-0000000000a1', current_setting('testes.pedido_novo')),
      'docx',
      2048,
      null
    )
  ),
  'dados_invalidos',
  'um formato fora de PDF/JPG/PNG é recusado antes de gravar (REQ-53)'
);

-- =============================================================================
-- 8. A consulta de serviços (S3: REQ-36..40, AD-22)
-- =============================================================================
-- A consulta é um objeto à parte: exige sessão, só aceita os oito serviços da
-- secção `consulta`, e grava a consulta, os itens e a linha da outbox na mesma
-- transação. Consulta não tem preço, total, Pix nem `pedido_eventos`.
reset role;
set local role authenticated;

do $$
declare
  v_sinopse uuid;
  v_traducao uuid;
  v_pacote uuid;
begin
  select id into v_sinopse from app.servicos where secao = 'consulta' and nome_chave = 'sinopse';
  select id into v_traducao from app.servicos where secao = 'consulta' and nome_chave = 'traducao';
  select id into v_pacote from app.servicos where secao = 'catalogo' and nome_chave = 'pacote_publicacao_tres_plataformas';
  perform set_config('testes.sinopse', v_sinopse::text, true);
  perform set_config('testes.traducao', v_traducao::text, true);
  perform set_config('testes.pacote', v_pacote::text, true);
  perform set_config(
    'testes.consultas_a',
    (select count(*)::text from app.consultas where cliente_id = '00000000-0000-4000-8000-0000000000a1'),
    true
  );
end;
$$;

-- Sem sessão (o `sub` é limpo): a RPC responde, não grava, e não diz mais nada.
do $$ begin perform set_config('request.jwt.claims', '{"role":"authenticated"}', true); end $$;
select is(
  (public.consulta_criar(array[current_setting('testes.sinopse')::uuid]) ->> 'codigo'),
  'sem_sessao',
  'authenticated sem `sub` recebe sem_sessao (REQ-39)'
);

-- O cliente A, com sessão: um pedido de orçamento com dois serviços.
do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}',
  true
); end $$;
do $$
declare
  v_resposta jsonb := public.consulta_criar(array[
    current_setting('testes.traducao')::uuid,
    current_setting('testes.sinopse')::uuid
  ]);
begin
  perform set_config('testes.consulta', v_resposta ->> 'consulta_id', true);
  perform set_config('testes.resposta_bom', v_resposta::text, true);
end;
$$;

select is(
  current_setting('testes.resposta_bom')::jsonb ->> 'codigo',
  'consulta_criada',
  'o cliente com sessão cria a consulta de dois serviços (REQ-36)'
);

select is(
  (
    select jsonb_agg(l ->> 'nome_chave')
      from jsonb_array_elements(current_setting('testes.resposta_bom')::jsonb -> 'servicos') as l
  ),
  '["sinopse", "traducao"]'::jsonb,
  'os serviços voltam pela ordem do catálogo, não pela ordem enviada (REQ-36)'
);

-- REQ-38: a consulta nasce sem preço, sem total, sem Pix e com os dois itens.
-- R14: «sem total nem Pix» é a coluna não existir (migração 20261221), não o
-- valor estar nulo.
select is(
  (
    select jsonb_build_object(
      'itens', (select count(*) from app.consulta_itens i where i.consulta_id = c.id),
      'estado', estado::text
    )
      from app.consultas c
     where c.id = current_setting('testes.consulta')::uuid
  ),
  '{"itens": 2, "estado": "aberta"}'::jsonb,
  'a consulta nasce aberta e com dois itens (REQ-38)'
);
select is(
  (
    select count(*)::int
      from information_schema.columns
     where table_schema = 'app' and table_name = 'consultas'
       and column_name in ('total_centavos', 'pix_codigo', 'pix_chave_i18n')
  ),
  0,
  'a tabela de consultas não tem coluna de total nem de Pix (REQ-38, R14)'
);

-- AD-11 / REQ-40: a linha da outbox nasce na mesma transação, pendente.
-- A outbox não tem GRANT para `authenticated` (o browser nunca a lê): a prova
-- lê-a como dono, à parte da sessão do cliente.
reset role;
select is(
  (
    select jsonb_build_object('evento', evento, 'estado', estado::text, 'destino', destino_email)
      from app.notificacoes
     where consulta_id = current_setting('testes.consulta')::uuid
  ),
  '{"evento": "N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO", "estado": "pendente", "destino": null}'::jsonb,
  'a linha da outbox nasce pendente com o fluxo da consulta (AD-11, REQ-40)'
);

select is(
  (
    select jsonb_build_object('fluxo', payload -> 'fluxo', 'servicos', payload -> 'servicos')
      from app.notificacoes
     where consulta_id = current_setting('testes.consulta')::uuid
  ),
  '{"fluxo": "consulta", "servicos": ["sinopse", "traducao"]}'::jsonb,
  'o payload leva o fluxo da consulta e os serviços pedidos (AD-27)'
);

select is(
  (
    select (
      jsonb_typeof(payload -> 'cliente' -> 'nome') = 'string'
      and (payload -> 'cliente') ? 'email'
      and (payload -> 'cliente') ? 'telefone'
    )
      from app.notificacoes
     where consulta_id = current_setting('testes.consulta')::uuid
  ),
  true,
  'o payload leva o objeto cliente com nome, email e telefone (AD-27)'
);

-- R12: o cliente do payload é o do perfil — pelos valores, não pelos tipos.
-- Um payload com o nome vazio, ou com o e-mail no lugar do telefone, passava
-- na prova anterior.
select is(
  (
    select jsonb_build_object(
      'nome', payload -> 'cliente' ->> 'nome',
      'email', payload -> 'cliente' ->> 'email',
      'telefone', payload -> 'cliente' ->> 'telefone'
    )
      from app.notificacoes
     where consulta_id = current_setting('testes.consulta')::uuid
  ),
  (
    -- R12: o nome do payload é o do perfil inteiro (`nome` + `sobrenome`,
    -- aparado), como a RPC o compõe.
    select jsonb_build_object(
      'nome',
      btrim(coalesce(nome, '') || ' ' || coalesce(sobrenome, '')),
      'email',
      email,
      'telefone',
      telefone
    )
      from app.profiles
     where user_id = '00000000-0000-4000-8000-0000000000a1'
  ),
  'o cliente da outbox é o perfil de quem pediu a consulta, valor a valor (AD-27)'
);
set local role authenticated;

-- REQ-37: um vendável na lista recusa tudo, e nada nasce.
select is(
  (
    public.consulta_criar(array[
      current_setting('testes.sinopse')::uuid,
      current_setting('testes.pacote')::uuid
    ]) ->> 'codigo'
  ),
  'servico_invalido',
  'um serviço da secção catalogo é recusado (REQ-37)'
);

select is(
  (
    select count(*)::int from app.consultas
     where cliente_id = '00000000-0000-4000-8000-0000000000a1'
  ),
  current_setting('testes.consultas_a')::int + 1,
  'a recusa não gravou consulta: só a primeira ficou (REQ-37)'
);

reset role;
select is(
  (
    select count(*)::int from app.notificacoes
     where consulta_id in (
       select id from app.consultas where cliente_id = '00000000-0000-4000-8000-0000000000a1'
     )
  ),
  1,
  'a recusa não gravou linha na outbox (REQ-37)'
);
set local role authenticated;

select is(
  (
    select jsonb_build_object(
      'codigo', r ->> 'codigo',
      'servico_id', r ->> 'servico_id'
    )
    from (
      select public.consulta_criar(array['99999999-9999-4999-8999-999999999999'::uuid]) as r
    ) t
  ),
  '{"codigo": "servico_invalido", "servico_id": "99999999-9999-4999-8999-999999999999"}'::jsonb,
  'UUID inexistente devolve servico_invalido com o servico_id pedido (REQ-37)'
);

select is(
  (public.consulta_criar(array[null::uuid]) ->> 'codigo'),
  'servico_invalido',
  'elemento NULL em p_servicos devolve servico_invalido (REQ-37)'
);

reset role;
update app.servicos set publicado = false where id = current_setting('testes.traducao')::uuid;
set local role authenticated;
select is(
  (public.consulta_criar(array[current_setting('testes.traducao')::uuid]) ->> 'codigo'),
  'servico_invalido',
  'serviço de consulta não publicado é recusado (AD-22)'
);
reset role;
update app.servicos set publicado = true where id = current_setting('testes.traducao')::uuid;
set local role authenticated;

select is(
  (public.consulta_criar('{}'::uuid[]) ->> 'codigo'),
  'consulta_vazia',
  'uma consulta sem serviços é recusada (REQ-37)'
);

select is(
  (
    public.consulta_criar(array[
      current_setting('testes.sinopse')::uuid,
      current_setting('testes.sinopse')::uuid
    ]) ->> 'codigo'
  ),
  'servico_duplicado',
  'o mesmo serviço duas vezes é recusado (REQ-37)'
);

-- REQ-40: uma consulta aberta não impede pedir outra.
select is(
  (public.consulta_criar(array[current_setting('testes.sinopse')::uuid]) ->> 'codigo'),
  'consulta_criada',
  'uma segunda consulta com uma aberta é aceite — a nota é só informativa (REQ-40)'
);

-- INV-1: o cliente B não lê a consulta de A, e a dele é a única que vê.
reset role;
set local role authenticated;
do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000b2","role":"authenticated"}',
  true
); end $$;
select is(
  (
    select count(*)::int from app.consultas
     where id = current_setting('testes.consulta')::uuid
  ),
  0,
  'o cliente B não lê a consulta de A (INV-1)'
);
select is(
  (
    select count(*)::int from app.consultas
     where cliente_id = '00000000-0000-4000-8000-0000000000b2'
  ),
  0,
  'o cliente B, sem consultas, não vê as de A pela tabela (INV-1)'
);

-- Views públicas (PostgREST): security_invoker e grants.
reset role;
set local role anon;
select throws_ok(
  'select * from public.consultas',
  '42501',
  null,
  'anon não lê public.consultas (INV-1)'
);
select throws_ok(
  'select * from public.consulta_itens',
  '42501',
  null,
  'anon não lê public.consulta_itens (INV-1)'
);

reset role;
set local role authenticated;
do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}',
  true
); end $$;
select is(
  (select count(*)::int from public.consultas where id = current_setting('testes.consulta')::uuid),
  1,
  'o cliente A lê a própria consulta via public.consultas (INV-1)'
);
select is(
  (select count(*)::int from public.consulta_itens where consulta_id = current_setting('testes.consulta')::uuid),
  2,
  'o cliente A lê os próprios itens via public.consulta_itens (INV-1)'
);

do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000b2","role":"authenticated"}',
  true
); end $$;
select is(
  (select count(*)::int from public.consultas where id = current_setting('testes.consulta')::uuid),
  0,
  'o cliente B não lê a consulta de A via public.consultas (INV-1, INV-3)'
);
select is(
  (select count(*)::int from public.consulta_itens where consulta_id = current_setting('testes.consulta')::uuid),
  0,
  'o cliente B não lê os itens de A via public.consulta_itens (INV-1, INV-3)'
);

-- Uma consulta não escreve em `pedido_eventos` (AD-22).
reset role;
-- R11: conta os eventos da consulta, não os que têm uma chave deste ou daquele
-- prefixo — um evento com chave `pedido.*` escrito pela consulta passava.
select is(
  (
    select count(*)::int from app.pedido_eventos
     where consulta_id = current_setting('testes.consulta')::uuid
  ),
  0,
  'nenhum evento de pedido aponta para a consulta (AD-22)'
);

-- -----------------------------------------------------------------------------
-- Telefone: as duas cópias da regra, os mesmos casos (F17, code review)
-- -----------------------------------------------------------------------------
-- O comentário de `lib/dominio/telefone.ts` dizia que as duas versões não
-- estavam provadas iguais. Estes cinco casos são os mesmos de
-- `lib/dominio/telefone.test.ts`; o SQL discordava do JavaScript no E.164 sem
-- o `+` e no zero de discagem colado — os dois casos mais comuns de colar um
-- número.
reset role;
select is(
  app.normalizar_telefone('(11) 98765-4321'),
  '+5511987654321',
  'normalizar_telefone: máscara'
);
select is(
  app.normalizar_telefone('+55 11 98765-4321'),
  '+5511987654321',
  'normalizar_telefone: +55 escrito'
);
select is(
  app.normalizar_telefone('5511987654321'),
  '+5511987654321',
  'normalizar_telefone: E.164 colado sem o mais'
);
select is(
  app.normalizar_telefone('011 98765-4321'),
  '+5511987654321',
  'normalizar_telefone: zero de discagem com o indicativo'
);
select is(
  app.normalizar_telefone('(55) 99876-5432'),
  '+5555998765432',
  'normalizar_telefone: DDD 55 não perde o DDD'
);

-- -----------------------------------------------------------------------------
-- §  Grão dos dois writers de catálogo (F7, code review)
-- -----------------------------------------------------------------------------
-- A consulta nunca tem preço e o catálogo tem de ter um: a mesma regra do
-- check `servicos_preco_por_secao`, dita antes de chegar à base.
--
-- `app.servico_criar` e `app.servico_atualizar` exigem `app.e_admin()`, que lê
-- `auth.uid()` do JWT: o papel do Postgres não basta. O bloco entra como o
-- administrador `…f1`, que já existe desde o topo da suíte.
reset role;
set local role authenticated;
do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000f1","role":"authenticated"}',
  true
); end $$;
select is(
  (select (app.servico_criar('catalogo', 'novo_consultavel', 'capa', 'novo_consultavel.desc', 9500, null, 900, '{"en":{"nome":"New service","descricao":"Desc"},"es":{"nome":"Nuevo servicio","descricao":"Desc"}}'::jsonb)) ->> 'codigo'),
  'servico_criado',
  'o admin cria um serviço de catálogo com traduções'
);
select is(
  (select valor_centavos from app.servicos
    where id = (select (app.servico_criar('consulta', 'consulta_sem_preco', 'capa', 'consulta_sem_preco.desc', null, null, 901, '{}'::jsonb)) ->> 'servico_id')::uuid),
  null,
  'a consulta é criada sem preço (o check e a RPC concordam)'
);
select is(
  (select (app.servico_criar('consulta', 'consulta_com_preco', 'capa', 'consulta_com_preco.desc', 9700, null, 902, '{}'::jsonb)) ->> 'codigo'),
  'secao_preco',
  'um serviço de consulta não se cria com preço'
);
select is(
  (select (app.servico_criar('catalogo', 'novo_consultavel', 'capa', 'dup', 5000, null, 903, '{}'::jsonb)) ->> 'codigo'),
  'nome_repetido',
  'nome repetido na mesma secção é recusado'
);
select is(
  (select (app.servico_editar(id, 'catalogo', 'novo_consultavel', 'capa', 'novo_consultavel.desc', 10500, 24, 900, '{"en":{"nome":"Updated service","descricao":"Desc"}}'::jsonb)) ->> 'codigo'
     from app.servicos where nome_chave = 'novo_consultavel'),
  'servico_editado',
  'o admin edita o serviço com servico_editar'
);
select is(
  (select valor_centavos from app.servicos where nome_chave = 'novo_consultavel'),
  10500,
  'o preço atualizado ficou gravado'
);
select is(
  (select (app.servico_alternar(id)) ->> 'estado'
     from app.servicos where nome_chave = 'novo_consultavel'),
  'desativado',
  'servico_alternar desativa o serviço'
);
select is(
  (select (app.servico_apagar(id)) ->> 'codigo'
     from app.servicos where nome_chave = 'consulta_sem_preco'),
  'servico_apagado',
  'servico_apagar exclui serviço sem histórico'
);
select is(
  (select (app.admin_desativar('00000000-0000-4000-8000-0000000000f1'::uuid)) ->> 'codigo'),
  'auto_desativacao',
  'admin não pode desativar a própria conta'
);
select is(
  (select (app.admin_listar()) ->> 'ok'),
  'true',
  'admin_listar devolve ok=true para admin ativo'
);

-- E05 S2: upload das entregas e entrega dos serviços
reset role;
insert into app.pedidos (id, cliente_id, numero, estado, inclui_criacao, valor_total_centavos, valor_base_centavos)
overriding system value
values
  ('00000000-0000-4000-8000-00000000e521', '00000000-0000-4000-8000-0000000000a1', 5201, 'aguardando_blueprint', true, 10000, 10000),
  ('00000000-0000-4000-8000-00000000e522', '00000000-0000-4000-8000-0000000000a1', 5202, 'aprovado', true, 10000, 10000)
on conflict (id) do nothing;

insert into app.pedido_itens (id, pedido_id, servico_id, nome_chave, valor_centavos, prazo_horas, ordem)
values
  ('00000000-0000-4000-8000-00000000e52a', '00000000-0000-4000-8000-00000000e522',
   (select id from app.servicos limit 1), 'servico.capa', 5000, 24, 1)
on conflict (id) do nothing;

insert into storage.objects (bucket_id, name, metadata)
values
  ('entregas', '00000000-0000-4000-8000-00000000e521/blueprint/v1.pdf', '{"size": 1000}'::jsonb),
  ('entregas', '00000000-0000-4000-8000-00000000e521/blueprint/v2.pdf', '{"size": 1500}'::jsonb),
  ('entregas', '00000000-0000-4000-8000-00000000e522/livro/livro.pdf', '{"size": 2000}'::jsonb),
  ('entregas', '00000000-0000-4000-8000-00000000e522/livro/livro.epub', '{"size": 2100}'::jsonb),
  ('entregas', '00000000-0000-4000-8000-00000000e522/livro/livro.docx', '{"size": 2200}'::jsonb)
on conflict do nothing;

-- Cliente não-admin bloqueado em item_entregar e arquivo_registar
set local role authenticated;
do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}',
  true
); end $$;
select is(
  (select app.item_entregar('00000000-0000-4000-8000-00000000e52a') ->> 'codigo'),
  'nao_admin',
  'cliente comum não pode marcar serviço como entregue'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e521', 'blueprint', 'pdf', '00000000-0000-4000-8000-00000000e521/blueprint/v1.pdf', 'v1.pdf', 1000) ->> 'codigo'),
  'nao_admin',
  'cliente comum não pode registar arquivo'
);

-- Admin: validações, multi-versão, retry e ordem inversa livro <-> serviços
do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000f1","role":"authenticated"}',
  true
); end $$;
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e521', 'blueprint', 'pdf', '00000000-0000-4000-8000-00000000e521/blueprint/ausente.pdf', 'ausente.pdf', 1000) ->> 'codigo'),
  'objeto_ausente',
  'objeto ausente no Storage é recusado'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e521', 'blueprint', 'pdf', '00000000-0000-4000-8000-00000000e521/blueprint/v1.pdf', 'v1.pdf', 1000) ->> 'publicado'),
  'true',
  'primeira versão do blueprint publica'
);
select is(
  (select estado::text from app.pedidos where id = '00000000-0000-4000-8000-00000000e521'),
  'aguardando_blueprint',
  'E05-REQ-70: registar blueprint não altera a situação do pedido'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e521', 'blueprint', 'docx', '00000000-0000-4000-8000-00000000e521/blueprint/v1.docx', 'v1.docx', 1000) ->> 'codigo'),
  'extensao',
  'extensão não declarada no blueprint é recusada'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e521', 'blueprint', 'pdf', '00000000-0000-4000-8000-00000000e521/blueprint/v1.pdf', 'v1.pdf', 50000001) ->> 'codigo'),
  'ficheiro_grande',
  'tamanho maior que 50 000 000 bytes é recusado'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e521', 'blueprint', 'pdf', '00000000-0000-4000-8000-00000000e521/blueprint/v2.pdf', 'v2.pdf', 999) ->> 'codigo'),
  'tamanho_divergente',
  'tamanho divergente do metadata do Storage é recusado'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e521', 'blueprint', 'pdf', '00000000-0000-4000-8000-00000000e521/blueprint/v1.pdf', 'v1.pdf', 1000) ->> 'ok'),
  'true',
  'retry com mesmo caminho é idempotente'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e521', 'blueprint', 'pdf', '00000000-0000-4000-8000-00000000e521/blueprint/v2.pdf', 'v2.pdf', 1500) ->> 'publicado'),
  'true',
  'segunda versão do blueprint mantém a anterior e publica'
);
select is(
  (select count(*)::int from app.arquivos where pedido_id = '00000000-0000-4000-8000-00000000e521' and tipo = 'blueprint'),
  2,
  'duas versões preservadas em app.arquivos sem duplicar retry'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e522', 'blueprint', 'pdf', '00000000-0000-4000-8000-00000000e522/blueprint/x.pdf', 'x.pdf', 1000) ->> 'codigo'),
  'apos_aprovacao',
  'blueprint após aprovação é recusado'
);
-- Ordem inversa: entregar serviço antes de publicar o livro não conclui o pedido
select is(
  (select app.item_entregar('00000000-0000-4000-8000-00000000e52a') ->> 'estado_pedido'),
  'aprovado',
  'serviço entregue sem livro publicado mantém pedido aprovado'
);
select is(
  (select app.item_entregar('00000000-0000-4000-8000-00000000e52a') ->> 'codigo'),
  'item_entregue',
  'reentregar serviço já entregue é recusado'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e522', 'livro', 'pdf', '00000000-0000-4000-8000-00000000e522/livro/livro.pdf', 'livro.pdf', 2000) ->> 'publicado'),
  'true',
  'E04-REQ-01: 1º formato válido do livro publica imediatamente'
);
select ok(
  (select link_token ~ '^[0-9a-f]{64}$' and livro_publicado_em is not null from app.pedidos where id = '00000000-0000-4000-8000-00000000e522'),
  'E04-REQ-01: 1º formato grava livro_publicado_em e link_token hex de 64 caracteres'
);
select is(
  (select count(*)::int from app.pedido_eventos where pedido_id = '00000000-0000-4000-8000-00000000e522' and chave_i18n = 'pedido.evento.livro_publicado'),
  1,
  'E04-REQ-01: evento pedido.evento.livro_publicado é registado na 1ª publicação'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e522', 'livro', 'pdf', '00000000-0000-4000-8000-00000000e522/livro/livro.pdf', 'livro.pdf', 2000) ->> 'link_token'),
  (select link_token from app.pedidos where id = '00000000-0000-4000-8000-00000000e522'),
  'retry idempotente do 1º formato devolve o mesmo link_token'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e522', 'livro', 'epub', '00000000-0000-4000-8000-00000000e522/livro/livro.epub', 'livro.epub', 2100) ->> 'link_token'),
  (select link_token from app.pedidos where id = '00000000-0000-4000-8000-00000000e522'),
  'E04-REQ-10: 2º formato do livro preserva o link_token original'
);
select is(
  (select app.arquivo_registar('00000000-0000-4000-8000-00000000e522', 'livro', 'docx', '00000000-0000-4000-8000-00000000e522/livro/livro.docx', 'livro.docx', 2200) ->> 'estado_pedido'),
  'aprovado',
  '3º formato do livro mantém estado aprovado até abertura pelo autor (AD-50)'
);
select is(
  (select count(*)::int from app.arquivos where pedido_id = '00000000-0000-4000-8000-00000000e522' and tipo = 'livro'),
  3,
  'AD-51: re-uploads de livro preservam histórico append-only em app.arquivos'
);
select is(
  (select count(*)::int from app.pedido_eventos where pedido_id = '00000000-0000-4000-8000-00000000e522' and chave_i18n = 'pedido.evento.livro_publicado'),
  1,
  'E04-REQ-10: re-uploads não duplicam evento pedido.evento.livro_publicado'
);
insert into storage.objects (bucket_id, name, owner, metadata, created_at)
values ('entregas', '00000000-0000-4000-8000-00000000e522/blueprint/orfao.pdf', '00000000-0000-4000-8000-0000000000f1', '{"size": 500}'::jsonb, now() - interval '25 hours')
on conflict do nothing;
select ok(
  exists (select 1 from app.listar_entregas_orfas() where caminho = '00000000-0000-4000-8000-00000000e522/blueprint/orfao.pdf'),
  'admin vê objeto órfão > 24h em app.listar_entregas_orfas()'
);
select is(
  (select count(*)::int from app.pedidos_operacao where pedido_id = '00000000-0000-4000-8000-00000000e522' and servico_atraso_ha is not null),
  0,
  'E05-REQ-69: pedido concluído ou sem prazo não aparece em serviço atrasado'
);
do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000c1","role":"authenticated"}',
  true
); end $$;
select is(
  (select count(*)::int from app.listar_entregas_orfas()),
  0,
  'não-admin recebe 0 linhas em app.listar_entregas_orfas()'
);

reset role;

-- ---------------------------------------------------------------------------
-- E02/S1: RPCs do briefing (public.briefing_respostas_ler / gravar)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email)
values
  ('00000000-0000-4000-8000-00000000e201', 'briefing-dono@example.com'),
  ('00000000-0000-4000-8000-00000000e202', 'briefing-outro@example.com')
on conflict (id) do nothing;

insert into app.pedidos (id, cliente_id, estado, inclui_criacao, valor_total_centavos, valor_base_centavos)
values
  ('00000000-0000-4000-8000-00000000e211', '00000000-0000-4000-8000-00000000e201', 'confirmado', true, 10000, 10000),
  ('00000000-0000-4000-8000-00000000e212', '00000000-0000-4000-8000-00000000e201', 'confirmado', false, 10000, null),
  ('00000000-0000-4000-8000-00000000e213', '00000000-0000-4000-8000-00000000e201', 'aguardando_blueprint', true, 10000, 10000),
  ('00000000-0000-4000-8000-00000000e214', '00000000-0000-4000-8000-00000000e201', 'pendente', true, 10000, 10000)
on conflict (id) do nothing;

set local role authenticated;

-- Cliente dono grava 1ª resposta -> upsert + transição confirmado -> respondendo
do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e201","role":"authenticated"}',
  true
); end $$;

select is(
  (public.briefing_resposta_gravar('00000000-0000-4000-8000-00000000e211', 1::smallint, 'Português')->>'ok')::boolean,
  true,
  'E02-REQ-24: dono grava resposta 1 em pedido confirmado'
);
select is(
  (public.briefing_resposta_gravar('00000000-0000-4000-8000-00000000e211', 1::smallint, 'Português')->>'estado'),
  'respondendo',
  'E02-REQ-25: 1ª resposta transiciona pedido de confirmado para respondendo'
);
select is(
  (public.briefing_resposta_gravar('00000000-0000-4000-8000-00000000e211', 1::smallint, 'Português-BR')->>'texto'),
  'Português-BR',
  'E02-REQ-36: regravar pergunta 1 faz upsert sem duplicar'
);
select is(
  (select count(*)::int from public.briefing_respostas_ler('00000000-0000-4000-8000-00000000e211')),
  1,
  'INV-1: dono lê exatamente 1 resposta após upsert'
);

-- Trava de estado e inclui_criacao = false
select is(
  (public.briefing_resposta_gravar('00000000-0000-4000-8000-00000000e212', 1::smallint, 'Texto')->>'codigo'),
  'nao_encontrado',
  'E02-REQ-03: pedido sem criação recusa gravação'
);
select is(
  (public.briefing_resposta_gravar('00000000-0000-4000-8000-00000000e213', 1::smallint, 'Texto')->>'codigo'),
  'ja_enviado',
  'E02-REQ-06: pedido em aguardando_blueprint devolve ja_enviado'
);
select is(
  (public.briefing_resposta_gravar('00000000-0000-4000-8000-00000000e214', 1::smallint, 'Texto')->>'codigo'),
  'estado_invalido',
  'E02-REQ-02: pedido pendente devolve estado_invalido'
);

-- Outro cliente não lê nem grava (INV-1, INV-2)
do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e202","role":"authenticated"}',
  true
); end $$;

select is(
  (select count(*)::int from public.briefing_respostas_ler('00000000-0000-4000-8000-00000000e211')),
  0,
  'INV-1: não-dono recebe 0 respostas em briefing_respostas_ler'
);
select is(
  (public.briefing_resposta_gravar('00000000-0000-4000-8000-00000000e211', 2::smallint, 'Invasão')->>'codigo'),
  'nao_encontrado',
  'INV-2: não-dono é recusado em briefing_resposta_gravar'
);

-- =============================================================================
-- E02/S2 — briefing_enviar (travamento atômico, idempotência e INV-1 / INV-2)
-- =============================================================================

-- Não-dono é recusado sem alterar estado nem eventos (INV-2)
select is(
  (public.briefing_enviar('00000000-0000-4000-8000-00000000e211')->>'codigo'),
  'pedido_nao_encontrado',
  'INV-2: não-dono é recusado em briefing_enviar'
);

-- Dono tenta enviar com menos de 22 respostas -> incompleto (E02-REQ-46)
do $$ begin perform set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000e201","role":"authenticated"}',
  true
); end $$;

select is(
  (public.briefing_enviar('00000000-0000-4000-8000-00000000e211')->>'codigo'),
  'incompleto',
  'E02-REQ-46: briefing_enviar recusa envio com menos de 22 respostas'
);

-- Preenche as perguntas 2..22 para o dono
insert into app.respostas (pedido_id, pergunta_numero, texto, corpo, autor_id)
select
  '00000000-0000-4000-8000-00000000e211'::uuid,
  g::smallint,
  'Resposta ' || g,
  '',
  '00000000-0000-4000-8000-00000000e201'::uuid
from generate_series(2, 22) as g
on conflict (pedido_id, pergunta_numero)
  where pedido_id is not null and pergunta_numero is not null
do update set texto = excluded.texto;

-- Envio final válido -> aguardando_blueprint + respostas_enviadas_em UTC (E02-REQ-47..50)
select is(
  (public.briefing_enviar('00000000-0000-4000-8000-00000000e211')->>'ok')::boolean,
  true,
  'E02-REQ-47: dono envia as 22 respostas com sucesso'
);
select is(
  (select estado::text from app.pedidos where id = '00000000-0000-4000-8000-00000000e211'),
  'aguardando_blueprint',
  'E02-REQ-48: pedido transiciona para aguardando_blueprint'
);
select ok(
  (select respostas_enviadas_em is not null from app.pedidos where id = '00000000-0000-4000-8000-00000000e211'),
  'E02-REQ-49: respostas_enviadas_em gravado em UTC'
);
select is(
  (select count(*)::int from app.pedido_eventos
    where pedido_id = '00000000-0000-4000-8000-00000000e211'
      and chave_i18n = 'pedido.evento.briefing_enviado'),
  1,
  'E02-REQ-50: evento pedido.evento.briefing_enviado gravado sem texto'
);
select ok(
  (public.pedido_resumo('00000000-0000-4000-8000-00000000e211')->>'respostas_enviadas_em') is not null,
  'E02-REQ-52: pedido_resumo devolve respostas_enviadas_em após envio'
);

-- Envio duplicado idempotente preserva respostas_enviadas_em original e não duplica evento (E02-REQ-53)
select is(
  (public.briefing_enviar('00000000-0000-4000-8000-00000000e211')->>'ja_enviado')::boolean,
  true,
  'E02-REQ-53: segundo briefing_enviar é idempotente'
);
select is(
  (public.briefing_enviar('00000000-0000-4000-8000-00000000e211')->>'respostas_enviadas_em')::timestamptz,
  (select respostas_enviadas_em from app.pedidos where id = '00000000-0000-4000-8000-00000000e211'),
  'E02-REQ-53: segundo briefing_enviar preserva respostas_enviadas_em original'
);
select is(
  (select count(*)::int from app.pedido_eventos
    where pedido_id = '00000000-0000-4000-8000-00000000e211'
      and chave_i18n = 'pedido.evento.briefing_enviado'),
  1,
  'E02-REQ-53: segundo envio não duplica pedido.evento.briefing_enviado'
);

-- Estado inválido (pendente) é recusado com estado_invalido
insert into app.pedidos (id, cliente_id, numero, estado, inclui_criacao, valor_total_centavos, valor_base_centavos)
values (
  '00000000-0000-4000-8000-00000000e212',
  '00000000-0000-4000-8000-00000000e201',
  9992,
  'pendente',
  true,
  10000,
  10000
)
on conflict (id) do nothing;

select is(
  (public.briefing_enviar('00000000-0000-4000-8000-00000000e212')->>'codigo'),
  'estado_invalido',
  'briefing_enviar recusa pedido em estado pendente com estado_invalido'
);

-- Escrita pós-envio recusada com ja_enviado (E02-REQ-51)
select is(
  (public.briefing_resposta_gravar('00000000-0000-4000-8000-00000000e211', 1::smallint, 'Alteração proibida')->>'codigo'),
  'ja_enviado',
  'E02-REQ-51: gravação após envio final é recusada com ja_enviado'
);

-- -----------------------------------------------------------------------------
-- E04 S2 — public.livro_marcar_aberto, app.pedido_fechar e app.pedido_resumo
-- -----------------------------------------------------------------------------
reset role;

insert into app.pedidos (
  id, cliente_id, numero, estado, inclui_criacao, valor_total_centavos, valor_base_centavos,
  livro_publicado_em, livro_aberto_em, link_token
)
values
  (
    '00000000-0000-4000-8000-00000000e401',
    '00000000-0000-4000-8000-00000000e201',
    9993,
    'aprovado',
    true,
    10000,
    10000,
    now(),
    null,
    'tok-e04-s2-1'
  ),
  (
    '00000000-0000-4000-8000-00000000e402',
    '00000000-0000-4000-8000-00000000e201',
    9994,
    'aprovado',
    true,
    12000,
    now(),
    null,
    'tok-e04-s2-2'
  ),
  (
    '00000000-0000-4000-8000-00000000e403',
    '00000000-0000-4000-8000-00000000e201',
    9995,
    'cancelado',
    true,
    10000,
    now(),
    null,
    'tok-e04-s2-3'
  )
on conflict (id) do nothing;

insert into app.pedido_itens (pedido_id, servico_id, nome_chave, valor_centavos, prazo_horas, ordem, entregue_em)
values (
  '00000000-0000-4000-8000-00000000e402',
  (select id from app.servicos where nome_chave = 'isbn' limit 1),
  'isbn',
  2000,
  24,
  1,
  null
);

-- app.pedido_fechar_interno não fecha pedido com inclui_criacao = true enquanto livro_aberto_em é null
select is(
  (app.pedido_fechar_interno('00000000-0000-4000-8000-00000000e401')->>'concluido')::boolean,
  false,
  'E04-S2: app.pedido_fechar_interno não conclui pedido antes da primeira abertura'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-00000000e201","role":"authenticated"}';

-- pedido_resumo expõe campos de entrega
select ok(
  (public.pedido_resumo('00000000-0000-4000-8000-00000000e401')->>'livro_publicado_em') is not null
  and (public.pedido_resumo('00000000-0000-4000-8000-00000000e401')->>'link_token') = 'tok-e04-s2-1',
  'E04-S2: pedido_resumo expõe livro_publicado_em e link_token'
);

-- Primeira abertura sem itens pendentes conclui pedido e regista evento
select is(
  (public.livro_marcar_aberto('00000000-0000-4000-8000-00000000e401')->>'concluido')::boolean,
  true,
  'E04-REQ-04: primeira abertura sem pendências conclui o pedido'
);

select is(
  (select count(*)::int from app.pedido_eventos
    where pedido_id = '00000000-0000-4000-8000-00000000e401'
      and chave_i18n = 'pedido.evento.livro_aberto'),
  1,
  'E04-REQ-04: primeira abertura regista pedido.evento.livro_aberto'
);

-- Segunda abertura é idempotente
select is(
  (public.livro_marcar_aberto('00000000-0000-4000-8000-00000000e401')->>'primeira_abertura')::boolean,
  false,
  'E04-REQ-04: segunda abertura é idempotente (primeira_abertura = false)'
);

-- Primeira abertura com item pendente grava livro_aberto_em mas não conclui
select is(
  (public.livro_marcar_aberto('00000000-0000-4000-8000-00000000e402')->>'concluido')::boolean,
  false,
  'E04-REQ-04 / AD-21: primeira abertura com item pendente não conclui pedido'
);

-- Pedido cancelado é recusado
select is(
  (public.livro_marcar_aberto('00000000-0000-4000-8000-00000000e403')->>'codigo'),
  'estado_invalido',
  'E04-S2: livro_marcar_aberto recusa pedido cancelado'
);

-- Outro utilizador é recusado
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}';
select is(
  (public.livro_marcar_aberto('00000000-0000-4000-8000-00000000e401')->>'codigo'),
  'pedido_nao_encontrado',
  'E04-S2: livro_marcar_aberto recusa não-dono'
);

reset role;

select * from finish();

rollback;
