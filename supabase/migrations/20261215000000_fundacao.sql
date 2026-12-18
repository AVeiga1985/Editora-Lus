-- =============================================================================
-- Fundação da plataforma de pedidos — schema `app`, tabelas, RLS, RPCs e cron
-- =============================================================================
-- Story: E01/S1 — A conta e a base (REQ-01..REQ-35, REQ-43..REQ-50, REQ-54)
-- Spine: arch-spine-plataforma-pedidos (AD-2..AD-23) e
--        arch-epic-e01-entrar-e-pagar (ordem de criação 1..16).
--
-- Regras do ficheiro:
--   * Idempotente: pode correr duas vezes sem duplicar objetos, políticas ou
--     sementes (as migrations do Supabase CLI correm uma vez por projeto, mas a
--     idempotência é exigida para reaplicar em ambientes já semeados).
--   * Nenhuma tabela vive em `public`. O schema da aplicação é `app` e **não**
--     está exposto na API REST: o que o browser e o servidor chamam vive em
--     `public` — as quatro vistas `security_invoker` e as RPCs finas. As duas
--     operações que só a service role faz (semear o admin e registar a negação
--     de `/admin`) ganharam portas em `public` com `execute` reservado à service
--     role; ver `20261216000000_portas_de_servico.sql`.
--   * Nenhuma função com `security definer` sem `set search_path = ''` e
--     referências qualificadas (`app.*`, `auth.*`).
--   * Nada de `UPDATE`/`INSERT` direto do cliente em `profiles`: as escritas de
--     perfil passam por `app.perfil_completar` / `app.perfil_atualizar`.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Schema
-- -----------------------------------------------------------------------------
create schema if not exists app;

revoke all on schema app from anon;
grant usage on schema app to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. Enums
-- -----------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'app' and t.typname = 'estado_pedido') then
    create type app.estado_pedido as enum (
      'pendente',       -- criado, à espera do pagamento Pix
      'em_analise',     -- pagamento confirmado, a equipa revê os itens
      'em_producao',
      'concluido',
      'cancelado'
    );
  end if;

  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'app' and t.typname = 'tipo_arquivo') then
    create type app.tipo_arquivo as enum ('original', 'print', 'extra', 'comprovante');
  end if;

  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'app' and t.typname = 'formato_arquivo') then
    create type app.formato_arquivo as enum ('pdf', 'docx', 'epub', 'mobi', 'jpg', 'png', 'zip', 'mp3', 'mp4', 'outro');
  end if;

  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where n.nspname = 'app' and t.typname = 'estado_notificacao') then
    create type app.estado_notificacao as enum ('pendente', 'enviada', 'falhou');
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. Tabelas (ordem 4..16 do arch-epic)
-- -----------------------------------------------------------------------------
-- As tabelas nascem **antes** dos helpers de autorização: `app.e_admin()` lê
-- `app.admins`, e uma função `language sql` verifica o corpo na criação, por
-- isso não pode ser criada antes da tabela que consulta.

-- 3. profiles ----------------------------------------------------------------
-- Uma linha por utilizador de `auth.users`, criada pelo trigger
-- `on_auth_user_created`.
--
-- `nome`, `sobrenome` e `telefone` são `not null` e nascem vazios (''): o
-- cliente criado por e-mail/senha entra pela `form-entry` com os cinco campos e
-- completa-os de imediato; quem entra por Google fica com os campos vazios até
-- `/completar-cadastro`. `cadastro_completo` é a coluna gerada que a UI lê, e a
-- regra de "os três preenchidos" vive unicamente nela.
--
-- `email` não é `not null` porque a fonte da verdade é `auth.users`: o perfil
-- copia o e-mail no trigger e é a coluna que a UI lê, mas nunca é escrita por
-- RPC nem pelo cliente.
create table if not exists app.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  sobrenome text not null default '',
  email text,
  telefone text not null default '',
  idioma text not null default 'pt',
  -- Marca do expurgo (AD-16): o perfil de 90 dias sem pagamento confirmado é
  -- apagado, e a conta que voltar a entrar nascida de um expurgo recebe
  -- "Não encontramos um pedido em análise. Crie outro quando quiser."
  -- (REQ-35). `auth.users` desaparece na mesma função.
  expurgado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  cadastro_completo boolean generated always as (
    nome <> '' and sobrenome <> '' and telefone <> ''
  ) stored,
  constraint profiles_email_minusculo check (email is null or email = lower(email)),
  constraint profiles_idioma_valido check (idioma in ('pt', 'en', 'es')),
  -- E.164 brasileiro: +55 DDD (2 dígitos [1-9]{2}) + telemóvel (9 dígitos
  -- começados por 9). A normalização vive em app.normalizar_telefone.
  constraint profiles_telefone_e164 check (
    telefone = '' or telefone ~ '^\+55[1-9]{2}9[0-9]{8}$'
  )
);

create index if not exists profiles_email_idx on app.profiles (email);

-- 4.1 contas_expurgadas -------------------------------------------------------
-- Rasto dos perfis apagados pela purga de 90 dias (AD-16, REQ-35). Existe para
-- que a entrada reconheça quem volta e responda "Não encontramos um pedido em
-- análise. Crie outro quando quiser." em vez de o tratar como cliente novo.
create table if not exists app.contas_expurgadas (
  email text primary key,
  user_id uuid,
  expurgado_em timestamptz not null default now()
);

-- 5. admins ------------------------------------------------------------------
-- `senha_trocada_em` pertence a E05 (primeira troca de senha do admin); nasce
-- aqui para que a migração de E05 não tenha de alterar esta tabela.
create table if not exists app.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ativo boolean not null default true,
  senha_trocada_em timestamptz,
  criado_em timestamptz not null default now()
);
-- 6. servicos ----------------------------------------------------------------
create table if not exists app.servicos (
  id uuid primary key default gen_random_uuid(),
  secao text not null check (secao in ('catalogo', 'consulta')),
  nome_chave text not null,
  grupo_chave text not null,
  descricao_chave text not null,
  valor_centavos integer check (valor_centavos is null or valor_centavos > 0),
  prazo_horas integer check (prazo_horas is null or prazo_horas > 0),
  ordem integer not null default 0,
  publicado boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  -- `(secao, nome_chave)` é a chave natural: o catálogo é semeado por script e
  -- as páginas leem por seção.
  constraint servicos_chave_unica unique (secao, nome_chave),
  -- Só os serviços de catálogo têm preço; as consultas são orçamentadas.
  constraint servicos_preco_por_secao check (secao = 'consulta' or valor_centavos is not null)
);

create index if not exists servicos_secao_ordem_idx on app.servicos (secao, ordem);

-- 7. pedidos -----------------------------------------------------------------
create table if not exists app.pedidos (
  id uuid primary key default gen_random_uuid(),
  -- Número legível (o que o cliente vê e o que se lê no extrato do banco).
  numero bigint generated always as identity,
  cliente_id uuid not null references app.profiles (user_id) on delete cascade,
  estado app.estado_pedido not null default 'pendente',
  -- AD-19: a criação do livro (PRECO_CENTAVOS) é opcional; os serviços têm
  -- preço próprio. O total é calculado no servidor e congelado na criação.
  inclui_criacao boolean not null default false,
  valor_base_centavos integer check (valor_base_centavos is null or valor_base_centavos > 0),
  valor_total_centavos integer not null check (valor_total_centavos >= 0),
  pix_codigo text,
  pix_chave_i18n text,
  -- AD-10: o link público do WhatsApp entra por este token, nunca por id.
  link_token text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  pagamento_solicitado_em timestamptz,
  pagamento_confirmado_em timestamptz,
  cancelado_em timestamptz,
  constraint pedidos_base_quando_inclui check (
    (inclui_criacao and valor_base_centavos is not null)
    or (not inclui_criacao and valor_base_centavos is null)
  ),
  constraint pedidos_link_token_unico unique (link_token)
);

