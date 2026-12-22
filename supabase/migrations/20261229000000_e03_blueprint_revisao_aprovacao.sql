-- =============================================================================
-- E03 S2 — Revisão ancorada em Markdown e aprovação do blueprint
-- Migração aditiva e idempotente.
-- =============================================================================
-- AIDEV-NOTE: Blueprint passa a ser versionado em Markdown no banco (app.blueprint_versoes).
-- AIDEV-NOTE: Mantém app.revisoes (avaliação 1..5) intacta (AD-45).
-- AIDEV-NOTE: Sem disparo de n8n/WhatsApp no ciclo do blueprint (AD-12).

-- 1. Tabela de versões Markdown do blueprint
create table if not exists app.blueprint_versoes (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references app.pedidos (id) on delete cascade,
  versao integer not null check (versao >= 1),
  conteudo_md text not null check (char_length(btrim(conteudo_md)) >= 1),
  publicado_em timestamptz not null default now(),
  publicado_por uuid references auth.users (id) on delete set null,
  unique (pedido_id, versao)
);

alter table app.blueprint_versoes enable row level security;

drop policy if exists "blueprint_versoes: dono lê" on app.blueprint_versoes;
create policy "blueprint_versoes: dono lê" on app.blueprint_versoes
  for select to authenticated
  using (
    exists (
      select 1 from app.pedidos p
       where p.id = blueprint_versoes.pedido_id
         and p.cliente_id = (select auth.uid())
    )
  );

drop policy if exists "blueprint_versoes: admin lê" on app.blueprint_versoes;
create policy "blueprint_versoes: admin lê" on app.blueprint_versoes
  for select to authenticated
  using (app.e_admin());

-- 2. Evolução compatível de app.blueprint_revisoes para suportar Markdown
alter table app.blueprint_revisoes
  alter column arquivo_id drop not null;

alter table app.blueprint_revisoes
  add column if not exists versao_id uuid references app.blueprint_versoes (id),
  add column if not exists versao_resolucao_id uuid references app.blueprint_versoes (id);

-- 3. Tabela de anotações ancoradas em blocos do Markdown
create table if not exists app.blueprint_anotacoes (
  id uuid primary key default gen_random_uuid(),
  revisao_id uuid not null references app.blueprint_revisoes (id) on delete cascade,
  versao_id uuid not null references app.blueprint_versoes (id) on delete cascade,
  bloco_indice integer not null check (bloco_indice >= 0),
  trecho text not null check (char_length(btrim(trecho)) between 1 and 500),
  offset_inicio integer not null check (offset_inicio >= 0),
  offset_fim integer not null check (offset_fim > offset_inicio),
  comentario text not null check (char_length(btrim(comentario)) between 1 and 2000),
  criado_em timestamptz not null default now()
);

create index if not exists blueprint_anotacoes_revisao_idx
  on app.blueprint_anotacoes (revisao_id, criado_em asc);

alter table app.blueprint_anotacoes enable row level security;

drop policy if exists "blueprint_anotacoes: dono lê" on app.blueprint_anotacoes;
create policy "blueprint_anotacoes: dono lê" on app.blueprint_anotacoes
  for select to authenticated
  using (
    exists (
      select 1
        from app.blueprint_revisoes br
        join app.pedidos p on p.id = br.pedido_id
       where br.id = blueprint_anotacoes.revisao_id
         and p.cliente_id = (select auth.uid())
    )
  );

drop policy if exists "blueprint_anotacoes: admin lê" on app.blueprint_anotacoes;
create policy "blueprint_anotacoes: admin lê" on app.blueprint_anotacoes
  for select to authenticated
  using (app.e_admin());

