-- =============================================================================
-- A composição e o Pix — configuração do dinheiro, pacotes e as RPCs do pedido
-- =============================================================================
-- Story: E01/S2 — A composição e o Pix (REQ-10..23, REQ-41/42, REQ-51..54)
-- Spine: AD-2 (o estado só muda por RPC, com linha em `pedido_eventos`),
--        AD-6 (escrita só por RPC, preços relidos no servidor),
--        AD-19 (total congelado na criação) e
--        AD-20 (só se cancela antes do pagamento confirmado).
--
-- Regras do ficheiro (as mesmas da fundação):
--   * Idempotente: `create ... if not exists`, `create or replace`, `on
--     conflict do nothing`. Reaplicar não duplica objetos nem linhas.
--   * Nada vive em `public` além das RPCs finas e das portas de serviço: `app`
--     continua fora do PostgREST. O schema é memória; o poder é o `grant`.
--   * Toda a função `security definer` tem `set search_path = ''` e escreve
--     `app.*` / `auth.*` qualificado.
--   * Nenhum preço vem do browser: `pedido_simular` e `pedido_criar` releem
--     `app.configuracao.preco_centavos` e `app.servicos.valor_centavos`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. app.configuracao — o dinheiro e o Pix, como dado
-- -----------------------------------------------------------------------------
-- Uma linha só (a chave primária booleana é a forma mais simples de o
-- declarar). Nasce semeada com as omissões conhecidas para que a primeira
-- aplicação nunca deixe a composição sem preço; `npm run seed` reescreve-a a
-- partir do `.env.local` **uma vez** e a partir daí a base é a fonte canónica
-- (decisão 1 do party mode): o `.env.local` já não a toca.
create table if not exists app.configuracao (
  id boolean primary key default true,
  preco_centavos integer not null check (preco_centavos > 0),
  pix_chave text,
  pix_nome text,
  pix_banco text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint configuracao_unica check (id)
);

-- A migração **não** instala o Pix: uma chave que recebe dinheiro não pode
-- nascer de um ficheiro aplicado num projeto qualquer. Nasce só o preço; é o
-- `npm run seed` que escreve a chave, o nome e o banco, pela porta
-- `public.configuracao_semear`.
insert into app.configuracao (id, preco_centavos)
values (true, 14790)
on conflict (id) do nothing;

alter table app.configuracao enable row level security;
revoke all on app.configuracao from anon, authenticated;
grant all on app.configuracao to service_role;

-- Sem política nenhuma e sem `grant` a clientes: nem o dono de um pedido lê a
-- configuração, e nenhum `insert`/`update` direto é possível.

