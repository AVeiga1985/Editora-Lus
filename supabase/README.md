# Base de dados — plataforma de pedidos

O esquema vive no schema `app` do Postgres do Supabase. A migração
`migrations/20261215000000_fundacao.sql` cria tudo o que E01 desenhou: schema,
enums, 15 tabelas, a vista `pedido_itens_prazo`, os helpers e as RPCs de perfil,
as 29 políticas de RLS, as funções de purga com `pg_cron` e a semente do
catálogo (11 vendáveis + 8 a consultar).

O schema `app` é onde vive a verdade e **é alcançável pela API**, por duas vias
que não se substituem:

- **Local**: `config.toml` já o expõe (`[api] schemas = ["public", "app"]`), por
  isso `supabase start` levanta a API com os dois schemas.
- **Gerido**: é uma definição de projeto, não de ficheiro. No painel, *Settings →
  API → Exposed schemas* tem de listar `app` além de `public`; sem isso o
  PostgREST responde «Invalid schema» e `npm run seed` diz o mesmo. Não há
  migração que o faça por si.
- **`public`**: é a superfície de conveniência, a que documentação, exemplos e
  queries de exploração usam. A migração cria lá:

  - quatro vistas de leitura `security_invoker` (`profiles`, `servicos`,
    `pedidos`, `pedido_itens`), que a RLS de `app` filtra como filtraria as
    tabelas;
  - as RPCs `perfil_completar`, `perfil_atualizar`, `servico_criar`,
    `servico_atualizar`, `normalizar_telefone` e `conta_expurgada`, vistas finas
    sobre as de `app.*`, que continuam a ser as únicas com lógica e
    `security definer`.

Expor `app` não abre nada que a RLS não decida: as GRANTs a `anon` e
`authenticated` são as que a migração escreve, e as políticas filtram linha a
linha. O que expor `app` permite é a aplicação falar diretamente com as tabelas
(por exemplo `admin.schema("app").from("admins")`, em `scripts/seed-admin.mjs`).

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
tabelas novas (reinício do PostgREST) — `seed:check` diz «schema `app` não
responde» enquanto isso durar, e o mesmo acontece enquanto `app` não estiver em
*Settings → API → Exposed schemas*.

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
npm run verificar:migracao   # aplica a migração numa transação e desfaz
npm run test:sql             # migrações + suíte pgTAP, também em transação
```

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

Sem `SUPABASE_DB_URL`, ambos **falham** (código 2) em vez de passarem em
silêncio. A suíte precisa da extensão `pgtap` no projeto (o runner tenta
`create extension if not exists pgtap` e diz o que fazer se o projeto não a
permitir).

## Ordem e idempotência

- A migração é idempotente (`create or replace`, `if not exists`,
  `on conflict do nothing`): reaplicá-la não quebra nada nem duplica a semente.
- A semente do catálogo só corre num projeto sem catálogo: depois de o painel
  editar preços (AD-30), reaplicar a migração não reescreve nada.
- Migrações novas (E02 a E05) entram por cima, com o seu próprio timestamp.
