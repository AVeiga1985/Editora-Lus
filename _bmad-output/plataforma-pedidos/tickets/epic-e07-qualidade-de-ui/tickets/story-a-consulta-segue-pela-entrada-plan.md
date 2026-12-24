---
title: 'Quem chega à consulta sem conta entra ali'
type: feature
ticket: '3'
created: '2026-12-24'
status: built
baseline_revision: 'c991f75'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/targets.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E07-REQ-08, E07-REQ-09, E07-REQ-10, INV-1, INV-2, INV-3, INV-6, INV-7

**Problem:** Sem sessão em `/consultar`, a barra inferior mostra o mesmo botão de envio (`Fazer consulta`) que o utilizador autenticado vê, e o visitante só descobre que precisa de conta ao carregar nele.

**Approach:** Quando `!comSessao`, substituir o `<button type="submit">` da `.m-consulta__barra` por um `<a href={hrefEntrada} className="m-button m-button--primary m-consulta__botao" data-consulta-entrar>{t("consulta.entrar")}</a>` (chave já existente em `pt`, `en` e `es`), usando `escreverEscolha` para construir `/entrar?destino=/consultar?servicos=...` com os identificadores selecionados preservados.

## Boundaries & Constraints

**Always:** `INV-1` (leitura isolada), `INV-2` (escrita isolada), `INV-3` (sem acesso cruzado), `INV-6` (interface trilíngue em `pt`, `en`, `es`), `INV-7` (traduções mantidas no código e revistas). Implementar no worktree `worktrees/story-7-3-e07` (branch `story-7-3-e07` a partir de `main`, conforme `AGENTS.md`).

**Never:** Não alterar o desvio de `E01-REQ-39` nem o contrato de `consulta_criar` ou a marcação `?servicos=` na URL. Não tocar na composição do pedido, total ou Pix (AD-22). Não implementar o anúncio em região viva do regresso (pertence à S4 / `E07-REQ-11`). Não remover nenhum worktree sem confirmação explícita do utilizador.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|---|
| E07-REQ-08 | `/consultar` aberto sem sessão | `comSessao = false`, 0 ou mais serviços marcados | A barra mostra o link «Entrar e pedir o orçamento» (`[data-consulta-entrar]`) e nenhum botão que envie a consulta | Falha no teste se existir `<button type="submit">` na barra sem sessão |
| E07-REQ-09 | Sem sessão, dois serviços marcados | Clicar em «Entrar e pedir o orçamento» | A rota é `/entrar?destino=...` com destino `/consultar?servicos=<id1>,<id2>` contendo os dois identificadores | Falha no teste se o destino perder qualquer identificador |
| E07-REQ-10 | Regresso após entrar | Cliente entra depois do desvio com `?destino=/consultar?servicos=<id1>,<id2>` | Devolvido a `/consultar` com os dois serviços marcados e a contagem a dizer `2 serviços escolhidos` | Falha no teste se a escolha ou contagem não regressarem |
| E07-REQ-08 | Com sessão | `comSessao = true` | A barra mantém `<button type="submit">` («Fazer consulta») e o comportamento de envio atual | Testes existentes de `consulta.test.tsx` permanecem verdes |
| INV-6, INV-7 | Barra nas três línguas | `/consultar` sem sessão em `pt`, `en` e `es` | O texto de `consulta.entrar` aparece traduzido na língua escolhida a partir de `lib/i18n` | `e2e/idioma.spec.ts` falha se faltar tradução ou ficar preso em português |

</frozen-after-approval>

## Code Map

