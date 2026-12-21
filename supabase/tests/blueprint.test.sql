-- =============================================================================
-- E03 S1 — Testes SQL do Blueprint (blueprint_publicado_em, resumo, recusa)
-- =============================================================================
begin;

do $$
declare
  v_admin_id uuid := gen_random_uuid();
  v_cliente_id uuid := gen_random_uuid();
  v_outro_id uuid := gen_random_uuid();
  v_pedido_id uuid;
  v_caminho_1 text;
  v_caminho_2 text;
  v_res jsonb;
  v_resumo jsonb;
  v_pub_1 timestamptz;
  v_pub_2 timestamptz;
begin
  -- Preparar utilizadores e admin
  insert into auth.users (id, email) values
    (v_admin_id, 'admin-e03-' || v_admin_id || '@test.local'),
    (v_cliente_id, 'cliente-e03-' || v_cliente_id || '@test.local'),
    (v_outro_id, 'outro-e03-' || v_outro_id || '@test.local');

  insert into app.admins (user_id, ativo) values (v_admin_id, true);

  insert into app.pedidos (
    cliente_id, estado, inclui_criacao, valor_base_centavos, valor_total_centavos
  ) values (
    v_cliente_id, 'aguardando_blueprint', true, 14790, 14790
  ) returning id into v_pedido_id;

  v_caminho_1 := v_pedido_id::text || '/blueprint/v1.pdf';
  v_caminho_2 := v_pedido_id::text || '/blueprint/v2.pdf';

  -- Atuar como admin
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);

  -- 1. Recusa quando objeto não existe no Storage (E03-REQ-17)
  v_res := app.arquivo_registar(v_pedido_id, 'blueprint', 'pdf', v_caminho_1, 'v1.pdf', 1024);
  if (v_res->>'ok')::boolean or (v_res->>'codigo') <> 'objeto_ausente' then
    raise exception 'esperava objeto_ausente, recebeu %', v_res;
  end if;

  -- 2. Primeiro upload grava blueprint_publicado_em (E03-REQ-20, OKR-1)
  insert into storage.objects (bucket_id, name, metadata)
  values ('entregas', v_caminho_1, jsonb_build_object('size', '1024'));

  v_res := app.arquivo_registar(v_pedido_id, 'blueprint', 'pdf', v_caminho_1, 'v1.pdf', 1024);
  if not coalesce((v_res->>'ok')::boolean, false) then
    raise exception 'primeiro upload falhou: %', v_res;
  end if;

  select blueprint_publicado_em into v_pub_1 from app.pedidos where id = v_pedido_id;
  if v_pub_1 is null then
    raise exception 'blueprint_publicado_em devia estar preenchido após primeiro upload';
  end if;

  -- 3. Reenvio preserva blueprint_publicado_em original (coalesce)
  perform pg_sleep(0.05);
  insert into storage.objects (bucket_id, name, metadata)
  values ('entregas', v_caminho_2, jsonb_build_object('size', '2048'));

  v_res := app.arquivo_registar(v_pedido_id, 'blueprint', 'pdf', v_caminho_2, 'v2.pdf', 2048);
  if not coalesce((v_res->>'ok')::boolean, false) then
    raise exception 'segundo upload falhou: %', v_res;
  end if;

  select blueprint_publicado_em into v_pub_2 from app.pedidos where id = v_pedido_id;
  if v_pub_2 <> v_pub_1 then
    raise exception 'blueprint_publicado_em foi sobrescrito: % <> %', v_pub_1, v_pub_2;
  end if;

  -- 4. Resumo visível ao dono com 2 revisões restantes (E03-REQ-04)
  perform set_config('request.jwt.claims', json_build_object('sub', v_cliente_id, 'role', 'authenticated')::text, true);
  v_resumo := public.blueprint_resumo(v_pedido_id);
  if v_resumo is null or (v_resumo->>'revisoes_restantes')::integer <> 2 then
    raise exception 'resumo inesperado para dono: %', v_resumo;
  end if;

  -- 5. Isolamento: outro cliente recebe null (INV-1)
  perform set_config('request.jwt.claims', json_build_object('sub', v_outro_id, 'role', 'authenticated')::text, true);
  v_resumo := public.blueprint_resumo(v_pedido_id);
  if v_resumo is not null then
    raise exception 'outro cliente não devia ler blueprint_resumo: %', v_resumo;
  end if;
end;
$$;

rollback;
