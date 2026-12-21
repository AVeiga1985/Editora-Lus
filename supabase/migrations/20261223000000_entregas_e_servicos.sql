-- =============================================================================
-- E05 S2 — Upload das entregas (blueprint e livro) e entrega dos serviços
-- Migração aditiva e idempotente.
-- =============================================================================

-- 1. Limite estrito de 50 000 000 bytes (50 MB decimais) no bucket entregas (INV-16, E05-REQ-32)
update storage.buckets
   set file_size_limit = 50000000,
       public = false,
       allowed_mime_types = array[
         'application/pdf',
         'application/epub+zip',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
       ]
 where id = 'entregas';

-- 2. Políticas de storage.objects para o bucket entregas (AD-8, INV-1..4)
do $$
begin
  if not exists (
    select 1 from pg_policies
     where schemaname = 'storage' and tablename = 'objects'
       and policyname = 'entregas_admin_insert'
  ) then
    create policy entregas_admin_insert on storage.objects
      for insert to authenticated
      with check (bucket_id = 'entregas' and app.e_admin());
  end if;

  if not exists (
    select 1 from pg_policies
     where schemaname = 'storage' and tablename = 'objects'
       and policyname = 'entregas_admin_select'
  ) then
    create policy entregas_admin_select on storage.objects
      for select to authenticated
      using (bucket_id = 'entregas' and app.e_admin());
  end if;

  if not exists (
    select 1 from pg_policies
     where schemaname = 'storage' and tablename = 'objects'
       and policyname = 'entregas_dono_select'
  ) then
    create policy entregas_dono_select on storage.objects
      for select to authenticated
      using (
        bucket_id = 'entregas'
        and exists (
          select 1
            from app.arquivos a
            join app.pedidos p on p.id = a.pedido_id
           where a.caminho_storage = storage.objects.name
             and p.cliente_id = (select auth.uid())
             and (
               a.tipo = 'blueprint'
               or (a.tipo = 'livro' and p.livro_publicado_em is not null)
             )
        )
      );
  end if;
end $$;

-- 3. app.arquivo_registar — único caminho de publicação (INV-14, INV-15, E05-REQ-28..35, E05-REQ-70)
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
  v_formatos_count integer;
  v_fecho jsonb;
  v_estado_final app.estado_pedido;
  v_publicado boolean := false;
begin
  -- AIDEV-SECURITY: autoridade exclusiva do admin (INV-4)
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  if p_tipo is null or p_tipo not in ('blueprint', 'livro') then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  if p_formato is null then
    return jsonb_build_object('ok', false, 'codigo', 'extensao', 'chave_i18n', 'erros.extensao');
  end if;

  -- Validar extensão declarada (INV-17, E05-REQ-33)
  if p_tipo = 'blueprint' and p_formato <> 'pdf' then
    return jsonb_build_object('ok', false, 'codigo', 'extensao', 'chave_i18n', 'erros.extensao');
  end if;
  if p_tipo = 'livro' and p_formato not in ('pdf', 'epub', 'docx') then
    return jsonb_build_object('ok', false, 'codigo', 'extensao', 'chave_i18n', 'erros.extensao');
  end if;

  -- Validar limite de tamanho declarado (INV-16, E05-REQ-32)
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

  -- Verificar existência e tamanho autoritativo no Storage (E05-REQ-34, INV-16)
  select (o.metadata->>'size') into v_obj_size_text
    from storage.objects o
   where o.bucket_id = 'entregas'
     and o.name = p_caminho
   limit 1;

  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'objeto_ausente', 'chave_i18n', 'erros.objeto_ausente');
  end if;

  if v_obj_size_text is null or v_obj_size_text !~ '^[0-9]+$' then
    return jsonb_build_object('ok', false, 'codigo', 'tamanho_divergente', 'chave_i18n', 'erros.tamanho_divergente');
  end if;

  v_obj_size := v_obj_size_text::bigint;
  if v_obj_size > 50000000 then
    return jsonb_build_object('ok', false, 'codigo', 'ficheiro_grande', 'chave_i18n', 'erros.ficheiro_grande');
  end if;
  if v_obj_size <> p_tamanho_bytes then
    return jsonb_build_object('ok', false, 'codigo', 'tamanho_divergente', 'chave_i18n', 'erros.tamanho_divergente');
  end if;

  -- Registo imutável: nova versão nunca apaga as anteriores (E05-REQ-31)
  insert into app.arquivos (
    pedido_id, tipo, formato, caminho_storage, nome_storage, nome_original, tamanho_bytes, criado_por
  ) values (
    p_pedido_id, p_tipo, p_formato, p_caminho, p_caminho, p_nome_original, p_tamanho_bytes, (select auth.uid())
  )
  returning id into v_arquivo_id;

  v_estado_final := v_pedido.estado;

  if p_tipo = 'blueprint' then
    -- E05-REQ-28 / E05-REQ-70: blueprint publica sem alterar a situação do pedido
    perform app.blueprint_publicado(p_pedido_id);
    v_publicado := true;
  else
    -- E05-REQ-29: livro publica quando os 3 formatos (pdf, epub, docx) estão registados
    select count(distinct formato)::integer into v_formatos_count
      from app.arquivos
     where pedido_id = p_pedido_id
       and tipo = 'livro'
       and formato in ('pdf', 'epub', 'docx');

    if v_formatos_count = 3 then
      v_publicado := true;
      if v_pedido.livro_publicado_em is null then
        update app.pedidos
           set livro_publicado_em = now(), atualizado_em = now()
         where id = p_pedido_id;
        insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
        values (p_pedido_id, 'pedido.evento.livro_publicado', (select auth.uid()));
      end if;

      v_fecho := app.pedido_fechar(p_pedido_id);
      if coalesce((v_fecho->>'ok')::boolean, false) and (v_fecho->>'estado') is not null then
        v_estado_final := (v_fecho->>'estado')::app.estado_pedido;
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'arquivo_id', v_arquivo_id,
    'publicado', v_publicado,
    'estado_pedido', v_estado_final
  );
