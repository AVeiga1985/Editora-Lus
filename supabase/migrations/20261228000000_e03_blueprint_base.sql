-- =============================================================================
-- E03 S1 — Base do Blueprint (blueprint_publicado_em, blueprint_revisoes e resumo)
-- Migração aditiva e idempotente.
-- =============================================================================
-- AIDEV-NOTE: Reutiliza app.arquivo_registar (E05) que já invoca app.blueprint_publicado.
-- AIDEV-NOTE: Mantém app.revisoes (avaliação 1..5) intacta (AD-45).
-- AIDEV-NOTE: Sem disparo de n8n/WhatsApp na publicação do blueprint (AD-12).

-- 1. Coluna de marco OKR-1 em app.pedidos
alter table app.pedidos
  add column if not exists blueprint_publicado_em timestamptz;

-- 2. Tabela dedicada para rodadas de revisão do blueprint (AD-45, AD-47)
create table if not exists app.blueprint_revisoes (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references app.pedidos (id) on delete cascade,
  arquivo_id uuid not null references app.arquivos (id),
  rodada smallint not null check (rodada in (1, 2)),
  comentario_geral text check (
    comentario_geral is null
    or char_length(btrim(comentario_geral)) between 1 and 2000
  ),
  criado_em timestamptz not null default now(),
  atendida_em timestamptz,
  arquivo_resolucao_id uuid references app.arquivos (id),
  unique (pedido_id, rodada)
);

-- Índice parcial único: no máximo uma revisão aberta por pedido (E03-REQ-10, AD-47)
create unique index if not exists blueprint_revisoes_uma_aberta_idx
  on app.blueprint_revisoes (pedido_id)
  where atendida_em is null;

-- 3. RLS em app.blueprint_revisoes (AD-5, AD-6)
alter table app.blueprint_revisoes enable row level security;

drop policy if exists "blueprint_revisoes: dono lê" on app.blueprint_revisoes;
create policy "blueprint_revisoes: dono lê" on app.blueprint_revisoes
  for select to authenticated
  using (
    exists (
      select 1
        from app.pedidos p
       where p.id = blueprint_revisoes.pedido_id
         and p.cliente_id = (select auth.uid())
    )
  );

drop policy if exists "blueprint_revisoes: admin lê" on app.blueprint_revisoes;
create policy "blueprint_revisoes: admin lê" on app.blueprint_revisoes
  for select to authenticated
  using (app.e_admin());

-- 4. Implementação real de app.blueprint_publicado(uuid) (E03-REQ-20, OKR-1, AD-12)
create or replace function app.blueprint_publicado(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_arquivo_id uuid;
  v_publicado_em timestamptz;
begin
  select a.id
    into v_arquivo_id
    from app.arquivos a
   where a.pedido_id = p_pedido_id
     and a.tipo = 'blueprint'
   order by a.criado_em desc, a.id desc
   limit 1;

  -- Preserva o marco original do primeiro upload (OKR-1, E03-REQ-20)
  update app.pedidos
     set blueprint_publicado_em = coalesce(blueprint_publicado_em, now()),
         atualizado_em = now()
   where id = p_pedido_id
  returning blueprint_publicado_em into v_publicado_em;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'erros.estado_invalido'
    );
  end if;

  -- Fecha eventual revisão aberta ao publicar nova versão (E03-REQ-07)
  if v_arquivo_id is not null then
    update app.blueprint_revisoes
       set atendida_em = now(),
           arquivo_resolucao_id = v_arquivo_id
     where pedido_id = p_pedido_id
       and atendida_em is null;
  end if;

  insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
  values (p_pedido_id, 'pedido.evento.blueprint_publicado', (select auth.uid()));

  return jsonb_build_object(
    'ok', true,
    'pedido_id', p_pedido_id,
    'arquivo_id', v_arquivo_id,
    'blueprint_publicado_em', v_publicado_em
  );
end;
$$;

-- 5. Leitura de resumo do blueprint para dono/admin (E03-REQ-02, E03-REQ-04)
create or replace function app.blueprint_resumo(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_arquivo app.arquivos%rowtype;
  v_tem_arquivo boolean := false;
  v_revisoes_usadas integer := 0;
  v_revisao_aberta boolean := false;
begin
  select * into v_pedido
    from app.pedidos p
   where p.id = p_pedido_id;

  if not found then
    return null;
  end if;

  -- AIDEV-SECURITY: isolamento entre clientes; apenas dono ou admin (INV-1, INV-4)
  if v_pedido.cliente_id <> (select auth.uid()) and not app.e_admin() then
    return null;
  end if;

  select * into v_arquivo
    from app.arquivos a
   where a.pedido_id = p_pedido_id
     and a.tipo = 'blueprint'
   order by a.criado_em desc, a.id desc
   limit 1;
  v_tem_arquivo := found;

  select count(*)::integer,
         coalesce(bool_or(atendida_em is null), false)
    into v_revisoes_usadas,
         v_revisao_aberta
    from app.blueprint_revisoes br
   where br.pedido_id = p_pedido_id;

  return jsonb_build_object(
    'pedido_id', v_pedido.id,
    'estado', v_pedido.estado,
    'blueprint_publicado_em', v_pedido.blueprint_publicado_em,
    'aprovado_em', v_pedido.aprovado_em,
    'revisoes_usadas', v_revisoes_usadas,
    'revisoes_restantes', greatest(0, 2 - v_revisoes_usadas),
    'revisao_aberta', v_revisao_aberta,
    'arquivo', case
      when v_tem_arquivo then jsonb_build_object(
        'id', v_arquivo.id,
        'caminho_storage', v_arquivo.caminho_storage,
        'nome_original', v_arquivo.nome_original,
        'tamanho_bytes', v_arquivo.tamanho_bytes,
        'criado_em', v_arquivo.criado_em
      )
      else null
    end
  );
end;
$$;

create or replace function public.blueprint_resumo(p_pedido_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.blueprint_resumo(p_pedido_id);
$$;

-- 6. Permissões
revoke all on function
  app.blueprint_publicado(uuid),
  app.blueprint_resumo(uuid),
  public.blueprint_resumo(uuid)
from public, anon;

grant execute on function
  app.blueprint_resumo(uuid),
  public.blueprint_resumo(uuid)
to authenticated, service_role;