create index if not exists pedidos_cliente_idx on app.pedidos (cliente_id, criado_em desc);
create index if not exists pedidos_pendentes_idx on app.pedidos (criado_em) where pagamento_confirmado_em is null;

-- 8. pedido_itens ------------------------------------------------------------
-- Cada item guarda a fotografia do serviço no momento da compra (nome, valor e
-- prazo) para que a alteração do catálogo não reescreva o histórico. A entrega
-- é por item (AD-21): `entregue_em` é o único sinal de "serviço entregue".
create table if not exists app.pedido_itens (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references app.pedidos (id) on delete cascade,
  servico_id uuid not null references app.servicos (id),
  nome_chave text not null,
  detalhes jsonb not null default '{}'::jsonb,
  valor_centavos integer not null check (valor_centavos >= 0),
  prazo_horas integer check (prazo_horas is null or prazo_horas > 0),
  ordem integer not null default 0,
  entregue_em timestamptz,
  criado_em timestamptz not null default now()
);

create index if not exists pedido_itens_pedido_idx on app.pedido_itens (pedido_id, ordem);

-- 9. consultas ---------------------------------------------------------------
create table if not exists app.consultas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references app.profiles (user_id) on delete cascade,
  estado app.estado_pedido not null default 'em_analise',
  -- Total proposto pela equipa; as consultas nascem sem preço.
  total_centavos integer check (total_centavos is null or total_centavos >= 0),
  pix_codigo text,
  pix_chave_i18n text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  respondida_em timestamptz,
  -- Consulta "atendida" = respondida + tudo entregue; a purga de 90 dias corre
  -- sobre esta marca.
  atendida_em timestamptz
);

create index if not exists consultas_cliente_idx on app.consultas (cliente_id, criado_em desc);
create index if not exists consultas_atendidas_idx on app.consultas (atendida_em) where atendida_em is not null;

-- 10. consulta_itens ---------------------------------------------------------
create table if not exists app.consulta_itens (
  id uuid primary key default gen_random_uuid(),
  consulta_id uuid not null references app.consultas (id) on delete cascade,
  servico_id uuid not null references app.servicos (id),
  nome_chave text not null,
  detalhes jsonb not null default '{}'::jsonb,
  ordem integer not null default 0,
  criado_em timestamptz not null default now()
);

create index if not exists consulta_itens_consulta_idx on app.consulta_itens (consulta_id, ordem);

-- 11. respostas --------------------------------------------------------------
-- Resposta da equipa a um pedido ou a uma consulta.
create table if not exists app.respostas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid references app.pedidos (id) on delete cascade,
  consulta_id uuid references app.consultas (id) on delete cascade,
  -- O autor não pode bloquear a saída do administrador: apagado o admin, o
  -- registo fica sem autor e a conversa continua a existir.
  autor_id uuid references app.admins (user_id) on delete set null,
  corpo text not null,
  criado_em timestamptz not null default now(),
  constraint respostas_um_destino check (
    (pedido_id is not null and consulta_id is null)
    or (pedido_id is null and consulta_id is not null)
  )
);

create index if not exists respostas_pedido_idx on app.respostas (pedido_id);
create index if not exists respostas_consulta_idx on app.respostas (consulta_id);

-- 12. arquivos ---------------------------------------------------------------
-- Metadados dos ficheiros entregues; o binário vive no Storage do Supabase
-- (buckets `entregas` e `comprovantes`, migration 20261214000000_buckets).
-- `nome_storage` casa com `storage.objects.name`: é por ele que a política do
-- comprovante (10.4) sabe se o objeto pertence a um pedido já pago. Fica aqui
-- e não no caminho completo para a comparação ser de igualdade, sem depender
-- de como cada bucket prefixa o nome.
create table if not exists app.arquivos (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid references app.pedidos (id) on delete cascade,
  consulta_id uuid references app.consultas (id) on delete cascade,
  tipo app.tipo_arquivo not null default 'original',
  formato app.formato_arquivo not null default 'pdf',
  caminho_storage text not null,
  nome_storage text,
  nome_original text,
  tamanho_bytes bigint check (tamanho_bytes is null or tamanho_bytes > 0),
  criado_em timestamptz not null default now(),
  constraint arquivos_um_destino check (
    (pedido_id is not null and consulta_id is null)
    or (pedido_id is null and consulta_id is not null)
  ),
  constraint arquivos_caminho_unico unique (caminho_storage)
);

-- Ajuste para bases onde a tabela nasceu antes desta coluna.
alter table app.arquivos add column if not exists nome_storage text;
create unique index if not exists arquivos_nome_storage_unico
  on app.arquivos (nome_storage)
  where nome_storage is not null;

create index if not exists arquivos_pedido_idx on app.arquivos (pedido_id);
create index if not exists arquivos_consulta_idx on app.arquivos (consulta_id);

-- 13. revisoes ---------------------------------------------------------------
create table if not exists app.revisoes (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references app.pedidos (id) on delete cascade,
  cliente_id uuid not null references app.profiles (user_id) on delete cascade,
  nota smallint not null check (nota between 1 and 5),
  comentario text,
  publicada boolean not null default false,
  criado_em timestamptz not null default now(),
  -- Uma revisão por pedido: o cliente avalia a encomenda uma única vez.
  constraint revisoes_pedido_unico unique (pedido_id)
);

-- 14. notificacoes -----------------------------------------------------------
-- Fila de envio para o n8n; `payload` guarda o que o fluxo precisa e
-- `estado`/`tentativas`/`erro` registam a entrega.
create table if not exists app.notificacoes (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid references app.pedidos (id) on delete cascade,
  consulta_id uuid references app.consultas (id) on delete cascade,
  evento text not null,
  destino_email text,
  estado app.estado_notificacao not null default 'pendente',
  tentativas smallint not null default 0,
  erro text,
  payload jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  enviada_em timestamptz,
  constraint notificacoes_um_destino check (
    (pedido_id is not null and consulta_id is null)
    or (pedido_id is null and consulta_id is not null)
  )
);

create index if not exists notificacoes_pendentes_idx on app.notificacoes (criado_em) where estado = 'pendente';

-- 15. pedido_eventos ---------------------------------------------------------
-- Linha do tempo que a página do pedido mostra. `chave_i18n` guarda a chave de
-- tradução; os textos nunca são gravados em português cru.
create table if not exists app.pedido_eventos (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid references app.pedidos (id) on delete cascade,
  consulta_id uuid references app.consultas (id) on delete cascade,
  chave_i18n text not null,
  autor_id uuid references app.admins (user_id) on delete set null,
  criado_em timestamptz not null default now(),
  -- Um evento pertence a um pedido **ou** a uma consulta, nunca aos dois nem a
  -- nenhum: o índice de consulta já existia e um evento de consulta não tinha
  -- onde pousar o seu destino.
  constraint pedido_eventos_um_destino check (num_nonnulls(pedido_id, consulta_id) = 1)
);

create index if not exists pedido_eventos_pedido_idx on app.pedido_eventos (pedido_id, criado_em);
create index if not exists pedido_eventos_consulta_idx on app.pedido_eventos (consulta_id, criado_em);

