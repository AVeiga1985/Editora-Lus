-- =============================================================================
-- A consulta de serviços — a RPC que grava a consulta e o aviso aos admins
-- =============================================================================
-- Story: E01/S3 — A consulta de serviços (REQ-36..40)
-- Spine: AD-22 (a consulta é um objeto próprio: `consulta_criar(servicos)`
--        exige sessão, recusa serviço da secção `catalogo` ou inativo e grava
--        a consulta e a linha de `notificacoes` na mesma transação) e
--        AD-11 (a linha da outbox nasce na transação; o envio é do dispatcher
--        de E05 e falhar não desfaz a consulta).
--
-- Regras do ficheiro (as mesmas da fundação e da S2):
--   * Idempotente: `create or replace`, `grant`/`revoke` repetíveis. Reaplicar
--     não duplica objetos nem linhas.
--   * Nada vive em `public` além da RPC fina: `app` continua fora do PostgREST.
--     O schema é memória; o poder é o `grant`.
--   * A função `security definer` tem `set search_path = ''` e escreve `app.*`
--     / `auth.*` qualificado.
--   * A consulta não tem preço, total, Pix nem estado de pedido: `consultas`
--     nasce sem `total_centavos`, sem `pix_codigo` e sem `pix_chave_i18n`, e
--     nada é escrito em `pedido_eventos` (REQ-38).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. app.consulta_criar(servico_ids) -----------------------------------------
-- -----------------------------------------------------------------------------
-- O outro lado do catálogo (AD-22). As regras, pela ordem em que a tela as
-- mostra:
--   1. sem sessão → `sem_sessao` (a tela já leva a `/entrar`; a RPC não confia
--      nisso e recusa — o `anon` nem chega a executá-la, ver os privilégios);
--   2. nada escolhido → `consulta_vazia` (REQ-37: nenhuma linha é escrita);
--   3. ids repetidos → `servico_duplicado` (a consulta guarda cada serviço uma
--      vez, com `ordem` própria);
--   4. algum serviço que não é consultável — da secção `catalogo` (REQ-37), não
--      publicado ou inexistente → `servico_invalido` com o `nome_chave` do
--      primeiro que falhou, e **nada** é gravado;
--   5. a consulta, os itens e a linha da outbox nascem na mesma transação
--      (REQ-36, AD-11). `detalhes` guarda o grupo do serviço na hora do pedido,
--      para o painel de E05 mostrar a linha como ela era.
--
-- O payload segue o contrato fixo da AD-27 de E05 (`fluxo`, `cliente` e
-- `servicos` — os campos do fluxo e mais nenhum; `servicos` vai com os nomes,
-- como no exemplo do arch-spine). `evento` leva o nome do fluxo de ambiente
-- que o dispatcher vai procurar. A coluna `enviado_em` e a chave única
-- `(origem, fluxo)` são da migração de E05: aqui a linha nasce `pendente` e o
-- dispatcher não corre ainda.
--
-- Correção que não pode esperar E05: a fundação deu a `app.consultas.estado`
-- o tipo de **pedido**, e `app.estado_pedido` não tem `aberta` nem `atendida`
-- — o estado que a AD-22 e o spine nomeiam. Sem isto, a primeira consulta
-- gravada falharia na restrição de tipo. O bloco 2 cria `app.estado_consulta`
-- e muda só esta coluna.
create or replace function app.consulta_criar(p_servicos uuid[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_ids uuid[] := coalesce(p_servicos, '{}'::uuid[]);
  v_faltante record;
  v_servicos jsonb;
  v_nomes jsonb;
  v_consulta uuid;
  v_criado_em timestamptz;
  v_cliente record;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'codigo', 'sem_sessao', 'chave_i18n', 'entrar.erro.sessao');
  end if;

  if cardinality(v_ids) = 0 then
    return jsonb_build_object('ok', false, 'codigo', 'consulta_vazia', 'chave_i18n', 'consulta.erro.vazia');
  end if;

  if exists (select 1 from unnest(v_ids) as t where t is null) then
    return jsonb_build_object('ok', false, 'codigo', 'servico_invalido', 'chave_i18n', 'consulta.erro.invalido');
  end if;

  if cardinality(v_ids) <> (
    select count(distinct t)::integer from unnest(v_ids) as t
  ) then
    return jsonb_build_object('ok', false, 'codigo', 'servico_duplicado', 'chave_i18n', 'consulta.erro.sistema');
  end if;

  -- REQ-37: só a secção `consulta` e só o que está publicado. Um vendável aqui
  -- é recusado como qualquer serviço que não se consulta.
  select coalesce(s.id, t) as id, s.nome_chave
    into v_faltante
    from unnest(v_ids) as t
    left join app.servicos s on s.id = t
   where s.id is null or s.secao <> 'consulta' or not s.publicado
   limit 1;

  if found then
    return jsonb_build_object(
      'ok', false,
      'codigo', 'servico_invalido',
      'chave_i18n', 'consulta.erro.invalido',
      'servico_id', v_faltante.id,
      'nome_chave', v_faltante.nome_chave
    );
  end if;

  -- A fotografia do que foi pedido, na ordem do catálogo e não na ordem em que
  -- o browser mandou os ids: duas consultas com os mesmos serviços mostram o
  -- mesmo recibo.
  select
      coalesce(
        jsonb_agg(
          jsonb_build_object(
            'servico_id', s.id,
            'nome_chave', s.nome_chave,
            'grupo_chave', s.grupo_chave,
            'ordem', s.ordem
          ) order by s.ordem, s.id
        ),
        '[]'::jsonb
      ),
      coalesce(jsonb_agg(s.nome_chave order by s.ordem, s.id), '[]'::jsonb)
    into v_servicos, v_nomes
    from app.servicos s
   where s.id = any (v_ids)
     and s.secao = 'consulta'
     and s.publicado;

  if jsonb_array_length(v_servicos) <> cardinality(v_ids) then
    return jsonb_build_object('ok', false, 'codigo', 'servico_invalido', 'chave_i18n', 'consulta.erro.invalido');
  end if;

  insert into app.consultas (cliente_id)
  values (v_user)
  returning id, criado_em into v_consulta, v_criado_em;

  insert into app.consulta_itens (consulta_id, servico_id, nome_chave, detalhes, ordem)
  select
    v_consulta,
    (l ->> 'servico_id')::uuid,
    l ->> 'nome_chave',
    jsonb_build_object('grupo_chave', l ->> 'grupo_chave'),
    (l ->> 'ordem')::integer
  from jsonb_array_elements(v_servicos) as l;

  -- AD-27: o WhatsApp do cliente vai no corpo, em E.164, lido de
  -- `profiles.telefone` na hora do pedido — o fluxo do n8n não procura o
  -- número. Nome e e-mail acompanham porque são o que os admins veem no aviso.
  select p.nome, p.sobrenome, p.email, p.telefone
    into v_cliente
    from app.profiles p
   where p.user_id = v_user;

  insert into app.notificacoes (consulta_id, evento, destino_email, payload)
  values (
    v_consulta,
    'N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO',
    null,
    jsonb_build_object(
      'fluxo', 'consulta',
      'cliente', jsonb_build_object(
        'nome', btrim(coalesce(v_cliente.nome, '') || ' ' || coalesce(v_cliente.sobrenome, '')),
        'email', v_cliente.email,
        'telefone', v_cliente.telefone
      ),
      'servicos', v_nomes
    )
  );

  return jsonb_build_object(
    'ok', true,
    'codigo', 'consulta_criada',
    'chave_i18n', 'consulta.recebida.selo',
    'consulta_id', v_consulta,
    'criado_em', v_criado_em,
    'servicos', v_servicos
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. app.estado_consulta — o estado próprio da consulta (AD-22)
-- -----------------------------------------------------------------------------
-- `aberta` enquanto a equipa não responde; `atendida` quando respondeu e
-- entregou tudo. A coluna nasce `atendida_em`, não `respondida_em`: a
-- experiência (`com_aberta`) e a AD-22 leem estes dois valores.
do $$
begin
  if not exists (
    select 1
      from pg_type t
      join pg_namespace n on n.oid = t.typnamespace
     where n.nspname = 'app' and t.typname = 'estado_consulta'
  ) then
    create type app.estado_consulta as enum ('aberta', 'atendida');
  end if;
end
$$;

-- Só a coluna muda, e só uma vez. As consultas que já existam estão por
-- responder (a história as cria assim): `em_analise` passa a `aberta`. A
-- guarda de idempotência é o tipo de origem — depois da primeira aplicação a
-- coluna já é `app.estado_consulta` e o bloco não corre outra vez.
do $$
declare
  v_tipo text;
begin
  select typname
    into v_tipo
    from pg_type
   where oid = (
     select atttypid
       from pg_attribute
      where attrelid = 'app.consultas'::regclass
        and attname = 'estado'
        and not attisdropped
   );

  if v_tipo <> 'estado_consulta' then
    alter table app.consultas alter column estado drop default;
    alter table app.consultas
      alter column estado type app.estado_consulta
        using (case when estado::text in ('em_analise', 'pendente') then 'aberta' else 'atendida' end)::app.estado_consulta;
    alter table app.consultas alter column estado set default 'aberta';
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- 3. public.consultas e public.consulta_itens — as leituras do cliente (AD-22)
-- -----------------------------------------------------------------------------
-- A nota de `com_aberta` ("Sua consulta de {data} está com a equipe") precisa
-- da consulta **do cliente**, e o PostgREST só expõe `public`. As vistas são
-- `security_invoker` como as da fundação: a RLS de `app` continua a ser quem
-- decide (`consultas: dono lê`, `consulta_itens: dono lê`), e um cliente nunca
-- vê a linha de outro (INV-1, INV-3). São só de leitura: a escrita continua a
-- acontecer dentro de `app.consulta_criar`.
create or replace view public.consultas with (security_invoker = true) as
  select id, cliente_id, estado, criado_em, respondida_em, atendida_em
    from app.consultas;

create or replace view public.consulta_itens with (security_invoker = true) as
  select id, consulta_id, servico_id, nome_chave, detalhes, ordem
    from app.consulta_itens;

revoke all on public.consultas, public.consulta_itens from anon, authenticated;
grant select on public.consultas, public.consulta_itens to authenticated;
grant all on public.consultas, public.consulta_itens to service_role;

-- -----------------------------------------------------------------------------
-- 4. Privilégios
-- -----------------------------------------------------------------------------
-- A wrapper `public.*` é `security invoker`: o corpo em `app.*` tem de estar
-- aberto ao `authenticated` (é a guarda dentro do corpo — `auth.uid()` — que
-- decide), e o anónimo nunca o alcança (INV-2, REQ-39).
revoke all on function app.consulta_criar(uuid[]) from public, anon;
grant execute on function app.consulta_criar(uuid[]) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 5. Superfície pública (o que o browser chama)
-- -----------------------------------------------------------------------------
create or replace function public.consulta_criar(p_servicos uuid[])
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.consulta_criar(p_servicos);
$$;

revoke all on function public.consulta_criar(uuid[]) from public, anon;
grant execute on function public.consulta_criar(uuid[]) to authenticated, service_role;
