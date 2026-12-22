-- =============================================================================
-- E03 — Testes SQL do Blueprint (publicação MD, revisão ancorada, INV-10, aprovação)
-- =============================================================================
begin;

do $$
declare
  v_admin_id uuid := gen_random_uuid();
  v_cliente_id uuid := gen_random_uuid();
  v_outro_id uuid := gen_random_uuid();
  v_pedido_id uuid;
  v_caminho_1 text;
  v_res jsonb;
  v_resumo jsonb;
  v_pub_1 timestamptz;
  v_pub_2 timestamptz;
  v_estado text;
  v_situacao text;
  v_aprovado_em timestamptz;
  v_atendida_em timestamptz;
  v_op_pub timestamptz;
  v_op_apr timestamptz;
begin
  -- Preparar utilizadores e admin
  insert into auth.users (id, email) values
    (v_admin_id, 'admin-e03-' || v_admin_id || '@test.local'),
    (v_cliente_id, 'cliente-e03-' || v_cliente_id || '@test.local'),
    (v_outro_id, 'outro-e03-' || v_outro_id || '@test.local');

  insert into app.profiles (user_id, nome, sobrenome, email) values
    (v_cliente_id, 'Autor', 'Teste', 'cliente-e03-' || v_cliente_id || '@test.local')
  on conflict (user_id) do update set nome = excluded.nome, sobrenome = excluded.sobrenome, email = excluded.email;

  insert into app.admins (user_id, ativo) values (v_admin_id, true);

  insert into app.pedidos (
    cliente_id, estado, inclui_criacao, valor_base_centavos, valor_total_centavos
  ) values (
    v_cliente_id, 'aguardando_blueprint', true, 14790, 14790
  ) returning id into v_pedido_id;

  v_caminho_1 := v_pedido_id::text || '/blueprint/v1.pdf';

  -- Atuar como admin
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);

  -- 1. Recusa quando objeto não existe no Storage (E03-REQ-17)
  v_res := app.arquivo_registar(v_pedido_id, 'blueprint', 'pdf', v_caminho_1, 'v1.pdf', 1024);
  if (v_res->>'ok')::boolean or (v_res->>'codigo') <> 'objeto_ausente' then
    raise exception 'esperava objeto_ausente, recebeu %', v_res;
  end if;

  -- 2. Primeira publicação MD grava blueprint_publicado_em e cria versão 1 (E03-REQ-20, OKR-1)
  v_res := public.blueprint_publicar_md(v_pedido_id, E'# Capítulo 1\n\nPrimeiro parágrafo do livro.');
  if not coalesce((v_res->>'ok')::boolean, false) or (v_res->>'versao')::integer <> 1 then
    raise exception 'primeira publicação MD falhou: %', v_res;
  end if;

  select blueprint_publicado_em into v_pub_1 from app.pedidos where id = v_pedido_id;
  if v_pub_1 is null then
    raise exception 'blueprint_publicado_em devia estar preenchido após primeira publicação MD';
  end if;

  -- 3. Segunda publicação MD preserva blueprint_publicado_em original (coalesce)
  perform pg_sleep(0.05);
  v_res := public.blueprint_publicar_md(v_pedido_id, E'# Capítulo 1\n\nParágrafo revisado pelo admin.');
  if not coalesce((v_res->>'ok')::boolean, false) or (v_res->>'versao')::integer <> 2 then
    raise exception 'segunda publicação MD falhou: %', v_res;
  end if;

  select blueprint_publicado_em into v_pub_2 from app.pedidos where id = v_pedido_id;
  if v_pub_2 <> v_pub_1 then
    raise exception 'blueprint_publicado_em foi sobrescrito: % <> %', v_pub_1, v_pub_2;
  end if;

  -- 4. Resumo visível ao dono com 2 revisões restantes e versao_atual (E03-REQ-04)
  perform set_config('request.jwt.claims', json_build_object('sub', v_cliente_id, 'role', 'authenticated')::text, true);
  v_resumo := public.blueprint_resumo(v_pedido_id);
  if v_resumo is null
     or (v_resumo->>'revisoes_restantes')::integer <> 2
     or (v_resumo->'versao_atual'->>'versao')::integer <> 2 then
    raise exception 'resumo inesperado para dono: %', v_resumo;
  end if;

  -- 5. Isolamento: outro cliente recebe null (INV-1)
  perform set_config('request.jwt.claims', json_build_object('sub', v_outro_id, 'role', 'authenticated')::text, true);
  v_resumo := public.blueprint_resumo(v_pedido_id);
  if v_resumo is not null then
    raise exception 'outro cliente não devia ler blueprint_resumo: %', v_resumo;
  end if;

  -- Voltar para o dono
  perform set_config('request.jwt.claims', json_build_object('sub', v_cliente_id, 'role', 'authenticated')::text, true);

  -- 6. Comentário inválido (só espaços ou > 2000 chars) recusado (E03-REQ-09)
  v_res := public.blueprint_revisao_enviar(v_pedido_id, '   ', '[]'::jsonb);
  if (v_res->>'ok')::boolean or (v_res->>'codigo') <> 'comentario_invalido' then
    raise exception 'esperava comentario_invalido (vazio), recebeu %', v_res;
  end if;

  v_res := public.blueprint_revisao_enviar(v_pedido_id, repeat('a', 2001), '[]'::jsonb);
  if (v_res->>'ok')::boolean or (v_res->>'codigo') <> 'comentario_invalido' then
    raise exception 'esperava comentario_invalido (2001 chars), recebeu %', v_res;
  end if;

  -- 7. Rodada 1 com 2 marcações ancoradas (E03-REQ-03, E03-REQ-05)
  v_res := public.blueprint_revisao_enviar(
    v_pedido_id,
    null,
    jsonb_build_array(
      jsonb_build_object(
        'bloco_indice', 0,
        'trecho', 'Capítulo 1',
        'offset_inicio', 0,
        'offset_fim', 10,
        'comentario', 'Ajustar título do capítulo.'
      ),
      jsonb_build_object(
        'bloco_indice', 1,
        'trecho', 'Parágrafo revisado',
        'offset_inicio', 0,
        'offset_fim', 18,
        'comentario', 'Expandir exemplo prático.'
      )
    )
  );
  if not coalesce((v_res->>'ok')::boolean, false)
     or (v_res->>'rodada')::integer <> 1
     or (v_res->>'revisoes_restantes')::integer <> 1 then
    raise exception 'rodada 1 falhou: %', v_res;
  end if;

  select estado into v_estado from app.pedidos where id = v_pedido_id;
  if v_estado <> 'em_revisao' then
    raise exception 'esperava estado em_revisao, recebeu %', v_estado;
  end if;

  -- Verificar view operacional (situacao = revisao)
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);
  select situacao into v_situacao from public.pedidos_operacao where pedido_id = v_pedido_id;
  if v_situacao <> 'revisao' then
    raise exception 'esperava situacao revisao em pedidos_operacao, recebeu %', v_situacao;
  end if;

  -- 8. Revisão aberta bloqueia nova revisão e aprovação (E03-REQ-10)
  perform set_config('request.jwt.claims', json_build_object('sub', v_cliente_id, 'role', 'authenticated')::text, true);
  v_res := public.blueprint_revisao_enviar(v_pedido_id, 'Segunda tentativa prematura', '[]'::jsonb);
  if (v_res->>'ok')::boolean or (v_res->>'codigo') <> 'revisao_ja_aberta' then
    raise exception 'esperava revisao_ja_aberta ao enviar revisão, recebeu %', v_res;
  end if;

  v_res := public.blueprint_aprovar(v_pedido_id);
  if (v_res->>'ok')::boolean or (v_res->>'codigo') <> 'revisao_ja_aberta' then
    raise exception 'esperava revisao_ja_aberta ao aprovar, recebeu %', v_res;
  end if;

  -- 9. Admin publica novo MD fechando revisão aberta (E03-REQ-07)
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);
  v_res := public.blueprint_publicar_md(v_pedido_id, E'# Capítulo 1 — Novo\n\nParágrafo com exemplo.');
  if not coalesce((v_res->>'ok')::boolean, false) then
    raise exception 'publicação MD v3 falhou: %', v_res;
  end if;

  select atendida_em into v_atendida_em
    from app.blueprint_revisoes
   where pedido_id = v_pedido_id and rodada = 1;
  if v_atendida_em is null then
    raise exception 'atendida_em devia estar preenchido após nova publicação MD';
  end if;

  select estado into v_estado from app.pedidos where id = v_pedido_id;
  if v_estado <> 'aguardando_blueprint' then
    raise exception 'esperava estado aguardando_blueprint, recebeu %', v_estado;
  end if;

  -- 10. Rodada 2 com comentário geral sem anotações (E03-REQ-23)
  perform set_config('request.jwt.claims', json_build_object('sub', v_cliente_id, 'role', 'authenticated')::text, true);
  v_res := public.blueprint_revisao_enviar(v_pedido_id, 'Revisão geral: ajustar tom da conclusão.', '[]'::jsonb);
  if not coalesce((v_res->>'ok')::boolean, false)
     or (v_res->>'rodada')::integer <> 2
     or (v_res->>'revisoes_restantes')::integer <> 0 then
    raise exception 'rodada 2 falhou: %', v_res;
  end if;

  -- Admin fecha rodada 2
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);
  v_res := public.blueprint_publicar_md(v_pedido_id, E'# Capítulo 1 — Final\n\nConclusão ajustada.');
  if not coalesce((v_res->>'ok')::boolean, false) then
    raise exception 'publicação MD v4 falhou: %', v_res;
  end if;

  -- 11. 3ª tentativa recusada por INV-10 (E03-REQ-08)
  perform set_config('request.jwt.claims', json_build_object('sub', v_cliente_id, 'role', 'authenticated')::text, true);
  v_res := public.blueprint_revisao_enviar(v_pedido_id, 'Tentativa 3', '[]'::jsonb);
  if (v_res->>'ok')::boolean or (v_res->>'codigo') <> 'revisoes_esgotadas' then
    raise exception 'esperava revisoes_esgotadas, recebeu %', v_res;
  end if;

  -- 12. Aprovação (E03-REQ-14, OKR-2)
  v_res := public.blueprint_aprovar(v_pedido_id);
  if not coalesce((v_res->>'ok')::boolean, false) then
    raise exception 'aprovação falhou: %', v_res;
  end if;

  select estado, aprovado_em into v_estado, v_aprovado_em from app.pedidos where id = v_pedido_id;
  if v_estado <> 'aprovado' or v_aprovado_em is null then
    raise exception 'estado ou aprovado_em inválidos após aprovação: %, %', v_estado, v_aprovado_em;
  end if;

  -- 13. Bloqueio pós-aprovação (E03-REQ-18)
  v_res := public.blueprint_revisao_enviar(v_pedido_id, 'Comentário pós-aprovação', '[]'::jsonb);
  if (v_res->>'ok')::boolean or (v_res->>'codigo') <> 'blueprint_ja_aprovado' then
    raise exception 'esperava blueprint_ja_aprovado na revisão, recebeu %', v_res;
  end if;

  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_id, 'role', 'authenticated')::text, true);
  v_res := public.blueprint_publicar_md(v_pedido_id, '# Novo após aprovação');
  if (v_res->>'ok')::boolean or (v_res->>'codigo') <> 'blueprint_ja_aprovado' then
    raise exception 'esperava blueprint_ja_aprovado na publicação MD, recebeu %', v_res;
  end if;

  -- 14. Consulta operacional expõe blueprint_publicado_em e aprovado_em (E03-REQ-22, OKR-3)
  select blueprint_publicado_em, aprovado_em
    into v_op_pub, v_op_apr
    from public.pedidos_operacao
   where pedido_id = v_pedido_id;

  if v_op_pub is null or v_op_apr is null then
    raise exception 'pedidos_operacao sem blueprint_publicado_em/aprovado_em: %, %', v_op_pub, v_op_apr;
  end if;
end;
$$;

select plan(1);
select pass('E03 blueprint: 14 cenários (publicação MD, revisões ancoradas, INV-10, aprovação, pedidos_operacao)');
select * from finish();

rollback;
