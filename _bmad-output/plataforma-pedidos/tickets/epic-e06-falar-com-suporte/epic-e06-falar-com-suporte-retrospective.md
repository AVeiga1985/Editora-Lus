---
epic: epic-e06-falar-com-suporte
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Retrospectiva — `epic-e06-falar-com-suporte`

## Epic summary

- **Épico:** `epic-e06-falar-com-suporte` (*E06 — Falar com suporte*)
- **Estado dos tickets (`tickets.py status epic-e06-falar-com-suporte`):** 2/2 concluídas (`built` / `review`)
  - `6.1` — `story-a-conversa-do-cliente.md` (`built` / `review`, risco `high`)
  - `6.2` — `story-a-caixa-de-entrada-do-admin.md` (`built` / `review`, risco `medium`)
- **Tickets em `built`:** `6.1`, `6.2`.
- **Tickets pendentes (`pending_tickets`):** nenhum (`[]`).
- **Intervalo git consolidado (`git_evidence.py`):** `f407fc5..4b0c8e6` — 2 commits, 0 merges.
- **Rastreabilidade (`tickets.py trace epic-e06-falar-com-suporte`):**
  - `plan_coverage`: `6.1` e `6.2` ambas com `missing_ids: []` e `missing_context: []`.
  - `declared_ids: []` e `unmapped_okrs: ["OKR-5"]` (mesmo padrão estrutural de E05/E02).
  - `declared_invariants`: `INV-1`, `INV-2`, `INV-3`, `INV-4`, `INV-6`, `INV-7`, `INV-9`.
- **Inventário de evidências:**
  - **Disponível:** `tickets.toml`, 2 story files, 2 plan files, migrações (`20270101000000_e06_suporte.sql`, `20270102000000_e06_suporte_admin.sql`), `tickets.py status`, `tickets.py trace`, `git_evidence.py`, e companions completos (`unadopted_runs: []`).
  - **Ausente / escopo reduzido:** logs de sessão individuais não fornecidos; testes E2E em ambiente vivo não foram reexecutados nesta retrospectiva.

## Findings

### Processo e documentação

- **F1 (Histórias `6.1` e `6.2` em `built` / `review`)** — `defer`
  - **Fonte:** `tickets.py status epic-e06-falar-com-suporte`.
  - **Detalhe:** implementação, testes unitários/SQL e patches de revisão estão integrados no `main` (`565fca7`, `4b0c8e6`), aguardando fechamento para `done`.

- **F2 (Testes SQL e unitários dedicados + correções responsivas pós-entrega)** — `accept`
  - **Fonte:** `git_evidence.py` (`f407fc5..4b0c8e6`) e commits subsequentes (`bb2b293`, `79e1cf1`, `978f968`).
  - **Detalhe:** inclui `supabase/tests/suporte.test.sql`, `supabase/tests/suporte-admin.test.sql`, `e2e/suporte.spec.ts`, `e2e/suporte-admin.spec.ts` e correções responsivas abaixo de `1080px` já integradas no `main`.

## Behavior verification

- O comportamento em runtime não foi reexecutado nesta retrospectiva.
- Evidência no repositório confirma presença das migrações SQL, rotas de cliente (`/suporte`, `/suporte/[id]`) e admin (`/admin/suporte`, `/admin/suporte/[id]`), testes unitários, SQL e E2E.

## Previous-retro follow-through

- Itens documentais de E04 (`AI-1`: fechar `5.2` e `5.3` para `done`) seguem sem evidência de execução nesta rodada.

## Action items

- **AI-1 (Remediação documental — owner: Sofia / PO):** avançar `6.1` e `6.2` de `built` para `done` quando o fechamento do épico for confirmado. (*Proposta — não aplicada.*)

## Decision records

- Nenhuma decisão arquitetural nova foi promovida a arquivo `adr-*.md` nesta retrospectiva.

## Acceptance verdict

- **Veredicto:** `accepted-with-open-items`
- **Critérios:** `declared`
- **Evidência:**
  - Todas as 2/2 histórias estão concluídas (`built`/`review`), sem `pending_tickets`, `unadopted_runs: []` e `missing_ids: []`.
  - Permanecem apenas o fechamento formal de `6.1`/`6.2` para `done` e 1 pergunta aberta registrada no épico.

## Open questions

- **1 pergunta aberta** reportada por `tickets.py status epic-e06-falar-com-suporte`.