- `components/consulta/consulta.tsx` -- Barra `.m-consulta__barra` (~L383-411), cálculo de `outrosDaEscolha` e uso de `escreverEscolha` (~L118-137 e ~L310-322). Manter o fluxo com sessão (`comSessao === true`), `consulta_criar` e o recibo intactos.
- `lib/dominio/catalogo.ts` -- Reutilizar `escreverEscolha` para gerar `?servicos=<id1>,<id2>`.
- `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts` -- A chave `consulta.entrar` já existe nas três línguas e em `CHAVES_DA_CONSULTA`. Sem alterações necessárias.
- `app/globals.css` -- `.m-button.m-button--primary.m-consulta__botao` (~L844-868) já garante altura mínima de 44 px e largura total em `390×844`. Sem alterações necessárias.
- `components/consulta/consulta.test.tsx` -- Testes unitários Vitest (atualizar bloco `Consulta — sem sessão`).
- `e2e/consultar.spec.ts` -- Testes Playwright da consulta (atualizar cenários sem sessão e cobrir `E07-REQ-08`, `E07-REQ-09`, `E07-REQ-10`).
- `e2e/idioma.spec.ts` -- Testes Playwright de idioma (adicionar verificação de `[data-consulta-entrar]` em `pt`, `en` e `es`).

## Tasks & Acceptance

**Execution:**
- [ ] Worktree -- Criar `worktrees/story-7-3-e07` (branch `story-7-3-e07` a partir de `main`) -- Cumpre a regra de worktrees em `AGENTS.md`.
- [x] `components/consulta/consulta.tsx` -- Calcular `const busca = escreverEscolha({ incluiCriacao: true, servicos: [...selecao] }, outrosDaEscolha).replaceAll("%2C", ",")` e `const hrefEntrada = \`/entrar?destino=\${encodeURIComponent(\`/consultar\${busca}\`)}\`` (exatamente como o `onSubmit` já faz em ~L311-320). Nota: `incluiCriacao: true` é intencional aqui porque `/consultar` não tem livro (só serviços consultáveis/pacotes) e serve apenas para omitir `?livro=0` ao reutilizar `escreverEscolha` da composição. Quando `!comSessao`, renderizar `<a href={hrefEntrada} className="m-button m-button--primary m-consulta__botao" data-consulta-entrar>{t("consulta.entrar")}</a>` em vez do `<button type="submit">` -- Cumpre E07-REQ-08 e E07-REQ-09 mantendo o comportamento com sessão intacto.
- [x] `components/consulta/consulta.test.tsx` -- Atualizar testes de `comSessao: false` para 0 e 2 serviços marcados (ausência de botão de envio, link «Entrar e pedir o orçamento» com `href` correto contendo os identificadores na URL) e confirmar regressão com sessão -- Cobre a I/O Matrix em nível unitário.
- [x] `e2e/consultar.spec.ts` -- Atualizar testes sem sessão para `E07-REQ-08` (nenhum botão de envio, link «Entrar e pedir o orçamento»), `E07-REQ-09` (dois serviços marcados preservados na URL de `/entrar?destino=...`) e `E07-REQ-10` (regresso após login com os dois serviços marcados e contagem «2») -- Cumpre E07-REQ-08..10 no browser.
- [x] `e2e/idioma.spec.ts` -- Verificar que `[data-consulta-entrar]` acompanha o idioma em `pt`, `en` e `es` -- Cumpre INV-6 e INV-7.
- [x] Verificação -- Correr `npx vitest run components/consulta/consulta.test.tsx`, `npm run lint`, `npx tsc --noEmit` e `npx playwright test e2e/consultar.spec.ts e2e/idioma.spec.ts` -- Valida todos os critérios e invariantes.

**Acceptance Criteria:**
- E07-REQ-08: IF um visitante sem sessão abrir `/consultar`, THEN the system shall mostrar na barra «Entrar e pedir o orçamento» e nenhum botão que envie a consulta.
- E07-REQ-09: WHEN o visitante carregar em «Entrar e pedir o orçamento» com dois serviços marcados, the system shall levá-lo a `/entrar?destino=/consultar` com os dois identificadores na URL.
- E07-REQ-10: WHEN o cliente entrar depois desse desvio, the system shall devolvê-lo a `/consultar` com os dois serviços marcados e a contagem a dizer dois.
- INV-6, INV-7: WHEN `/consultar` abrir sem sessão em PT, EN ou ES, the system shall exibir o texto de `consulta.entrar` na língua escolhida a partir do catálogo em `lib/i18n`.

## Implementation Notes

## Plan Change Log