-- -----------------------------------------------------------------------------
-- 2. app.servico_pacote_itens — o que um pacote já agrupa (REQ-23)
-- -----------------------------------------------------------------------------
-- "Publicação em três plataformas" é **uma** linha com preço fechado. Quando o
-- cliente escolhe o pacote *e* um dos serviços que ele agrupa, a linha do
-- pacote cobre o serviço: o total soma o pacote uma vez e não os agrupados. A
-- regra vive aqui, em dados, e não no componente (decisão 4).
create table if not exists app.servico_pacote_itens (
  pacote_id uuid not null references app.servicos (id) on delete cascade,
  servico_id uuid not null references app.servicos (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (pacote_id, servico_id),
  constraint servico_pacote_itens_distintos check (pacote_id <> servico_id)
);

alter table app.servico_pacote_itens enable row level security;
revoke all on app.servico_pacote_itens from anon, authenticated;
grant all on app.servico_pacote_itens to service_role;

-- A semente diz que o pacote cobre a publicação na Amazon e a publicação em
-- outras plataformas; a administração (E05) pode declarar mais pares sem
-- alterar as RPCs.
insert into app.servico_pacote_itens (pacote_id, servico_id)
select pacote.id, servico.id
from app.servicos pacote
join app.servicos servico
  on servico.secao = pacote.secao
 and servico.nome_chave in ('publicacao_amazon', 'publicacao_outras_plataformas')
where pacote.secao = 'catalogo'
  and pacote.nome_chave = 'pacote_publicacao_tres_plataformas'
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- 3. O catálogo também para quem já tem sessão (REQ-11)
-- -----------------------------------------------------------------------------
-- A fundação deu `select` a `anon` em `app.servicos` e não a `authenticated`: o
-- catálogo funcionava para o visitante e partia para o cliente com conta — a
-- composição, que corre com sessão, não conseguia ler o preço de um serviço. A
-- política `servicos: público lê publicados` já é a mesma para os dois papéis
-- (e a migração de admin pode já ter aberto este `grant`); o que faltava era a
-- GRANT, e repeti-la não tira nada a ninguém.
grant select on app.servicos to authenticated;

-- -----------------------------------------------------------------------------
-- 4. Um só pedido pendente por cliente (REQ-19)
-- -----------------------------------------------------------------------------
-- O índice parcial é a garantia, não a checagem de código: duas abas a criar ao
-- mesmo tempo batem no mesmo índice e a segunda é recusada pela base, com o
-- código `pedido_pendente_existente` do contrato.
create unique index if not exists pedidos_um_pendente_por_cliente
  on app.pedidos (cliente_id)
  where estado = 'pendente';

-- -----------------------------------------------------------------------------
-- 5. O comprovante relido pelo cliente (REQ-51)
-- -----------------------------------------------------------------------------
-- A fundação deixa o cliente **anexar** o comprovante antes do pagamento, mas
-- nenhuma política de `select` — sem uma, o Storage nega a leitura do objeto
-- que a pessoa acabou de enviar e a tela não consegue mostrar o anexo. A
-- leitura é a mesma condição da escrita: dono, no próprio pedido; o
-- comprovante de um pedido pago continua legível (é o recibo do cliente) e é a
-- escrita que fecha depois da confirmação (REQ-54).
drop policy if exists "comprovantes: dono lê os seus" on storage.objects;
create policy "comprovantes: dono lê os seus" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'comprovantes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1
        from app.pedidos p
       where p.id::text = (storage.foldername(name))[2]
         and p.cliente_id = (select auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 6. Helpers do pedido
-- -----------------------------------------------------------------------------

-- 6.1 app.preco_centavos() — a criação do livro, lida da configuração.
--    Devolve `null` quando a configuração ainda não existe: a composição
--    responde `configuracao_ausente` em vez de somar um preço inventado.
create or replace function app.preco_centavos()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select c.preco_centavos from app.configuracao c where c.id;
$$;

revoke all on function app.preco_centavos() from public, anon;
grant execute on function app.preco_centavos() to authenticated, service_role;

-- 6.2 app.pedido_pendente() — o id do pedido pendente do cliente da sessão.
create or replace function app.pedido_pendente()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.id
    from app.pedidos p
   where p.cliente_id = (select auth.uid())
     and p.estado = 'pendente'
   order by p.criado_em desc
   limit 1;
$$;

revoke all on function app.pedido_pendente() from public, anon, authenticated;
grant execute on function app.pedido_pendente() to service_role;

-- 6.3 app.pedido_resumo(pedido_id) — a ficha congelada de um pedido.
--    Só devolve a linha quando ela é de quem pergunta: a guarda compara
--    `cliente_id = auth.uid()` aqui, e não numa vista, para que um id
--    adivinhado nunca abra nada (INV-1). É a mesma para o dono e para um
--    admin — o painel (E05) tem a sua própria leitura.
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

-- -----------------------------------------------------------------------------
-- 7. RPCs do pedido (AD-2, AD-6, AD-19, AD-20)
-- -----------------------------------------------------------------------------
-- Contrato comum de retorno: { ok, codigo, chave_i18n, … }
-- Códigos → chaves de i18n:
--   sem_sessao                       → entrar.erro.sessao
--   total_vazio                      → compor.nota.vazio
--   configuracao_ausente             → compor.erro.sistema
--   pedido_pendente_existente        → compor.erro.pendente
--   servico_indisponivel             → compor.erro.disponivel
--   servico_duplicado                → compor.erro.sistema
--   pedido_ausente / sem_permissao   → pedido.semPermissao
--   pedido_pagamento_confirmado      → pedido.cancelar.recusado
--   pedido_ja_cancelado              → pedido.cancelar.jaCancelado
--   pedido_aviso_registado           → pedido.aviso.registado
--   pedido_aviso_repetido            → pedido.aviso.jaRegistado
--   dados_invalidos                  → comum.erro.rede
-- A divergência (REQ-18) não é código: viaja no booleano `divergente` de
-- `pedido_criar`, e só ali (decisão 5).

-- 7.1 app.pedido_simular(inclui_criacao, servico_ids) ------------------------
-- O total parcial da composição. Nunca grava: devolve o preço da base relido da
-- configuração e a soma dos serviços relidos do catálogo, com os nomes das
-- linhas (é o que a tela pinta junto com o número). Ids desconhecidos,
-- inativos ou da secção `consulta` **saem** e vêm em `removidos` (REQ-14);
-- os serviços já cobertos por um pacote escolhido ficam fora da soma e vêm em
-- `cobertos` (REQ-23).
create or replace function app.pedido_simular(
  p_inclui_criacao boolean,
  p_servicos uuid[]
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_inclui boolean := coalesce(p_inclui_criacao, false);
  v_ids uuid[] := coalesce(p_servicos, '{}'::uuid[]);
  v_preco integer;
  v_linhas jsonb;
  v_removidos jsonb;
  v_cobertos jsonb;
  v_subtotal integer := 0;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'codigo', 'sem_sessao', 'chave_i18n', 'entrar.erro.sessao');
  end if;

  if cardinality(v_ids) <> (
    select count(distinct t)::integer from unnest(v_ids) as t
  ) then
    return jsonb_build_object('ok', false, 'codigo', 'servico_duplicado', 'chave_i18n', 'compor.erro.sistema');
  end if;

  v_preco := app.preco_centavos();
  if p_inclui_criacao and v_preco is null then
    return jsonb_build_object('ok', false, 'codigo', 'configuracao_ausente', 'chave_i18n', 'compor.erro.sistema');
  end if;

  -- Os ids que vieram do browser e não são deste catálogo.
  select coalesce(jsonb_agg(t::text), '[]'::jsonb)
    into v_removidos
    from unnest(v_ids) as t
   where not exists (
     select 1 from app.servicos s
      where s.id = t and s.secao = 'catalogo' and s.publicado
   );

  -- Os serviços agrupados por um pacote publicado que também foi escolhido.
  select coalesce(jsonb_agg(s.nome_chave order by s.ordem), '[]'::jsonb)
    into v_cobertos
    from app.servicos s
   where s.id = any (v_ids)
     and exists (
       select 1
         from app.servico_pacote_itens pi
         join app.servicos p on p.id = pi.pacote_id
        where pi.servico_id = s.id
          and pi.pacote_id = any (v_ids)
          and p.secao = 'catalogo'
          and p.publicado
     );

  select
      coalesce(
        jsonb_agg(jsonb_build_object(
                    'servico_id', s.id,
                    'nome_chave', s.nome_chave,
                    'grupo_chave', s.grupo_chave,
                    'valor_centavos', s.valor_centavos,
                    'prazo_horas', s.prazo_horas,
                    'ordem', s.ordem
                  ) order by s.ordem, s.id),
        '[]'::jsonb
      ),
      coalesce(sum(s.valor_centavos), 0)
    into v_linhas, v_subtotal
    from app.servicos s
   where s.id = any (v_ids)
     and s.secao = 'catalogo'
     and s.publicado
     and not exists (
       select 1
         from app.servico_pacote_itens pi
         join app.servicos p on p.id = pi.pacote_id
        where pi.servico_id = s.id
          and pi.pacote_id = any (v_ids)
          and p.secao = 'catalogo'
          and p.publicado
     );

  return jsonb_build_object(
    'ok', true,
    'codigo', 'composicao',
    'chave_i18n', 'compor.total.selo',
    'inclui_criacao', p_inclui_criacao,
    'servicos', v_linhas,
    'removidos', v_removidos,
    'cobertos', v_cobertos,
    'base_centavos', case when p_inclui_criacao then v_preco else 0 end,
    'servicos_centavos', v_subtotal,
    'total_centavos', (case when p_inclui_criacao then v_preco else 0 end) + v_subtotal,
    'pedido_pendente', app.pedido_pendente()
  );
end;
$$;

-- 7.2 app.pedido_criar(inclui_criacao, servico_ids, total_previsto_centavos) --
-- Congela o pedido (AD-19). As regras, pela ordem em que a tela as mostra:
--   1. já há um pendente → `pedido_pendente_existente` com a ficha dele
--      (REQ-19; a segunda aba fecha na primeira);
--   2. nada escolhido → `total_vazio` (REQ-13: nenhuma linha é escrita);
--   3. algum serviço saiu → `servico_indisponivel` com o nome e o total já
--      recalculado, e **nada** é gravado (REQ-15);
--   4. preços relidos, total gravado (REQ-16). O `total_previsto_centavos` do
--      ecrã só serve para a tela saber que divergiu (REQ-18): nunca é gravado.
-- `pix_codigo` nasce nulo e é montado pelo servidor logo depois, na mesma
-- operação (decisão 1); `pix_chave_i18n` fica nulo porque o código já carrega o
-- valor e o nome de quem recebe.
create or replace function app.pedido_criar(
  p_inclui_criacao boolean,
  p_servicos uuid[],
  p_total_previsto_centavos integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_inclui boolean := coalesce(p_inclui_criacao, false);
  v_ids uuid[] := coalesce(p_servicos, '{}'::uuid[]);
  v_preco integer;
  v_pendente uuid;
  v_linhas jsonb;
  v_faltante record;
  v_subtotal integer := 0;
  v_base integer := 0;
  v_total integer;
  v_numero bigint;
  v_pedido uuid;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'codigo', 'sem_sessao', 'chave_i18n', 'entrar.erro.sessao');
  end if;

  if cardinality(v_ids) <> (
    select count(distinct t)::integer from unnest(v_ids) as t
  ) then
    return jsonb_build_object('ok', false, 'codigo', 'servico_duplicado', 'chave_i18n', 'compor.erro.sistema');
  end if;

  v_pendente := app.pedido_pendente();
  if v_pendente is not null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_pendente_existente',
      'chave_i18n', 'compor.erro.pendente',
      'pedido', app.pedido_resumo(v_pendente)
    );
  end if;

  if not v_inclui and cardinality(v_ids) = 0 then
    return jsonb_build_object('ok', false, 'codigo', 'total_vazio', 'chave_i18n', 'compor.nota.vazio');
  end if;

  v_preco := app.preco_centavos();
  if v_inclui and v_preco is null then
    return jsonb_build_object('ok', false, 'codigo', 'configuracao_ausente', 'chave_i18n', 'compor.erro.sistema');
  end if;

  select s.id, s.nome_chave
    into v_faltante
    from unnest(v_ids) as t
    left join app.servicos s on s.id = t
   where s.id is null or s.secao <> 'catalogo' or not s.publicado
   limit 1;

  if found then
    -- O total que continua válido — o das linhas que ficaram —, para a tela
    -- não mostrar um número que o servidor já não sustenta (REQ-15).
    return jsonb_build_object(
      'ok', false,
      'codigo', 'servico_indisponivel',
      'chave_i18n', 'compor.erro.disponivel',
      'servico_id', v_faltante.id,
      'nome_chave', v_faltante.nome_chave,
      'total_centavos', (
        select coalesce(sum(x.valor_centavos), 0) + case when v_inclui then coalesce(v_preco, 0) else 0 end
          from app.servicos x
         where x.id = any (v_ids) and x.secao = 'catalogo' and x.publicado
           and not exists (
             select 1
               from app.servico_pacote_itens pi
               join app.servicos p on p.id = pi.pacote_id
              where pi.servico_id = x.id
                and pi.pacote_id = any (v_ids)
                and p.secao = 'catalogo'
                and p.publicado
           )
      )
    );
  end if;

  -- A fotografia dos preços, relida agora: o browser nunca decide quanto se
  -- paga (AD-6). Um serviço coberto por um pacote escolhido não entra (REQ-23).
  select
      coalesce(
        jsonb_agg(
          jsonb_build_object(
            'servico_id', s.id,
            'nome_chave', s.nome_chave,
            'valor_centavos', s.valor_centavos,
            'prazo_horas', s.prazo_horas,
            'grupo_chave', s.grupo_chave,
            'ordem', s.ordem
          ) order by s.ordem, s.id
        ),
        '[]'::jsonb
      ),
      coalesce(sum(s.valor_centavos), 0)
    into v_linhas, v_subtotal
    from app.servicos s
   where s.id = any (v_ids)
     and s.secao = 'catalogo'
     and s.publicado
     and not exists (
       select 1
         from app.servico_pacote_itens pi
        where pi.servico_id = s.id
          and pi.pacote_id = any (v_ids)
     );

  v_base := case when v_inclui then v_preco else 0 end;
  v_total := v_base + v_subtotal;

  begin
    insert into app.pedidos (
      cliente_id, estado, inclui_criacao, valor_base_centavos, valor_total_centavos,
      pix_codigo, pix_chave_i18n
    )
    values (
      v_user, 'pendente', p_inclui_criacao,
      case when p_inclui_criacao then v_base else null end,
      v_total, null, null
    )
    returning id, numero into v_pedido, v_numero;
  exception when unique_violation then
    -- Duas abas ao mesmo tempo: a que chegou depois encontra a linha da
    -- primeira pelo índice parcial `pedidos_um_pendente_por_cliente`.
    v_pendente := app.pedido_pendente();
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_pendente_existente',
      'chave_i18n', 'compor.erro.pendente',
      'pedido', case when v_pendente is null then null else app.pedido_resumo(v_pendente) end
    );
  end;

  insert into app.pedido_itens (pedido_id, servico_id, nome_chave, valor_centavos, prazo_horas, ordem)
  select
    v_pedido,
    (l ->> 'servico_id')::uuid,
    l ->> 'nome_chave',
    (l ->> 'valor_centavos')::integer,
    (l ->> 'prazo_horas')::integer,
    (l ->> 'ordem')::integer
  from jsonb_array_elements(v_linhas) as l;

  insert into app.pedido_eventos (pedido_id, chave_i18n)
  values (v_pedido, 'pedido.evento.criado');

  return jsonb_build_object(
    'ok', true,
    'codigo', 'pedido_criado',
    'chave_i18n', 'pedido.criado',
    'divergente', p_total_previsto_centavos is not null and p_total_previsto_centavos <> v_total,
    'total_previsto_centavos', p_total_previsto_centavos,
    'pedido', app.pedido_resumo(v_pedido)
  );
