---
epic: epic-e02-briefing-do-autor
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Retrospectiva — `epic-e02-briefing-do-autor`

## Epic summary

- **Épico:** `epic-e02-briefing-do-autor` (*E02 — Briefing do autor*)
- **Estado dos tickets (`tickets.py status epic-e02-briefing-do-autor`):** 2/2 concluídas (`done` / `built`)
  - `3.1` — `story-responder-o-briefing-plan.md` (`done` / `done`, risco `medium`, `baseline_revision: cc13ac17cb4db96b926be58cc047ac34f2a37b89`)
  - `3.2` — `story-enviar-as-22-respostas-e-travar-plan.md` (`built` / `review`, risco `medium`, `baseline_revision: 04788737474b186851ec9ebbe3b5bc85594dc5c7`)
- **Tickets em `built`:** `3.2` (`Enviar as 22 respostas e travar`).
- **Tickets pendentes (`pending_tickets`):** nenhum (`[]`).
- **Intervalo git consolidado (`git_evidence.py`):** `cc13ac17cb4db96b926be58cc047ac34f2a37b89..74dae67` — 2 commits, 0 merges.
- **Rastreabilidade (`tickets.py trace epic-e02-briefing-do-autor`):**
  - `plan_coverage`: `3.1` e `3.2` ambas com `missing_ids: []` e `missing_context: []`.
  - `declared_ids: []` e `unmapped_okrs: ["OKR-1", "OKR-3", "OKR-4"]` (mesmo padrão estrutural do arquivo de épico sem IDs literais para o parser, embora reivindicados em `3.2`).
  - `declared_invariants`: `INV-1`, `INV-2`, `INV-3`, `INV-6`, `INV-7`.
- **Inventário de evidências:**
  - **Disponível:** `tickets.toml`, 2 plan files, migrações SQL (`20261226000000_briefing_rpcs.sql`, `20261227000000_briefing_enviar_rpc.sql`), `tickets.py status`, `tickets.py trace`, `git_evidence.py`, e companions (`DESIGN.md`, `EXPERIENCE.md`, `arch-epic-e02-briefing-do-autor.md`, `prd-epic-e02-briefing-do-autor.md`).
  - **Ausente / escopo reduzido:** logs de sessão individuais não fornecidos; testes em ambiente vivo não foram reexecutados nesta retrospectiva.

## Findings

### Processo e documentação

- **F1 (História `3.2` ainda em `built` / `review`)** — `defer`
  - **Fonte:** `tickets.py status epic-e02-briefing-do-autor` e `tickets/story-enviar-as-22-respostas-e-travar-plan.md` (linha 6: `status: built`).
  - **Detalhe:** a implementação foi concluída e revisada (`lenses_ran: [quick]`, commit `74dae67`), mas o status final ainda não foi fechado como `done`.

- **F2 (`unadopted_runs` e `open_questions_count: 1`)** — `defer`
  - **Fonte:** `tickets.py status epic-e02-briefing-do-autor`.
  - **Detalhe:** `arch-epic-e02-briefing-do-autor.md` e `prd-epic-e02-briefing-do-autor.md` estão como `final` em `unadopted_runs`.

- **F3 (Rastreabilidade de planos impecável)** — `accept`
  - **Fonte:** `tickets.py trace epic-e02-briefing-do-autor`.
  - **Detalhe:** tanto `3.1` quanto `3.2` enumeram todos os IDs explicitamente (`missing_ids: []`, `missing_context: []`) e ambos possuem `baseline_revision` no frontmatter.

## Behavior verification

- O comportamento em runtime não foi reexecutado nesta retrospectiva.
- Evidência no repositório confirma presença das migrações `20261226000000_briefing_rpcs.sql` e `20261227000000_briefing_enviar_rpc.sql`, dos componentes `components/briefing/{briefing,dialog-envio,etapas,regua}.tsx`, das actions `actions/briefing.ts` e dos testes `actions/briefing.test.ts`, `components/briefing/briefing.test.tsx`, `app/(chrome)/pedido/[id]/page.test.tsx` e `supabase/tests/rls.test.sql`.

## Previous-retro follow-through

Itens de [`epic-e05-operar-o-pedido-retrospective.md`](../epic-e05-operar-o-pedido/epic-e05-operar-o-pedido-retrospective.md):

- **AI-1 (validação de `status` do plano no `tickets.py` antes do merge):** atendido em `epic-e02-briefing-do-autor` (status válidos: `done` e `built`, zero problemas reportados pelo `tickets.py`).
- **AI-2 (expandir intervalos em `2.1` e adotar `unadopted_runs` em E05):** `no evidence found` (não executada).

## Action items

- **AI-1 (Remediação documental — owner: Sofia / PO):** avançar `3.2` de `built` para `done` quando o fechamento do épico for confirmado. (*Proposta — não aplicada.*)
- **AI-2 (Remediação documental — owner: Sofia / PO):** adotar `arch-epic-e02-briefing-do-autor.md` e `prd-epic-e02-briefing-do-autor.md` em `unadopted_runs`. (*Proposta — não aplicada.*)

## Decision records

- Nenhuma decisão arquitetural nova foi promovida a arquivo `adr-*.md` nesta retrospectiva.

## Acceptance verdict

- **Veredicto:** `accepted-with-open-items`
- **Critérios:** `declared`
- **Evidência:**
  - Todas as 2/2 histórias estão concluídas (`3.1` em `done`, `3.2` em `built`/`review`), sem `pending_tickets`.
  - Ambas possuem `baseline_revision`, `missing_ids: []` e testes unitários/SQL integrados no `main`.
  - Permanecem apenas itens documentais (`3.2` para marcar `done`, `unadopted_runs` e 1 pergunta aberta).

## Open questions

- **1 pergunta aberta** reportada por `tickets.py status epic-e02-briefing-do-autor`.
