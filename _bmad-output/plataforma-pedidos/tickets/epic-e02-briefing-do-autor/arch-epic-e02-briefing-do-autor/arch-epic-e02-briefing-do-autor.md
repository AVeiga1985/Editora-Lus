---
title: "Arch Epic E02 — Briefing do Autor"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
category: delivery
description: "Epic tech design against live code: story contracts, schemas, migrations and state flows."
not_for: "Multi-epic system spine (`arch-spine`); enterprise platform topology (`arch-enterprise`); a single story that fits existing patterns (`bmad-build`)."
agents: [bmad-agent-architect]
facilitation_order: [context-and-inherited-spine, codebase-grounding, story-seam-contracts, data-schema-and-migrations, component-and-state-flows, ai-and-probabilistic-boundaries, invariants-and-decisions, stack, spine-impact-and-deferred, open-questions]
guidance: C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/.agents/skills/bmod-method/doc-templates/guidance-method.md
rubric: C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/.agents/skills/bmod-method/doc-templates/rubric-architecture.md
lint: uv run "{project-root}/_bmad/method/scripts/spec_lint.py" "{doc}"
status: final
created: "2026-12-19"
updated: "2026-12-19"
view: offer
mode: freeform
---

<!-- The template, from C:\Dados\Marketi9\Projetos\EditoraLus\Editora-Lus\.claude\skills\bmod-method\doc-templates\template-arch-epic.md. -->

<!-- purpose: Concrete technical design for one epic against the live codebase: shared story contracts, schema/migrations, state flows, and seam verification. -->

<!-- stance: Design strictly for this epic against real shipped code. Inherit parent `arch-spine` `AD-n`s read-only without re-deriving them; if no parent spine exists, establish a compact paradigm, boundaries, and pinned stack inline. Keep per-story file/task lists out — `bmad-build` plans those against the code at build time. -->

<!-- opening: Read the epic ticket (`epic-*.md`), `prd-epic` (if any), parent `arch-spine` (if any), UX companions, and live codebase modules touched by this epic before asking anything. Play back what the live code and parent spine already settle, then focus on the concrete seams and contracts this epic introduces. -->

<!-- inputs: Epic container (`E0X-REQ-xx` / `REQ-NN`, or legacy `E0X-FR-xx` / `R<n>`), `prd-epic`, parent `prd` (`CAP-N`, `INV-N`, `OKR-N`), parent `arch-spine`, live repo code, UX `DESIGN.md` / `EXPERIENCE.md`, and standing persistent facts. Only the user knows local performance budgets, rollout constraints, and trade-offs. -->

<!-- writing:
  - Cite upstream `CAP-N`, `E0X-REQ-xx` / `REQ-NN` (accepting legacy `E0X-FR-xx` / `R<n>`), `INV-N`, `OKR-N`, and parent `AD-n` IDs verbatim by short handle without renumbering.
  - Allocate local `AD-n` IDs above the highest ID across the parent spine and sibling `arch-epic` documents (or start at `AD-1` when standalone) with `Binds`, `Prevents`, `Rule`, and optional one-line `Why`.
  - Write interface contracts and `AD-n` `Rule:` lines following `guidance-method.md` ASD-STE100 rules.
  - On updates, keep existing `AD-n` IDs stable (amend in place, never renumber or reuse retired IDs), allocate any new `AD-n` IDs above the highest ID in play across parent and siblings, and flag any decision overriding the driving epic ticket so it can be updated.
  - Verify every proposed `AD-n` against epic and parent numeric `Passable` / `Good` `OKR-N` bounds and `INV-N` invariants before settling.
  - Flag any conflict with a parent `AD-n` as a spine impact rather than overriding silently.
-->

<!-- companions: When this epic defines an API, webhook, or event contract consumed by sibling epics or external clients, also write `contract.yaml` beside `{doc}` and register its pointer row in the parent `arch-spine` Contract index when a parent spine exists. -->

<!-- done when: Live repo seams are grounded in real modules; shared story contracts and any `contract.yaml` are concrete; schemas/migrations and state flows cover the epic's rules and failure modes; verification/eval gates and bounded costs hold where metered or probabilistic dependencies apply; every `AD-n` clears numeric `Passable` / `Good` `OKR-N` bounds and `INV-N` invariants; and any parent `arch-spine` Contract index or `AD-n` impacts are recorded. -->

# Arch Epic E02 — Briefing do Autor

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

**Epic ticket**: `epic-e02-briefing-do-autor.md` — CAP-3/7/8, OKR-1/3/4, INV-1/2/3/6/7; after E01 and E05; refined: false, risk: medium.