end;
$$;

-- 7.3 app.pedido_cancelar(pedido_id) ----------------------------------------
-- AD-20: só antes do pagamento confirmado. Os itens e o total ficam (REQ-21);
-- o que muda é o estado, a data em UTC e uma linha em `pedido_eventos`.
-- Cancelar duas vezes é recusado com `pedido_ja_cancelado`, para a tela saber
-- que o botão já não tem efeito.
create or replace function app.pedido_cancelar(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_pedido app.pedidos%rowtype;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'codigo', 'sem_sessao', 'chave_i18n', 'entrar.erro.sessao');
  end if;

  select * into v_pedido from app.pedidos p where p.id = p_pedido_id for update;

  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'pedido_ausente', 'chave_i18n', 'pedido.semPermissao');
  end if;

  -- INV-1: o pedido de outro cliente não existe para quem pergunta.
  if v_pedido.cliente_id <> v_user then
    return jsonb_build_object('ok', false, 'codigo', 'sem_permissao', 'chave_i18n', 'pedido.semPermissao');
  end if;

  if v_pedido.pagamento_confirmado_em is not null then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_pagamento_confirmado',
      'chave_i18n', 'pedido.cancelar.recusado',
      'pedido', app.pedido_resumo(v_pedido.id)
    );
  end if;

  if v_pedido.estado = 'cancelado' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_ja_cancelado',
      'chave_i18n', 'pedido.cancelar.jaCancelado',
      'pedido', app.pedido_resumo(v_pedido.id)
    );
  end if;

  update app.pedidos
     set estado = 'cancelado',
         cancelado_em = now(),
         atualizado_em = now()
   where id = v_pedido.id;

  insert into app.pedido_eventos (pedido_id, chave_i18n)
  values (v_pedido.id, 'pedido.evento.cancelado');

  return jsonb_build_object(
    'ok', true,
    'codigo', 'pedido_cancelado',
    'chave_i18n', 'pedido.cancelado.titulo',
    'pedido', app.pedido_resumo(v_pedido.id)
  );
