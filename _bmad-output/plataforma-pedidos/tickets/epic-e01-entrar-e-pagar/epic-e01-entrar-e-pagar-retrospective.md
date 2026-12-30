---
epic: epic-e01-entrar-e-pagar
date: 2026-12-30
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Retrospectiva — `epic-e01-entrar-e-pagar`

## Epic summary

- **Épico:** `epic-e01-entrar-e-pagar` (*E01 — Entrar e pagar*)
- **Estado dos tickets (`tickets.py status epic-e01-entrar-e-pagar`):** 6/6 concluídas (`done`)
  - `1.1` — `story-a-conta-e-a-base.md` (`done` / `done`, risco `high`, plano `baseline_revision: 934b6a763c52e6dace629e9be7f55be0501ed8c0`)
  - `1.2` — `story-a-composicao-e-o-pix.md` (`done` / `done`, risco `high`, plano `baseline_revision: b253e3262896023e61a87a77b76c8610410fe25c`)
  - `1.3` — `story-a-consulta-de-servicos.md` (`done` / `done`, risco `medium`, plano `baseline_revision: 519762b30afa65d7c28ec0695962c1159aeb32a5`)
  - `1.4` — `story-a-porta-de-entrada.md` (`done` / `done`, risco `high`, plano `baseline_revision: a65bf744cb2485d7f96a7919f217bffc53c76551`)
  - `1.5` — `story-o-pix-inteiro.md` (`done` / `done`, risco `high`, sem `baseline_revision` no frontmatter; recuperada via mainline merge `5cf94ca6fbc1c43f04930bd3add2f4263201f8d5` e `009946b2a8482ef21c21acdb291df1ec46558cbb`)
  - `1.6` — `story-a-pagina-do-pagamento.md` (`done` / `done`, risco `medium`, plano `baseline_revision: 0a49407e6a0b910ee74b2aef5429198de8d2e44b`)
- **Tickets em `built`:** nenhum.
- **Tickets pendentes (`pending_tickets`):** nenhum (`[]`).
- **Intervalo git consolidado (`git_evidence.py`):** `934b6a763c52e6dace629e9be7f55be0501ed8c0..0c335f7ecd9614dbe8968da6a0bfeac2e7abd856` — 31 commits, 3 merges (todos medidos).
- **Rastreabilidade (`tickets.py trace epic-e01-entrar-e-pagar`):**
  - 64 requisitos declarados (`E01-REQ-01..53`, `E01-REQ-55..65`), `uncovered_ids: []`, `dangling_covers: []`, `dangling_invariants: []`.
  - OKRs declarados (`OKR-3`, `OKR-4`): `unmapped_okrs: []`.
  - Invariantes declaradas (`INV-1..9`): todas presentes.
  - `clean: false` devido a `covers_drift` nas histórias `1.1` e `1.2` e `missing_ids` nos planos `1.1` e `1.2`.
- **Inventário de evidências:**
  - **Disponível:** `epic-e01-entrar-e-pagar.md`, `tickets.toml`, 6 story files, 6 plan files, saída de `tickets.py status`, `tickets.py trace`, `git_evidence.py`, e companions (`ux-epic-e01-entrar-e-pagar.md`, `EXPERIENCE.md`, `arch-epic-e01-entrar-e-pagar.md`, `ux-audit-no-frontend.md`).
  - **Ausente / escopo reduzido:** logs de sessão individuais das histórias não foram fornecidos (análise de lições de processo restrita ao que está registrado nos commits e planos). `story-o-pix-inteiro-plan.md` não possui `baseline_revision` no frontmatter. Execução runtime E2E não foi reexecutada nesta retrospectiva.

## Findings

### Rastreabilidade e documentação de planos

- **F1 (`covers_drift` em `1.1` e `1.2`)** — `defer`
  - **Fonte:** saída de `tickets.py trace epic-e01-entrar-e-pagar`.
  - **Detalhe:** As entradas de `tickets.toml` para `1.1` e `1.2` omitem requisitos que foram adicionados posteriormente nas folhas (`story-a-conta-e-a-base.md`: `E01-REQ-43..50`; `story-a-composicao-e-o-pix.md`: `E01-REQ-51..53`).
  - **Prevenção:** ao adicionar requisitos a uma história já fatiada, atualizar `covers` em `tickets.toml` no mesmo commit.

- **F2 (`missing_ids` nos planos `1.1` e `1.2`)** — `defer`
  - **Fonte:** saída de `tickets.py trace epic-e01-entrar-e-pagar`.
  - **Detalhe:** `story-a-conta-e-a-base-plan.md` lista intervalos resumidos (`E01-REQ-01..09`, `INV-1..9`), e o parser literal de `tickets.py trace` reporta os IDs intermediários como ausentes. Mesmo padrão em `story-a-composicao-e-o-pix-plan.md`.
  - **Prevenção:** enumerar IDs explicitamente (como feito em `1.3`, `1.4`, `1.5` e `1.6`, todos com `missing_ids: []`).

