---
epic: epic-e05-operar-o-pedido
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Retrospectiva — `epic-e05-operar-o-pedido`

## Epic summary

- **Épico:** `epic-e05-operar-o-pedido` (*E05 — Operar o pedido*)
- **Estado dos tickets (`tickets.py status epic-e05-operar-o-pedido`):** 4/4 concluídas (`done`)
  - `2.1` — `story-o-painel-e-a-confirmacao-do-pagamento.md` (`done` / `done`, risco `high`, `baseline_revision: b66d200a5f6be18e775edc00f9ee53c1cc059d48`)
  - `2.2` — `story-o-upload-das-entregas-e-a-entrega-dos-servicos.md` (`done` / `done`, risco `high`, `baseline_revision: aea674bf610302bf44564390a870fccb01cbf793`; status corrigido de `approved` para `done` nesta sessão após confirmação do usuário)
  - `2.3` — `story-o-relatorio-do-mes-e-o-aviso-de-atraso.md` (`done` / `done`, risco `medium`, `baseline_revision: 96b1e2b`; avançada de `built` para `done` nesta sessão)
  - `2.4` — `story-as-consultas-o-catalogo-e-os-administradores.md` (`done` / `done`, risco `medium`, `baseline_revision: defd198e88959684ead7c38d138316a81fd0707e`)
- **Tickets em `built`:** nenhum.
- **Tickets pendentes (`pending_tickets`):** nenhum (`[]`).
- **Intervalo git consolidado (`git_evidence.py`):** `b66d200a5f6be18e775edc00f9ee53c1cc059d48..6dd0bf5` — 19 commits, 3 merges (todos medidos).
- **Rastreabilidade (`tickets.py trace epic-e05-operar-o-pedido`):**
  - `declared_ids: []` (o épico não possui lista de `E05-REQ-*` no corpo de `epic-e05-operar-o-pedido.md` no formato que o parser de `trace` extrai).
  - `declared_okrs: ["OKR-1", "OKR-2", "OKR-3", "OKR-5"]` — todos listados em `unmapped_okrs` pelo parser automático por falta de `declared_ids`, embora reivindicados nas histórias (`2.1`, `2.2`, `2.3`).
  - `declared_invariants`: `INV-1`, `INV-2`, `INV-3`, `INV-4`, `INV-6`, `INV-7`, `INV-11..17`.
  - `plan_coverage`: `2.2`, `2.3` e `2.4` com `missing_ids: []`; `2.1` com `missing_ids` por usar intervalos resumidos (`E05-REQ-01..E05-REQ-24`, `E05-REQ-59..E05-REQ-68`).
- **Inventário de evidências:**
  - **Disponível:** `tickets.toml`, 4 plan files, migrações SQL (`20261222000000`–`20261225000000`), `tickets.py status`, `tickets.py trace`, `git_evidence.py`, e companions (`arch-epic-e05-operar-o-pedido.md`, `prd-epic-e05-operar-o-pedido.md`, `ux-epic-e05-operar-o-pedido.md`, `EXPERIENCE.md`).
  - **Ausente / escopo reduzido:** logs de sessão individuais não fornecidos; testes E2E/SQL em ambiente vivo não foram reexecutados nesta retrospectiva.

## Findings

### Processo e metadados de plano

- **F1 (Status inválido `approved` no plano `2.2` bloqueou `tickets.py`)** — `fix now` (aplicado nesta sessão)
  - **Fonte:** `tickets/story-o-upload-das-entregas-e-a-entrega-dos-servicos-plan.md` (antes da edição).
  - **Detalhe:** a história `2.2` já estava implementada, com 2 rodadas de code review concluídas (`[x]`) e mergeada no `main` (`387597e`), mas o frontmatter permanecia com `status: approved`, fazendo o `tickets.py` reportar bloqueio. Corrigido para `done` nesta sessão com aprovação do usuário.
  - **Prevenção:** validar status do plano contra a enumeração do `tickets.py` antes do merge.