end;
$$;

-- 7.4 app.pedido_avisar_pagamento(pedido_id) --------------------------------
-- "Já fiz o pagamento" (REQ-20): o pedido passa a `em_analise`,
-- `pagamento_solicitado_em` fica gravado em UTC e a fila do admin ganha a
-- linha em `pedido_eventos`.
--
-- Só um pedido `pendente` aceita aviso e escreve a linha do evento (AD-2). Um
-- `em_analise` responde `pedido_aviso_repetido` com `ok: false` — já tem a linha
-- do primeiro aviso, e não se escreve outra — e os restantes (`em_producao`,
-- `concluido`, `cancelado`) respondem `pedido_nao_aguarda_pagamento` ou
-- `pedido_ja_cancelado`: o aviso não teve efeito nenhum e a tela não pode dizer
-- que teve.
create or replace function app.pedido_avisar_pagamento(p_pedido_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_pedido app.pedidos%rowtype;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'codigo', 'sem_sessao', 'chave_i18n', 'entrar.erro.sessao');
  end if;

  select * into v_pedido from app.pedidos p where p.id = p_pedido_id for update;

  if not found or v_pedido.cliente_id <> v_user then
    return jsonb_build_object('ok', false, 'codigo', 'pedido_ausente', 'chave_i18n', 'pedido.semPermissao');
  end if;

  if v_pedido.estado = 'cancelado' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_ja_cancelado',
      'chave_i18n', 'pedido.cancelar.jaCancelado',
      'pedido', app.pedido_resumo(v_pedido.id)
    );
  end if;

  if v_pedido.estado = 'em_analise' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_aviso_repetido',
      'chave_i18n', 'pedido.aviso.jaRegistado',
      'pedido', app.pedido_resumo(v_pedido.id)
    );
  end if;

  if v_pedido.estado <> 'pendente' then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'pedido_nao_aguarda_pagamento',
      'chave_i18n', 'pedido.erro.sistema',
      'pedido', app.pedido_resumo(v_pedido.id)
    );
  end if;

  update app.pedidos
     set estado = 'em_analise',
         pagamento_solicitado_em = now(),
         atualizado_em = now()
   where id = v_pedido.id;

  insert into app.pedido_eventos (pedido_id, chave_i18n)
  values (v_pedido.id, 'pedido.evento.aviso');

  return jsonb_build_object(
    'ok', true,
    'codigo', 'pedido_aviso_registado',
    'chave_i18n', 'pedido.aviso.registado',
    'pedido', app.pedido_resumo(v_pedido.id)
  );
