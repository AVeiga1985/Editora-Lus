-- =============================================================================
-- E06/S1 — Testes de SQL: suporte em plataforma (RLS, RPCs, expurgo e OKR-5)
-- Executa dentro de transação com rollback ao final.
-- =============================================================================
begin;

do $$
declare
  v_user_a uuid := '00000000-0000-0000-0000-00000000e061';
  v_user_b uuid := '00000000-0000-0000-0000-00000000e062';
  v_admin  uuid := '00000000-0000-0000-0000-00000000e063';
  v_pedido_a uuid;
  v_resp jsonb;
  v_conversa_a uuid;
  v_conversa_b uuid;
  v_count int;
  v_estado_pedido app.estado_pedido;
  v_pedido_id_after uuid;
  v_negados int;
  v_nova_cliente boolean;
  v_nova_admin boolean;
begin
  -- Setup de utilizadores e perfis
  insert into auth.users (id, email) values
    (v_user_a, 'cliente_a_e06@example.test'),
    (v_user_b, 'cliente_b_e06@example.test'),
    (v_admin,  'admin_e06@example.test')
  on conflict (id) do nothing;

  insert into app.profiles (user_id, nome, sobrenome, telefone, idioma) values
    (v_user_a, 'Ana', 'Teste', '+5511999990601', 'pt'),
    (v_user_b, 'Beto', 'Teste', '+5511999990602', 'pt'),
    (v_admin,  'Admin', 'Teste', '+5511999990603', 'pt')
  on conflict (user_id) do nothing;

  insert into app.admins (user_id, ativo) values (v_admin, true)
  on conflict (user_id) do update set ativo = true;

  -- Pedido do cliente A
  insert into app.pedidos (cliente_id, estado, criado_em, valor_total_centavos)
  values (v_user_a, 'pendente', now(), 10000)
  returning id into v_pedido_a;

  -- 1. Cliente A cria reclamação referenciando pedido A
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a, 'role', 'authenticated')::text, true);
  set local role authenticated;

  v_resp := public.suporte_conversa_criar('Atraso no livro', 'reclamacao', v_pedido_a, 'Meu pedido está atrasado.');
  assert (v_resp->>'ok')::boolean = true, 'A deveria criar conversa com pedido próprio';
  v_conversa_a := (v_resp->>'conversa_id')::uuid;

  -- 1.1 Não altera estado do pedido referenciado (E06-REQ-24)
  select estado into v_estado_pedido from app.pedidos where id = v_pedido_a;
  assert v_estado_pedido = 'pendente', 'RPC de suporte não pode alterar estado do pedido';

  -- 2. Cliente A não pode referenciar pedido de B (ou inexistente)
  v_resp := public.suporte_conversa_criar('Teste', 'duvida', gen_random_uuid(), 'Texto');
  assert (v_resp->>'ok')::boolean = false and (v_resp->>'codigo') = 'pedido_alheio', 'pedido_alheio esperado';

  -- 3. Validação de assunto e texto vazios
  v_resp := public.suporte_conversa_criar('   ', 'ajuda', null, 'Texto');
  assert (v_resp->>'ok')::boolean = false and (v_resp->>'codigo') = 'assunto_obrigatorio', 'assunto_obrigatorio esperado';

  v_resp := public.suporte_conversa_criar('Assunto', 'ajuda', null, '   ');
  assert (v_resp->>'ok')::boolean = false and (v_resp->>'codigo') = 'texto_obrigatorio', 'texto_obrigatorio esperado';

  -- 4. Escrita direta em app.conversas e app.conversas_mensagens bloqueada para authenticated (INV-2)
  begin
    insert into app.conversas (user_id, tipo, assunto, ultima_mensagem_de)
    values (v_user_a, 'ajuda', 'Injeção', 'cliente');
    raise exception 'insert direto deveria falhar';
  exception when insufficient_privilege then
    -- esperado
  end;

  begin
    insert into app.conversas_mensagens (conversa_id, autor_de, autor_id, texto)
    values (v_conversa_a, 'cliente', v_user_a, 'Injeção');
    raise exception 'insert direto em conversas_mensagens deveria falhar';
  exception when insufficient_privilege then
    -- esperado
  end;

  -- 5. Cliente B cria conversa própria e tenta aceder à de A (INV-1, INV-3)
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_b, 'role', 'authenticated')::text, true);
  v_resp := public.suporte_conversa_criar('Dúvida B', 'duvida', null, 'Posso pagar depois?');
  assert (v_resp->>'ok')::boolean = true, 'B deveria criar conversa sem pedido';
  v_conversa_b := (v_resp->>'conversa_id')::uuid;

  -- Lista de B não mostra conversa de A
  select count(*) into v_count from public.conversas_lista where conversa_id = v_conversa_a;
  assert v_count = 0, 'B não pode ver conversa de A na lista';

  -- B tenta abrir conversa de A -> acesso_negado + registo em app.acessos_negados
  v_resp := public.suporte_conversa_abrir(v_conversa_a);
  assert (v_resp->>'ok')::boolean = false and (v_resp->>'codigo') = 'acesso_negado', 'B abrir A deve dar acesso_negado';

  -- B tenta enviar mensagem na conversa de A -> acesso_negado + registo em app.acessos_negados
  v_resp := public.suporte_mensagem_enviar(v_conversa_a, 'Invasão');
  assert (v_resp->>'ok')::boolean = false and (v_resp->>'codigo') = 'acesso_negado', 'B enviar em A deve dar acesso_negado';

  reset role;
  select count(*) into v_negados
  from app.acessos_negados
  where user_id = v_user_b
    and caminho in ('suporte.conversa_abrir', 'suporte.mensagem_enviar');
  assert v_negados >= 2, 'Tentativas cruzadas devem gravar em app.acessos_negados';

  -- 6. Selos independentes nova_para_cliente e nova_para_admin (AD-40)
  update app.conversas
  set ultima_mensagem_de = 'admin',
      ultima_mensagem_em = now() + interval '1 minute',
      vista_pelo_cliente_em = now() - interval '1 minute',
      vista_pelo_admin_em = now() + interval '1 minute'
  where id = v_conversa_a;

  select nova_para_cliente, nova_para_admin
  into v_nova_cliente, v_nova_admin
  from app.conversas_lista
  where conversa_id = v_conversa_a;
  assert v_nova_cliente = true and v_nova_admin = false, 'Selo deve estar aceso apenas para o cliente';

  -- 6.1 Cliente A abre a conversa via RPC -> apaga selo do cliente sem mexer no selo do admin (E06-REQ-10)
  perform set_config('request.jwt.claims', json_build_object('sub', v_user_a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  v_resp := public.suporte_conversa_abrir(v_conversa_a);
  assert (v_resp->>'ok')::boolean = true, 'A deveria abrir conversa própria';

  select nova_para_cliente, nova_para_admin
  into v_nova_cliente, v_nova_admin
  from public.conversas_lista
  where conversa_id = v_conversa_a;
  assert v_nova_cliente = false and v_nova_admin = false, 'Selo do cliente deve apagar após abrir';

  -- 6.2 Cliente A responde em conversa encerrada -> reabre silenciosamente (AD-41, E06-REQ-08)
  reset role;
  update app.conversas set estado = 'encerrada', encerrada_em = now() where id = v_conversa_a;
  set local role authenticated;
  v_resp := public.suporte_mensagem_enviar(v_conversa_a, 'Reabrindo conversa');
  assert (v_resp->>'ok')::boolean = true, 'A deveria enviar mensagem e reabrir conversa';
  reset role;

  select count(*) into v_count
  from app.conversas
  where id = v_conversa_a and estado = 'aberta' and encerrada_em is null;
  assert v_count = 1, 'Conversa encerrada deve reabrir silenciosamente ao receber mensagem do cliente';

  -- 7. Delete do pedido deixa pedido_id null na conversa sem apagar histórico (E06-REQ-25)
  delete from app.pedidos where id = v_pedido_a;
  select pedido_id into v_pedido_id_after from app.conversas where id = v_conversa_a;
  assert v_pedido_id_after is null, 'pedido_id deve ficar null após delete do pedido';

  select count(*) into v_count from app.conversas_mensagens where conversa_id = v_conversa_a;
  assert v_count = 1, 'Mensagens da conversa devem permanecer após delete do pedido';

  -- 8. OKR-5 em app.reclamacoes_plataforma() (E06-REQ-27, E06-REQ-28)
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  insert into app.pedidos (cliente_id, estado, criado_em, valor_total_centavos)
  values (v_user_a, 'em_producao', '2026-11-30 20:00:00-03', 10000)
  returning id into v_pedido_a;

  insert into app.conversas (user_id, pedido_id, tipo, assunto, ultima_mensagem_de, criado_em, ultima_mensagem_em)
  values
    (v_user_a, v_pedido_a, 'reclamacao', 'Reclamação 21h30 SP', 'cliente', '2026-11-30 21:30:00-03', '2026-11-30 21:30:00-03'),
    (v_user_a, null, 'reclamacao', 'Reclamação sem pedido', 'cliente', '2026-11-30 21:30:00-03', '2026-11-30 21:30:00-03');

  select count(*) into v_count
  from app.reclamacoes_plataforma()
  where pedido_id = v_pedido_a;
  assert v_count = 1, 'Reclamação com pedido deve entrar em app.reclamacoes_plataforma()';

  select count(*) into v_count
  from app.reclamacoes_plataforma()
  where pedido_id is null;
  assert v_count = 0, 'Reclamação sem pedido não entra em app.reclamacoes_plataforma()';

  if to_regclass('public.relatorio_mensal') is not null then
    select count(*) into v_count
    from public.relatorio_mensal
    where mes = date '2026-11-01';
    assert v_count >= 1, 'Novembro/2026 deve constar em relatorio_mensal';

    select count(*) into v_count
    from public.relatorio_mensal
    where mes = date '2026-12-01';
    assert v_count = 0, 'Reclamação de 21h30 30/11 SP não deve contar em Dezembro/2026';
  end if;

  -- 9. Expurgo sem pagamento apaga conversas e mensagens (INV-9)
  update app.profiles set criado_em = now() - interval '95 days' where user_id = v_user_b;
  perform app.expurgar_sem_pagamento();
  select count(*) into v_count from app.conversas where id = v_conversa_b;
  assert v_count = 0, 'Conversa de conta expurgada deve ser removida em cascade';
end;
$$;

rollback;