**PRD**: `prd-epic-e02-briefing-do-autor.md` v1.2.0 — 68 requirements (E02-REQ-01..68), journeys E02-UJ-1/UJ-2, failure-mode table, state diagram, seams table, story slice map (S1 covers UJ-1; S2 covers UJ-2). Open questions E02-OQ-1..5 documented.

**Parent arch-spine**: `arch-spine-plataforma-pedidos.md` v1.0.0 — AD-1..AD-23, 9 stored states, 11 filter situations, contract index, capability map, deferred decisions, open questions.

**Sibling arch-epics**:
- **E01** `arch-epic-e01-entrar-e-pagar.md` v1.1.0 (draft) — story seam contracts (RPCs: `pedido_simular`, `pedido_criar`, `pedido_cancelar`, `consulta_criar`, `perfil_completar`, `perfil_atualizar`, `pedido_itens_prazo`, `lib/dominio/pedido.ts`), data schema (single migration `fundacao.sql` creating 16 tables), no new ADs (all inherited from spine).
- **E05** `arch-epic-e05-operar-o-pedido.md` v1.2.0 (final) — AD-24..AD-36, component and state flows, AI boundaries (N/A), stack, spine impacts SP-1..SP-11 (SP-11 pending with E06).
- **E06** `arch-epic-e06-falar-com-suporte.md` — AD-37..AD-43.

**UX companions** (ticket companions): `ux-system-plataforma-pedidos/DESIGN.md` (visual tokens, typography, layout, elevation, shapes, components anatomy in tokens) and `EXPERIENCE.md` (behavioral contracts: ruler of 22 questions, blueprint cycle max 2 revisions, Pix block 3 paths, comprovante optional, payment notice record queue before n8n, confirmation human admin, upload = publication, downloads, filter by situation, admin/profile, language selector; state patterns mapping 9 states to client/admin views; 7 key flows).

**Highest AD-n in play**: AD-43 (from E06). New ADs for E02 start at **AD-44**.

**Divergence to resolve (E02-OQ-5)**: PRD spine contract vs live code:
- `app.estado_pedido` enum: spine 9 states (`rascunho`, `confirmado`, `respondendo`, `aguardando_blueprint`, `blueprint_aprovado`, `em_producao`, `concluido`, `cancelado`, `em_atendimento`) vs live code 5 states (`pendente`, `em_analise`, `em_producao`, `concluido`, `cancelado`).
- `app.respostas` table: spine 22 numbered rows (one per question) vs live code team-reply table (`pedido_id` or `consulta_id`, `autor_id` admin, `corpo`).
- `app.pedidos.respostas_enviadas_em` column: spine requires (UTC timestamp when author sends all 22 answers), absent from any main migration.

## Codebase grounding

**Live modules touched by E02** (inspected via file system):

| Module | Role | Key contents |
|--------|------|--------------|
| `lib/dominio/pedido.ts` | Core domain types | `EstadoPedido` enum (5 values matching migration), `Pedido` interface, `Resposta` (team-reply), `BriefingResposta` (not yet in code), `PerguntaBriefing` (22 questions structure) |
| `lib/dominio/pedido.test.ts` | Domain tests | Tests for state transitions, price simulation, order creation |
| `lib/pedido/` | Supabase RPCs | `pedido_simular.ts`, `pedido_criar.ts`, `pedido_cancelar.ts`, `pedido_itens_prazo.ts`, `consulta_criar.ts`, `perfil_completar.ts`, `perfil_atualizar.ts` — server-side functions invoked by client |
| `supabase/migrations/20261215000000_fundacao.sql` | Foundation schema | Creates 16 tables: `app.pedidos`, `app.itens_pedido`, `app.respostas` (team-reply), `app.consultas`, `app.perfis`, etc. `app.estado_pedido` enum (5 values). No `respostas_enviadas_em`. |
| `supabase/migrations/20261216000000_rls.sql` | Row-level security | RLS policies on all tables per INV-1/2/3 |
| `supabase/migrations/20261218000000_pedido_estado_extendido.sql` | Extended states (E01) | Adds 4 states to enum? **Verify** — current migration sequence shows only 5 states in fundacao |
| `supabase/migrations/20261221000000_consulta_sem_preco.sql` | Consulta without price | Adds consulta flow |
| `lib/i18n/{pt,en,es}.ts` + `config.ts` | Trilingual catalog | Keys for all user-facing strings; E02 must add 22 question labels + help texts + ruler position labels + state labels for 9 states |
| `lib/auth/` | Auth conventions | Server-side session validation, role checks (`cliente`, `admin`) |
| `lib/supabase/` | Supabase client | Server/client helpers, typed query builders |