-- 4. RPC: publicar nova versão Markdown do blueprint (admin)
create or replace function app.blueprint_publicar_md(
  p_pedido_id uuid,
  p_conteudo_md text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_proxima_versao integer;
  v_versao_id uuid;
  v_publicado_em timestamptz;
begin
  -- AIDEV-SECURITY: somente administradores podem publicar blueprint
  if not app.e_admin() then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'nao_admin',
      'chave_i18n', 'erros.nao_admin'
    );
  end if;

  select * into v_pedido
    from app.pedidos p
   where p.id = p_pedido_id
   for update;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'erros.estado_invalido'
    );
  end if;

  if v_pedido.estado in ('cancelado', 'concluido') then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'erros.estado_invalido'
    );
  end if;

  if v_pedido.aprovado_em is not null or v_pedido.estado = 'aprovado' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'blueprint_ja_aprovado',
      'chave_i18n', 'erros.blueprint_ja_aprovado'
    );
  end if;

  if p_conteudo_md is null or char_length(btrim(p_conteudo_md)) = 0 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'comentario_invalido',
      'chave_i18n', 'erros.comentario_invalido'
    );
  end if;

  select coalesce(max(versao), 0) + 1
    into v_proxima_versao
    from app.blueprint_versoes
   where pedido_id = p_pedido_id;

  insert into app.blueprint_versoes (pedido_id, versao, conteudo_md, publicado_por)
  values (p_pedido_id, v_proxima_versao, p_conteudo_md, (select auth.uid()))
  returning id into v_versao_id;

  update app.pedidos
     set blueprint_publicado_em = coalesce(blueprint_publicado_em, now()),
         estado = 'aguardando_blueprint',
         atualizado_em = now()
   where id = p_pedido_id
  returning blueprint_publicado_em into v_publicado_em;

  -- Fecha eventual revisão aberta ao publicar nova versão (E03-REQ-07)
  update app.blueprint_revisoes
     set atendida_em = now(),
         versao_resolucao_id = v_versao_id
   where pedido_id = p_pedido_id
     and atendida_em is null;

  insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
  values (p_pedido_id, 'pedido.evento.blueprint_publicado', (select auth.uid()));

  return jsonb_build_object(
    'ok', true,
    'pedido_id', p_pedido_id,
    'versao_id', v_versao_id,
    'versao', v_proxima_versao,
    'blueprint_publicado_em', v_publicado_em
  );
end;
$$;

create or replace function public.blueprint_publicar_md(
  p_pedido_id uuid,
  p_conteudo_md text
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.blueprint_publicar_md(p_pedido_id, p_conteudo_md);
$$;

-- 5. RPC: enviar rodada de revisão (cliente)
create or replace function app.blueprint_revisao_enviar(
  p_pedido_id uuid,
  p_comentario_geral text default null,
  p_anotacoes jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_versao_id uuid;
  v_revisoes_usadas integer;
  v_tem_aberta boolean;
  v_rodada smallint;
  v_revisao_id uuid;
  v_comentario_limpo text;
  v_qtd_anotacoes integer;
  v_item jsonb;
  v_bloco integer;
  v_trecho text;
  v_inicio integer;
  v_fim integer;
  v_comentario text;
begin
  select * into v_pedido
    from app.pedidos p
   where p.id = p_pedido_id
   for update;

  if not found or v_pedido.cliente_id <> (select auth.uid()) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'erros.estado_invalido'
    );
  end if;

  if v_pedido.estado in ('cancelado', 'concluido') then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'erros.estado_invalido'
    );
  end if;

  if v_pedido.aprovado_em is not null or v_pedido.estado = 'aprovado' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'blueprint_ja_aprovado',
      'chave_i18n', 'erros.blueprint_ja_aprovado'
    );
  end if;

  select count(*)::integer,
         coalesce(bool_or(atendida_em is null), false)
    into v_revisoes_usadas, v_tem_aberta
    from app.blueprint_revisoes
   where pedido_id = p_pedido_id;

  if v_tem_aberta then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'revisao_ja_aberta',
      'chave_i18n', 'erros.revisao_ja_aberta'
    );
  end if;

  -- INV-10: teto rígido de 2 rodadas de revisão
  if v_revisoes_usadas >= 2 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'revisoes_esgotadas',
      'chave_i18n', 'erros.revisoes_esgotadas'
    );
  end if;

  select id into v_versao_id
    from app.blueprint_versoes
   where pedido_id = p_pedido_id
   order by versao desc
   limit 1;

  v_comentario_limpo := nullif(btrim(coalesce(p_comentario_geral, '')), '');
  if v_comentario_limpo is not null and char_length(v_comentario_limpo) > 2000 then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'comentario_invalido',
      'chave_i18n', 'erros.comentario_invalido'
    );
  end if;

  if p_anotacoes is null then
    p_anotacoes := '[]'::jsonb;
  elsif jsonb_typeof(p_anotacoes) <> 'array' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'comentario_invalido',
      'chave_i18n', 'erros.comentario_invalido'
    );
  end if;

  v_qtd_anotacoes := jsonb_array_length(p_anotacoes);

  -- E03-REQ-09 / E03-REQ-23: exige comentário geral OU ao menos uma anotação
  if v_qtd_anotacoes = 0 and v_comentario_limpo is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'comentario_invalido',
      'chave_i18n', 'erros.comentario_invalido'
    );
  end if;

  if v_qtd_anotacoes > 0 and v_versao_id is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'erros.estado_invalido'
    );
  end if;

  v_rodada := (v_revisoes_usadas + 1)::smallint;

  insert into app.blueprint_revisoes (pedido_id, versao_id, rodada, comentario_geral)
  values (p_pedido_id, v_versao_id, v_rodada, v_comentario_limpo)
  returning id into v_revisao_id;

  for v_item in select * from jsonb_array_elements(p_anotacoes)
  loop
    v_bloco := coalesce((v_item->>'bloco_indice')::integer, -1);
    v_trecho := btrim(coalesce(v_item->>'trecho', ''));
    v_inicio := coalesce((v_item->>'offset_inicio')::integer, -1);
    v_fim := coalesce((v_item->>'offset_fim')::integer, -1);
    v_comentario := btrim(coalesce(v_item->>'comentario', ''));

    if v_bloco < 0
       or char_length(v_trecho) not between 1 and 500
       or v_inicio < 0
       or v_fim <= v_inicio
       or char_length(v_comentario) not between 1 and 2000 then
      raise exception 'comentario_invalido';
    end if;

    insert into app.blueprint_anotacoes (
      revisao_id, versao_id, bloco_indice, trecho, offset_inicio, offset_fim, comentario
    )
    values (
      v_revisao_id, v_versao_id, v_bloco, v_trecho, v_inicio, v_fim, v_comentario
    );
  end loop;

  update app.pedidos
     set estado = 'em_revisao',
         atualizado_em = now()
   where id = p_pedido_id;

  insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
  values (p_pedido_id, 'pedido.evento.blueprint_revisao_enviada', (select auth.uid()));

  return jsonb_build_object(
    'ok', true,
    'revisao_id', v_revisao_id,
    'rodada', v_rodada,
    'revisoes_restantes', greatest(0, 2 - v_rodada)
  );
