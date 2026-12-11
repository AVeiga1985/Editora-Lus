# Editora LUS — Plataforma de Pedidos de Blueprint

O cliente vai da landing até ao livro publicado: escolhe os serviços complementares, paga por Pix, responde ao
briefing de 22 perguntas, revê e aprova o blueprint e recebe o livro em PDF, EPUB ou DOCX. O administrador opera o
pedido a partir do painel e o prazo de 24h e 48h é derivado das datas registadas, não de marcação manual.

O planeamento vive em [`_bmad-output/`](_bmad-output/plataforma-pedidos/plataforma-pedidos.md): PRD, arquitetura
([`arch-spine`](_bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md)) e
UX (DESIGN.md e EXPERIENCE.md). O estado do trabalho é o `_bmad-output/plataforma-pedidos/.memlog.md`.

## Stack

| Peça | Versão | Papel |
| --- | --- | --- |
| Next.js | 16.5.1 | App Router, RSC, Server Actions, `proxy.ts` |
| React | 19.3.1 | interface |
| TypeScript | 7.0.2 | `tsc` nativo (o lint corre lado a lado com `@typescript/typescript6`) |
| Tailwind CSS | 4.3.5 | tokens do design system em `app/globals.css` |
| @supabase/supabase-js | 2.120.0 | dados, auth e storage |
| @supabase/ssr | 0.12.7 | sessão por cookie |
| zod | 4.6.7 | validação de entrada |
| Vitest | 5.1.2 | testes de unidade, ao lado do módulo (`*.test.ts`) |
| Playwright | 1.66.0 | E2E em `e2e/`, três viewports: 1440, 1180 e 390 |

## Arranque local

```powershell
Get-Content .env.example   # nomes das variáveis; copiar para .env.local e preencher
npm install
npm run dev                # http://localhost:3000
```

O Supabase local exige o [Supabase CLI](https://supabase.com/docs/guides/cli) e Docker:

```powershell
supabase start    # sobe Postgres, Auth e Storage com supabase/config.toml
supabase db reset # aplica as migrações de supabase/migrations/
```

A base gerida é o projeto "Editora Lus" (`cpofgqmkibkhulfmjrlm`, `sa-east-1`): as tabelas, políticas, vistas, cron
e buckets nascem só de migrações, nunca do dashboard.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run check` | lint + typecheck + testes de unidade |
| `npm run lint` | ESLint (via `scripts/lint.mjs`, com o side-by-side TS 6) |
| `npm run typecheck` | `tsc --noEmit` (TypeScript 7) |
| `npm run test` | Vitest |
| `npm run e2e` | Playwright (levanta `next dev` na porta 3100) |
| `npm run build` | build de produção |

## Estrutura

```
app/            rotas (App Router); globals.css guarda os tokens do design system
lib/env.ts      leitura única e validada das variáveis de ambiente
lib/supabase/   clientes Supabase (client.ts agora; server.ts e admin.ts com E01)
lib/i18n/       as três línguas (pt, en, es) e o catálogo de textos em código
proxy.ts        guarda de rotas (convenção proxy do Next.js 16)
supabase/       config.toml e migrações
e2e/            testes de fluxo
```