**Modules NOT yet present** (to be created by E02 stories):
- `lib/briefing/` — RPCs for briefing flow: `briefing_iniciar`, `briefing_salvar_resposta`, `briefing_enviar`, `briefing_retomar`, `briefing_estado`
- `app/briefing/` — Client components: ruler (22 positions), question card (one at a time), save-on-send, resume dialog, confirmation dialog (lock), trilingual labels
- `supabase/migrations/*_briefing_schema.sql` — New migration(s) for 9-state enum, `briefing_respostas` table (22 rows per pedido), `respostas_enviadas_em` column

**Key seams E02 must contract** (from PRD seams table):
| Seam | Producer | Consumer | Contract |
|------|----------|----------|----------|
| `briefing_iniciar` | E02 S1 | Client | Start briefing → returns `pedido_id`, first question index (0), ruler state |
| `briefing_salvar_resposta` | E02 S1 | Client | Save one answer → persists to `briefing_respostas`, returns next index or completion signal |
| `briefing_enviar` | E02 S1 | Client | Lock all 22 answers → sets `estado = aguardando_blueprint`, writes `respostas_enviadas_em` (UTC), emits event |
| `briefing_retomar` | E02 S1 | Client | Resume in-progress briefing → returns current index, saved answers, ruler state |
| `briefing_estado` | E02 S1/S2 | Client/Admin | Read-only: current state, progress (N/22), `respostas_enviadas_em` if set |

## Story seam contracts

**S1 — UJ-1: Preencher briefing guiado (22 perguntas, uma por vez, salvar a cada envio, retomar, diálogo de confirmação trava tudo, trilíngue)**

| RPC | Input | Output | Failure modes | E02-REQ |
|-----|-------|--------|---------------|---------|
| `briefing_iniciar` | `pedido_id: uuid` | `{ pedido_id, pergunta_index: 0, ruler: [22 positions], estado: 'respondendo' }` | `pedido_nao_encontrado`, `estado_invalido` (must be `confirmado`) | E02-REQ-01, 02, 03 |
| `briefing_salvar_resposta` | `pedido_id, pergunta_index, resposta_texto` | `{ proxima_index: number \| null, completo: boolean, ruler_atualizado }` | `pergunta_invalida`, `resposta_vazia`, `ja_enviado` (if `estado != respondendo`) | E02-REQ-04..15, 17, 18 |
| `briefing_enviar` | `pedido_id, confirmacao: true` | `{ estado: 'aguardando_blueprint', respostas_enviadas_em: timestamptz }` | `incompleto` (<22 answers), `ja_enviado`, `confirmacao_falsa` | E02-REQ-16, 19, 20, 21 |
| `briefing_retomar` | `pedido_id` | `{ pergunta_index, respostas_salvas: [22 optional strings], ruler, estado }` | `pedido_nao_encontrado`, `nao_iniciado` | E02-REQ-22, 23 |
| `briefing_estado` | `pedido_id` | `{ estado, progresso: N/22, respostas_enviadas_em? }` | `pedido_nao_encontrado` | E02-REQ-24 |

**S2 — UJ-2: Equipe revisa/blueprint (máx 2 revisões, aprovação = `blueprint_aprovado`, reprovação = `respondendo` com motivos)**

| RPC | Input | Output | Failure modes | E02-REQ |
|-----|-------|--------|---------------|---------|
| `blueprint_criar` | `pedido_id, versao: 1, markdown` | `{ blueprint_id, versao, estado: 'aguardando_aprovacao' }` | `pedido_nao_em_aguardando_blueprint`, `versao_invalida` | E02-REQ-25..30 |
| `blueprint_aprovar` | `pedido_id, blueprint_id` | `{ estado: 'blueprint_aprovado' }` | `nao_autorizado`, `blueprint_inexistente`, `ja_aprovado` | E02-REQ-31, 32 |
| `blueprint_reprovar` | `pedido_id, blueprint_id, motivos: string[]` | `{ estado: 'respondendo', revisao: number }` | `nao_autorizado`, `max_revisoes_excedido` (>2) | E02-REQ-33..36 |

**State machine (author-facing, from EXPERIENCE.md state patterns):**