-- 16. avisos_atraso_vistos ---------------------------------------------------
-- Marca que o cliente já dispensou o aviso de atraso de um pedido.
create table if not exists app.avisos_atraso_vistos (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references app.pedidos (id) on delete cascade,
  cliente_id uuid not null references app.profiles (user_id) on delete cascade,
  visto_em timestamptz not null default now(),
  constraint avisos_atraso_unico unique (pedido_id, cliente_id)
);

-- 17. acessos_negados --------------------------------------------------------
-- Registo de tentativas de acesso a `/admin` por quem não é admin. Escrito
-- apenas pelo servidor (service role) — ver AD de acessos_negados.
create table if not exists app.acessos_negados (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email text,
  caminho text not null,
  user_agent text,
  ip text,
  criado_em timestamptz not null default now()
);

create index if not exists acessos_negados_criado_idx on app.acessos_negados (criado_em desc);

-- -----------------------------------------------------------------------------
-- 4. Helpers de autorização (usados pelas políticas e pelos triggers)
-- -----------------------------------------------------------------------------
-- `app.e_admin()` — verdadeiro quando o utilizador autenticado tem linha ativa
-- em `app.admins`. `security definer` para poder ler `app.admins` sem depender
-- da política dessa tabela; nunca expõe dados, só um booleano.
--
-- A posse de uma linha ("dono") não tem helper: cada política escreve
-- `cliente_id = (select auth.uid())`, para que o predicado de cada tabela seja
-- legível e auditável linha a linha nos testes de RLS.
create or replace function app.e_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from app.admins a
    where a.user_id = (select auth.uid())
      and a.ativo
  );
$$;