end;
$$;

-- 4. app.item_entregar — marca um serviço do pedido como entregue (E05-REQ-36, E05-REQ-37)
create or replace function app.item_entregar(p_item_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item app.pedido_itens%rowtype;
  v_pedido app.pedidos%rowtype;
  v_fecho jsonb;
  v_estado_final app.estado_pedido;
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  select * into v_item from app.pedido_itens where id = p_item_id;
  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  select * into v_pedido from app.pedidos where id = v_item.pedido_id for update;
  if not found or v_pedido.estado in ('pendente', 'em_analise', 'cancelado') then
    return jsonb_build_object('ok', false, 'codigo', 'estado_invalido', 'chave_i18n', 'erros.estado_invalido');
  end if;

  select * into v_item from app.pedido_itens where id = p_item_id for update;

  if v_item.entregue_em is not null then
    return jsonb_build_object('ok', false, 'codigo', 'item_entregue', 'chave_i18n', 'erros.item_entregue');
  end if;

  update app.pedido_itens
     set entregue_em = now()
   where id = p_item_id;

  insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
  values (v_pedido.id, 'pedido.evento.item_entregue', (select auth.uid()));

  v_estado_final := v_pedido.estado;
  v_fecho := app.pedido_fechar(v_pedido.id);
  if coalesce((v_fecho->>'ok')::boolean, false) and (v_fecho->>'estado') is not null then
    v_estado_final := (v_fecho->>'estado')::app.estado_pedido;
  end if;

  return jsonb_build_object(
    'ok', true,
    'estado_pedido', v_estado_final
  );
end;
$$;

-- 5. app.listar_entregas_orfas — lista objetos no Storage (>24 h) sem linha em app.arquivos
-- A remoção efetiva ocorre via API de Storage (sem DELETE direto em storage.objects).
create or replace function app.listar_entregas_orfas()
returns table (caminho text, criado_em timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.e_admin() then
    return;
  end if;

  return query
  select o.name, o.created_at
    from storage.objects o
   where o.bucket_id = 'entregas'
     and o.created_at < now() - interval '24 hours'
     and not exists (
       select 1 from app.arquivos a
        where a.caminho_storage = o.name
     )
   order by o.created_at asc;
end;
$$;

-- 6. Wrappers públicos (security invoker)
create or replace function public.arquivo_registar(
  p_pedido_id uuid,
  p_tipo app.tipo_arquivo,
  p_formato app.formato_arquivo,
  p_caminho text,
  p_nome_original text,
  p_tamanho_bytes bigint
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.arquivo_registar(
    p_pedido_id, p_tipo, p_formato, p_caminho, p_nome_original, p_tamanho_bytes
  );
$$;

create or replace function public.item_entregar(p_item_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.item_entregar(p_item_id);
$$;

create or replace function public.listar_entregas_orfas()
returns table (caminho text, criado_em timestamptz)
language sql
security invoker
set search_path = ''
as $$
  select * from app.listar_entregas_orfas();
$$;

-- 7. Permissões
revoke all on function
  app.arquivo_registar(uuid, app.tipo_arquivo, app.formato_arquivo, text, text, bigint),
  app.item_entregar(uuid),
  app.listar_entregas_orfas(),
  public.arquivo_registar(uuid, app.tipo_arquivo, app.formato_arquivo, text, text, bigint),
  public.item_entregar(uuid),
  public.listar_entregas_orfas()
from public, anon;

grant execute on function
  app.arquivo_registar(uuid, app.tipo_arquivo, app.formato_arquivo, text, text, bigint),
  app.item_entregar(uuid),
  app.listar_entregas_orfas(),
  public.arquivo_registar(uuid, app.tipo_arquivo, app.formato_arquivo, text, text, bigint),
  public.item_entregar(uuid),
  public.listar_entregas_orfas()
to authenticated;