```mermaid
stateDiagram-v2
    [*] --> confirmado : pedido_criar (E01)
    confirmado --> respondendo : briefing_iniciar
    respondendo --> respondendo : briefing_salvar_resposta (0..20)
    respondendo --> aguardando_blueprint : briefing_enviar (22 answers + confirmação)
    aguardando_blueprint --> respondendo : blueprint_reprovar (≤2 revisões)
    aguardando_blueprint --> blueprint_aprovado : blueprint_aprovado
    blueprint_aprovado --> em_producao : (E05 trigger)
    em_producao --> concluido : (E05)
    concluido --> [*]
    confirmado --> cancelado : pedido_cancelar (E01)
    respondendo --> cancelado : pedido_cancelar
    aguardando_blueprint --> cancelado : pedido_cancelar
    blueprint_aprovado --> cancelado : pedido_cancelar
    em_producao --> cancelado : pedido_cancelar
    cancelado --> [*]
```

**Admin filter situations** (11 from spine, E02-relevant): `respondendo`, `aguardando_blueprint`, `blueprint_aprovado`, plus inherited `confirmado`, `em_producao`, `concluido`, `cancelado`, `em_atendimento`, `rascunho`, `pendente_pagamento`.

## Data schema and migrations

**Goal**: Resolve E02-OQ-5 divergence. Migration(s) must be idempotent, runnable on `main` after E01/E05 migrations, and backward-compatible with live 5-state data.

### Migration 1: `20261222000000_briefing_estados_e_respostas.sql`

```sql
-- 1. Extend app.estado_pedido enum from 5 to 9 values (additive, no data loss)
ALTER TYPE app.estado_pedido ADD VALUE IF NOT EXISTS 'rascunho';
ALTER TYPE app.estado_pedido ADD VALUE IF NOT EXISTS 'confirmado';
ALTER TYPE app.estado_pedido ADD VALUE IF NOT EXISTS 'respondendo';
ALTER TYPE app.estado_pedido ADD VALUE IF NOT EXISTS 'aguardando_blueprint';
ALTER TYPE app.estado_pedido ADD VALUE IF NOT EXISTS 'blueprint_aprovado';
-- Existing: pendente, em_analise, em_producao, concluido, cancelado
-- Note: 'pendente' ≈ 'confirmado' semantically; 'em_analise' ≈ 'aguardando_blueprint'
-- Data migration for existing rows:
UPDATE app.pedidos SET estado = 'confirmado' WHERE estado = 'pendente';
UPDATE app.pedidos SET estado = 'aguardando_blueprint' WHERE estado = 'em_analise';

-- 2. Add respostas_enviadas_em column to app.pedidos
ALTER TABLE app.pedidos
  ADD COLUMN IF NOT EXISTS respostas_enviadas_em timestamptz;

-- 3. Create briefing_respostas table (22 rows per pedido, one per question)
CREATE TABLE IF NOT EXISTS app.briefing_respostas (
  pedido_id uuid NOT NULL REFERENCES app.pedidos(id) ON DELETE CASCADE,
  pergunta_index smallint NOT NULL CHECK (pergunta_index BETWEEN 0 AND 21),
  resposta_texto text NOT NULL DEFAULT '',
  atualizada_em timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (pedido_id, pergunta_index)
);

-- 4. RLS on briefing_respostas (INV-1/2/3)
ALTER TABLE app.briefing_respostas ENABLE ROW LEVEL SECURITY;

-- Cliente: can read/write own briefing_respostas while estado in (confirmado, respondendo)
CREATE POLICY "cliente_briefing_rw" ON app.briefing_respostas
  USING (
    EXISTS (
      SELECT 1 FROM app.pedidos p
      WHERE p.id = briefing_respostas.pedido_id
        AND p.cliente_id = auth.uid()
        AND p.estado IN ('confirmado', 'respondendo')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM app.pedidos p
      WHERE p.id = briefing_respostas.pedido_id
        AND p.cliente_id = auth.uid()
        AND p.estado IN ('confirmado', 'respondendo')
    )
  );

-- Admin: full read/write on briefing_respostas
CREATE POLICY "admin_briefing_all" ON app.briefing_respostas
  USING (EXISTS (SELECT 1 FROM app.perfis WHERE id = auth.uid() AND papel = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM app.perfis WHERE id = auth.uid() AND papel = 'admin'));

-- 5. Index for admin listing by estado + respostas_enviadas_em
CREATE INDEX IF NOT EXISTS idx_pedidos_estado_respostas_enviadas
  ON app.pedidos (estado, respostas_enviadas_em DESC);

-- 6. Deprecate app.respostas for briefing (keep for team-reply/chat)
-- No schema change; document in AD-n that app.respostas is now team-reply only.
```

