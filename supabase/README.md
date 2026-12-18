# Base de dados — plataforma de pedidos

O esquema vive no schema `app` do Postgres do Supabase. A migração
`migrations/20261215000000_fundacao.sql` cria tudo o que E01 desenhou: schema,
enums, 17 tabelas, a vista `pedido_itens_prazo`, os helpers e as RPCs de perfil,
as 29 políticas de RLS, as funções de purga com `pg_cron` e a semente do
catálogo (11 vendáveis + 8 a consultar). A migração
`20261220000000_correcoes_do_code_review.sql` aplica o que o code review de
2026-12-17 da história 1.1 encontrou e que só se resolve com um `alter table`
sobre uma base já migrada (chaves estrangeiras do autor, o destino dos eventos,
o preço das consultas).

O schema `app` é onde vive a verdade e **não está exposto na API**: o PostgREST
serve só `public`. É em `public` que a migração cria:

- quatro vistas de leitura `security_invoker` (`profiles`, `servicos`,
  `pedidos`, `pedido_itens`), que a RLS de `app` filtra como filtraria as
  tabelas;
- as RPCs `perfil_completar`, `perfil_atualizar`, `servico_criar`,
  `servico_atualizar`, `normalizar_telefone` e `conta_expurgada`, vistas finas
  sobre as de `app.*`, que continuam a ser as únicas com lógica e
  `security definer`;
- as três **portas de serviço** (`20261216000000_portas_de_servico.sql`), com
  `execute` reservado à service role: `acesso_negado_registar` (a nota de
  auditoria da negação de `/admin`) e `admin_estado` / `admin_semear` (o
  `npm run seed`).

`conta_expurgada` também é da service role (F4, code review): aberta ao `anon`,
era um oráculo de enumeração de e-mails expurgados. `normalizar_telefone` é a
exceção do grupo — sem estado, `immutable`, executável por `anon` e
`authenticated`.

**GRANTs que interessam.** `app.profiles`, `app.notificacoes`, `app.admins` e
`app.contas_expurgadas` têm `select` para `authenticated`, e é a política (todas
com `app.e_admin()` ou com o dono) que decide o que se vê — sem o `grant` a
política nunca chegava a aplicar-se. Nenhuma tabela aceita `insert`/`update` de
`authenticated`: as escritas são RPCs. `anon` lê só `app.servicos`.

`public` não tem tabelas: quem escreve continua a ser a RPC de `app.*`, chamada
por uma função fina. Expor `app` seria a alternativa e não é precisa — dava ao
`anon` e ao `authenticated` uma porta a mais para tentar 16 tabelas, e uma
superfície mínima é mais fácil de provar. `supabase/config.toml` acompanha
(`[api] schemas = ["public"]`).

## Aplicar (procedimento do dono)

```sh
# 1. Ligar o repositório ao projeto gerido (uma vez; pede o access token).
npx supabase login
npx supabase link --project-ref <project-ref>

# 2. Ver o que vai ser aplicado, sem aplicar.
npx supabase db push --dry-run

# 3. Aplicar. `db push` corre `migrations/` por ordem.
npx supabase db push

# 4. Semear o primeiro admin (idempotente; lê ADMIN_INITIAL_* do .env.local).
npm run seed
npm run seed:check     # só reporta o estado
```

O que fica provado depois do passo 3: as tabelas, políticas e funções existem na
base a sério; `pg_cron` tem os dois jobs agendados (a migração agenda-os quando a
extensão está ligada e passa sem eles quando não está — ligá-la é um passo de
projeto: `create extension pg_cron`, que o dono da base pode correr por SQL);
o catálogo tem 19 linhas. Depois do passo 3 a API demora alguns segundos a ver as
funções novas (reinício do PostgREST) — `seed:check` falha com «PGRST202» enquanto
isso durar.

Projeto local (precisa de Docker):

```sh
npx supabase start
npx supabase db reset      # migrações do zero
npm run seed               # primeiro admin
```

- **Clientes** nunca escrevem tabelas por SQL direto. `profiles` só muda por
  `public.perfil_completar` / `public.perfil_atualizar` (e `perfil_atualizar`
  com o idioma serve a escolha de língua). `pedidos`, `consultas` e
  `notificacoes` nascem nas RPCs do épico respetivo.
- **Admin** lê tudo (políticas `admins: admin lê` e afins) e escreve o catálogo
  só por `public.servico_criar` / `public.servico_atualizar` (AD-23).