- **F2 (`missing_ids` no plano `2.1` por intervalos abreviados)** — `defer`
  - **Fonte:** saída de `tickets.py trace epic-e05-operar-o-pedido`.
  - **Detalhe:** mesmo padrão observado em `E01` (`1.1` e `1.2`): o uso de `..` em `Traces:` faz o parser automático listar os IDs intermediários como ausentes.
  - **Prevenção:** enumerar IDs explicitamente (como feito em `2.2`, `2.3` e `2.4`).

- **F3 (`unadopted_runs` no épico)** — `defer`
  - **Fonte:** `tickets.py status epic-e05-operar-o-pedido`.
  - **Detalhe:** `arch-epic-e05-operar-o-pedido.md` e `prd-epic-e05-operar-o-pedido.md` aparecem com status `final`, mas listados em `unadopted_runs`.

- **F4 (Grande concentração de código em `actions/admin.ts` e `components/admin/catalogo.tsx`)** — `accept`
  - **Fonte:** `git_evidence.py` (`b66d200..6dd0bf5`).
  - **Detalhe:** `actions/admin.ts` cresceu +1061 linhas em 4 commits e `components/admin/catalogo.tsx` +845 linhas em 1 commit. Monitorar em futuras manutenções caso novos módulos administrativos cresçam no mesmo arquivo.

## Behavior verification

- O comportamento em runtime não foi reexecutado nesta retrospectiva.
- Evidência no repositório confirma presença das migrações `20261222000000_operacao_estados.sql`, `20261222000100_operacao.sql`, `20261223000000_entregas_e_servicos.sql`, `20261224000000_relatorio_e_reclamacoes.sql`, `20261225000000_consultas_catalogo_administradores.sql` e dos testes unitários `actions/admin.test.ts`, `components/admin/papel-do-pedido.test.tsx`, `components/admin/upload-entrega.test.tsx`, `lib/upload/autorizar.test.ts`, `lib/admin/leitura.test.ts`, `lib/n8n/dispatcher.test.ts` e `supabase/tests/rls.test.sql`.

## Previous-retro follow-through

Itens de [`epic-e01-entrar-e-pagar-retrospective.md`](../epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar-retrospective.md):

- **AI-1 (sincronizar `covers` em `tickets.toml` de `1.1`/`1.2` e expandir intervalos nos planos):** `no evidence found` (não executada — ainda pendente no backlog documental de E01).
- **AI-2 (reparar codificação UTF-8 em `story-a-pagina-do-pagamento-plan.md`):** `no evidence found` (não executada).
- **AI-3 (exigir `baseline_revision` no frontmatter antes do merge):** atendido em todos os 4 planos de `epic-e05-operar-o-pedido` (`2.1`–`2.4` possuem `baseline_revision`).

## Action items

- **AI-1 (Processo — owner: dev workflow):** incluir validação de `status` do plano (`tickets.py status`) no checklist pré-merge para evitar status inválidos como `approved`. (*Proposta.*)
- **AI-2 (Remediação documental — owner: Sofia / PO):** opcionalmente expandir `E05-REQ-01..24` e `E05-REQ-59..68` no plano `2.1` e adotar os documentos em `unadopted_runs`. (*Proposta — não aplicada.*)

## Decision records

- Nenhuma decisão arquitetural nova foi promovida a arquivo `adr-*.md` nesta retrospectiva.

## Acceptance verdict

- **Veredicto:** `accepted-with-open-items`
- **Critérios:** `declared` (baseados nas histórias e invariants de `epic-e05-operar-o-pedido`).
- **Evidência:**
  - Todas as 4/4 histórias estão `done` sem `pending_tickets` ou problemas no `tickets.py`.
  - Migrações, código e testes unitários/SQL de todas as 4 histórias estão integrados no `main`.
  - Permanecem apenas itens documentais/de rastreabilidade (`missing_ids` por intervalos em `2.1`, `unadopted_runs` e 1 pergunta aberta registrada no épico).

## Open questions

- **1 pergunta aberta** reportada por `tickets.py status epic-e05-operar-o-pedido` (`open_questions_count: 1`).
- **Refatoração futura de `actions/admin.ts`:** avaliar se vale fatiar por domínio (`pedidos`, `catalogo`, `consultas`, `admins`) caso haja novas histórias de admin.