exception
  when invalid_text_representation then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'comentario_invalido',
      'chave_i18n', 'erros.comentario_invalido'
    );
  when others then
    if sqlerrm = 'comentario_invalido' then
      return jsonb_build_object(
        'ok', false,
        'codigo', 'comentario_invalido',
        'chave_i18n', 'erros.comentario_invalido'
      );
    end if;
    raise;
end;
$$;

create or replace function public.blueprint_revisao_enviar(
  p_pedido_id uuid,
  p_comentario_geral text default null,
  p_anotacoes jsonb default '[]'::jsonb
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.blueprint_revisao_enviar(p_pedido_id, p_comentario_geral, p_anotacoes);
$$;

-- 6. RPC: aprovar blueprint (cliente)
create or replace function app.blueprint_aprovar(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_tem_aberta boolean;
  v_aprovado_em timestamptz;
begin
  select * into v_pedido
    from app.pedidos p
   where p.id = p_pedido_id
   for update;

  if not found or v_pedido.cliente_id <> (select auth.uid()) then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'erros.estado_invalido'
    );
  end if;

  if v_pedido.estado in ('cancelado', 'concluido') or v_pedido.blueprint_publicado_em is null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'estado_invalido',
      'chave_i18n', 'erros.estado_invalido'
    );
  end if;

  if v_pedido.aprovado_em is not null or v_pedido.estado = 'aprovado' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'blueprint_ja_aprovado',
      'chave_i18n', 'erros.blueprint_ja_aprovado'
    );
  end if;

  select exists (
    select 1 from app.blueprint_revisoes
     where pedido_id = p_pedido_id
       and atendida_em is null
  ) into v_tem_aberta;

  if v_tem_aberta then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'revisao_ja_aberta',
      'chave_i18n', 'erros.revisao_ja_aberta'
    );
  end if;

  update app.pedidos
     set aprovado_em = now(),
         estado = 'aprovado',
         atualizado_em = now()
   where id = p_pedido_id
  returning aprovado_em into v_aprovado_em;

  insert into app.pedido_eventos (pedido_id, chave_i18n, autor_id)
  values (p_pedido_id, 'pedido.evento.blueprint_aprovado', (select auth.uid()));

  return jsonb_build_object(
    'ok', true,
    'pedido_id', p_pedido_id,
    'aprovado_em', v_aprovado_em
  );
end;
$$;