- `2026-12-24`: Explicitado `encodeURIComponent(\`/consultar\${busca}\`)` na construção de `hrefEntrada` (igual ao `onSubmit` existente) e documentado que `incluiCriacao: true` é intencional em `/consultar` por não haver livro na consulta (apenas serviços consultáveis/pacotes), servindo para omitir `?livro=0` ao reutilizar `escreverEscolha`.

## Review Triage Log

| Finding | Location | Verdict | Evidence | Route |
|---|---|---|---|---|
| `E07-REQ-10` uses `page.goto(destino)` instead of completing login on `/entrar?destino=...` | `e2e/consultar.spec.ts:106-110` | `low` | `e2e/consultar.spec.ts` runs without an authenticated session fixture; `page.goto(destino)` validates URL restoration of both checked services and `2 serviços escolhidos`, while the full post-login redirect requires a seeded auth session. | `defer` |
| Replacing REQ-38 bar test removed Playwright coverage for authenticated submit button | `e2e/consultar.spec.ts:43-58` | `false` | `e2e/consultar.spec.ts` runs without a session, so the authenticated `<button type="submit">` is no longer rendered there under `E07-REQ-08`. Authenticated bar behavior (`comSessao: true`) remains covered by Vitest in `components/consulta/consulta.test.tsx` (18/18 passing). | reject |

## Verification

**Commands:**
- `npx vitest run components/consulta/consulta.test.tsx` -- expected: todos os testes passam.
- `npm run lint` -- expected: 0 erros.
- `npx tsc --noEmit` -- expected: 0 erros.
- `npx playwright test e2e/consultar.spec.ts e2e/idioma.spec.ts` -- expected: testes da consulta e idioma passam.

**Manual checks (if no CLI):**
- Abrir `/consultar` sem sessão, escolher dois serviços, carregar em «Entrar e pedir o orçamento», entrar e confirmar os dois serviços ainda marcados e contados.

## Code Review

### 2026-12-24

**Code review complete.** 1 `decision-needed`, 4 `patch`, 0 `defer`, 2 rejected. (Note: `edge-case-hunter` returned empty.)

- [x] [Review][Decision] `E07-REQ-10` test bypasses `/entrar` form state and post-login redirect — `e2e/consultar.spec.ts:80-111` reads `destino` from `page.url()` and calls `page.goto(destino)` directly without asserting `input[name="destino"]` on `/entrar` and without executing a session-backed login round-trip. Options: (1) Assert `input[name="destino"]` has value `destino` on `/entrar` in `e2e/consultar.spec.ts` (keeps suite no-DB) and defer the full authenticated login round-trip; (2) Add a session-backed E2E test in `e2e/consultar.spec.ts` that signs in on `/entrar?destino=...` and verifies the automatic redirect back to `/consultar`. Recommended: Option 1 — strengthens `e2e/consultar.spec.ts` without introducing DB/auth seeding into a no-DB spec.
- [x] [Review][Patch] Duplicated `!comSessao` URL calculation in `onSubmit` vs `hrefEntrada` [components/consulta/consulta.tsx:251-256, 314-328]
- [x] [Review][Patch] Stale comments describing old unauthenticated submit behavior [components/consulta/consulta.tsx:37, 391-393]
- [x] [Review][Patch] Missing unit test cases for unchecking services and `outros` params in `hrefEntrada` [components/consulta/consulta.test.tsx:386-419]
- [x] [Review][Patch] Missing E2E check for `[data-sem-sessao]` and `href` across locales [e2e/idioma.spec.ts:62-79]

#### Rejected
- Plain `<a>` used instead of Next.js `<Link>` [components/consulta/consulta.tsx:419] — false: `<a href="/entrar">` is already the established pattern in this component (line 272) and the plan explicitly specifies `<a href={hrefEntrada} ...>`.
- Lost E2E coverage for authenticated submit button states (REQ-38) [e2e/consultar.spec.ts:43-58] — false: `e2e/consultar.spec.ts` runs without a session, where `<button type="submit">` is no longer rendered under `E07-REQ-08`; authenticated bar states remain covered by Vitest in `components/consulta/consulta.test.tsx`.
