-- =============================================================================
-- E04 S2 — Leitura, primeira abertura, conclusão e campos de entrega no resumo
-- Migração aditiva e idempotente (AD-21, AD-50, E04-REQ-03, E04-REQ-04, E04-REQ-16).
-- =============================================================================

-- 1. Atualizar app.pedido_resumo para expor livro_publicado_em, livro_aberto_em e link_token
create or replace function app.pedido_resumo(p_pedido_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
           'id', p.id,
           'numero', p.numero,
           'estado', p.estado,
           'inclui_criacao', p.inclui_criacao,
           'valor_base_centavos', p.valor_base_centavos,
           'valor_total_centavos', p.valor_total_centavos,
           'pix_codigo', p.pix_codigo,
           'criado_em', p.criado_em,
           'pagamento_solicitado_em', p.pagamento_solicitado_em,
           'pagamento_confirmado_em', p.pagamento_confirmado_em,
           'cancelado_em', p.cancelado_em,
           'respostas_enviadas_em', p.respostas_enviadas_em,
           'livro_publicado_em', p.livro_publicado_em,
           'livro_aberto_em', p.livro_aberto_em,
           'link_token', p.link_token,
           'itens', coalesce(
             (
               select jsonb_agg(
                        jsonb_build_object(
                          'servico_id', i.servico_id,
                          'nome_chave', i.nome_chave,
                          'valor_centavos', i.valor_centavos,
                          'prazo_horas', i.prazo_horas,
                          'ordem', i.ordem,
                          'entregue_em', i.entregue_em
                        )
                        order by i.ordem, i.criado_em
                      )
                 from app.pedido_itens i
                where i.pedido_id = p.id
             ),
             '[]'::jsonb
           )
         )
    from app.pedidos p
   where p.id = p_pedido_id
     and p.cliente_id = (select auth.uid());
$$;

revoke all on function app.pedido_resumo(uuid) from public, anon;
grant execute on function app.pedido_resumo(uuid) to authenticated, service_role;

-- 2. Função interna partilhada de fecho do pedido (sem verificação de admin!)
-- AIDEV-SECURITY: não incluir app.e_admin() aqui — é chamada tanto por
-- app.pedido_fechar (admin) quanto por app.livro_marcar_aberto (autor).
create or replace function app.pedido_fechar_interno(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_pendentes integer;
begin
  select * into v_pedido from app.pedidos where id = p_pedido_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  select count(*)::integer into v_pendentes
    from app.pedido_itens
   where pedido_id = p_pedido_id and entregue_em is null;

  -- AIDEV-NOTE: AD-50 / AD-21 — exige livro_aberto_em quando inclui_criacao = true
  if (not v_pedido.inclui_criacao or (v_pedido.livro_publicado_em is not null and v_pedido.livro_aberto_em is not null))
     and v_pendentes = 0
     and v_pedido.estado not in ('cancelado', 'concluido') then
    update app.pedidos
       set estado = 'concluido', atualizado_em = now()
     where id = p_pedido_id;
    insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
    values (p_pedido_id, 'pedido.evento.concluido', (select auth.uid()));
    return jsonb_build_object('ok', true, 'estado', 'concluido', 'concluido', true);
  end if;

  return jsonb_build_object('ok', true, 'estado', v_pedido.estado, 'concluido', false);
end;
$$;

revoke all on function app.pedido_fechar_interno(uuid) from public, anon, authenticated;

-- 3. app.pedido_fechar (admin) delega para app.pedido_fechar_interno
create or replace function app.pedido_fechar(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  return app.pedido_fechar_interno(p_pedido_id);
end;
$$;

revoke all on function app.pedido_fechar(uuid) from public, anon;
grant execute on function app.pedido_fechar(uuid) to authenticated, service_role;

-- 4. app.livro_marcar_aberto — primeira abertura pelo autor
create or replace function app.livro_marcar_aberto(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_pedido app.pedidos%rowtype;
  v_primeira_abertura boolean := false;
  v_aberto_em timestamptz;
  v_fecho jsonb;
begin
  if v_uid is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'sessao_invalida',
      'chave_i18n', 'entrar.erro.sessao'
    );
  end if;

  select * into v_pedido
    from app.pedidos
   where id = p_pedido_id
     and cliente_id = v_uid
     for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_nao_encontrado',
      'chave_i18n', 'erros.pedido_inexistente'
    );
  end if;

  if v_pedido.livro_publicado_em is null or v_pedido.estado = 'cancelado' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'erros.estado_invalido'
    );
  end if;

  v_primeira_abertura := v_pedido.livro_aberto_em is null;
  v_aberto_em := coalesce(v_pedido.livro_aberto_em, now());

  if v_primeira_abertura then
    update app.pedidos
       set livro_aberto_em = v_aberto_em,
           atualizado_em = now()
     where id = p_pedido_id;

    insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
    values (p_pedido_id, 'pedido.evento.livro_aberto', v_uid);
  end if;

  v_fecho := app.pedido_fechar_interno(p_pedido_id);

  return jsonb_build_object(
    'ok', true,
    'primeira_abertura', v_primeira_abertura,
    'livro_aberto_em', v_aberto_em,
    'estado', coalesce(v_fecho->>'estado', v_pedido.estado::text),
    'concluido', coalesce((v_fecho->>'concluido')::boolean, false)
  );
end;
$$;

-- 5. Wrapper público invoker
create or replace function public.livro_marcar_aberto(p_pedido_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.livro_marcar_aberto(p_pedido_id);
$$;

revoke all on function
  app.livro_marcar_aberto(uuid),
  public.livro_marcar_aberto(uuid)
from public, anon;

grant execute on function
  app.livro_marcar_aberto(uuid),
  public.livro_marcar_aberto(uuid)
to authenticated, service_role;