create or replace function public.blueprint_aprovar(p_pedido_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.blueprint_aprovar(p_pedido_id);
$$;

-- 7. Estender app.blueprint_resumo com versao_atual, revisoes e anotacoes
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
  v_versao app.blueprint_versoes%rowtype;
  v_tem_versao boolean := false;
  v_revisoes_usadas integer := 0;
  v_revisao_aberta boolean := false;
  v_revisoes jsonb := '[]'::jsonb;
begin
  select * into v_pedido
    from app.pedidos p
   where p.id = p_pedido_id;

  if not found then
    return null;
  end if;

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

  select * into v_versao
    from app.blueprint_versoes bv
   where bv.pedido_id = p_pedido_id
   order by bv.versao desc
   limit 1;
  v_tem_versao := found;

  select count(*)::integer,
         coalesce(bool_or(atendida_em is null), false)
    into v_revisoes_usadas,
         v_revisao_aberta
    from app.blueprint_revisoes br
   where br.pedido_id = p_pedido_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', br.id,
        'rodada', br.rodada,
        'versao_id', br.versao_id,
        'comentario_geral', br.comentario_geral,
        'criado_em', br.criado_em,
        'atendida_em', br.atendida_em,
        'anotacoes', coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', ba.id,
                'versao_id', ba.versao_id,
                'bloco_indice', ba.bloco_indice,
                'trecho', ba.trecho,
                'offset_inicio', ba.offset_inicio,
                'offset_fim', ba.offset_fim,
                'comentario', ba.comentario,
                'criado_em', ba.criado_em
              )
              order by ba.criado_em asc, ba.id asc
            )
            from app.blueprint_anotacoes ba
           where ba.revisao_id = br.id
          ),
          '[]'::jsonb
        )
      )
      order by br.rodada asc
    ),
    '[]'::jsonb
  )
    into v_revisoes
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
    end,
    'versao_atual', case
      when v_tem_versao then jsonb_build_object(
        'id', v_versao.id,
        'versao', v_versao.versao,
        'conteudo_md', v_versao.conteudo_md,
        'publicado_em', v_versao.publicado_em
      )
      else null
    end,
    'revisoes', v_revisoes
  );
end;
$$;

-- 8. Atualizar app.pedidos_operacao e public.pedidos_operacao
-- Lendo exclusivamente app.blueprint_revisoes e anexando blueprint_publicado_em ao final
create or replace view app.pedidos_operacao
with (security_invoker = true) as
select
  p.id as pedido_id,
  p.numero,
  p.cliente_id as cliente_user_id,
  trim(concat(pr.nome, ' ', pr.sobrenome)) as cliente_nome,
  pr.email as cliente_email,
  pr.telefone as cliente_telefone,
  p.estado,
  case
    when p.estado = 'pendente' then 'pendente_pagamento'
    when p.estado = 'cancelado' then 'cancelado'
    when p.estado = 'em_analise' then 'pagamento_realizado'
    when p.estado in ('confirmado', 'respondendo') then 'em_preenchimento'
    when p.estado = 'aguardando_blueprint' then 'formulario_enviado'
    when p.estado = 'em_revisao' and exists (
      select 1 from app.blueprint_revisoes br
       where br.pedido_id = p.id and br.atendida_em is null
    ) then 'revisao'
    when p.estado = 'em_revisao' then 'formulario_enviado'
    when p.estado in ('aprovado', 'em_producao') then 'criacao_livro_pendente'
    when p.estado = 'concluido' then 'livro_concluido'
    else 'pendente_pagamento'
  end as situacao,
  p.valor_total_centavos,
  p.valor_base_centavos,
  p.inclui_criacao,
  p.criado_em,
  p.pagamento_solicitado_em,
  p.pagamento_confirmado_em,
  p.respostas_enviadas_em,
  p.aprovado_em,
  p.livro_publicado_em,
  p.cancelado_em,
  greatest(
    p.criado_em,
    coalesce(p.pagamento_solicitado_em, p.criado_em),
    coalesce(p.pagamento_confirmado_em, p.criado_em),
    coalesce(p.respostas_enviadas_em, p.criado_em),
    coalesce(p.aprovado_em, p.criado_em),
    coalesce(p.livro_publicado_em, p.criado_em),
    coalesce(p.cancelado_em, p.criado_em),
    coalesce(itens_agg.ultimo_entregue_em, p.criado_em)
  ) as ultimo_evento_em,
  coalesce(bp_md.blueprint_criado_em, bp.blueprint_criado_em) as blueprint_criado_em,
  case
    when p.respostas_enviadas_em is not null
      and coalesce(bp_md.blueprint_criado_em, bp.blueprint_criado_em) is null
      and p.estado not in ('cancelado', 'concluido')
      and now() > p.respostas_enviadas_em + interval '24 hours'
    then now() - (p.respostas_enviadas_em + interval '24 hours')
    else null
  end as blueprint_atraso_ha,
  case
    when p.aprovado_em is not null
      and p.livro_publicado_em is null
      and p.estado not in ('cancelado', 'concluido')
      and now() > p.aprovado_em + interval '48 hours'
    then now() - (p.aprovado_em + interval '48 hours')
    else null
  end as livro_atraso_ha,
  srv_atraso.servico_atraso_ha,
  srv_atraso.servico_atraso_item_id,
  srv_atraso.servico_atraso_item_nome,
  srv_atraso.servico_prazo_horas,
  srv_atraso.servico_deadline,
  notif.id as notificacao_id,
  notif.evento as notificacao_fluxo,
  notif.estado as notificacao_estado,
  notif.enviada_em as notificacao_enviada_em,
  notif.atualizada_em as notificacao_atualizada_em,
  notif.erro as notificacao_erro,
  comp.caminho_storage as comprovante_caminho,
  comp.nome_original as comprovante_nome,
  comp.tamanho_bytes as comprovante_tamanho_bytes,
  comp.criado_em as comprovante_enviado_em,
  p.blueprint_publicado_em
