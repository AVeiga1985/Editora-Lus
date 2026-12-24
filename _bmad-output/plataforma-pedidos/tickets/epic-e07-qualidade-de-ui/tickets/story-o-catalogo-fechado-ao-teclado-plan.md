---
title: 'O catálogo fechado aberto ao teclado'
type: feature
ticket: '2'
created: '2026-12-24'
status: in-progress
baseline_revision: '60b6194'
route: full
route_source: auto
risk: medium
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-porta-de-entrada.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E07-REQ-06, E07-REQ-07, INV-6, INV-7

**Problem:** Sem sessão, as caixas do catálogo de `/entrar` usam o atributo `disabled`, o que as remove da ordem de Tab e impede quem navega por teclado de saber que existem ou por que não podem ser marcadas (segunda metade da R6 da auditoria de UX).

**Approach:** Substituir `disabled` por `aria-disabled="true"` quando `apenasCatalogo` for verdadeiro, manter o bloqueio de marcação na própria caixa (`onClick` com `preventDefault` e guarda no `onChange`), adicionar `id="compor-catalogo-nota"` ao bloco `data-apenas-catalogo` e ligá-lo a cada caixa por `aria-describedby` (preservando `compor-base-desc` na base).

## Boundaries & Constraints

**Always:** `INV-6` (interface trilíngue em `pt`, `en`, `es` conforme escolha do utilizador), `INV-7` (traduções mantidas no código e revistas). Implementar no worktree `worktrees/story-7-2-e07` (branch `story-7-2-e07` a partir de `main`, conforme `AGENTS.md`).

**Never:** Não permitir que a escolha mude no catálogo fechado. Não alterar a lógica com sessão (`apenasCatalogo = false`), onde as caixas continuam a marcar e desmarcar como hoje. Não remover `compor-base-desc` da caixa da base. Não alterar nada da composição do pedido, do total, do Pix ou do aviso de pagamento. Não adicionar chaves i18n novas (reutilizar `t("compor.catalogo.nota")`). Não remover nenhum worktree sem confirmação explícita do utilizador.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|---|
| E07-REQ-06 | `/entrar` sem sessão com teclado | `Tab` e `Space` sobre `input[name="livro"]` e `input[name="servicos"]` | Cada caixa recebe foco, não tem `disabled`, tem `aria-disabled="true"` e `checked` não muda | Falha no teste se perder foco, aceitar marcação ou chamar `simular` |
| E07-REQ-07 | Motivo ligado por `aria-describedby` | `/entrar` sem sessão (`apenasCatalogo = true`) | Base referencia `compor-base-desc compor-catalogo-nota`; serviços referenciam `compor-catalogo-nota`; bloco `[data-apenas-catalogo]` mantém `id="compor-catalogo-nota"` e link para `/entrar` | Falha no teste se `aria-describedby` não apontar para elemento visível |
| E07-REQ-06 | `/entrar` com sessão | `apenasCatalogo = false` | Caixas sem `aria-disabled`, base mantém `aria-describedby="compor-base-desc"`, marcar/desmarcar e teclado funcionam como hoje | Testes existentes de `composicao.test.tsx` e `composicao.spec.ts` permanecem verdes |
| INV-6, INV-7 | Motivo nas três línguas | `/entrar` sem sessão em `pt`, `en` e `es` | `#compor-catalogo-nota` anunciado pelas caixas aparece traduzido em PT, EN e ES | `e2e/idioma.spec.ts` falha se faltar tradução ou ficar preso em português |

</frozen-after-approval>

## Code Map

- `components/compor/composicao.tsx` -- Caixa da base (`input[name="livro"]`, ~L394-405), caixas de serviço (`input[name="servicos"]`, ~L417-428) e bloco `data-apenas-catalogo` (~L522-533). Não alterar o modo com sessão (`apenasCatalogo = false`) nem o fluxo de criação/total/Pix.
- `app/globals.css` -- `.m-servico:focus-within` (L493-495) já fornece o indicador visual de foco (`outline: 2px solid var(--signal)`). Sem alterações necessárias.
- `components/compor/composicao.test.tsx` -- Testes unitários Vitest de `Composicao`.
- `e2e/composicao.spec.ts` -- Testes Playwright da composição em `/entrar` (adicionar navegação com `page.keyboard.press("Tab")` e tentativa com `"Space"`).
- `e2e/idioma.spec.ts` -- Testes Playwright de idioma (adicionar verificação de `#compor-catalogo-nota` e `aria-describedby` em PT, EN e ES).

## Tasks & Acceptance