- **`service_role`** (só no servidor, por `lib/supabase/admin.ts`) semeia o admin
  e escreve `app.acessos_negados`.

## Verificação

Esta máquina não tem Docker, por isso `supabase db reset` e `supabase test db`
não correm aqui. Os dois scripts abaixo fazem o mesmo contra qualquer Postgres
(a base gerida serve) e desfazem tudo no fim — precisa de `SUPABASE_DB_URL` no
ambiente ou no `.env.local` e do driver `pg` (`npm install --no-save pg`).

```sh
npm run check                # lint (TS6) + tsc (TS7) + vitest — não toca na base
npm run verificar:migracao   # aplica as migrações numa transação e desfaz
npm run test:sql             # migrações + suíte pgTAP, também em transação
npm run verificar:sql -- <ficheiro.sql> [migração]   # um bloco SQL no ponto pedido
```

O `check` **não** prova nada contra a base: o lint, o `tsc` e o `vitest` correm
sem rede. Quem cria, apaga ou lê tabelas é dos dois comandos seguintes.

A ligação remota vai **com o certificado verificado** (`scripts/_env.mjs`,
`opcoesTls`): local sem TLS, gerido com `rejectUnauthorized: true` e a raiz da
Supabase fixada em `supabase/ca-supabase-2021.pem` (`Supabase Root 2021 CA`,
impressão digital `80:70:25:AD:…:FA`). A cadeia do pooler é autoassinada — não
vem de uma CA pública —, por isso verificar contra o armazém do Node dava
`SELF_SIGNED_CERT_IN_CHAIN`; e `rejectUnauthorized: false` entregava a senha do
`SUPABASE_DB_URL` a quem estivesse no meio. Com a raiz fixada, uma CA privada a
mais na rede continua recusada. Outro alojamento: `PGSSLROOTCERT`.

`npm run verificar:review` corre `supabase/tests/code-review-1-1.sql` depois de
todas as migrações e dentro da mesma transação: expurgo sem admins, rasto só do
que foi expurgado, e-mail do perfil a acompanhar `auth.users`, `publicada` fixa
na política das revisões, o destino dos eventos, as chaves do autor e as GRANTs
das tabelas de admin. É a verificação do code review de 2026-12-17 da 1.1.

**A ligação ao projeto gerido é pelo pooler.** O host `db.<ref>.supabase.co` só
tem IPv6 e não resolve em muitas redes; a forma que funciona é o *session
pooler*, com o projeto no utilizador:

```sh
SUPABASE_DB_URL="postgresql://postgres.<ref>:<senha>@aws-0-<região>.pooler.supabase.com:5432/postgres"
```

`verificar:migracao` prova o SQL do zero: 15 tabelas, as cinco vistas
`security_invoker` (a de prazos em `app` e as quatro de leitura em `public`),
políticas, os dois jobs de `cron` (e a presença de `pg_cron`), semente 11 + 8,
superfície pública e as suas GRANTs, normalização de telefone, uma escrita de
perfil a correr mesmo como `authenticated`, expurgo aos 90 dias e aos exatos 90
(com 89 a ficar), com e sem pagamento, e idempotência da migração.
`test:sql` aplica as migrações na mesma transação e prova a RLS com três sessões
(cliente A, cliente B, admin) sobre o papel `authenticated`: cada cliente vê só o
que é seu, o admin vê tudo, a fila de acessos negados é só do admin, o
comprovante de um pedido pago é intocável, e as RPCs de perfil validam no
servidor. Numa base já migrada, `npm run test:sql -- --sem-migracoes` salta a
aplicação.

Sem `SUPABASE_DB_URL`, os três **falham** (código 2) em vez de passarem em
silêncio. A suíte precisa da extensão `pgtap` no projeto: o runner instala-a
quando falta (`create extension if not exists pgtap`), e essa extensão é a
única coisa que fica na base — a instalação não corre dentro de transação. É
dita no primeiro run que a instalar.

Os três desfazem sempre: o `rollback` é incondicional, também com
`--sem-migracoes` — se a suíte não trouxer o seu próprio `rollback`, o runner
fecha a transação na mesma em vez de deixar os dados de teste gravados.

## Ordem e idempotência

- A migração é idempotente (`create or replace`, `if not exists`,
  `on conflict do nothing`): reaplicá-la não quebra nada nem duplica a semente.
- A semente do catálogo só corre num projeto sem catálogo: depois de o painel
  editar preços (AD-30), reaplicar a migração não reescreve nada.
- Migrações novas (E02 a E05) entram por cima, com o seu próprio timestamp.