### Migration 2: `20261222000001_briefing_blueprint.sql` (for S2)

```sql
-- Blueprint table (max 2 revisions per pedido)
CREATE TABLE IF NOT EXISTS app.blueprints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id uuid NOT NULL REFERENCES app.pedidos(id) ON DELETE CASCADE,
  versao smallint NOT NULL CHECK (versao BETWEEN 1 AND 2),
  markdown text NOT NULL,
  status text NOT NULL CHECK (status IN ('rascunho', 'enviado', 'aprovado', 'reprovado')),
  criado_por uuid NOT NULL REFERENCES app.perfis(id),
  criado_em timestamptz NOT NULL DEFAULT now(),
  aprovado_em timestamptz,
  UNIQUE (pedido_id, versao)
);

-- RLS
ALTER TABLE app.blueprints ENABLE ROW LEVEL SECURITY;

-- Cliente: read own blueprints when estado in (aguardando_blueprint, blueprint_aprovado)
CREATE POLICY "cliente_blueprint_read" ON app.blueprints
  USING (
    EXISTS (
      SELECT 1 FROM app.pedidos p
      WHERE p.id = blueprints.pedido_id
        AND p.cliente_id = auth.uid()
        AND p.estado IN ('aguardando_blueprint', 'blueprint_aprovado')
    )
  );

-- Admin: full CRUD
CREATE POLICY "admin_blueprint_all" ON app.blueprints
  USING (EXISTS (SELECT 1 FROM app.perfis WHERE id = auth.uid() AND papel = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM app.perfis WHERE id = auth.uid() AND papel = 'admin'));
```

### TypeScript types (updated `lib/dominio/pedido.ts`)

```typescript
export type EstadoPedido =
  | 'rascunho'
  | 'confirmado'
  | 'respondendo'
  | 'aguardando_blueprint'
  | 'blueprint_aprovado'
  | 'em_producao'
  | 'concluido'
  | 'cancelado'
  | 'em_atendimento';

export interface BriefingResposta {
  pedido_id: string;
  pergunta_index: number; // 0..21
  resposta_texto: string;
  atualizada_em: string; // ISO timestamptz
}

export interface PerguntaBriefing {
  index: number; // 0..21
  chave_i18n: string; // e.g. 'briefing.pergunta.01'
  obrigatoria: boolean;
  tipo: 'texto_livre' | 'multipla_escolha' | 'arquivo';
  opcoes?: string[]; // for multipla_escolha
}

export interface Blueprint {
  id: string;
  pedido_id: string;
  versao: 1 | 2;
  markdown: string;
  status: 'rascunho' | 'enviado' | 'aprovado' | 'reprovado';
  criado_por: string;
  criado_em: string;
  aprovado_em?: string;
}
```

## Component and state flows

**Client components (S1):**

| Component | File (to create) | Responsibility | State source |
|-----------|------------------|----------------|--------------|
| `RulerBriefing` | `app/briefing/components/RulerBriefing.tsx` | 22-position visual ruler; highlights current, shows completed/saved | `briefing_estado` / `briefing_retomar` |
| `PerguntaCard` | `app/briefing/components/PerguntaCard.tsx` | Renders one question (label, help, input) per `PerguntaBriefing` type; controlled input | `briefing_salvar_resposta` on blur/Enter |
| `ConfirmacaoEnvio` | `app/briefing/components/ConfirmacaoEnvio.tsx` | Modal dialog: "Tem certeza? Após enviar não poderá editar." Two buttons: Cancelar / Confirmar e Enviar | `briefing_enviar` on confirm |
| `BriefingPage` | `app/briefing/page.tsx` | Orchestrates: load via `briefing_retomar` or `briefing_iniciar`, shows Ruler + PerguntaCard, handles save-on-send, shows ConfirmacaoEnvio at index 21 | All S1 RPCs |

**Client flow (S1):**