from app.pedidos p
join app.profiles pr on pr.user_id = p.cliente_id
left join lateral (
  select max(pi.entregue_em) as ultimo_entregue_em
    from app.pedido_itens pi
   where pi.pedido_id = p.id
) itens_agg on true
left join lateral (
  select max(a.criado_em) as blueprint_criado_em
    from app.arquivos a
   where a.pedido_id = p.id and a.tipo = 'blueprint'
) bp on true
left join lateral (
  select max(bv.publicado_em) as blueprint_criado_em
    from app.blueprint_versoes bv
   where bv.pedido_id = p.id
) bp_md on true
left join lateral (
  select
    now() - (p.pagamento_confirmado_em + make_interval(hours => pi.prazo_horas)) as servico_atraso_ha,
    pi.id as servico_atraso_item_id,
    pi.nome_chave as servico_atraso_item_nome,
    pi.prazo_horas as servico_prazo_horas,
    p.pagamento_confirmado_em + make_interval(hours => pi.prazo_horas) as servico_deadline
    from app.pedido_itens pi
   where pi.pedido_id = p.id
     and pi.entregue_em is null
     and pi.prazo_horas is not null
     and p.pagamento_confirmado_em is not null
     and p.estado not in ('cancelado', 'concluido')
     and now() > p.pagamento_confirmado_em + make_interval(hours => pi.prazo_horas)
   order by (p.pagamento_confirmado_em + make_interval(hours => pi.prazo_horas)) asc
   limit 1
) srv_atraso on true
left join lateral (
  select n.id, n.evento, n.estado, n.enviada_em, n.atualizada_em, n.erro
    from app.notificacoes n
   where n.pedido_id = p.id
   order by n.criado_em desc
   limit 1
) notif on true
left join lateral (
  select a.caminho_storage, a.nome_original, a.tamanho_bytes, a.criado_em
    from app.arquivos a
   where a.pedido_id = p.id and a.tipo = 'comprovante'
   order by a.criado_em desc
   limit 1
) comp on true;

create or replace view public.pedidos_operacao
with (security_invoker = true) as
select * from app.pedidos_operacao;

-- 9. Permissões
revoke all on function
  app.blueprint_publicar_md(uuid, text),
  public.blueprint_publicar_md(uuid, text),
  app.blueprint_revisao_enviar(uuid, text, jsonb),
  public.blueprint_revisao_enviar(uuid, text, jsonb),
  app.blueprint_aprovar(uuid),
  public.blueprint_aprovar(uuid)
from public, anon;

grant execute on function
  app.blueprint_publicar_md(uuid, text),
  public.blueprint_publicar_md(uuid, text),
  app.blueprint_revisao_enviar(uuid, text, jsonb),
  public.blueprint_revisao_enviar(uuid, text, jsonb),
  app.blueprint_aprovar(uuid),
  public.blueprint_aprovar(uuid)
to authenticated, service_role;
