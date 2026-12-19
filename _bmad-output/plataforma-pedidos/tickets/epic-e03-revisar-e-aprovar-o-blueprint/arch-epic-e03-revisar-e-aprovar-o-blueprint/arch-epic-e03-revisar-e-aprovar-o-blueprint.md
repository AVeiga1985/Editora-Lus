---
title: "E03 — Revisar e aprovar o blueprint — Epic Technical Design"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
category: delivery
status: final
created: "2026-12-19"
updated: "2026-12-19"
sources:
  - _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/epic-e03-revisar-e-aprovar-o-blueprint.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - supabase/migrations/20261215000000_fundacao.sql
  - lib/dominio/pedido.ts
  - package.json
---

# E03 — Revisar e aprovar o blueprint — Epic Technical Design

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine)
- [Codebase grounding](#codebase-grounding)
- [Story seam contracts](#story-seam-contracts)
- [Data schema and migrations](#data-schema-and-migrations)
- [Component and state flows](#component-and-state-flows)
- [AI and probabilistic boundaries](#ai-and-probabilistic-boundaries)
- [Invariants and decisions](#invariants-and-decisions)
- [Stack](#stack)
- [Spine impact and deferred](#spine-impact-and-deferred)
- [Open questions](#open-questions)

## Context and inherited spine

- **Ticket do épico:** [E03 — Revisar e aprovar o blueprint](../epic-e03-revisar-e-aprovar-o-blueprint.md)
- **PRD do épico:** [PRD do épico E03](../prd-epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint.md)
- **Spine técnica:** [Plataforma de Pedidos de Blueprint — Architecture Spine](../../../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md)

**Capacidades e requisitos:** `CAP-4` (ciclo do blueprint: publicação, revisão e aprovação), `CAP-7` (painel do cliente) e `CAP-8` (interface trilíngue), cobrindo `E03-REQ-01` a `E03-REQ-23` em duas histórias (`3.1 Publicar e ler o blueprint`, `3.2 Revisar no documento e aprovar o blueprint`).

**OKRs alvo (v1, banda `Passable` no primeiro mês):**
- `OKR-1`: blueprint publicado em ≤ 24h após `respostas_enviadas_em` (`Passable` ≥ 85%, `Good` ≥ 95%).
- `OKR-2`: livro publicado em ≤ 48h após `aprovado_em` (`Passable` ≥ 85%, `Good` ≥ 95%).
- `OKR-3`: cumprimento mensal de todos os prazos (`Passable` ≥ 80%, `Good` ≥ 92%).

**Invariantes vinculantes:** `INV-6` (interface trilíngue), `INV-7` (traduções revistas no código), `INV-10` (teto de duas revisões), `INV-14` (publicação só por upload do admin), `INV-15` (sem marcação manual de "publicado"), `INV-16` (limite de 50 MB) e `INV-17` (apenas extensão `.pdf` para blueprint).

**Decisões herdadas do `arch-spine` (somente leitura):** `AD-1` (monolito modular), `AD-2` (Postgres dono do estado via RPC `SECURITY DEFINER`), `AD-3` (`situacao` derivada em vista), `AD-4` (prazos derivados de datas), `AD-5` (RLS em todas as tabelas), `AD-6` (cliente escreve por RPC e lê por política), `AD-7` (papel de admin na tabela `admins`), `AD-8` (bucket privado `entregas`), `AD-9` (upload direto ao Storage por URL assinada), `AD-12` (avisos de publicação só no painel, sem WhatsApp/n8n), `AD-13` (catálogo de textos em `lib/i18n/{pt,en,es}.ts`), `AD-15` (teto de duas revisões imposto no banco), `AD-17` (OKRs derivados de datas e eventos) e `AD-18` (migrações como único caminho do esquema).

## Codebase grounding

Inspeção direta do código vivo em `supabase/migrations/` e `lib/dominio/`:
- `supabase/migrations/20261214000000_buckets.sql` cria o bucket privado `entregas` (50 MB, MIME para PDF/EPUB/DOCX).
- `supabase/migrations/20261215000000_fundacao.sql`:
  - `app.estado_pedido` atualmente possui 5 valores (`pendente`, `em_analise`, `em_producao`, `concluido`, `cancelado`) — faltam `aguardando_blueprint`, `em_revisao` e `aprovado`.
  - `app.tipo_arquivo` atualmente possui 4 valores (`original`, `print`, `extra`, `comprovante`) — falta `blueprint` (e `livro`).
  - `app.pedidos` atualmente possui `criado_em`, `atualizado_em`, `pagamento_solicitado_em`, `pagamento_confirmado_em`, `cancelado_em` — faltam `respostas_enviadas_em`, `blueprint_publicado_em` e `aprovado_em`.
  - `app.revisoes` já existe como tabela de avaliação pós-pedido (`nota 1..5`, `unique(pedido_id)`), não como rodadas de revisão do blueprint.
- `lib/dominio/pedido.ts` define `EstadoPedido`, `FichaDoPedido`, o contrato de erro `Recusa` (`{ ok: false, codigo, chave_i18n }`) e o padrão de validação de ficheiros no cliente antes de pedir URL assinada.
- `package.json` usa Next.js `16.5.1`, React `19.3.1`, TypeScript `7.0.2`, Zod `4.6.7`, `@supabase/supabase-js` `2.120.0`, `@supabase/ssr` `0.12.7`. Não há dependência de visualizador PDF instalada.

## Story seam contracts

Todas as escritas seguem `AD-2` e `AD-6`: funções `public.*` expostas ao cliente/admin delegam a `app.*` `SECURITY DEFINER`, devolvendo `{ ok: true, codigo, chave_i18n, ... }` ou `{ ok: false, codigo, chave_i18n }`.

### 1. `public.blueprint_publicar` (Story 3.1 / 3.2 — Admin)
- **Assinatura:** `public.blueprint_publicar(p_pedido_id uuid, p_caminho_storage text, p_nome_storage text, p_nome_original text, p_tamanho_bytes bigint)`
- **Regras (`E03-REQ-15..18`, `E03-REQ-20`, `E03-REQ-07`):**
  1. Exige `app.e_admin()`.
  2. Bloqueia se `pedidos.aprovado_em is not null` ou `pedidos.estado = 'aprovado'` (`codigo: 'blueprint_ja_aprovado'`).
  3. Valida extensão `.pdf` e `p_tamanho_bytes between 1 and 50000000` (`INV-16`, `INV-17`), confirmando existência do objeto em `storage.objects` no bucket `entregas` sob `{pedido_id}/blueprint/`.
  4. Insere metadados em `app.arquivos` (`tipo = 'blueprint'`, `formato = 'pdf'`).
  5. Grava `pedidos.blueprint_publicado_em = coalesce(pedidos.blueprint_publicado_em, now())` (`OKR-1`), atualiza `pedidos.estado = 'aguardando_blueprint'`, e fecha qualquer linha aberta em `app.blueprint_revisoes` (`atendida_em = now()`, `arquivo_resolucao_id = new_arquivo_id`).
  6. Regista evento em `app.pedido_eventos`. Sem chamada n8n (`AD-12`).

### 2. `public.blueprint_revisao_enviar` (Story 3.2 — Cliente dono)
- **Assinatura:** `public.blueprint_revisao_enviar(p_pedido_id uuid, p_anotacoes jsonb, p_comentario_geral text default null)`
- **DTO de cada item em `p_anotacoes`:** `{ pagina: number, rects: Array<{ x: number, y: number, w: number, h: number }>, trecho_citado: string | null, comentario: string }`, onde `x, y, w, h` são coordenadas normalizadas `0..1` relativas às dimensões da página.
- **Regras (`E03-REQ-03`, `05`, `08`, `09`, `10`, `23`):**
  1. Exige `pedidos.cliente_id = auth.uid()`.
  2. Recusa se `blueprint_publicado_em is null` ou `aprovado_em is not null`.
  3. Recusa se existir revisão aberta (`atendida_em is null`) (`codigo: 'revisao_ja_aberta'`).
  4. Recusa se `count(*) >= 2` em `app.blueprint_revisoes` para o pedido (`INV-10`, `codigo: 'revisoes_esgotadas'`).
  5. Exige pelo menos 1 anotação válida ou `p_comentario_geral` não vazio; cada comentário aparado (`btrim`) deve ter `1..2000` caracteres (`E03-REQ-09`, `E03-REQ-23`).
  6. Insere `app.blueprint_revisoes` (`rodada = count + 1`, `arquivo_id = último blueprint`) e as linhas em `app.blueprint_anotacoes`, muda `pedidos.estado = 'em_revisao'`, e regista `pedido_eventos`.

### 3. `public.blueprint_aprovar` (Story 3.2 — Cliente dono)
- **Assinatura:** `public.blueprint_aprovar(p_pedido_id uuid)`
- **Regras (`E03-REQ-12..14`, `18`, `21`):**
  1. Exige `pedidos.cliente_id = auth.uid()`.
  2. Exige `blueprint_publicado_em is not null` e `aprovado_em is null`.
  3. Grava `pedidos.aprovado_em = now()` (`OKR-2`), muda `pedidos.estado = 'aprovado'`, fecha eventual revisão aberta e regista `pedido_eventos`.

### 4. Server Action `gerarUrlBlueprintAssinada(pedidoId)` (Story 3.1 / 3.2)
- Verifica sessão (dono do pedido ou admin), lê o `app.arquivos` mais recente (`tipo = 'blueprint'`, `order by criado_em desc limit 1`) e devolve URL assinada de curta duração (15 min) no bucket `entregas` (`E03-REQ-02`, `E03-REQ-11`).

## Data schema and migrations

Uma migração idempotente `supabase/migrations/NNNN_e03_blueprint.sql` adiciona os enums, colunas de marco e tabelas dedicadas:

- **Enums:**
  - `ALTER TYPE app.estado_pedido ADD VALUE IF NOT EXISTS 'aguardando_blueprint'`, `'em_revisao'`, `'aprovado'`.
  - `ALTER TYPE app.tipo_arquivo ADD VALUE IF NOT EXISTS 'blueprint'`, `'livro'`.
- **Colunas em `app.pedidos`:**
  - `respostas_enviadas_em timestamptz`
  - `blueprint_publicado_em timestamptz`
  - `aprovado_em timestamptz`
- **Tabela `app.blueprint_revisoes`:**
  - `id uuid primary key default gen_random_uuid()`
  - `pedido_id uuid not null references app.pedidos (id) on delete cascade`
  - `arquivo_id uuid not null references app.arquivos (id)`
  - `rodada smallint not null check (rodada in (1, 2))`
  - `comentario_geral text check (comentario_geral is null or char_length(btrim(comentario_geral)) between 1 and 2000)`
  - `criado_em timestamptz not null default now()`
  - `atendida_em timestamptz`
  - `arquivo_resolucao_id uuid references app.arquivos (id)`
  - `unique (pedido_id, rodada)` e índice parcial único `blueprint_revisoes_uma_aberta_idx on app.blueprint_revisoes (pedido_id) where atendida_em is null`.
- **Tabela `app.blueprint_anotacoes`:**
  - `id uuid primary key default gen_random_uuid()`
  - `revisao_id uuid not null references app.blueprint_revisoes (id) on delete cascade`
  - `pagina integer not null check (pagina >= 1)`
  - `rects jsonb not null`
  - `trecho_citado text`
  - `comentario text not null check (char_length(btrim(comentario)) between 1 and 2000)`
  - `criado_em timestamptz not null default now()`
- **RLS:** habilitada em `app.blueprint_revisoes` e `app.blueprint_anotacoes` com `SELECT` para dono (`pedidos.cliente_id = auth.uid()`) e admin (`app.e_admin()`); escritas apenas via RPC `SECURITY DEFINER`.

```mermaid
erDiagram
  PEDIDOS ||--o{ ARQUIVOS : publica
  PEDIDOS ||--o{ BLUEPRINT_REVISOES : recebe
  ARQUIVOS ||--o{ BLUEPRINT_REVISOES : versiona
  BLUEPRINT_REVISOES ||--o{ BLUEPRINT_ANOTACOES : agrupa
```

## Component and state flows

```mermaid
stateDiagram-v2
  [*] --> aguardando_blueprint: 22 respostas enviadas
  aguardando_blueprint --> blueprint_publicado: Admin publica PDF (blueprint_publicar)
  blueprint_publicado --> em_revisao: Cliente envia 1a ou 2a revisao
  em_revisao --> blueprint_publicado: Admin publica novo PDF (fecha revisao)
  blueprint_publicado --> aprovado: Cliente confirma aprovacao (blueprint_aprovar)
  em_revisao --> aprovado: Cliente confirma aprovacao (fecha revisao aberta)
  aprovado --> [*]: Bloqueia novos uploads e comentarios
```

- **Visualizador `PdfBlueprintViewer` (Client Component):** usa `pdfjs-dist` diretamente (canvas + camada de texto nativa) com overlay de destaques usando coordenadas normalizadas `(pagina, rects[])`.
- **Fallback sem seleção (`E03-REQ-23`):** se o PDF não tiver camada de texto ou o dispositivo impedir seleção, exibe o campo de comentário geral da rodada.
- **Renovação de URL (`E03-REQ-11`):** ao falhar carregamento por expiração da URL assinada, o componente chama `gerarUrlBlueprintAssinada(pedidoId)` e recarrega sem perder a página atual.

## AI and probabilistic boundaries

Não aplicável. E03 não introduz LLM, RAG ou modelos probabilísticos; o blueprint é produzido externamente no LUSNE e todas as regras de estado, revisão e upload são determinísticas.

## Invariants and decisions

### AD-44 — Visualizador de blueprint em pdfjs-dist com âncoras normalizadas
- **Binds:** E03
- **Prevents:** dependência de wrapper React acoplado; desalinhamento de marcações entre resoluções de ecrã; bloqueio em PDFs sem camada de texto.
- **Rule:** O visualizador do blueprint usa `pdfjs-dist` diretamente com coordenadas normalizadas `0..1` por página (`pagina`, `rects[]`, `trecho_citado`), e ativa comentário geral quando a camada de texto está ausente.
- **Why:** Garante precisão visual em qualquer viewport e cumpre `E03-REQ-02`, `E03-REQ-03`, `E03-REQ-06` e `E03-REQ-23`.

### AD-45 — Rodadas e anotações de blueprint em tabelas dedicadas
- **Binds:** E03, E05
- **Prevents:** colisão com `app.revisoes` (avaliação `1..5` de `20261215000000_fundacao.sql`); perda do histórico de marcações por rodada.
- **Rule:** As rodadas de revisão do blueprint vivem em `app.blueprint_revisoes` e as marcações ancoradas em `app.blueprint_anotacoes`, mantendo `app.revisoes` intacta.
- **Why:** Separação limpa sem migração destrutiva sobre a fundação já aplicada.

### AD-46 — Extensão idempotente dos enums estado_pedido e tipo_arquivo
- **Binds:** E03, E04, E05
- **Prevents:** divergência entre `app.estado_pedido` vivo e a máquina de estados do `arch-spine`.
- **Rule:** A migração de E03 estende `app.estado_pedido` (`aguardando_blueprint`, `em_revisao`, `aprovado`) e `app.tipo_arquivo` (`blueprint`, `livro`) via `ALTER TYPE ... ADD VALUE IF NOT EXISTS`.
- **Why:** Alinha o banco vivo ao `arch-spine` e prepara E04/E05 sem recriar tipos.

### AD-47 — Teto de duas revisões e exclusividade de rodada aberta por restrição e RPC
- **Binds:** E03
- **Prevents:** 3ª revisão (`INV-10`); duas rodadas abertas simultâneas; comentários vazios ou acima de 2000 caracteres.
- **Rule:** `app.blueprint_revisoes` impõe `rodada in (1, 2)`, `unique (pedido_id, rodada)` e índice parcial único para `atendida_em is null`; `blueprint_revisao_enviar` valida todas as regras antes de inserir.
- **Why:** Garante `INV-10`, `E03-REQ-08`, `E03-REQ-09` e `E03-REQ-10` na base de dados.

### AD-48 — Precedência da aprovação sobre upload concorrente de blueprint
- **Binds:** E03, E05
- **Prevents:** upload tardio do admin sobrescrever um blueprint já aprovado pelo cliente.
- **Rule:** `blueprint_aprovar` grava `aprovado_em` e fecha eventual revisão aberta; `blueprint_publicar` recusa qualquer upload quando `aprovado_em is not null` ou `estado = 'aprovado'`.
- **Why:** Protege `OKR-2` e `E03-REQ-18` contra condições de corrida.

## Stack

| Name | Version | Role |
| --- | --- | --- |
| `pdfjs-dist` | pinned on install (`npm install --legacy-peer-deps`) | Renderização de PDF e camada de texto no cliente |

## Spine impact and deferred

- **Impacto no `arch-spine`:** A secção de dados do `arch-spine` cita `revisoes` para E03; com `AD-45`, o contrato real passa a ser `app.blueprint_revisoes` e `app.blueprint_anotacoes` (a vista `pedidos_operacao` de E05 deve ler `app.blueprint_revisoes` com `atendida_em is null` para o filtro `revisao`).
- **Diferido para `bmad-build`:** divisão exata de ficheiros em `app/(cliente)/` e `app/(admin)/`, classes Tailwind do visualizador, chaves `lib/i18n/{pt,en,es}.ts` e suítes de teste unitário/E2E.

## Open questions

- **E03-OQ-1 — Alinhamento do Flow 3 em `EXPERIENCE.md`:** Atualizar `EXPERIENCE.md` para remover a menção de WhatsApp na publicação do blueprint (alinhando com `AD-12` e decisão de 2026-12-09). *Dono:* UX / Produto · *Bloqueia:* nenhum REQ de E03.