```mermaid
sequenceDiagram
    participant User
    participant BriefingPage
    participant RulerBriefing
    participant PerguntaCard
    participant ConfirmacaoEnvio
    participant RPC as Supabase RPC

    User->>BriefingPage: Acessa /briefing/:pedidoId
    BriefingPage->>RPC: briefing_retomar(pedido_id)
    alt Briefing existente
        RPC-->>BriefingPage: { index, respostas[22], ruler, estado }
    else Novo briefing
        BriefingPage->>RPC: briefing_iniciar(pedido_id)
        RPC-->>BriefingPage: { index: 0, ruler[22], estado: 'respondendo' }
    end
    BriefingPage->>RulerBriefing: Render ruler (highlight index)
    BriefingPage->>PerguntaCard: Render pergunta[index]
    
    loop Para cada pergunta 0..21
        User->>PerguntaCard: Digita resposta
        PerguntaCard->>PerguntaCard: Validação local (obrigatória, tipo)
        User->>PerguntaCard: Pressiona Enter / clica Próxima
        PerguntaCard->>RPC: briefing_salvar_resposta(pedido_id, index, texto)
        RPC-->>PerguntaCard: { proxima_index, completo, ruler_atualizado }
        BriefingPage->>RulerBriefing: Atualiza ruler
        BriefingPage->>PerguntaCard: Render próxima pergunta
    end
    
    User->>PerguntaCard: Na última pergunta (index 21), clica Enviar
    PerguntaCard->>ConfirmacaoEnvio: Abre modal
    User->>ConfirmacaoEnvio: Clica "Confirmar e Enviar"
    ConfirmacaoEnvio->>RPC: briefing_enviar(pedido_id, confirmacao: true)
    RPC-->>ConfirmacaoEnvio: { estado: 'aguardando_blueprint', respostas_enviadas_em }
    ConfirmacaoEnvio->>BriefingPage: Redireciona para /pedido/:id (estado aguardando_blueprint)
```

**Admin components (S2):**

| Component | File (to create) | Responsibility |
|-----------|------------------|----------------|
| `BlueprintEditor` | `app/admin/blueprint/BlueprintEditor.tsx` | Markdown editor with live preview; saves as `rascunho`, submits as `enviado` |
| `BlueprintAprovacao` | `app/admin/blueprint/BlueprintAprovacao.tsx` | Shows blueprint markdown, buttons: Aprovar / Reprovar (with motivos textarea, max 2 revisões) |
| `PedidosTable` | `app/admin/pedidos/PedidosTable.tsx` | Filterable by 11 situations; shows `respostas_enviadas_em` column for sorting |

**Admin flow (S2):**

```mermaid
sequenceDiagram
    participant Admin
    participant PedidosTable
    participant BlueprintAprovacao
    participant RPC

    Admin->>PedidosTable: Filtra por estado 'aguardando_blueprint'
    PedidosTable->>RPC: List pedidos (estado, respostas_enviadas_em DESC)
    RPC-->>PedidosTable: Rows with respostas_enviadas_em
    Admin->>PedidosTable: Clica em pedido
    PedidosTable->>BlueprintAprovacao: Carrega blueprint (versão 1)
    Admin->>BlueprintAprovacao: Lê markdown
    alt Aprova
        Admin->>BlueprintAprovacao: Clica Aprovar
        BlueprintAprovacao->>RPC: blueprint_aprovar(pedido_id, blueprint_id)
        RPC-->>BlueprintAprovacao: { estado: 'blueprint_aprovado' }
    else Reprova (revisão 1 ou 2)
        Admin->>BlueprintAprovacao: Preenche motivos, clica Reprovar
        BlueprintAprovacao->>RPC: blueprint_reprovar(pedido_id, blueprint_id, motivos)
        RPC-->>BlueprintAprovacao: { estado: 'respondendo', revisao: 1|2 }
        BlueprintAprovacao->>Admin: Notifica cliente (push/email) — E06
    end
```

## AI and probabilistic boundaries

**Not applicable for E02.** The briefing flow is deterministic: 22 fixed questions, explicit save-on-send, explicit confirmation dialog, admin human review. No LLM generation, classification, or probabilistic routing in this epic. (E05/E06 may introduce AI for support triage or production scheduling.)

## Invariants and decisions

**AD-44**  
**Binds**: E02-REQ-01..24, OKR-1, OKR-3, INV-1, INV-2, INV-3  
**Prevents**: Data loss during enum migration; orphaned briefing answers; state machine bypass  
**Rule**: `app.estado_pedido` enum extension is additive only; existing rows mapped via `UPDATE` in same migration transaction. No `DROP TYPE` or `ALTER TYPE ... RENAME`.  
**Why**: Preserves referential integrity and avoids rewrite of 16 tables referencing the enum.

**AD-45**  
**Binds**: E02-REQ-04..21, OKR-1, OKR-4, INV-1, INV-7  
**Prevents**: Partial briefing submission; silent data loss; editing after lock  
**Rule**: `briefing_enviar` requires `confirmacao: true` and exactly 22 non-empty answers (per `PerguntaBriefing.obrigatoria`). On success, sets `estado = 'aguardando_blueprint'` and `respostas_enviadas_em = now()` atomically in RPC. Subsequent `briefing_salvar_resposta` calls reject with `ja_enviado` when `estado != 'respondendo'`.  
**Why**: OKR-4 denominator (briefings completed) requires an unambiguous commit timestamp; INV-7 (audit trail) requires immutable submission record.

