---
title: "E04 — Receber o livro — Epic Technical Design"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
category: delivery
status: final
created: "2026-12-20"
updated: "2026-12-20"
sources:
  - ../epic-e04-receber-o-livro.md
  - ../prd-epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro.md
  - ../ux-epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro.md
  - ../../../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
---

# E04 — Receber o livro — Epic Technical Design

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine)
- [Codebase grounding](#codebase-grounding)
- [Story seam contracts](#story-seam-contracts)
- [Data schema and migrations](#data-schema-and-migrations)
- [Component and state flows](#component-and-state-flows)
- [Invariants and decisions](#invariants-and-decisions)
- [Stack](#stack)
- [Spine impact and deferred](#spine-impact-and-deferred)
- [Open questions](#open-questions)

## Context and inherited spine

Este documento define o desenho técnico do épico **E04 — Receber o livro** ([epic-e04-receber-o-livro.md](../epic-e04-receber-o-livro.md)), a partir do [PRD de E04](../prd-epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro.md), do [UX de E04](../ux-epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro.md) e do [Architecture Spine](../../../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md).

- **Capacidades próprias:** Entrega do livro (`CAP-5`), Estado do pedido (`CAP-7`) e Interface trilíngue (`CAP-8`).
- **Requisitos condutores:** `E04-REQ-01` a `E04-REQ-16` (histórias `S1`, `S2`, `S3` do PRD de E04).
- **Alvos de OKR:**
  - `OKR-2` (Livro publicado nas 48h após aprovação): Passable `≥ 85%`, Good `≥ 95%`.
  - `OKR-3` (Pedidos com todos os prazos cumpridos no mês): Passable `≥ 80%`, Good `≥ 92%`.
- **Invariantes vinculativas herdadas:** Interface trilíngue (`INV-6`), Traduções revistas (`INV-7`), Publicação pelo upload (`INV-14`), Publicação sem marcação manual (`INV-15`), Upload limitado a 50 MB (`INV-16`) e Extensões declaradas (`INV-17`).
- **Decisões pai vinculativas (`arch-spine`):** Monolito modular (`AD-1`), Postgres dono do estado (`AD-2`), Prazos derivados (`AD-4`), RLS em três famílias (`AD-5`), Cliente escreve por RPC (`AD-6`), Bucket privado `entregas` (`AD-8`), Upload direto com URL assinada (`AD-9`), Link público opaco `/l/[token]` (`AD-10`), Avisos apenas no painel (`AD-12`), Catálogo trilíngue em código (`AD-13`), OKRs por datas (`AD-17`), Migrações como caminho único (`AD-18`) e Fecho de pedido (`AD-21`).

## Codebase grounding

- **Bucket `entregas`:** Já criado em [20261214000000_buckets.sql](../../../../../../supabase/migrations/20261214000000_buckets.sql) como privado (`public = false`), com `file_size_limit = 52428800` (50 MB) e `allowed_mime_types` para PDF, EPUB e DOCX.
- **Esquema e RLS base:** [20261215000000_fundacao.sql](../../../../../../supabase/migrations/20261215000000_fundacao.sql) define `app.pedidos`, `app.arquivos` (com `SELECT` para dono e admin) e `app.pedido_eventos`.
- **Enums e costuras de operação:** [20261222000000_operacao_estados.sql](../../../../../../supabase/migrations/20261222000000_operacao_estados.sql) já inclui `'livro'` em `app.tipo_arquivo`. [20261222000100_operacao.sql](../../../../../../supabase/migrations/20261222000100_operacao.sql) já adiciona `pedidos.livro_publicado_em` e implementa `app.arquivo_registar` (atualmente apenas para `p_tipo = 'blueprint'`) e `app.pedido_fechar`.
- **Dependências da aplicação:** [package.json](../../../../../../package.json) corre Next.js `16.5.1`, React `19.3.1`, TypeScript `7.0.2`, `@supabase/ssr` `0.12.7`, `@supabase/supabase-js` `2.120.0` e `zod` `4.6.7`. Não existe ainda biblioteca instalada para leitura de EPUB.

## Story seam contracts

### 1. Publicação do livro (`app.arquivo_registar` — `S1`)

A RPC `app.arquivo_registar(p_pedido_id, p_tipo, p_formato, p_caminho, p_nome_original, p_tamanho_bytes)` passa a tratar `p_tipo = 'livro'`:
- Exige `app.e_admin()` e pedido em `estado in ('aprovado', 'concluido')` (`INV-14`, `INV-15`).
- Valida `p_formato in ('pdf', 'epub', 'docx')` e `p_tamanho_bytes between 1 and 52428800` (`INV-16`, `INV-17`).
- Insere nova linha append-only em `app.arquivos` (`E04-REQ-10`).
- Atualiza `app.pedidos`:
  - `livro_publicado_em = coalesce(livro_publicado_em, now())` (preserva a data da primeira publicação para `OKR-2` e `OKR-3`).
  - `link_token = coalesce(link_token, encode(gen_random_bytes(32), 'hex'))` (`AD-10`, `E04-REQ-06`, `E04-REQ-10`).
- Regista `pedido.evento.livro_publicado` em `app.pedido_eventos`.
- Devolve `{ ok: true, arquivo_id, publicado: true, link_token, estado_pedido }`.

### 2. Primeira abertura e fecho (`public.livro_marcar_aberto` — `S2`)

- `public.livro_marcar_aberto(p_pedido_id uuid)` (`SECURITY DEFINER`) valida `cliente_id = auth.uid()` e `livro_publicado_em is not null`.
- Grava `livro_aberto_em = coalesce(livro_aberto_em, now())` em `app.pedidos`.
- Na primeira abertura, regista `pedido.evento.livro_aberto` em `app.pedido_eventos` e invoca a lógica interna de fecho (`app.pedido_fechar_interno`), passando `estado` a `concluido` quando não restam itens `a_entregar` em `app.pedido_itens` (`E04-REQ-04`, `AD-21`).

### 3. Leitura e download do autor (`GET /api/pedidos/[id]/livro/[formato]` — `S2`)

- Query parameter `modo=ler|download` (padrão `ler`).
- Valida sessão do utilizador e propriedade do pedido via RLS (`AD-5`, `AD-6`).
- Seleciona o registo mais recente em `app.arquivos` para `(pedido_id, 'livro', formato)`.
- Se o formato não existir, responde `404` com `{ ok: false, codigo: 'formato_ausente' }` (`E04-REQ-12`).
- Emite URL assinada de curta duração (`300` segundos) no bucket `entregas` (com `download` filename quando `modo=download`).
- Se o Storage falhar, responde `503` com `{ ok: false, codigo: 'storage_indisponivel', chave_i18n: 'erros.storage_indisponivel' }` (`E04-REQ-13`).

### 4. Página pública permanente (`/l/[token]` e `/l/[token]/arquivo/[formato]` — `S3`)

- Usa exclusivamente `lib/supabase/admin.ts` (`service_role`, `AD-10`).
- Pesquisa `app.pedidos` por `link_token = token` com `livro_publicado_em is not null`.
- Se não existir ou não estiver publicado, responde `404` neutro sem expor dados do pedido ou do autor (`E04-REQ-11`).
- `/l/[token]` expõe apenas o título/contexto editorial e os formatos `pdf` e `epub` disponíveis (nunca `docx` nem dados privados do cliente).
- `/l/[token]/arquivo/[formato]?modo=ler|download` aceita apenas `formato in ('pdf', 'epub')` e emite URL assinada de `300` segundos para a versão mais recente.

## Data schema and migrations

A entrega de E04 adiciona uma migração idempotente `supabase/migrations/20261223000000_entrega_livro.sql` (`AD-18`):

- `alter table app.pedidos add column if not exists livro_aberto_em timestamptz;`
- `create unique index if not exists idx_pedidos_link_token_unique on app.pedidos (link_token) where link_token is not null;`
- `create index if not exists idx_arquivos_pedido_tipo_formato_criado on app.arquivos (pedido_id, tipo, formato, criado_em desc);`
- Atualização de `app.arquivo_registar` para suportar `p_tipo = 'livro'`.
- Atualização de `app.pedido_fechar` para exigir `v_pedido.livro_aberto_em is not null` quando `v_pedido.inclui_criacao` é verdadeiro.
- Criação de `app.livro_marcar_aberto(p_pedido_id uuid)` e do wrapper `public.livro_marcar_aberto(p_pedido_id uuid)` com `grant execute` para `authenticated`.

```mermaid
erDiagram
  PEDIDOS ||--o{ ARQUIVOS : "publica (livro)"
  PEDIDOS ||--o{ PEDIDO_ITENS : "fecha com"
  PEDIDOS ||--o{ PEDIDO_EVENTOS : "regista"
  PEDIDOS {
    uuid id PK
    text estado
    boolean inclui_criacao
    timestamptz livro_publicado_em
    timestamptz livro_aberto_em
    text link_token UK
  }
  ARQUIVOS {
    uuid id PK
    uuid pedido_id FK
    tipo_arquivo tipo
    formato_arquivo formato
    text caminho_storage
    bigint tamanho_bytes
    timestamptz criado_em
  }
```

## Component and state flows

```mermaid
sequenceDiagram
  actor Admin
  actor Autor
  actor Visitante
  participant App as Next.js (App/API)
  participant DB as Postgres (RPC/RLS)
  participant Store as Storage (entregas)

  Admin->>App: Upload PDF/EPUB/DOCX (<= 50 MB)
  App->>Store: PUT via URL assinada
  App->>DB: app.arquivo_registar(..., 'livro', ...)
  DB-->>App: livro_publicado_em + link_token

  Autor->>App: Abre /pedido/[id] (livro_aberto_em = null)
  Autor->>App: Clica "Ler livro" (PDF ou EPUB)
  App->>DB: public.livro_marcar_aberto(pedido_id)
  DB-->>App: livro_aberto_em + estado=concluido (se sem itens pendentes)
  App->>Store: createSignedUrl (300s)
  Store-->>App: URL assinada -> leitor embutido

  Visitante->>App: GET /l/[token]
  App->>DB: lookup por link_token (service_role)
  alt Não encontrado ou não publicado
    DB-->>App: null
    App-->>Visitante: 404 neutro
  else Publicado
    DB-->>App: formatos pdf/epub disponíveis
    App-->>Visitante: Página pública + leitor/download
  end
```

- **Leitor embutido e tela cheia:**
  - **PDF:** `<iframe>` nativo apontado para a URL assinada, com botão explícito de download como fallback em navegadores móveis.
  - **EPUB:** componente client-only (`dynamic(..., { ssr: false })`) com `epubjs`, renderizado tanto no painel embutido quanto no `<dialog>` nativo em tela cheia.

## Invariants and decisions

### AD-49 — Publicação do livro no primeiro formato válido
- **Binds:** E04, E05
- **Prevents:** bloqueio da entrega quando o LUSNE envia PDF antes de EPUB/DOCX; divergência entre formatos disponíveis e UI.
- **Rule:** `app.arquivo_registar` publica o livro assim que o primeiro ficheiro válido (`pdf`, `epub` ou `docx`, `<= 50 MB`) é registado, gravando `livro_publicado_em` apenas na primeira publicação e ocultando na UI os formatos ainda ausentes (`E04-REQ-01`, `E04-REQ-12`).
- **Why:** afrouxa a nota do `arch-spine` conforme previsto pelo próprio spine e preserva a medição exata de `OKR-2` e `OKR-3`.

### AD-50 — Conclusão pela primeira abertura do livro via `livro_aberto_em`
- **Binds:** E04, E05
- **Prevents:** adicionar um décimo estado ao enum `estado_pedido`; marcar o pedido como `concluido` antes de o autor abrir o livro (`E04-REQ-04`, `E04-REQ-16`).
- **Rule:** `app.pedidos` mantém os 9 estados do spine e ganha `livro_aberto_em`; `public.livro_marcar_aberto` regista a primeira abertura pelo autor e fecha o pedido para `concluido` quando não restam itens `a_entregar` (`AD-21`).
- **Why:** preserva a máquina de estados do spine e distingue "entregue, não aberto" de "concluído" sem estado extra.

### AD-51 — Histórico append-only de arquivos e leitura da versão mais recente
- **Binds:** E04, E05
- **Prevents:** perda de rasto em re-upload de correção; alteração do link público permanente (`E04-REQ-10`).
- **Rule:** Cada novo upload de livro insere uma nova linha em `app.arquivos` sem apagar as anteriores, mantendo `livro_publicado_em` e `link_token` inalterados; todas as leituras e downloads resolvem o registo mais recente por `(pedido_id, 'livro', formato)`.

### AD-52 — Leitor embutido: `iframe` nativo para PDF e `epubjs` para EPUB
- **Binds:** E04
- **Prevents:** bundle pesado de `pdfjs-dist` no cliente; bloqueio de leitura quando um dispositivo não abre EPUB inline.
- **Rule:** O leitor embutido e em tela cheia usa `<iframe>` nativo para PDF (com fallback de download) e `epubjs` (`0.3.93`) carregado apenas no cliente para EPUB.

### AD-53 — Página pública `/l/[token]` com URL assinada de 300s e escopo PDF/EPUB
- **Binds:** E04
- **Prevents:** exposição de dados privados do pedido/autor; exposição de `docx` no link público; bucket `entregas` público (`AD-10`).
- **Rule:** `/l/[token]` usa `lib/supabase/admin.ts` apenas para validar `link_token`, devolve `404` neutro quando ausente ou não publicado (`E04-REQ-11`), e serve apenas `pdf` e `epub` via URL assinada de `300` segundos.

## Stack

| Nome | Versão | Papel |
| --- | --- | --- |
| `epubjs` | `0.3.93` | Leitor client-side de EPUB embutido e em tela cheia (verificado no npm em 2026-12-20) |

## Spine impact and deferred

- **Impacto em `AD-21` (`arch-spine`):** `app.pedido_fechar` passa a exigir `livro_aberto_em is not null` (além de `livro_publicado_em is not null`) quando `inclui_criacao = true`.
- **Impacto na nota de upload do `arch-spine`:** E04 adota publicação no primeiro formato válido (`AD-49`), conforme flexibilidade prevista no spine.
- **Diferido para `bmad-build`:** implementação das rotas `/pedido/[id]`, `/api/pedidos/[id]/livro/[formato]`, `/l/[token]`, componentes de celebração MESA, chaves `lib/i18n/{pt,en,es}.ts` e testes unitários/E2E de `S1`, `S2` e `S3`.

## Open questions

- **E04-OQ-2 — Compatibilidade de EPUB em leitores Android:** verificar com um ficheiro real do LUSNE no primeiro pedido se o EPUB abre corretamente em leitores Android. **Dono:** Operação / E04. **Bloqueia:** validação em campo de `E04-REQ-03` e `E04-REQ-05`.