- **F3 (`baseline_revision` ausente no plano `1.5`)** — `defer`
  - **Fonte:** `tickets/story-o-pix-inteiro-plan.md` (frontmatter linhas 1–20).
  - **Detalhe:** diferente das outras cinco histórias do épico, o plano `1.5` não registra `baseline_revision`, exigindo recuperação pelos commits de merge no `main` (`5cf94ca6fbc1c43f04930bd3add2f4263201f8d5`, `009946b2a8482ef21c21acdb291df1ec46558cbb`).
  - **Prevenção:** tornar `baseline_revision` obrigatório no check pré-merge do plano.

- **F4 (Corrupção de codificação UTF-8 / mojibake no plano `1.6`)** — `fix now` (cosmético/documental)
  - **Fonte:** `tickets/story-a-pagina-do-pagamento-plan.md` (linhas 1–30).
  - **Detalhe:** o arquivo apresenta caracteres mojibake (`A pÃ¡gina do pagamento â€” confirmar o aviso`), padrão semelhante ao corrigido anteriormente na `1.5` no commit `0a49407e6a0b910ee74b2aef5429198de8d2e44b` (`fix(docs): repara a codificação do plano da 1.5 [AI]`).
  - **Prevenção:** garantir gravação em UTF-8 no Windows/PowerShell ao editar planos.

- **F5 (`lenses_ran` consistente, porém todos os planos em `review: quick`)** — `accept`
  - **Fonte:** frontmatter de `story-*-plan.md` das histórias `1.1`–`1.6`.
  - **Detalhe:** todas as 6 histórias passaram por revisão (`lenses_ran: [quick]`), incluindo patches pós-revisão em `1.2`, `1.3`, `1.4`, `1.5` e `1.6` registrados no histórico git (`6eda169`, `0430306`, `1f266a2`, `870a9bc`, `64aac7b`).

## Behavior verification

- O comportamento em runtime (fluxos E2E com Supabase/Playwright) **não foi reexecutado** nesta sessão de retrospectiva.
- Evidência histórica no intervalo git mostra criação e execução de testes E2E e unitários nas histórias: `e2e/landing.spec.ts`, `e2e/pix.spec.ts`, `e2e/pagamento.spec.ts`, `components/chrome/dialogo.test.tsx`, `components/chrome/toast.test.tsx`, `components/pedido/painel.test.tsx`, `components/pedido/ficha.test.tsx`, `lib/pix/qr.test.ts`, `lib/pedido/leitura.test.ts` e `supabase/tests/rls.test.sql`.

## Previous-retro follow-through

- Não há retrospectiva anterior: `epic-e01-entrar-e-pagar` é o primeiro épico da iniciativa `plataforma-pedidos`.

## Action items

- **AI-1 (Remediação documental — owner: Sofia / PO):** sincronizar `covers` em `tickets.toml` de `1.1` e `1.2` com os story files e expandir intervalos `..` nos planos `1.1`/`1.2` caso queira `tickets.py trace` com `clean: true`. (*Proposta — não aplicada.*)
- **AI-2 (Remediação documental — owner: dev/docs):** reparar a codificação UTF-8 de `story-a-pagina-do-pagamento-plan.md` (mesmo padrão do commit `0a49407`). (*Proposta — não aplicada.*)
- **AI-3 (Processo — owner: dev workflow):** exigir `baseline_revision` preenchido no frontmatter de todo plano antes do merge no `main`. (*Proposta.*)

## Decision records

- Nenhuma decisão arquitetural nova foi promovida a arquivo `adr-*.md` nesta retrospectiva (as decisões de E01 já estão documentadas em `arch-epic-e01-entrar-e-pagar.md` e `arch-spine-plataforma-pedidos.md`).

## Acceptance verdict

- **Veredicto:** `accepted-with-open-items`
- **Critérios:** `declared` (definidos em `epic-e01-entrar-e-pagar.md`, seções `Requirements`, `Invariants`, `OKRs` e `Done when`).
- **Evidência:**
  - Todas as 6/6 histórias estão `done` sem `pending_tickets`.
  - Todos os 64 requisitos declarados estão cobertos (`uncovered_ids: []`), todos os OKRs estão mapeados (`unmapped_okrs: []`) e todas as invariantes `INV-1..9` estão rastreadas.
  - Permanecem apenas itens documentais/de rastreabilidade (`covers_drift`, `missing_ids` por intervalos abreviados, ausência de `baseline_revision` em `1.5` e mojibake em `1.6`), além das perguntas abertas de produto (`OQ-2`, `OQ-7`).

## Open questions

- **OQ-2:** provedor de e-mail para recuperação de senha (dono do produto, antes do primeiro cliente real).
- **OQ-7:** retenção dos ficheiros de storage de um pedido expurgado.
- **Execução de E2E em ambiente vivo:** confirmar se `e2e/landing.spec.ts`, `e2e/pix.spec.ts` e `e2e/pagamento.spec.ts` estão verdes na revisão atual (`main`).