end;
$$;

-- 7.5 Privileges em `app.*` --------------------------------------------------
-- As wrappers `public.*` são `security invoker`: o corpo em `app.*` tem de
-- estar aberto ao `authenticated` (é a guarda dentro do corpo — `auth.uid()` e
-- o dono — que decide), e o anónimo nunca o alcança.
revoke all on function app.pedido_simular(boolean, uuid[]) from public, anon;
revoke all on function app.pedido_criar(boolean, uuid[], integer) from public, anon;
revoke all on function app.pedido_cancelar(uuid) from public, anon;
revoke all on function app.pedido_avisar_pagamento(uuid) from public, anon;
grant execute on function app.pedido_simular(boolean, uuid[]) to authenticated, service_role;
grant execute on function app.pedido_criar(boolean, uuid[], integer) to authenticated, service_role;
grant execute on function app.pedido_cancelar(uuid) to authenticated, service_role;
grant execute on function app.pedido_avisar_pagamento(uuid) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 8. Superfície pública (o que o browser chama)
-- -----------------------------------------------------------------------------
create or replace function public.pedido_simular(
  p_inclui_criacao boolean, p_servicos uuid[]
)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select app.pedido_simular(p_inclui_criacao, p_servicos);
$$;

create or replace function public.pedido_criar(
  p_inclui_criacao boolean, p_servicos uuid[], p_total_previsto_centavos integer
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.pedido_criar(p_inclui_criacao, p_servicos, p_total_previsto_centavos);
$$;

create or replace function public.pedido_cancelar(p_pedido_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.pedido_cancelar(p_pedido_id);
$$;

create or replace function public.pedido_avisar_pagamento(p_pedido_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.pedido_avisar_pagamento(p_pedido_id);
$$;

revoke all on function public.pedido_simular(boolean, uuid[]) from public, anon;
revoke all on function public.pedido_criar(boolean, uuid[], integer) from public, anon;
revoke all on function public.pedido_cancelar(uuid) from public, anon;
revoke all on function public.pedido_avisar_pagamento(uuid) from public, anon;
grant execute on function public.pedido_simular(boolean, uuid[]) to authenticated, service_role;
grant execute on function public.pedido_criar(boolean, uuid[], integer) to authenticated, service_role;
grant execute on function public.pedido_cancelar(uuid) to authenticated, service_role;
grant execute on function public.pedido_avisar_pagamento(uuid) to authenticated, service_role;

-- A ficha de um pedido: a página `/pedido/{id}` e a entrada (pedido pendente)
-- perguntam por ela em vez de montarem uma consulta na vista. Um id de outro
-- dono devolve `null`, que a página traduz em `notFound()` (decisão 6).
create or replace function public.pedido_resumo(p_pedido_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select app.pedido_resumo(p_pedido_id);
$$;

revoke all on function public.pedido_resumo(uuid) from public, anon;
grant execute on function public.pedido_resumo(uuid) to authenticated, service_role;

-- O preço da criação do livro, para a composição desenhar a linha da base
-- antes de qualquer simulação. É um inteiro público de tabela de preços (a
-- landing já o mostra); a chave e o nome do Pix **não** saem por aqui.
create or replace function public.preco_centavos()
returns integer
language sql
stable
security invoker
set search_path = ''
as $$
  select app.preco_centavos();
$$;

revoke all on function public.preco_centavos() from public, anon;
grant execute on function public.preco_centavos() to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 9. Porta de serviço: semear a configuração (decisão 1)
-- -----------------------------------------------------------------------------
-- `npm run seed` escreve o preço, a chave, o nome e o banco do Pix do
-- `.env.local` **uma vez**; depois disso a base é a fonte canónica e a semente
-- só confirma o que lá está. `security definer` + `execute` só para a service
-- role, como as portas de `20261216000000_portas_de_servico.sql`: o schema
-- `app` continua fora do PostgREST.
--
-- Devolve `ok` quando a linha nasce, quando o Pix ausente é preenchido, ou
-- quando a linha existia pela metade e ficou completa; `ja_semeada` só quando
-- já estava completa — nada é reescrito, nem o preço nem a chave —, e
-- `dados_invalidos` quando falta um valor essencial.
--
-- O `preco_centavos` só entra na primeira linha. A migração já a criou com a
-- omissão (14790) e sem Pix: é esse estado — chave nula — que distingue "falta
-- semear" de "já semeado". Assim, mudar `PIX_KEY` ou `PRECO_CENTAVOS` no
-- `.env.local` e voltar a correr `npm run seed` não muda o que o cliente paga.
create or replace function public.configuracao_semear(
  p_preco_centavos integer,
  p_pix_chave text,
  p_pix_nome text,
  p_pix_banco text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chave text := nullif(btrim(coalesce(p_pix_chave, '')), '');
  v_nome text := nullif(btrim(coalesce(p_pix_nome, '')), '');
  v_banco text := nullif(btrim(coalesce(p_pix_banco, '')), '');
  v_existente app.configuracao%rowtype;
begin
  if p_preco_centavos is null or p_preco_centavos <= 0 then
    return 'dados_invalidos';
  end if;

  select * into v_existente from app.configuracao c where c.id;

  -- `ja_semeada` é a resposta de uma linha **completa**: chave e nome. Uma linha
  -- com a chave e sem o nome não está semeada — um BR Code sem favorecido é um
  -- Pix que ninguém sabe a quem pagar —, e por isso cai no preenchimento
  -- abaixo em vez de dizer que está tudo.
  if found
     and v_existente.pix_chave is not null
     and v_existente.pix_nome is not null
     and v_existente.pix_banco is not null then
    return 'ja_semeada';
  end if;

  if v_chave is null or v_nome is null or v_banco is null then
    return 'dados_invalidos';
  end if;

  if found then
    -- A linha já existia (a omissão da migração, ou uma semente interrompida)
    -- sem o Pix: preenche-se só o que falta; quando `pix_chave` ainda era nula
    -- (primeira semente sobre a omissão da migração), grava também `p_preco_centavos`.
    update app.configuracao
       set preco_centavos = case when pix_chave is null then p_preco_centavos else preco_centavos end,
           pix_chave = coalesce(pix_chave, v_chave),
           pix_nome = coalesce(pix_nome, v_nome),
           pix_banco = coalesce(pix_banco, v_banco),
           atualizado_em = now()
     where id;
    return 'ok';
  end if;

  insert into app.configuracao (id, preco_centavos, pix_chave, pix_nome, pix_banco)
  values (true, p_preco_centavos, v_chave, v_nome, v_banco)
  on conflict (id) do nothing;

  return 'ok';
end;
$$;

revoke all on function public.configuracao_semear(integer, text, text, text)
  from public, anon, authenticated;
grant execute on function public.configuracao_semear(integer, text, text, text)
  to service_role;

-- -----------------------------------------------------------------------------
-- 9.1 Portas de serviço: o Pix do pedido e o comprovante (decisão 1)
-- -----------------------------------------------------------------------------
-- `pedido_criar` grava `pix_codigo` nulo; quem o monta é `actions/compor.ts`,
-- com `lib/pix/brcode.ts`, logo a seguir, na mesma operação. Como o browser
-- nunca vê a chave do Pix, a montagem acontece no servidor do Next — e este é o
-- único caminho de escrita que ele tem.

-- A leitura devolve a chave, o nome e o banco (nunca ao cliente) e nada mais.
-- O banco entra para o rodapé «favorecido · banco» do bloco Pix (DESIGN §`pix`,
-- E01-REQ-60): o mesmo campo que a semente grava, pela mesma porta.
create or replace function public.configuracao_pix()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('pix_chave', c.pix_chave, 'pix_nome', c.pix_nome, 'pix_banco', c.pix_banco)
    from app.configuracao c
   where c.id;
$$;

revoke all on function public.configuracao_pix() from public, anon, authenticated;
grant execute on function public.configuracao_pix() to service_role;

-- A escrita aceita **só** o código do próprio pedido, montado com o
-- `valor_total_centavos` já gravado. O valor é lido do próprio BR Code, campo
-- 54, e comparado com a coluna: um valor diferente é recusado com
-- `dados_invalidos`, e um pedido já com código não é reescrito (`ja_gravado`),
-- porque o Pix de um pedido criado não muda (AD-19).
--
-- Respostas: `ok` (gravou o primeiro código), `ja_gravado` (já havia um, e
-- **fica o que estava** — um segundo código diferente do gravado não o
-- substitui; quem chama trata as duas como sucesso, porque o cliente tem de
-- ver o código que a base tem), `pedido_ausente` e `dados_invalidos`.
create or replace function public.pedido_pix_gravar(
  p_pedido_id uuid,
  p_pix_codigo text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_codigo text := btrim(coalesce(p_pix_codigo, ''));
  -- Os campos de topo do BR Code, como pares (id, valor).
  v_campos jsonb := '{}'::jsonb;
  v_resto text;
  v_id text;
  v_tamanho integer;
  v_valor text;
  v_centavos integer;
begin
  -- O payload format indicator tem de abrir o código e o CRC tem de fechar.
  if v_codigo !~ '^0002[0-9]{2}' or v_codigo !~ '6304[0-9A-Fa-f]{4}$' then
    return 'dados_invalidos';
  end if;

  -- Lê os campos `ID + tamanho(2) + valor` até chegar ao `6304`. Um
  -- comprimento que não bate certo com o código é um código malformado, e não
  -- uma procura por substring (um valor que apareça noutro campo não conta).
  v_resto := v_codigo;
  while length(v_resto) > 0 loop
    if v_resto like '6304%' then
      if length(v_resto) <> 8 then
        return 'dados_invalidos';
      end if;
      exit;
    end if;
    if length(v_resto) < 4 then
      return 'dados_invalidos';
    end if;
    v_id := substr(v_resto, 1, 2);
    if substr(v_resto, 3, 2) !~ '^[0-9]{2}$' then
      return 'dados_invalidos';
    end if;
    v_tamanho := substr(v_resto, 3, 2)::integer;
    if v_tamanho is null or length(v_resto) < 4 + v_tamanho then
      return 'dados_invalidos';
    end if;
    v_campos := v_campos || jsonb_build_object(v_id, substr(v_resto, 5, v_tamanho));
    v_resto := substr(v_resto, 4 + v_tamanho + 1);
  end loop;

  v_valor := v_campos ->> '54';
  if v_valor is null or v_valor !~ '^[0-9]+\.[0-9]{2}$' or length(v_valor) > 10 then
    return 'dados_invalidos';
  end if;
  if round(v_valor::numeric * 100) > 2147483647 then
    return 'dados_invalidos';
  end if;
  v_centavos := round(v_valor::numeric * 100)::integer;

  select * into v_pedido from app.pedidos p where p.id = p_pedido_id for update;

  if not found then
    return 'pedido_ausente';
  end if;

  if v_pedido.pix_codigo is not null then
    return 'ja_gravado';
  end if;

  if v_pedido.estado = 'cancelado' then
    return 'pedido_ja_cancelado';
  end if;

  -- O valor do código tem de ser o total congelado (REQ-17, AD-19).
  if v_pedido.valor_total_centavos is null or v_pedido.valor_total_centavos <> v_centavos then
    return 'dados_invalidos';
  end if;

  update app.pedidos
     set pix_codigo = v_codigo,
         atualizado_em = now()
   where id = v_pedido.id;

  return 'ok';
end;
$$;

revoke all on function public.pedido_pix_gravar(uuid, text) from public, anon, authenticated;
grant execute on function public.pedido_pix_gravar(uuid, text) to service_role;

-- O registo do comprovante em `app.arquivos` (REQ-51..54). O objeto já está no
-- bucket — o browser enviou-o com a URL assinada — e esta porta confirma que
-- ele existe mesmo, no prefixo do dono e do pedido, antes de escrever a linha.
-- A leitura de `storage.objects` e a escrita em `app.arquivos` são só dela.
create or replace function public.arquivos_registar(
  p_pedido_id uuid,
  p_caminho text,
  p_formato text,
  p_tamanho_bytes bigint,
  p_nome_original text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pedido app.pedidos%rowtype;
  v_caminho text := btrim(coalesce(p_caminho, ''));
  v_formato text := lower(btrim(coalesce(p_formato, '')));
  v_nome text := btrim(coalesce(p_nome_original, ''));
  v_prefixo text;
  -- O que a Storage guarda: é o nome do objeto, e é ele que `nome_storage`
  -- tem de copiar (contrato de `app.arquivos` na `fundacao`, secção 12).
  v_objeto_nome text;
  v_objeto_bytes bigint;
begin
  -- Os três formatos que a política do bucket aceita para um comprovante.
  if v_formato not in ('pdf', 'jpg', 'png') then
    return 'dados_invalidos';
  end if;

  if v_caminho = '' or v_nome = '' then
    return 'dados_invalidos';
  end if;

  select * into v_pedido from app.pedidos p where p.id = p_pedido_id for update;

  if not found then
    return 'pedido_ausente';
  end if;

  if v_pedido.pagamento_confirmado_em is not null then
    return 'pedido_pagamento_confirmado';
  end if;

  if v_pedido.estado = 'cancelado' then
    return 'pedido_ja_cancelado';
  end if;

  -- O caminho tem de ser o do pedido: `<cliente>/<pedido>/…`. O `like` usa o
  -- prefixo escapado, para que um `_` no uuid não vire um curinga.
  v_prefixo := replace(
    replace(v_pedido.cliente_id::text || '/' || v_pedido.id::text || '/', '\', '\\'),
    '_',
    '\_'
  );
  if v_caminho not like (v_prefixo || '%') then
    return 'dados_invalidos';
  end if;

  -- O objeto tem de estar mesmo no bucket, com este caminho. O nome e o
  -- tamanho vêm da Storage e não de quem chama: um browser a mentir sobre o
  -- tamanho gravaria um facto falso em `app.arquivos`.
  select o.name,
         case when (o.metadata ->> 'size') ~ '^[0-9]+$' then (o.metadata ->> 'size')::bigint else null end
    into v_objeto_nome, v_objeto_bytes
    from storage.objects o
   where o.bucket_id = 'comprovantes'
     and o.name = v_caminho;

  if not found then
    return 'objeto_ausente';
  end if;

  v_objeto_bytes := coalesce(v_objeto_bytes, p_tamanho_bytes);
  if v_objeto_bytes is null or v_objeto_bytes <= 0 or v_objeto_bytes > 10485760 then
    return 'dados_invalidos';
  end if;

  begin
    insert into app.arquivos (
      pedido_id, tipo, formato, caminho_storage, nome_storage, nome_original, tamanho_bytes
    )
    values (
      v_pedido.id, 'comprovante', v_formato::app.formato_arquivo, v_caminho,
      v_objeto_nome, v_nome, v_objeto_bytes
    );
  exception when unique_violation then
    return 'ja_registado';
  end;

  return 'ok';
end;
$$;

revoke all on function public.arquivos_registar(uuid, text, text, bigint, text)
  from public, anon, authenticated;
grant execute on function public.arquivos_registar(uuid, text, text, bigint, text)
  to service_role;

-- A procura do objeto pelo caminho (na porta acima) varre a tabela sem isto.
create index if not exists arquivos_caminho_idx on app.arquivos (caminho_storage);
