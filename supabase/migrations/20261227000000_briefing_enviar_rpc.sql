-- =============================================================================
-- E02/S2 — RPC de envio final do briefing (travamento atômico em UTC)
-- =============================================================================
-- Migração aditiva e idempotente.
-- Aciona lock FOR UPDATE na linha de app.pedidos antes de validar dono,
-- inclui_criacao = true, idempotência em aguardando_blueprint e contagem das
-- 22 respostas não vazias. Nunca grava texto de resposta em eventos.
-- =============================================================================

create or replace function app.briefing_enviar(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_pedido app.pedidos%rowtype;
  v_total_respostas integer;
  v_agora timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'sessao_invalida',
      'chave_i18n', 'entrar.erro.sessao'
    );
  end if;

  -- Trava 1: FOR UPDATE na linha do pedido antes de validar estado e contagem
  -- garante idempotência concorrente entre abas.
  select * into v_pedido
    from app.pedidos
   where id = p_pedido_id
     and cliente_id = v_uid
     and inclui_criacao = true
     for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_nao_encontrado',
      'chave_i18n', 'briefing.erro.naoEncontrado'
    );
  end if;

  -- Idempotência: se já está em aguardando_blueprint, devolve o carimbo original
  -- sem sobrescrever respostas_enviadas_em nem duplicar evento.
  if v_pedido.estado = 'aguardando_blueprint' then
    return jsonb_build_object(
      'ok', true,
      'estado', 'aguardando_blueprint',
      'respostas_enviadas_em', v_pedido.respostas_enviadas_em,
      'ja_enviado', true
    );
  end if;

  if v_pedido.estado not in ('confirmado', 'respondendo') then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'briefing.erro.estadoInvalido'
    );
  end if;

  -- Trava 2: exige as 22 perguntas com texto não vazio.
  select count(distinct r.pergunta_numero)
    into v_total_respostas
    from app.respostas r
   where r.pedido_id = p_pedido_id
     and r.pergunta_numero between 1 and 22
     and btrim(coalesce(r.texto, '')) <> '';

  if v_total_respostas < 22 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'incompleto',
      'chave_i18n', 'briefing.erro.incompleto',
      'total_respostas', v_total_respostas
    );
  end if;

  v_agora := now();

  update app.pedidos
     set estado = 'aguardando_blueprint',
         respostas_enviadas_em = v_agora,
         atualizado_em = v_agora
   where id = p_pedido_id;

  -- Evento apenas com chave i18n e autor_id (sem texto das respostas).
  insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
  values (p_pedido_id, 'pedido.evento.briefing_enviado', v_uid);

  return jsonb_build_object(
    'ok', true,
    'estado', 'aguardando_blueprint',
    'respostas_enviadas_em', v_agora,
    'ja_enviado', false
  );
end;
$$;

create or replace function public.briefing_enviar(p_pedido_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.briefing_enviar(p_pedido_id);
$$;

revoke all on function
  app.briefing_enviar(uuid),
  public.briefing_enviar(uuid)
from public, anon;

grant execute on function
  app.briefing_enviar(uuid),
  public.briefing_enviar(uuid)
to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- E02/S2 — Incluir respostas_enviadas_em em app.pedido_resumo para que o
-- carimbo «enviado em» sobreviva ao reload de /pedido/[id] (E02-REQ-09..11, 52).
-- -----------------------------------------------------------------------------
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