**Execution:**
- [ ] Worktree -- Criar `worktrees/story-7-2-e07` (branch `story-7-2-e07` a partir de `main`) -- Cumpre a regra de worktrees em `AGENTS.md`.
- [ ] `components/compor/composicao.tsx` -- Adicionar `id="compor-catalogo-nota"` em `[data-apenas-catalogo]`; trocar `disabled={criando || apenasCatalogo}` por `disabled={criando}` + `aria-disabled={apenasCatalogo || undefined}` nas caixas da base e de serviço; impedir alteração quando `apenasCatalogo` (`onClick` com `evento.preventDefault()` e guarda `if (apenasCatalogo) return` no `onChange`); ligar `aria-describedby` a `compor-catalogo-nota` (mantendo `compor-base-desc` na base) -- Cumpre E07-REQ-06 e E07-REQ-07 sem mudar o comportamento com sessão.
- [ ] `components/compor/composicao.test.tsx` -- Adicionar testes unitários para `apenasCatalogo={true}` (ausência de `disabled`, presença de `aria-disabled="true"` e `aria-describedby`, bloqueio de clique/teclado sem chamar `simular`) e regressão de `apenasCatalogo={false}` -- Cobre a I/O Matrix em nível unitário.
- [ ] `e2e/composicao.spec.ts` -- Atualizar testes de `/entrar` sem sessão para percorrer o catálogo com `Tab`, confirmar foco, ausência de `disabled`, presença de `aria-disabled="true"`, `aria-describedby` → `#compor-catalogo-nota`, e recusa de marcação com `Space` -- Cumpre E07-REQ-06 e E07-REQ-07 no browser.
- [ ] `e2e/idioma.spec.ts` -- Verificar que `#compor-catalogo-nota` (anunciado por `aria-describedby`) acompanha a língua escolhida em `pt`, `en` e `es` -- Cumpre INV-6 e INV-7.
- [ ] Verificação -- Correr `npx vitest run components/compor/composicao.test.tsx`, `npm run lint`, `npx tsc --noEmit` e `npx playwright test e2e/composicao.spec.ts e2e/idioma.spec.ts` -- Valida todos os critérios e invariantes.

**Acceptance Criteria:**
- E07-REQ-06: WHILE o visitante estiver sem sessão, the system shall manter cada caixa do catálogo focável por `Tab`, com `aria-disabled="true"`, sem `disabled`, e sem alterar `checked` ao pressionar `Space`.
- E07-REQ-07: WHILE o catálogo estiver fechado, the system shall ligar cada caixa por `aria-describedby` a `#compor-catalogo-nota` (com a base mantendo `compor-base-desc`), mantendo `[data-apenas-catalogo]` visível com o link para `/entrar`.
- E07-REQ-06: WHEN `/entrar` abrir com sessão, the system shall permitir marcar e desmarcar as caixas como hoje, sem `aria-disabled`.
- INV-6, INV-7: WHEN `/entrar` abrir sem sessão em PT, EN ou ES, the system shall exibir o motivo referenciado por `aria-describedby` na língua escolhida.

## Implementation Notes

## Plan Change Log

- **2026-12-24 (bmad-party-mode):** Plano validado sem alterações de escopo. Confirmado no código que o link para `/entrar` é irmão (e não filho) de `<p data-apenas-catalogo>`, portanto `id="compor-catalogo-nota"` nesse parágrafo anuncia apenas `t("compor.catalogo.nota")`. Registado ponto de atenção para verificar no `app/globals.css` se a remoção do atributo nativo `disabled` exige seletor visual para `[aria-disabled="true"]` (cursor/opacidade) sem alterar o restante do tema.

## Review Triage Log

## Verification

**Commands:**
- `npx vitest run components/compor/composicao.test.tsx` -- expected: todos os testes passam.
- `npm run lint` -- expected: 0 erros.
- `npx tsc --noEmit` -- expected: 0 erros.
- `npx playwright test e2e/composicao.spec.ts e2e/idioma.spec.ts` -- expected: testes de teclado e idioma passam.

**Manual checks (if no CLI):**
- Abrir `/entrar` sem sessão, percorrer o catálogo só com `Tab` e confirmar que cada caixa recebe foco visível, anuncia o motivo (`#compor-catalogo-nota`) e não altera a marcação com `Space`.

## Code Review

### 2026-12-24

**Code review complete.** 0 `decision-needed`, 6 `patch`, 0 `defer`, 1 rejected.

- [x] [Review][Patch] Missing visual disabled styling for `aria-disabled="true"` in closed catalog [app/globals.css:435-443]
- [x] [Review][Patch] Hardcoded `http://127.0.0.1:3100` in `addCookies` instead of Playwright `baseURL` [e2e/idioma.spec.ts:49]
- [x] [Review][Patch] Incomplete E2E assertions for pointer clicks and service checkbox `aria-describedby` [e2e/composicao.spec.ts:92-112, e2e/idioma.spec.ts:53-54]
- [x] [Review][Patch] Missing `/entrar` link visibility assertion in `e2e/composicao.spec.ts` [e2e/composicao.spec.ts:116]
- [x] [Review][Patch] No-op `fireEvent.keyDown` Space assertion in jsdom unit test [components/compor/composicao.test.tsx:306-309]
- [x] [Review][Patch] E2E keyboard traversal samples 2 checkboxes instead of all catalog checkboxes [e2e/composicao.spec.ts:99-108]

#### Rejected

- Hardcoded DOM ID `compor-catalogo-nota` instead of `useId()` (`low`, `blind-hunter`) — `Composicao` is a single-instance section on `/entrar`, `compor-base-desc` already uses a stable ID, and `#compor-catalogo-nota` is explicitly required by the plan.
