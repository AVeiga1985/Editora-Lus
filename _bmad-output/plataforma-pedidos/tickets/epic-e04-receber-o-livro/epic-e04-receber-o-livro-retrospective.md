---
epic: epic-e04-receber-o-livro
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Retrospectiva — `epic-e04-receber-o-livro`

## Epic summary

- **Épico:** `epic-e04-receber-o-livro` (*E04 — Receber o livro*)
- **Estado dos tickets (`tickets.py status epic-e04-receber-o-livro`):** 3/3 concluídas (`done` / `built`)
  - `5.1` — `story-publicar-o-livro-e-gerar-link-permanente.md` (`done` / `done`, risco `medium`)
  - `5.2` — `story-ler-concluir-e-descarregar-no-painel.md` (`built` / `review`, risco `medium`)
  - `5.3` — `story-aceder-ao-livro-pelo-link-publico-permanente.md` (`built` / `review`, risco `low`)
- **Tickets em `built`:** `5.2`, `5.3`.
- **Tickets pendentes (`pending_tickets`):** nenhum (`[]`).
- **Intervalo git consolidado (`git_evidence.py`):** `8d4932f..f407fc5` — 3 commits, 0 merges.
- **Rastreabilidade (`tickets.py trace epic-e04-receber-o-livro`):** **`clean: true`**.
  - 16 requisitos declarados (`E04-REQ-01..16`), `uncovered_ids: []`, `dangling_covers: []`, `covers_drift: []`.
  - OKRs (`OKR-2`, `OKR-3`): `unmapped_okrs: []`.
  - Invariantes (`INV-6`, `INV-7`, `INV-14..17`): todas rastreadas.
  - `plan_coverage`: `5.1`, `5.2` e `5.3` todas com `missing_ids: []` e `missing_context: []`.
- **Inventário de evidências:**
  - **Disponível:** `epic-e04-receber-o-livro.md`, `tickets.toml`, 3 story files, 3 plan files, migrações (`20261230000000_e04_publicar_livro.sql`, `20261231000000_e04_leitura_conclusao.sql`), `tickets.py status`, `tickets.py trace`, `git_evidence.py`, e companions completos (`unadopted_runs: []`).
  - **Ausente / escopo reduzido:** logs de sessão individuais não fornecidos; testes E2E em ambiente vivo não foram reexecutados nesta retrospectiva.

## Findings

### Processo e documentação

- **F1 (Histórias `5.2` e `5.3` em `built` / `review`)** — `defer`
  - **Fonte:** `tickets.py status epic-e04-receber-o-livro`.
  - **Detalhe:** implementação e testes unitários estão integrados no `main` (`9958a3c`, `f407fc5`), mas os planos ainda aguardam fechamento para `done`.

- **F2 (Rastreabilidade e cobertura de testes consistentes)** — `accept`
  - **Fonte:** `tickets.py trace epic-e04-receber-o-livro` e `git_evidence.py`.
  - **Detalhe:** `clean: true` com 100% dos requisitos, OKRs e invariantes mapeados. Cobertura de testes unitários inclui `app/l/[token]/arquivo/[formato]/route.test.ts`, `app/l/[token]/page.test.tsx`, `components/livro/leitor-publico.test.tsx`, `lib/livro/publico.test.ts`, `app/api/pedidos/[id]/livro/[formato]/route.test.ts`, `components/livro/espaco-livro.test.tsx` e `supabase/tests/rls.test.sql`.

- **F3 (Correção pós-entrega no leitor EPUB já registrada no `main`)** — `accept`
  - **Fonte:** histórico git (`6257aec fix(livro): melhora carregamento, retry e fallback de download do leitor EPUB [AI]` e `fc00a17 fix(epub): handle real reader failures`).
  - **Detalhe:** falhas reais do leitor EPUB foram tratadas em commits subsequentes após a entrega inicial de E04.

## Behavior verification

- O comportamento em runtime não foi reexecutado nesta retrospectiva.
- Evidência no repositório confirma presença das migrações, rotas `/l/[token]` e `/api/pedidos/[id]/livro/[formato]`, leitor EPUB, componentes e testes unitários/SQL.

## Previous-retro follow-through

Itens de [`epic-e03-revisar-e-aprovar-o-blueprint-retrospective.md`](../epic-e03-revisar-e-aprovar-o-blueprint/epic-e03-revisar-e-aprovar-o-blueprint-retrospective.md):

- **AI-1 (preencher `review` e `lenses_ran` no frontmatter dos planos):** `no evidence found` (não foi reauditado nos planos de E04 nesta rodada).

## Action items

- **AI-1 (Remediação documental — owner: Sofia / PO):** avançar `5.2` e `5.3` de `built` para `done` quando o fechamento do épico for confirmado. (*Proposta — não aplicada.*)

## Decision records

- Nenhuma decisão arquitetural nova foi promovida a arquivo `adr-*.md` nesta retrospectiva.

## Acceptance verdict

- **Veredicto:** `accepted-with-open-items`
- **Critérios:** `declared`
- **Evidência:**
  - Todas as 3/3 histórias estão concluídas (`5.1` em `done`, `5.2` e `5.3` em `built`/`review`), sem `pending_tickets`.
  - `tickets.py trace` retorna **`clean: true`** e `unadopted_runs: []`.
  - Resta apenas fechar o status de `5.2` e `5.3` para `done` e resolver a pergunta aberta registrada no épico.

## Open questions

- **1 pergunta aberta** reportada por `tickets.py status epic-e04-receber-o-livro`.
