-- =============================================================================
-- E04 S1 — Publicar o livro e gerar link permanente
-- Migração aditiva e idempotente (AD-49, AD-50, AD-51, INV-14..17).
-- NOTA: app.pedido_fechar permanece inalterado nesta história (deferido à 5.2).
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- 1. Coluna livro_aberto_em em app.pedidos (preparação para Story 5.2 / AD-49)
alter table app.pedidos
  add column if not exists livro_aberto_em timestamptz;

-- 2. Índice único em app.pedidos(link_token) quando preenchido (AD-49, E04-REQ-01)
create unique index if not exists idx_pedidos_link_token_unique
  on app.pedidos (link_token)
  where link_token is not null;

-- 3. Índice para listagem de versões de arquivos por pedido/tipo/formato (AD-51, E04-REQ-10)
create index if not exists idx_arquivos_pedido_tipo_formato_criado
  on app.arquivos (pedido_id, tipo, formato, criado_em desc);

-- 4. app.arquivo_registar — publica o livro no primeiro formato válido (pdf/epub/docx)
--    e gera link_token único preservando valores originais em re-uploads.
create or replace function app.arquivo_registar(
  p_pedido_id uuid,
  p_tipo app.tipo_arquivo,
  p_formato app.formato_arquivo,
  p_caminho text,
  p_nome_original text,
  p_tamanho_bytes bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_existente app.arquivos%rowtype;
  v_arquivo_id uuid;
  v_obj_size_text text;
  v_obj_size bigint;
  v_estado_final app.estado_pedido;
  v_publicado boolean := false;
  v_link_token text;
begin
  -- AIDEV-SECURITY: autoridade exclusiva do admin (INV-4, INV-14, INV-15)
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  if p_tipo is null or p_tipo not in ('blueprint', 'livro') then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  if p_formato is null then
    return jsonb_build_object('ok', false, 'codigo', 'extensao', 'chave_i18n', 'erros.extensao');
  end if;

  -- Validar extensão declarada (INV-17, E04-REQ-09)
  if p_tipo = 'blueprint' and p_formato <> 'pdf' then
    return jsonb_build_object('ok', false, 'codigo', 'extensao', 'chave_i18n', 'erros.extensao');
  end if;
  if p_tipo = 'livro' and p_formato not in ('pdf', 'epub', 'docx') then
    return jsonb_build_object('ok', false, 'codigo', 'extensao', 'chave_i18n', 'erros.extensao');
  end if;

  -- Validar limite de tamanho declarado: 50 000 000 bytes (INV-16, E04-REQ-08)
  if p_tamanho_bytes is null or p_tamanho_bytes <= 0 or p_tamanho_bytes > 50000000 then
    return jsonb_build_object('ok', false, 'codigo', 'ficheiro_grande', 'chave_i18n', 'erros.ficheiro_grande');
  end if;

  -- Validar prefixo do caminho (AD-8)
  if p_caminho is null
     or p_caminho like '%..%'
     or p_caminho not like (p_pedido_id::text || '/' || p_tipo::text || '/%')
     or lower(p_caminho) not like ('%.' || p_formato::text) then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  -- Lock de linha no pedido para evitar corrida (concorrência e idempotência)
  select * into v_pedido from app.pedidos where id = p_pedido_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  -- Idempotência por caminho (retry seguro após PUT bem-sucedido)
  select * into v_existente
    from app.arquivos
   where pedido_id = p_pedido_id
     and caminho_storage = p_caminho
   limit 1;
  if found then
    return jsonb_build_object(
      'ok', true,
      'arquivo_id', v_existente.id,
      'publicado', case
        when p_tipo = 'blueprint' then true
        else v_pedido.livro_publicado_em is not null
      end,
      'link_token', v_pedido.link_token,
      'estado_pedido', v_pedido.estado
    );
  end if;

  -- Regras de estado por tipo (E05-REQ-35, E05-REQ-70)
  if v_pedido.estado = 'cancelado' then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  if p_tipo = 'blueprint' and v_pedido.estado in ('pendente', 'em_analise') then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  if p_tipo = 'blueprint' and v_pedido.estado in ('aprovado', 'concluido') then
    return jsonb_build_object('ok', false, 'codigo', 'apos_aprovacao', 'chave_i18n', 'erros.apos_aprovacao');
  end if;

  if p_tipo = 'livro' and (not v_pedido.inclui_criacao or v_pedido.estado not in ('aprovado', 'concluido')) then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  -- Verificar existência e tamanho autoritativo no Storage (INV-16)
  select (o.metadata->>'size') into v_obj_size_text
    from storage.objects o
   where o.bucket_id = 'entregas'
     and o.name = p_caminho
   limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'objeto_ausente', 'chave_i18n', 'erros.objeto_ausente');
  end if;

  if v_obj_size_text is null or v_obj_size_text !~ '^[0-9]{1,18}$' then
    return jsonb_build_object('ok', false, 'codigo', 'tamanho_divergente', 'chave_i18n', 'erros.tamanho_divergente');
  end if;

  v_obj_size := v_obj_size_text::bigint;
  if v_obj_size > 50000000 then
    return jsonb_build_object('ok', false, 'codigo', 'ficheiro_grande', 'chave_i18n', 'erros.ficheiro_grande');
  end if;
  if v_obj_size <> p_tamanho_bytes then
    return jsonb_build_object('ok', false, 'codigo', 'tamanho_divergente', 'chave_i18n', 'erros.tamanho_divergente');
  end if;

  -- Registo imutável: nova versão nunca apaga as anteriores (AD-51, E04-REQ-10)
  insert into app.arquivos (
    pedido_id, tipo, formato, caminho_storage, nome_storage, nome_original, tamanho_bytes, criado_por
  ) values (
    p_pedido_id, p_tipo, p_formato, p_caminho, p_caminho, p_nome_original, p_tamanho_bytes, (select auth.uid())
  )
  returning id into v_arquivo_id;

  v_estado_final := v_pedido.estado;
  v_link_token := v_pedido.link_token;

  if p_tipo = 'blueprint' then
    perform app.blueprint_publicado(p_pedido_id);
    select estado into v_estado_final from app.pedidos where id = p_pedido_id;
    v_publicado := true;
  else
    -- AIDEV-NOTE: E04-REQ-01 / AD-49 / AD-50 — publica no primeiro formato válido.
    -- Em re-uploads preserva livro_publicado_em e link_token originais sem duplicar evento.
    v_publicado := true;
    if v_pedido.livro_publicado_em is null or v_pedido.link_token is null then
      update app.pedidos
         set livro_publicado_em = coalesce(livro_publicado_em, now()),
             link_token = coalesce(link_token, encode(extensions.gen_random_bytes(32), 'hex')),
             atualizado_em = now()
       where id = p_pedido_id
      returning link_token into v_link_token;

      if v_pedido.livro_publicado_em is null then
        insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
        values (p_pedido_id, 'pedido.evento.livro_publicado', (select auth.uid()));
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'arquivo_id', v_arquivo_id,
    'publicado', v_publicado,
    'link_token', v_link_token,
    'estado_pedido', v_estado_final
  );
end;
$$;