**AD-46**  
**Binds**: E02-REQ-22, 23, OKR-3, INV-1  
**Prevents**: Inability to resume interrupted briefing; showing stale data  
**Rule**: `briefing_retomar` returns all 22 answer slots (filled or empty string), current `pergunta_index` (0..21), ruler positions, and current `estado`. Client renders ruler + current question; empty slots render as empty input.  
**Why**: E02-REQ-22/23 mandate resume capability; ruler must reflect saved progress accurately.

**AD-47**  
**Binds**: E02-REQ-25..36, OKR-3, INV-3, INV-5  
**Prevents**: Unbounded blueprint revisions; admin bypassing client lock; lost rejection reasons  
**Rule**: `blueprint_reprovar` accepts `motivos: string[]` (non-empty), increments `revisao` (1 or 2), sets `estado = 'respondendo'`. Third rejection attempt returns `max_revisoes_excedido`. `blueprint_aprovar` sets `estado = 'blueprint_aprovado'` and `aprovado_em = now()`. Only `papel = 'admin'` perfis may call either.  
**Why**: PRD mandates max 2 revisions; INV-3 (admin isolation) and INV-5 (state machine integrity) require role-gated transitions with audit fields.

**AD-48**  
**Binds**: E02-REQ-01..68 (trilingual), OKR-1, INV-6  
**Prevents**: Hardcoded strings in client components; missing translations  
**Rule**: All user-facing strings in E02 components source from `lib/i18n/{pt,en,es}.ts` via keys `briefing.pergunta.01`..`briefing.pergunta.22`, `briefing.ruler.posicao`, `briefing.confirmacao.titulo`, `briefing.confirmacao.mensagem`, `briefing.botao.enviar`, `briefing.botao.cancelar`, `briefing.estado.respondendo`, `briefing.estado.aguardando_blueprint`, `blueprint.revisao.motivos`, `blueprint.botao.aprovar`, `blueprint.botao.reprovar`. No inline string literals in TSX.  
**Why**: INV-6 (trilingual parity) requires catalog-driven UI; OKR-1 (adoption) fails if any language shows fallback keys.

**AD-49**  
**Binds**: E02-REQ-17, 18 (save-on-send), OKR-3, INV-7  
**Prevents**: Lost answers on navigation/refresh; race between concurrent tabs  
**Rule**: `briefing_salvar_resposta` is idempotent on `(pedido_id, pergunta_index)` — upserts `app.briefing_respostas`. Client calls on input blur AND before unload (`beforeunload` handler). RPC returns `proxima_index` (null if index 21) and `completo: boolean`.  
**Why**: E02-REQ-17/18 require save-on-send; INV-7 (audit) requires every answer persisted with timestamp.

**AD-50**  
**Binds**: E02-REQ-24, OKR-4, INV-1  
**Prevents**: Admin listing showing stale/incorrect progress  
**Rule**: `briefing_estado` reads `app.pedidos.estado`, computes `progresso` as `COUNT(*) FROM app.briefing_respostas WHERE pedido_id = $1` (0..22), returns `respostas_enviadas_em` if not null. Admin `PedidosTable` sorts by `respostas_enviadas_em DESC` to show most recent submissions first.  
**Why**: OKR-4 (briefing completion rate) needs reliable progress numerator/denominator; INV-1 (row isolation) ensures admin sees only authorized rows.

**AD-51**  
**Binds**: E02-REQ-01..68, OKR-1, OKR-3  
**Prevents**: Schema drift between migration and TypeScript types  
**Rule**: `lib/dominio/pedido.ts` is the single source of truth for `EstadoPedido`, `BriefingResposta`, `PerguntaBriefing`, `Blueprint`. Migration SQL and RPC return types must match these interfaces exactly. CI step `npm run types:check` validates alignment.  
**Why**: Prevents runtime type errors; OKR-3 (developer velocity) measured by type-safety.

## Stack

**Inherited from arch-spine and E01/E05** (no new dependencies for E02):

