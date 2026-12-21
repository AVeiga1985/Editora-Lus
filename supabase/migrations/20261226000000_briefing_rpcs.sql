-- =============================================================================
-- E02/S1 — RPCs do briefing do autor (leitura e gravação pergunta-a-pergunta)
-- =============================================================================
-- Migração aditiva e idempotente. Reutiliza `app.respostas` com o índice único
-- parcial `respostas_pedido_pergunta_unico` (20261222000100_operacao.sql).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Ler respostas salvas do briefing (INV-1: dono lê apenas o próprio pedido)
-- -----------------------------------------------------------------------------
create or replace function app.briefing_respostas_ler(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_pedido app.pedidos%rowtype;
  v_respostas jsonb;
begin
  if v_uid is null then
    return '[]'::jsonb;
  end if;

  select * into v_pedido
    from app.pedidos
   where id = p_pedido_id
     and cliente_id = v_uid
     and inclui_criacao = true;

  if not found then
    return '[]'::jsonb;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'pergunta_numero', r.pergunta_numero,
        'texto', coalesce(r.texto, '')
      )
      order by r.pergunta_numero asc
    ),
    '[]'::jsonb
  )
    into v_respostas
    from app.respostas r
   where r.pedido_id = p_pedido_id
     and r.pergunta_numero between 1 and 22;

  return v_respostas;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Gravar resposta do briefing (INV-2: dono + estado + faixa + limite)
-- -----------------------------------------------------------------------------
create or replace function app.briefing_resposta_gravar(
  p_pedido_id uuid,
  p_pergunta_numero smallint,
  p_texto text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_pedido app.pedidos%rowtype;
  v_texto text;
  v_novo_estado app.estado_pedido;
begin
  if v_uid is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'sessao_invalida',
      'chave_i18n', 'entrar.erro.sessao'
    );
  end if;

  -- Trava 1: validar dono e inclui_criacao = true (erro neutro se não bater)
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

  -- Trava 2: aceitar escrita apenas em confirmado ou respondendo
  if v_pedido.estado = 'aguardando_blueprint' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'ja_enviado',
      'chave_i18n', 'briefing.erro.jaEnviado'
    );
  end if;

  if v_pedido.estado not in ('confirmado', 'respondendo') then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'briefing.erro.estadoInvalido'
    );
  end if;

  -- Trava 3: validar faixa 1..22, normalizar \r\n -> \n, não vazio e <= 1000
  if p_pergunta_numero is null or p_pergunta_numero < 1 or p_pergunta_numero > 22 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pergunta_invalida',
      'chave_i18n', 'briefing.erro.perguntaInvalida'
    );
  end if;

  v_texto := replace(coalesce(p_texto, ''), E'\r\n', E'\n');
  v_texto := replace(v_texto, E'\r', E'\n');

  if btrim(v_texto) = '' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'resposta_vazia',
      'chave_i18n', 'briefing.erro.obrigatoria'
    );
  end if;

  if char_length(v_texto) > 1000 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'limite_excedido',
      'chave_i18n', 'briefing.erro.limite'
    );
  end if;

  -- Upsert usando o índice único parcial respostas_pedido_pergunta_unico
  insert into app.respostas (pedido_id, pergunta_numero, texto, corpo, autor_id)
  values (p_pedido_id, p_pergunta_numero, v_texto, '', v_uid)
  on conflict (pedido_id, pergunta_numero)
    where pedido_id is not null and pergunta_numero is not null
  do update set
    texto = excluded.texto;

  -- Transição confirmado -> respondendo na mesma transação do upsert
  v_novo_estado := v_pedido.estado;
  if v_pedido.estado = 'confirmado' then
    v_novo_estado := 'respondendo';
    update app.pedidos
       set estado = 'respondendo',
           atualizado_em = now()
     where id = p_pedido_id;

    insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
    values (p_pedido_id, 'pedido.evento.briefing_iniciado', v_uid);
  end if;

  return jsonb_build_object(
    'ok', true,
    'pergunta_numero', p_pergunta_numero,
    'texto', v_texto,
    'estado', v_novo_estado
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Wrappers públicos (security invoker) e permissões
-- -----------------------------------------------------------------------------
create or replace function public.briefing_respostas_ler(p_pedido_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.briefing_respostas_ler(p_pedido_id);
$$;

create or replace function public.briefing_resposta_gravar(
  p_pedido_id uuid,
  p_pergunta_numero smallint,
  p_texto text
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.briefing_resposta_gravar(p_pedido_id, p_pergunta_numero, p_texto);
$$;

revoke all on function
  app.briefing_respostas_ler(uuid),
  app.briefing_resposta_gravar(uuid, smallint, text),
  public.briefing_respostas_ler(uuid),
  public.briefing_resposta_gravar(uuid, smallint, text)
from public, anon;

grant execute on function
  app.briefing_respostas_ler(uuid),
  app.briefing_resposta_gravar(uuid, smallint, text),
  public.briefing_respostas_ler(uuid),
  public.briefing_resposta_gravar(uuid, smallint, text)
to authenticated, service_role;