revoke all on function app.e_admin() from public, anon;
grant execute on function app.e_admin() to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 5. Trigger: linha em `app.profiles` para cada novo `auth.users`
-- -----------------------------------------------------------------------------
create or replace function app.a_criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into app.profiles (user_id, email, nome, sobrenome)
  values (
    new.id,
    lower(new.email),
    -- O nome do cadastro por e-mail/senha viaja em `auth.users.raw_user_meta_data`
    -- (a Server Action grava `nome` e `sobrenome` lá); o Google traz
    -- `given_name`/`family_name`. Quem não traz nada fica com os campos vazios
    -- e passa por `/completar-cadastro`.
    coalesce(
      nullif(btrim(coalesce(new.raw_user_meta_data ->> 'nome', new.raw_user_meta_data ->> 'given_name', '')), ''),
      ''
    ),
    coalesce(
      nullif(btrim(coalesce(new.raw_user_meta_data ->> 'sobrenome', new.raw_user_meta_data ->> 'family_name', '')), ''),
      ''
    )
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function app.a_criar_perfil() from public, anon, authenticated;

-- Antes de `auth.users` desaparecer, guarda o rasto. Sem isto o expurgo não
-- deixaria nada e a REQ-35 nunca poderia responder o que promete.
-- Só a conta que o expurgo marcou (`expurgado_em`) deixa rasto: uma conta
-- apagada por outra via — o admin a limpar um teste, um pedido de eliminação —
-- não é uma conta expurgada e não pode receber depois a resposta da REQ-35.
create or replace function app.a_registar_expurgo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.email is not null
     and exists (
       select 1 from app.profiles p
        where p.user_id = old.id
          and p.expurgado_em is not null
     ) then
    insert into app.contas_expurgadas (email, user_id, expurgado_em)
    values (lower(old.email), old.id, now())
    on conflict (email) do update
      set user_id = excluded.user_id,
          expurgado_em = excluded.expurgado_em;
  end if;
  return old;
end;
$$;

revoke all on function app.a_registar_expurgo() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function app.a_criar_perfil();

-- Uma mudança de e-mail na GoTrue (pedido do próprio, suporte, admin) tem de
-- chegar ao perfil: é o perfil que a interface lê, e um e-mail velho ali é
-- um número de pedido entregue à morada errada.
create or replace function app.a_acompanhar_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update app.profiles
       set email = lower(coalesce(new.email, ''))
     where user_id = new.id;
  end if;
  return new;
end;
$$;

revoke all on function app.a_acompanhar_email() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  execute function app.a_acompanhar_email();

drop trigger if exists on_auth_user_deleted on auth.users;
create trigger on_auth_user_deleted
  before delete on auth.users
  for each row
  execute function app.a_registar_expurgo();

-- Backfill: utilizadores criados antes da migração (por exemplo, o admin
-- semeado manualmente) ganham perfil para as políticas `dono` funcionarem.
insert into app.profiles (user_id, email)
select u.id, lower(u.email)
from auth.users u
where u.email is not null
on conflict (user_id) do nothing;

-- -----------------------------------------------------------------------------
-- 6. RPCs de perfil (security definer, search_path = '')
-- -----------------------------------------------------------------------------
-- Contrato comum de retorno: { ok, codigo, chave_i18n }
--   ok        — true quando a escrita aconteceu
--   codigo    — identificador estável para o servidor/testes
--   chave_i18n— chave de tradução que a UI mostra (sucesso ou erro)

-- 6.1 app.perfil_completar(nome, sobrenome, telefone) -------------------------
-- Usada em /completar-cadastro. O e-mail nunca vem do cliente: é o do token.
create or replace function app.perfil_completar(
  p_nome text,
  p_sobrenome text,
  p_telefone text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_nome text := btrim(coalesce(p_nome, ''));
  v_sobrenome text := btrim(coalesce(p_sobrenome, ''));
  v_telefone text := app.normalizar_telefone(p_telefone);
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'codigo', 'sem_sessao', 'chave_i18n', 'entrar.erro.sessao');
  end if;

  if v_nome = '' or v_sobrenome = '' then
    return jsonb_build_object('ok', false, 'codigo', 'nome_incompleto', 'chave_i18n', 'entrar.erro.nome');
  end if;

  if v_telefone is null then
    return jsonb_build_object('ok', false, 'codigo', 'telefone_invalido', 'chave_i18n', 'entrar.erro.telefone');
  end if;

  update app.profiles
     set nome = v_nome,
         sobrenome = v_sobrenome,
         telefone = v_telefone,
         atualizado_em = now()
   where user_id = v_user;

  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'perfil_ausente', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  return jsonb_build_object('ok', true, 'codigo', 'cadastro_completo', 'chave_i18n', 'cadastro.sucesso');
end;
$$;

-- 6.2 app.perfil_atualizar(nome, sobrenome, telefone, idioma) ---------------
-- Usada em /perfil e pela escolha de idioma (`actions/idioma.ts`). Campos a
-- null/vazios mantêm o valor atual; o e-mail nunca é tocado.
create or replace function app.perfil_atualizar(
  p_nome text,
  p_sobrenome text,
  p_telefone text,
  p_idioma text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_nome text := nullif(btrim(coalesce(p_nome, '')), '');
  v_sobrenome text := nullif(btrim(coalesce(p_sobrenome, '')), '');
  v_telefone text;
  v_idioma text := nullif(btrim(coalesce(p_idioma, '')), '');
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'codigo', 'sem_sessao', 'chave_i18n', 'entrar.erro.sessao');
  end if;

  if p_telefone is not null and btrim(p_telefone) <> '' then
    v_telefone := app.normalizar_telefone(p_telefone);
    if v_telefone is null then
      return jsonb_build_object('ok', false, 'codigo', 'telefone_invalido', 'chave_i18n', 'entrar.erro.telefone');
    end if;
  end if;

  if v_idioma is not null and v_idioma not in ('pt', 'en', 'es') then
    return jsonb_build_object('ok', false, 'codigo', 'idioma_invalido', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  update app.profiles
     set nome = coalesce(v_nome, nome),
         sobrenome = coalesce(v_sobrenome, sobrenome),
         telefone = coalesce(v_telefone, telefone),
         idioma = coalesce(v_idioma, idioma),
         atualizado_em = now()
   where user_id = v_user;

  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'perfil_ausente', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  return jsonb_build_object('ok', true, 'codigo', 'perfil_atualizado', 'chave_i18n', 'perfil.sucesso');
end;
$$;

-- As wrappers de `public` são `security invoker`: correm com os privilégios de
-- quem as chama, por isso a execução do corpo em `app.*` tem de estar aberta ao
-- `authenticated` — é a guarda dentro do corpo (`auth.uid()`, `app.e_admin()`,
-- `coalesce`) que decide o que cada um pode escrever, não o `revoke` do schema.
-- Sem este `grant`, toda a escrita de perfil morria com 42501.
revoke all on function app.perfil_completar(text, text, text) from public, anon;
revoke all on function app.perfil_atualizar(text, text, text, text) from public, anon;
grant execute on function app.perfil_completar(text, text, text) to authenticated, service_role;
grant execute on function app.perfil_atualizar(text, text, text, text) to authenticated, service_role;

-- Superfície pública (convenções da spine): a escrita exposta é `public.*`.
-- O corpo vive em `app.*`; estas vistas finas só mudam o schema: o browser
-- chama `/rest/v1/rpc/perfil_completar` em `public`, a mesma superfície que a
-- CLI semeia e que `lib/supabase/admin.ts` usa sem cabeçalho de perfil.
create or replace function public.perfil_completar(
  p_nome text, p_sobrenome text, p_telefone text
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.perfil_completar(p_nome, p_sobrenome, p_telefone);
$$;

create or replace function public.perfil_atualizar(
  p_nome text, p_sobrenome text, p_telefone text, p_idioma text
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.perfil_atualizar(p_nome, p_sobrenome, p_telefone, p_idioma);
$$;

revoke all on function public.perfil_completar(text, text, text) from public, anon;
revoke all on function public.perfil_atualizar(text, text, text, text) from public, anon;
grant execute on function public.perfil_completar(text, text, text) to authenticated, service_role;
grant execute on function public.perfil_atualizar(text, text, text, text) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 6.3 RPCs de administração do catálogo (AD-23)
-- -----------------------------------------------------------------------------
-- O painel (E05) edita o catálogo por RPC, nunca por `insert`/`update` direto:
-- a RLS de `servicos` só tem leitura. As duas funções exigem `app.e_admin()`.

create or replace function app.servico_criar(
  p_secao text,
  p_nome_chave text,
  p_grupo_chave text,
  p_descricao_chave text,
  p_valor_centavos integer,
  p_prazo_horas integer,
  p_ordem integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'sem_permissao', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  if p_secao not in ('catalogo', 'consulta') then
    return jsonb_build_object('ok', false, 'codigo', 'secao_invalida', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  if btrim(coalesce(p_nome_chave, '')) = ''
     or btrim(coalesce(p_grupo_chave, '')) = ''
     or btrim(coalesce(p_descricao_chave, '')) = '' then
    return jsonb_build_object('ok', false, 'codigo', 'campos_obrigatorios', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  -- O preco so existe na vitrine: um servico de consulta nunca tem valor, e
  -- um do catalogo tem de ter um. E a mesma regra do check
  -- `servicos_preco_por_secao` (corrigido em `20261220000000`), dita aqui antes
  -- de chegar a base.
  if (p_secao = 'catalogo' and (p_valor_centavos is null or p_valor_centavos <= 0))
     or (p_valor_centavos is not null and p_valor_centavos <= 0)
     or (p_secao = 'consulta' and p_valor_centavos is not null) then
    return jsonb_build_object('ok', false, 'codigo', 'valor_invalido', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  if p_prazo_horas is not null and p_prazo_horas <= 0 then
    return jsonb_build_object('ok', false, 'codigo', 'prazo_invalido', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  insert into app.servicos (secao, nome_chave, grupo_chave, descricao_chave, valor_centavos, prazo_horas, ordem)
  values (p_secao, p_nome_chave, p_grupo_chave, p_descricao_chave, p_valor_centavos, p_prazo_horas, coalesce(p_ordem, 0))
  on conflict (secao, nome_chave) do nothing
  returning id into v_id;

  if v_id is null then
    return jsonb_build_object('ok', false, 'codigo', 'servico_existente', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  -- `id` no regresso: quem cria precisa de o referir (o painel de E05 abre o
  -- servico que acabou de criar), e o painel de admin da 1.1 nao tinha como o
  -- encontrar sem procurar pelo nome.
  return jsonb_build_object('ok', true, 'codigo', 'servico_criado', 'chave_i18n', 'perfil.sucesso', 'id', v_id);
end;
$$;

create or replace function app.servico_atualizar(
  p_id uuid,
  p_valor_centavos integer,
  p_prazo_horas integer,
  p_ordem integer,
  p_publicado boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.e_admin() then
    return jsonb_build_object('ok', false, 'codigo', 'sem_permissao', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  -- Em todas as colunas, `null` quer dizer «não mexer» — **também** no preço.
  -- Trocá-lo por «limpar» esvaziava o preço de quem só queria mudar o prazo ou
  -- a publicação, e o check `servicos_preco_por_secao` recusava o update.
  -- Tirar o preço de um serviço é outra decisão (a secção muda), e não passa
  -- por aqui.
  if p_valor_centavos is not null and p_valor_centavos <= 0 then
    return jsonb_build_object('ok', false, 'codigo', 'valor_invalido', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  update app.servicos
     set valor_centavos = case when p_valor_centavos is not null then p_valor_centavos else valor_centavos end,
         prazo_horas = coalesce(p_prazo_horas, prazo_horas),
         ordem = coalesce(p_ordem, ordem),
         publicado = coalesce(p_publicado, publicado),
         atualizado_em = now()
   where id = p_id;

  if not found then
    return jsonb_build_object('ok', false, 'codigo', 'servico_ausente', 'chave_i18n', 'entrar.erro.sistema');
  end if;

  return jsonb_build_object('ok', true, 'codigo', 'servico_atualizado', 'chave_i18n', 'perfil.sucesso');
end;
$$;

-- Mesma regra das RPCs de perfil: a wrapper invoker precisa de alcançar o corpo,
-- e é `app.e_admin()` dentro do corpo que recusa quem não é da equipa.
revoke all on function app.servico_criar(text, text, text, text, integer, integer, integer) from public, anon;
revoke all on function app.servico_atualizar(uuid, integer, integer, integer, boolean) from public, anon;
grant execute on function app.servico_criar(text, text, text, text, integer, integer, integer) to authenticated, service_role;
grant execute on function app.servico_atualizar(uuid, integer, integer, integer, boolean) to authenticated, service_role;

create or replace function public.servico_criar(
  p_secao text, p_nome_chave text, p_grupo_chave text, p_descricao_chave text,
  p_valor_centavos integer, p_prazo_horas integer, p_ordem integer
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.servico_criar(
    p_secao, p_nome_chave, p_grupo_chave, p_descricao_chave,
    p_valor_centavos, p_prazo_horas, p_ordem
  );
$$;

create or replace function public.servico_atualizar(
  p_id uuid, p_valor_centavos integer, p_prazo_horas integer, p_ordem integer, p_publicado boolean
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app.servico_atualizar(p_id, p_valor_centavos, p_prazo_horas, p_ordem, p_publicado);
$$;

revoke all on function public.servico_criar(text, text, text, text, integer, integer, integer) from public, anon;
revoke all on function public.servico_atualizar(uuid, integer, integer, integer, boolean) from public, anon;
grant execute on function public.servico_criar(text, text, text, text, integer, integer, integer) to authenticated, service_role;
grant execute on function public.servico_atualizar(uuid, integer, integer, integer, boolean) to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 7. Normalização de telefone (helper interno das RPCs)
-- -----------------------------------------------------------------------------
-- Aceita a máscara brasileira (11) 98765-4321 / 11987654321 / +55 11 98765-4321
-- e devolve E.164 (+5511987654321); devolve null quando não é um número
-- brasileiro plausível. Existe em SQL para que os testes de RLS e as RPCs não
-- dependam do zod do cliente.
-- `app.normalizar_telefone` é o único ponto que decide o formato E.164.
create or replace function app.normalizar_telefone(p_entrada text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_bruto text := btrim(coalesce(p_entrada, ''));
  v_digitos text;
  v_ddd text;
begin
  -- O formato de entrada é o campo com "+55" fixo e máscara "(11) 98765-4321".
  -- Aceita-se também o número colado com ou sem o indicativo, para que a RPC
  -- não recuse algo que a UI mostra como válido.
  if v_bruto !~ '^[0-9+()\s.-]*$' then
    return null;
  end if;

  v_digitos := regexp_replace(v_bruto, '\D', '', 'g');

  -- "+55" e o "0" de discagem não fazem parte do número nacional. A ordem
  -- importa: um DDD 55 real ("(55) 99876-5432") só perde o indicativo quando
  -- este veio escrito.
  --
  -- O número E.164 escrito sem o `+` (`5511987654321`) entra pelo mesmo ramo.
  -- Sem ele, a versão SQL dizia «inválido» ao número que a versão de
  -- JavaScript (`digitosDoTelefone`) mostrava como válido: as duas cópias da
  -- regra discordavam no caso mais comum de colar o número. O DDD 55 escrito
  -- por extenso (11 dígitos) nunca entra: é um número, não um indicativo.
  if (left(v_bruto, 3) = '+55' and length(v_digitos) > 11)
     or (left(v_digitos, 2) = '55' and length(v_digitos) = 13) then
    v_digitos := substr(v_digitos, 3);
  end if;
  if left(v_digitos, 1) = '0' and length(v_digitos) = 12 then
    v_digitos := substr(v_digitos, 2);
  end if;

  -- 11 dígitos: DDD (2) + telemóvel (9, começado por 9). É o único formato que
  -- o cadastro aceita — o WhatsApp só entrega a telemóveis.
  if length(v_digitos) <> 11 then
    return null;
  end if;

  v_ddd := substr(v_digitos, 1, 2);
  if v_ddd !~ '^[1-9]{2}$' or substr(v_digitos, 3, 1) <> '9' then
    return null;
  end if;

  return '+55' || v_digitos;
end;
$$;

-- `normalizar_telefone` é `immutable`, não toca em tabelas nem em `auth.uid()`:
-- não há estado nem perfil a proteger, por isso o corpo pode ser chamado por
-- quem alcança a wrapper, incluindo o anónimo que confirma o formato.
revoke all on function app.normalizar_telefone(text) from public;
grant execute on function app.normalizar_telefone(text) to anon, authenticated, service_role;

-- Superfície pública da linha de admin (E01-REQ-28): a guarda do painel
-- (`lib/auth/painel.ts`) pergunta por esta wrapper, e não pela de `app`, por
-- simetria com as RPCs de perfil — só `public` está exposto a `anon`. Devolve um booleano e nada mais — quem não é
-- admin recebe `false`, nunca uma lista de admins.
create or replace function public.e_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select app.e_admin();
$$;

revoke all on function public.e_admin() from public, anon;
grant execute on function public.e_admin() to authenticated, service_role;

-- Superfície pública (convenções da spine): quem chama pela API usa
-- `public.normalizar_telefone`. A função é `immutable` e não lê tabelas, por
-- isso serve a qualquer sessão, inclusive anónima — o formulário de entrada
-- confirma o formato antes de tentar criar a conta. O corpo continua em `app.*`.
create or replace function public.normalizar_telefone(p_entrada text)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  select app.normalizar_telefone(p_entrada);
$$;

revoke all on function public.normalizar_telefone(text) from public;
grant execute on function public.normalizar_telefone(text) to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 8. Vista `app.pedido_itens_prazo`
-- -----------------------------------------------------------------------------
-- Junta o prazo do item (fotografia da compra) com o instante em que deve estar
-- pronto. `security_invoker` garante que a vista obedece à RLS das tabelas
-- base, por isso não é preciso política própria.
create or replace view app.pedido_itens_prazo
with (security_invoker = true)
as
select
  i.id as item_id,
  i.pedido_id,
  p.cliente_id,
  p.estado,
  i.nome_chave,
  i.prazo_horas,
  i.entregue_em,
  p.pagamento_confirmado_em as inicio_em,
  case
    when i.prazo_horas is null or p.pagamento_confirmado_em is null then null
    else p.pagamento_confirmado_em + make_interval(hours => i.prazo_horas)
  end as previsto_para,
  -- `atrasado` nasce da vista para que a UI e o painel (E05) calculem o mesmo:
  -- por entregar e com a data-limite no passado.
  case
    when i.entregue_em is not null then false
    when i.prazo_horas is null or p.pagamento_confirmado_em is null then false
    else p.pagamento_confirmado_em + make_interval(hours => i.prazo_horas) < now()
  end as atrasado
from app.pedido_itens i
join app.pedidos p on p.id = i.pedido_id;

revoke all on app.pedido_itens_prazo from anon;
grant select on app.pedido_itens_prazo to authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 9. Row Level Security
-- -----------------------------------------------------------------------------
-- Três famílias de política, repetidas por tabela:
--   dono    — cliente_id = (select auth.uid())
--   admin   — (select app.e_admin())
--   público — anon lê serviços publicados (única leitura anónima do sistema)
-- O service_role ignora a RLS por definição (`bypassrls`).

alter table app.profiles              enable row level security;
alter table app.admins                enable row level security;
alter table app.servicos              enable row level security;
alter table app.pedidos               enable row level security;
alter table app.pedido_itens          enable row level security;
alter table app.consultas             enable row level security;
alter table app.consulta_itens        enable row level security;
alter table app.respostas             enable row level security;
alter table app.arquivos              enable row level security;
alter table app.revisoes              enable row level security;
alter table app.notificacoes          enable row level security;
alter table app.pedido_eventos        enable row level security;
alter table app.avisos_atraso_vistos  enable row level security;
alter table app.acessos_negados       enable row level security;
alter table app.contas_expurgadas      enable row level security;

-- Nenhuma tabela aceita escrita anónima; o anon lê apenas `servicos`.
revoke all on app.profiles, app.admins, app.pedidos, app.pedido_itens,
  app.consultas, app.consulta_itens, app.respostas, app.arquivos,
  app.revisoes, app.notificacoes, app.pedido_eventos,
  app.avisos_atraso_vistos, app.acessos_negados from anon;
revoke all on app.servicos from anon;
-- F5: o rasto do expurgo é lido pela função `public.conta_expurgada` (definer,
-- service role) e pela política de admin. Sem estes três papéis, o `revoke`
-- contradizia o `grant` logo abaixo — e o `anon` não perdia nada, porque
-- `revoke all` só tirava o que se tivesse dado.
revoke all on app.contas_expurgadas from public, anon, authenticated;

grant select on app.servicos to anon;

grant select on app.profiles, app.pedidos, app.pedido_itens, app.consultas,
  app.consulta_itens, app.respostas, app.arquivos, app.revisoes,
  app.pedido_eventos, app.avisos_atraso_vistos
  to authenticated;

grant insert on app.revisoes, app.avisos_atraso_vistos to authenticated;

-- `acessos_negados` é a fila que o `/admin` mostra (REQ-49): o admin precisa de
-- a conseguir contar/ler. Não abre nada ao cliente — a única política da tabela
-- é `app.e_admin()`, e a escrita continua só no service_role.
grant select on app.acessos_negados to authenticated;

-- `profiles` não tem GRANT de UPDATE/INSERT: as escritas passam pelas RPCs.
-- `notificacoes` e `acessos_negados` só o service_role escreve.
--
-- As três tabelas seguintes têm política para `authenticated` mas nenhum
-- `select`: a política nunca chegava a aplicar-se e o admin — que é quem a
-- política deixa passar — lia zero linhas. A leitura fica aberta ao papel; é a
-- política (`app.e_admin()` em todas) que decide quem vê o quê.
grant select on app.notificacoes, app.admins, app.contas_expurgadas to authenticated;

grant all on app.profiles, app.admins, app.servicos, app.pedidos, app.pedido_itens,
  app.consultas, app.consulta_itens, app.respostas, app.arquivos, app.revisoes,
  app.notificacoes, app.pedido_eventos, app.avisos_atraso_vistos,
  app.acessos_negados, app.contas_expurgadas to service_role;

-- 9.1 profiles ---------------------------------------------------------------
drop policy if exists "profiles: dono lê" on app.profiles;
create policy "profiles: dono lê" on app.profiles
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "profiles: admin lê" on app.profiles;
create policy "profiles: admin lê" on app.profiles
  for select to authenticated
  using ((select app.e_admin()));

-- 9.2 admins ----------------------------------------------------------------
drop policy if exists "admins: o próprio lê" on app.admins;
create policy "admins: o próprio lê" on app.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "admins: admin lê" on app.admins;
create policy "admins: admin lê" on app.admins
  for select to authenticated
  using ((select app.e_admin()));

-- 9.3 servicos --------------------------------------------------------------
drop policy if exists "servicos: público lê publicados" on app.servicos;
create policy "servicos: público lê publicados" on app.servicos
  for select to anon, authenticated
  using (publicado);

drop policy if exists "servicos: admin lê tudo" on app.servicos;
create policy "servicos: admin lê tudo" on app.servicos
  for select to authenticated
  using ((select app.e_admin()));

-- 9.4 pedidos ---------------------------------------------------------------
drop policy if exists "pedidos: dono lê" on app.pedidos;
create policy "pedidos: dono lê" on app.pedidos
  for select to authenticated
  using (cliente_id = (select auth.uid()));

drop policy if exists "pedidos: admin lê" on app.pedidos;
create policy "pedidos: admin lê" on app.pedidos
  for select to authenticated
  using ((select app.e_admin()));

-- 9.5 pedido_itens ----------------------------------------------------------
drop policy if exists "pedido_itens: dono lê" on app.pedido_itens;
create policy "pedido_itens: dono lê" on app.pedido_itens
  for select to authenticated
  using (
    exists (
      select 1 from app.pedidos p
      where p.id = pedido_itens.pedido_id
        and p.cliente_id = (select auth.uid())
    )
  );

drop policy if exists "pedido_itens: admin lê" on app.pedido_itens;
create policy "pedido_itens: admin lê" on app.pedido_itens
  for select to authenticated
  using ((select app.e_admin()));

-- 9.6 consultas -------------------------------------------------------------
drop policy if exists "consultas: dono lê" on app.consultas;
create policy "consultas: dono lê" on app.consultas
  for select to authenticated
  using (cliente_id = (select auth.uid()));

drop policy if exists "consultas: admin lê" on app.consultas;
create policy "consultas: admin lê" on app.consultas
  for select to authenticated
  using ((select app.e_admin()));

-- 9.7 consulta_itens -------------------------------------------------------
drop policy if exists "consulta_itens: dono lê" on app.consulta_itens;
create policy "consulta_itens: dono lê" on app.consulta_itens
  for select to authenticated
  using (
    exists (
      select 1 from app.consultas c
      where c.id = consulta_itens.consulta_id
        and c.cliente_id = (select auth.uid())
    )
  );

drop policy if exists "consulta_itens: admin lê" on app.consulta_itens;
create policy "consulta_itens: admin lê" on app.consulta_itens
  for select to authenticated
  using ((select app.e_admin()));

-- 9.8 respostas ------------------------------------------------------------
drop policy if exists "respostas: dono lê" on app.respostas;
create policy "respostas: dono lê" on app.respostas
  for select to authenticated
  using (
    exists (
      select 1 from app.pedidos p
      where p.id = respostas.pedido_id
        and p.cliente_id = (select auth.uid())
    )
    or exists (
      select 1 from app.consultas c
      where c.id = respostas.consulta_id
        and c.cliente_id = (select auth.uid())
    )
  );

drop policy if exists "respostas: admin lê" on app.respostas;
create policy "respostas: admin lê" on app.respostas
  for select to authenticated
  using ((select app.e_admin()));

-- 9.9 arquivos -------------------------------------------------------------
drop policy if exists "arquivos: dono lê" on app.arquivos;
create policy "arquivos: dono lê" on app.arquivos
  for select to authenticated
  using (
    exists (
      select 1 from app.pedidos p
      where p.id = arquivos.pedido_id
        and p.cliente_id = (select auth.uid())
    )
    or exists (
      select 1 from app.consultas c
      where c.id = arquivos.consulta_id
        and c.cliente_id = (select auth.uid())
    )
  );

drop policy if exists "arquivos: admin lê" on app.arquivos;
create policy "arquivos: admin lê" on app.arquivos
  for select to authenticated
  using ((select app.e_admin()));

-- 9.10 revisoes ------------------------------------------------------------
drop policy if exists "revisoes: dono lê" on app.revisoes;
create policy "revisoes: dono lê" on app.revisoes
  for select to authenticated
  using (cliente_id = (select auth.uid()) or publicada);

drop policy if exists "revisoes: dono cria no seu pedido" on app.revisoes;
create policy "revisoes: dono cria no seu pedido" on app.revisoes
  for insert to authenticated
  with check (
    cliente_id = (select auth.uid())
    -- `publicada` é da moderação: sem esta linha o cliente publicaria a sua
    -- própria revisão para todos os clientes autenticados pela API.
    and publicada = false
    and exists (
      select 1 from app.pedidos p
      where p.id = revisoes.pedido_id
        and p.cliente_id = (select auth.uid())
        and p.estado = 'concluido'
    )
  );

drop policy if exists "revisoes: admin lê" on app.revisoes;
create policy "revisoes: admin lê" on app.revisoes
  for select to authenticated
  using ((select app.e_admin()));

-- 9.11 notificacoes --------------------------------------------------------
-- Sem GRANT para clientes: só o service_role (que ignora a RLS) escreve e lê.
drop policy if exists "notificacoes: admin lê" on app.notificacoes;
create policy "notificacoes: admin lê" on app.notificacoes
  for select to authenticated
  using ((select app.e_admin()));

-- 9.12 pedido_eventos ------------------------------------------------------
drop policy if exists "pedido_eventos: dono lê" on app.pedido_eventos;
create policy "pedido_eventos: dono lê" on app.pedido_eventos
  for select to authenticated
  using (
    exists (
      select 1 from app.pedidos p
      where p.id = pedido_eventos.pedido_id
        and p.cliente_id = (select auth.uid())
    )
    or exists (
      select 1 from app.consultas c
      where c.id = pedido_eventos.consulta_id
        and c.cliente_id = (select auth.uid())
    )
  );

drop policy if exists "pedido_eventos: admin lê" on app.pedido_eventos;
create policy "pedido_eventos: admin lê" on app.pedido_eventos
  for select to authenticated
  using ((select app.e_admin()));

-- 9.13 avisos_atraso_vistos ------------------------------------------------
drop policy if exists "avisos_atraso: dono lê" on app.avisos_atraso_vistos;
create policy "avisos_atraso: dono lê" on app.avisos_atraso_vistos
  for select to authenticated
  using (cliente_id = (select auth.uid()));

drop policy if exists "avisos_atraso: dono marca o seu" on app.avisos_atraso_vistos;
create policy "avisos_atraso: dono marca o seu" on app.avisos_atraso_vistos
  for insert to authenticated
  with check (
    cliente_id = (select auth.uid())
    and exists (
      select 1 from app.pedidos p
      where p.id = avisos_atraso_vistos.pedido_id
        and p.cliente_id = (select auth.uid())
    )
  );

drop policy if exists "avisos_atraso: admin lê" on app.avisos_atraso_vistos;
create policy "avisos_atraso: admin lê" on app.avisos_atraso_vistos
  for select to authenticated
  using ((select app.e_admin()));

-- 9.14 contas_expurgadas ---------------------------------------------------
-- Só o servidor lê: a entrada consulta-a com a service role, porque quem volta
-- já não tem sessão nem pode ver a tabela.
drop policy if exists "contas_expurgadas: admin lê" on app.contas_expurgadas;
create policy "contas_expurgadas: admin lê" on app.contas_expurgadas
  for select to authenticated
  using ((select app.e_admin()));

-- 9.15 acessos_negados -----------------------------------------------------
-- Sem GRANT para clientes: o servidor escreve com o service role.
drop policy if exists "acessos_negados: admin lê" on app.acessos_negados;
create policy "acessos_negados: admin lê" on app.acessos_negados
  for select to authenticated
  using ((select app.e_admin()));

-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- 9.7 Vistas de leitura em `public` ------------------------------------------
-- -----------------------------------------------------------------------------
-- Superfície da purga (E01-REQ-35): a entrada procura aqui o e-mail de quem
-- tenta criar conta de novo, para responder "Não encontramos um pedido em
-- análise" em vez de o tratar como cliente novo. É uma função e não uma vista
-- porque a resposta é um booleano: quem pergunta nunca recebe a linha, a data
-- do expurgo ou o `user_id` antigo. `security invoker` não serve (`anon` não
-- pode ler `app.contas_expurgadas`); `definer` lê a tabela sem a expor.
--
-- **Só o servidor a executa** (F4, code review). Aberta ao `anon`, a função
-- era um oráculo de enumeração: qualquer um testava e-mails à velocidade da
-- rede e ficava a saber, sem conta e sem deixar rasto, quais foram expurgados
-- — e, por omissão, quais **não** o foram, o que num produto brasileiro é
-- dizer que uma pessoa é cliente. Quem tem o e-mail de alguém já pode fazer
-- isso com o `signUp`, mas esse caminho cria conta e é limitado; este é
-- silencioso e ilimitado. A entrada corre no servidor (`actions/entrada.ts`)
-- e pergunta com a service role, que a base já distingue da sessão.
create or replace function public.conta_expurgada(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from app.contas_expurgadas ce
     where ce.email = lower(btrim(coalesce(p_email, '')))
  );
$$;

revoke all on function public.conta_expurgada(text) from public, anon, authenticated;
grant execute on function public.conta_expurgada(text) to service_role;

-- -----------------------------------------------------------------------------
-- 9.7 Vistas de leitura em `public` ------------------------------------------
-- -----------------------------------------------------------------------------
-- O schema `app`, onde vivem as tabelas, é o que a API expõe (local: `[api]
-- schemas` em `supabase/config.toml`; gerido: Settings → API → Exposed
-- schemas). A aplicação lê estas vistas mesmo assim: são `security_invoker` —
-- a RLS de `app` aplica-se à sessão que lê, e um cliente anónimo não vê nada
-- mais do que veria em `app`. As escritas passam pelas RPCs `public.*`,
-- definidas junto das de `app.*`.
create or replace view public.profiles with (security_invoker = true) as
  select user_id, nome, sobrenome, email, telefone, idioma,
         cadastro_completo, criado_em, atualizado_em
    from app.profiles;

create or replace view public.servicos with (security_invoker = true) as
  select id, secao, nome_chave, grupo_chave, descricao_chave, valor_centavos,
         prazo_horas, ordem, publicado
    from app.servicos;

create or replace view public.pedidos with (security_invoker = true) as
  select id, numero, cliente_id, estado, inclui_criacao, valor_base_centavos,
         valor_total_centavos, criado_em, atualizado_em, pagamento_solicitado_em,
         pagamento_confirmado_em, cancelado_em
    from app.pedidos;

create or replace view public.pedido_itens with (security_invoker = true) as
  select id, pedido_id, servico_id, nome_chave, valor_centavos, prazo_horas,
         entregue_em
    from app.pedido_itens;

revoke all on public.profiles, public.servicos, public.pedidos, public.pedido_itens
  from anon, authenticated;
grant select on public.profiles, public.pedidos, public.pedido_itens to authenticated;
grant select on public.servicos to anon, authenticated;
grant all on public.profiles, public.servicos, public.pedidos, public.pedido_itens
  to service_role;


-- 10. Purga automática (pg_cron)
-- -----------------------------------------------------------------------------
-- 10.1 Perfis sem pagamento (AD-16, REQ-33/REQ-34): apaga a conta cujo
--      perfil tem mais de 90 dias e cujo cliente nunca teve um pedido com
--      `pagamento_confirmado_em`. Um único pedido pago torna a conta perpétua.
--
--      Antes de apagar o perfil grava `expurgado_em`; o trigger
--      `on_auth_user_deleted` lê essa marca para só então registar o e-mail em
--      `app.contas_expurgadas` (cascata em `app.profiles` depois). Sem a
--      marca, quem voltasse a entrar com o mesmo e-mail seria um cliente novo
--      e a REQ-35 não teria como responder.
--
--      **A conta de administrador nunca é expurgada** (decisão do dono,
--      2026-12-17): não tem pedidos nem pagamento, por isso é precisamente o
--      perfil que a regra dos 90 dias apagaria — e com ele o painel ficava
--      sem quem entrasse.
create or replace function app.expurgar_sem_pagamento()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_purgados integer := 0;
  v_perfil uuid;
begin
  for v_perfil in
    select p.user_id
      from app.profiles p
     where p.criado_em <= now() - interval '90 days'
       and not exists (
         select 1 from app.admins a where a.user_id = p.user_id
       )
       and not exists (
         select 1 from app.pedidos pe
          where pe.cliente_id = p.user_id
            and pe.pagamento_confirmado_em is not null
       )
  loop
    update app.profiles set expurgado_em = now() where user_id = v_perfil;
    delete from auth.users where id = v_perfil;
    v_purgados := v_purgados + 1;
  end loop;

  return v_purgados;
end;
$$;

-- 10.2 Consultas atendidas: 90 dias após `atendida_em`, apagam-se a linha e,
--      por cascata, os itens. A AD-16 só nomeia o expurgo de perfis; esta
--      função fecha a decisão de E01 para as consultas (o painel de E05 lista
--      só as abertas) e não toca em ficheiros do Storage — o comprovante de um
--      pedido pago nunca é apagado (REQ-54).
create or replace function app.expurgar_consultas_atendidas()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
begin
  delete from app.consultas c
   where c.atendida_em is not null
     and c.atendida_em <= now() - interval '90 days';

  get diagnostics v_total = row_count;
  return v_total;
end;
$$;

revoke all on function app.expurgar_sem_pagamento() from public, anon, authenticated;
revoke all on function app.expurgar_consultas_atendidas() from public, anon, authenticated;
grant execute on function app.expurgar_sem_pagamento() to service_role;
grant execute on function app.expurgar_consultas_atendidas() to service_role;

-- 10.3 Agendamento. `pg_cron` pode não existir num projeto gerido com a extensão
--      desligada; nesse caso a migração passa e a purga fica por agendar (o
--      supervisor reclama). O bloco é idempotente: `cron.unschedule` por nome.
--
--      O bloco é executado com `execute` dinâmico de propósito: o plpgsql
--      compila o corpo inteiro na primeira execução, mesmo os ramos que não
--      correm, e uma referência literal a `cron.job`/`cron.schedule` fazia a
--      migração falhar com "relation cron.job does not exist" num projeto sem a
--      extensão — exatamente o caso que este bloco quer tolerar. O SQL só é
--      analisado quando é executado, e o guarda `to_regclass` garante que só o é
--      quando o schema `cron` existe.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron')
     and to_regclass('cron.job') is not null then
    execute $cron$
      select cron.unschedule(jobname)
        from cron.job
       where jobname = 'expurgar-pedidos-sem-pagamento';
    $cron$;
    execute $cron$
      select cron.schedule(
        'expurgar-pedidos-sem-pagamento',
        '17 3 * * *',
        'select app.expurgar_sem_pagamento();'
      );
    $cron$;
    execute $cron$
      select cron.unschedule(jobname)
        from cron.job
       where jobname = 'expurgar-consultas-atendidas';
    $cron$;
    execute $cron$
      select cron.schedule(
        'expurgar-consultas-atendidas',
        '47 3 * * *',
        'select app.expurgar_consultas_atendidas();'
      );
    $cron$;
  end if;
end;
$$;

-- -----------------------------------------------------------------------------
-- 10.4 Storage: o comprovante de um pedido pago é intocável (REQ-54)
-- -----------------------------------------------------------------------------
-- `storage.objects` tem RLS ligada pelo próprio Supabase: quem não recebe
-- policy não escreve. O cliente anexaria o comprovativo de um pedido **sem**
-- pagamento confirmado, no seu próprio bucket; a partir do momento em que o
-- pagamento é dado como confirmado, toda a escrita nesse pedido é recusada —
-- nem substituir, nem apagar. Não há policy de `update`/`delete` que dê volta a
-- isto porque só existem policies permissivas de `insert`; e o `delete` continua
-- sem policy nenhuma para `authenticated`, por isso nada apaga mesmo antes.
-- O servidor (service role) não é filtrado pela RLS e mantém o ficheiro original.
-- Caminho do objeto: `<cliente_id>/<pedido_id>/<ficheiro>` (ou o antigo
-- `comprovantes/<cliente_id>/…`, que o predicado aceita).
-- O servidor do upload é quem cria a linha em `app.arquivos` (service role):
-- aqui só se decide quem escreve o binário no bucket.
drop policy if exists "comprovantes: dono anexa antes do pagamento" on storage.objects;
create policy "comprovantes: dono anexa antes do pagamento" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'comprovantes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (
      select 1
        from app.pedidos p
       where p.cliente_id = (select auth.uid())
         and p.pagamento_confirmado_em is not null
         and (
           p.id::text = (storage.foldername(name))[2]
           or exists (
             select 1
               from app.arquivos a
              where a.pedido_id = p.id
                and a.nome_storage = storage.objects.name
           )
         )
    )
  );

-- -----------------------------------------------------------------------------
-- 11. Semente do catálogo
-- -----------------------------------------------------------------------------
-- 11 vendáveis (`secao = 'catalogo'`) e 8 consultáveis (`secao = 'consulta'`),
-- transcritos de `_bmad-output/plataforma-pedidos/catalogo-legendary-book.md`.
-- As chaves de i18n vivem em `lib/i18n`; aqui só os identificadores, preços e
-- prazos.
--
-- Só corre num projeto sem catálogo (`servicos` vazia): depois de o painel
-- editar preços ou prazos (AD-23), reaplicar a migração não pode reescrever o
-- catálogo. `do nothing` em conflito é a segunda rede — a chave natural é
-- `(secao, nome_chave)`.
insert into app.servicos (secao, nome_chave, grupo_chave, descricao_chave, valor_centavos, prazo_horas, ordem)
select v.secao, v.nome_chave, v.grupo_chave, v.descricao_chave, v.valor_centavos, v.prazo_horas, v.ordem
from (
  values
    -- catálogo — 11 vendáveis
    ('catalogo', 'design_capa_contracapa',      'capa',        'servico.design_capa_contracapa',      9700, 12,  1),
    ('catalogo', 'registro_cbl',                'registro',    'servico.registro_cbl',                9700, 72,  2),
    ('catalogo', 'isbn',                        'registro',    'servico.isbn',                        9700, null, 3),
    ('catalogo', 'publicacao_amazon',           'publicacao',  'servico.publicacao_amazon',           9700, 24,  4),
    ('catalogo', 'publicacao_outras_plataformas', 'publicacao', 'servico.publicacao_outras_plataformas', 9700, null, 5),
    ('catalogo', 'impressao_sob_demanda',       'publicacao',  'servico.impressao_sob_demanda',      19700, 24,  6),
    ('catalogo', 'diagramacao',                 'producao',    'servico.diagramacao',                29700, 24,  7),
    ('catalogo', 'revisao_ortografica',         'producao',    'servico.revisao_ortografica',         9700, 72,  8),
    ('catalogo', 'biografia_autor',             'copy',        'servico.biografia_autor',             9700,  6,  9),
    ('catalogo', 'roteiro_trailer',             'marketing',   'servico.roteiro_trailer',             9700, 12, 10),
    ('catalogo', 'pacote_publicacao_tres_plataformas', 'pacotes', 'servico.pacote_publicacao_tres_plataformas', 24700, 24, 11),
    -- consulta — 8 consultáveis (sem preço; orçamentadas pela equipa)
    ('consulta', 'sinopse',                     'copy',        'consulta.sinopse',                    null, null, 1),
    ('consulta', 'materiais_divulgacao',        'marketing',   'consulta.materiais_divulgacao',       null, null, 2),
    ('consulta', 'audio_trailer',               'marketing',   'consulta.audio_trailer',              null, null, 3),
    ('consulta', 'audiobook',                   'expansao',    'consulta.audiobook',                  null, null, 4),
    ('consulta', 'traducao',                    'expansao',    'consulta.traducao',                   null, null, 5),
    ('consulta', 'pacote_basico',               'pacotes',     'consulta.pacote_basico',              null, null, 6),
    ('consulta', 'pacote_publicacao',           'pacotes',     'consulta.pacote_publicacao',          null, null, 7),
    ('consulta', 'pacote_completo',             'pacotes',     'consulta.pacote_completo',            null, null, 8)
) as v (secao, nome_chave, grupo_chave, descricao_chave, valor_centavos, prazo_horas, ordem)
where not exists (select 1 from app.servicos)
on conflict (secao, nome_chave) do nothing;