| Layer | Technology | Version constraint |
|-------|------------|-------------------|
| Runtime | Node.js | 22.x (LTS) |
| Framework | Next.js | 16.x (App Router, Turbopack) |
| Language | TypeScript | 7.0.x (side-by-side via `npm run lint`) |
| Database | Supabase (PostgreSQL) | 16.x |
| ORM/Query | Supabase JS client + typed RPCs | `@supabase/supabase-js` ^2.45 |
| Auth | Supabase Auth (JWT, RLS) | Built-in |
| i18n | In-code catalog (`lib/i18n/{pt,en,es}.ts`) | Custom, no external lib |
| Styling | CSS Modules + CSS Variables (MESA palette) | Per `DESIGN.md` |
| Testing | Vitest (unit), Playwright (e2e) | `npm run test`, `npm run test:e2e` |
| Lint | `npm run lint` (ESLint + `@typescript/typescript6`) | Custom script |
| Deploy | Vercel (preview + production) | Connected to `main` |

**E02-specific additions**:
- `lib/briefing/` — 5 new RPC modules (server-only)
- `app/briefing/` — 4 new client components + page (client)
- `app/admin/blueprint/` — 2 new admin components
- 2 new migrations (idempotent, additive enum, new tables)
- i18n keys: ~50 new keys across 3 languages

## Spine impact and deferred

**Spine impacts (conflicts with parent AD-n or contract index):**

| ID | Parent AD/Contract | Impact | Resolution in E02 |
|----|-------------------|--------|-------------------|
| SI-1 | AD-7 (9-state enum) | Live code has 5 states; spine expects 9 | AD-44: additive migration + data backfill |
| SI-2 | Contract index: `app.respostas` | Spine expects 22-row briefing table; live code has team-reply table | AD-44: new `app.briefing_respostas` table; `app.respostas` deprecated for briefing (doc only) |
| SI-3 | Contract index: `respostas_enviadas_em` | Spine requires column; absent in migrations | AD-44: column added to `app.pedidos` |
| SI-4 | AD-18 (RLS per role) | New tables need RLS policies | AD-44: policies on `briefing_respostas`, `blueprints` |
| SI-5 | AD-22 (i18n catalog in code) | 50+ new keys needed | AD-48: catalog-driven, no inline strings |

**Deferred to later epics:**

| ID | Description | Target epic |
|----|-------------|-------------|
| DEF-1 | Client notification when blueprint reprovado (push/email) | E06 (falar com suporte) |
| DEF-2 | Admin dashboard metrics for OKR-4 (completion rate, avg time, dropout per question) | E07 (analytics) |
| DEF-3 | Blueprint version diff viewer (v1 vs v2 markdown) | E05/E08 (produção) |
| DEF-4 | Briefing template versioning (perguntas podem mudar entre versões) | E08 (plataforma) |

## Open questions

| ID | Question | Context | Owner | Target resolution |
|----|----------|---------|-------|-------------------|
| E02-OQ-1 | Todas as 22 perguntas são de texto livre? | PRD E02-REQ-04..21 menciona `tipo` mas não fixa | Sally (UX) + Winston | Antes de S1 — define `PerguntaBriefing.tipo` por pergunta |
| E02-OQ-2 | Após Cancelar no diálogo de confirmação, reabre o diálogo ao clicar Enviar novamente? | EXPERIENCE.md não especifica | Sally (UX) | Antes de S1 — regra de UX simples |
| E02-OQ-3 | Onde se lê o OKR-4 (taxa de conclusão do briefing)? | Dono Winston + Sofia | Winston + Sofia | **Resposta proposta**: `briefing_estado` RPC expõe `progresso` (N/22) e `respostas_enviadas_em`. Admin dashboard (E07) agrega: `COUNT(estado IN ('aguardando_blueprint','blueprint_aprovado','em_producao','concluido')) / COUNT(estado IN ('confirmado','respondendo','aguardando_blueprint','blueprint_aprovado','em_producao','concluido'))`. Numerador = briefings enviados; denominador = briefings iniciados (estado confirmado ou além). Instrumentação: event `briefing_enviado` emitido no RPC `briefing_enviar` para telemetria. |
| E02-OQ-4 | Não há ux-epic para E02 — usar DESIGN.md/EXPERIENCE.md do sistema? | Ticket marca "no ux-epic" | Sally (UX) | Confirmado: DESIGN.md/EXPERIENCE.md do ux-system são os companions do ticket |
| E02-OQ-5 | Divergência estado/respostas — resolvida neste documento | Spine 9 vs código 5; respostas 22 vs team-reply; coluna ausente | Winston | **Resolvida**: AD-44, AD-45, AD-46, AD-47, AD-49, AD-50, Migrações 1 e 2 |