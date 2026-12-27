---
title: 'Quem volta vê o que escolheu'
type: feature
ticket: '4'
created: '2026-12-26'
status: built
baseline_revision: '2c12dba'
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

**Traces:** E07-REQ-11, E07-REQ-05, INV-1, INV-2, INV-3, INV-6, INV-7

**Problem:** Após o desvio de `E01-REQ-39`, quem volta a `/consultar` com `?servicos=` na URL encontra as caixas marcadas, mas nenhuma região viva anuncia quais serviços foram repostos; além disso, `e2e/alvos.spec.ts` ainda não varre `/consultar`.

**Approach:** Adicionar a chave i18n `consulta.retorno.anuncio` nas três línguas (`pt`, `en`, `es`) e renderizar uma região viva (`role="status"` `aria-live="polite"`, `[data-anuncio-retorno]`) junto à contagem em `.m-consulta__barra` anunciando os nomes dos serviços repostos quando `escolhidos.length > 0` na carga inicial (vazia quando não há escolha na URL), e estender `e2e/alvos.spec.ts` para varrer `/consultar` a `390×844` (e checar `320 px`) além de `/entrar`.

## Boundaries & Constraints

**Always:** `INV-1` (leitura isolada), `INV-2` (escrita isolada), `INV-3` (sem acesso cruzado), `INV-6` (interface trilíngue em `pt`, `en`, `es`), `INV-7` (traduções mantidas no código e revistas). Implementar direto na branch `main` (sem criar worktree `worktrees/story-7-4-e07`, por decisão explícita do utilizador).

**Never:** Não alterar a marcação `?servicos=` na URL nem a contagem das caixas (já entregues na S3). Não anunciar nada na primeira carga de `/consultar` sem escolha na URL. Não tocar na composição do pedido, total ou Pix (AD-22). Não implementar foco no recibo nem alerta de erro de envio (pertencem à S5 / `E07-REQ-12..15`). Não remover nenhum worktree sem confirmação explícita do utilizador.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|---|
| E07-REQ-11 | Regresso a `/consultar` com escolha na URL | `escolhidos = [id1, id2]`, `recibo = null` | `[data-anuncio-retorno]` (`role="status"`, `aria-live="polite"`) anuncia os nomes dos serviços repostos na língua ativa | Nomes resolvidos via `nomesPintados`; ids ausentes são ignorados |
| E07-REQ-11 | Abertura de `/consultar` sem escolha na URL | `escolhidos = []`, `recibo = null` | `[data-anuncio-retorno]` existe mas fica vazio (`""`), sem anunciar serviços | Nenhum anúncio espúrio na carga inicial |
| E07-REQ-11 | Pedir outra consulta após recibo | `pedirOutra()` chamado | `anuncioRetorno` limpo para `""` ao voltar à lista vazia | Não re-anuncia serviços de uma visita anterior |
| E07-REQ-05 | Varredura de alvos em `/consultar` e `/entrar` a `390×844` | `e2e/alvos.spec.ts --project=telemovel-390` em `pt`, `en`, `es` | Todas as ações visíveis (incluindo `label.m-servico`, `.m-consulta__barra [data-consulta-entrar]`, `.m-button--quiet`, `.m-lang__botao`) medem `≥ 44 px`, com exceções de `targets.md` | Teste falha listando seletor, texto e dimensões de qualquer alvo `< 44 px` |
| INV-6, INV-7 | Anúncio de retorno nas três línguas | `/consultar?servicos=<id1>,<id2>` em `pt`, `en`, `es` | `[data-anuncio-retorno]` apresenta o texto traduzido de `consulta.retorno.anuncio` com os nomes dos serviços na língua escolhida | `e2e/idioma.spec.ts` falha se faltar tradução ou ficar em português |

</frozen-after-approval>

## Code Map

- `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts` -- Adicionar a chave `"consulta.retorno.anuncio"` com placeholder `{servicos}` nas três línguas (`pt`: `"Escolha reposta: {servicos}."`, `en`: `"Selection restored: {servicos}."`, `es`: `"Elección restaurada: {servicos}."`).
- `lib/i18n/index.ts` -- Incluir `"consulta.retorno.anuncio"` em `CHAVES_DA_CONSULTA` (~L319-362).
- `components/consulta/consulta.tsx` -- Inicializar estado `anuncioRetorno` como `""`, preencher via `useEffect` pós-hidratação quando `!recibo && nomesRepostos.length > 0` (para que leitores de ecrã anunciem a mutação), limpar em `alternar()` e em `pedirOutra()`, e renderizar `<p role="status" aria-live="polite" className="sr-only" data-anuncio-retorno>{anuncioRetorno}</p>` junto a `[data-contagem]` em `.m-consulta__barra` (~L402-415). Manter `[data-anuncio]` (recibo), `[data-contagem]` e `[data-consulta-entrar]` intactos.
- `components/consulta/consulta.test.tsx` -- Adicionar testes unitários cobrindo `E07-REQ-11` (com `escolhidos` preenchido, com `escolhidos` vazio, com 1 serviço, e após `pedirOutra()`).
- `e2e/consultar.spec.ts` -- Verificar `[data-anuncio-retorno]` preenchido com os dois nomes no regresso com `?servicos=<id1>,<id2>` e vazio numa visita sem `?servicos=`.
- `e2e/alvos.spec.ts` -- Incluir `label.m-servico` em `medirAlvosAbaixoDoPiso` e adicionar varredura de `/consultar` em `pt`, `en`, `es` a `390×844` e checagem de não-corte a `320 px`.
- `e2e/idioma.spec.ts` -- Verificar `[data-anuncio-retorno]` em `pt`, `en` e `es` ao abrir `/consultar?servicos=<id1>,<id2>`.

## Tasks & Acceptance

**Execution:**
- [x] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts` -- Adicionar `"consulta.retorno.anuncio"` nas três línguas e exportá-la em `CHAVES_DA_CONSULTA` -- Cumpre INV-6 e INV-7.
- [x] `components/consulta/consulta.tsx` -- Inicializar `anuncioRetorno` como `""`, preencher em `useEffect` pós-hidratação quando `!recibo && nomesRepostos.length > 0`, limpar em `alternar()` e `pedirOutra()`, e renderizar `<p role="status" aria-live="polite" className="sr-only" data-anuncio-retorno>{anuncioRetorno}</p>` junto à contagem em `.m-consulta__barra` -- Cumpre E07-REQ-11 sem alterar a marcação na URL nem o recibo.
- [x] `components/consulta/consulta.test.tsx` -- Cobrir `E07-REQ-11` (anúncio com 2 serviços, com 1 serviço, vazio sem escolha na URL, e limpo após `pedirOutra()`) -- Cobre a I/O Matrix em nível unitário.
- [x] `e2e/consultar.spec.ts` -- Verificar `[data-anuncio-retorno]` com os nomes dos serviços no regresso com `?servicos=` e vazio em `/consultar` sem escolha -- Cumpre E07-REQ-11 no browser.
- [x] `e2e/alvos.spec.ts` -- Adicionar `label.m-servico` à varredura e cobrir `/consultar` em `pt`, `en`, `es` a `390×844` (e `320 px` sem overflow) -- Cumpre E07-REQ-05 conforme `targets.md`.
- [x] `e2e/idioma.spec.ts` -- Verificar `[data-anuncio-retorno]` traduzido em `pt`, `en` e `es` com `?servicos=` na URL -- Cumpre INV-6 e INV-7.
- [x] Verificação -- Correr `npx vitest run components/consulta/consulta.test.tsx`, `npm run lint`, `npx tsc --noEmit`, e `npx playwright test e2e/alvos.spec.ts --project=telemovel-390` + `npx playwright test e2e/consultar.spec.ts e2e/idioma.spec.ts` -- Valida todos os critérios e invariantes.

**Acceptance Criteria:**
- E07-REQ-11: WHEN o cliente regressar a `/consultar` com a escolha da URL (`?servicos=`), the system shall anunciar os nomes dos serviços repostos numa região viva (`role="status"` `aria-live="polite"`).
- E07-REQ-11: WHEN `/consultar` abrir sem escolha na URL, the system shall manter a região viva de retorno vazia.
- E07-REQ-05: WHEN `e2e/alvos.spec.ts` correr em `telemovel-390` (`390×844`), the system shall validar que todas as ações visíveis de `/consultar` e `/entrar` medem `≥ 44 px`, respeitando as exceções de `targets.md`.
- INV-6, INV-7: WHEN `/consultar?servicos=` abrir em PT, EN ou ES, the system shall apresentar o anúncio de retorno na língua escolhida a partir do catálogo em `lib/i18n`.

## Implementation Notes

## Plan Change Log

- **2026-12-26 (Party Mode):**
  - `anuncioRetorno` passa a nascer vazio (`""`) e a ser preenchido num `useEffect` pós-hidratação quando `!recibo && nomesRepostos.length > 0`, para garantir mutação no DOM e anúncio real em leitores de ecrã (NVDA/VoiceOver).
  - `anuncioRetorno` também passa a ser limpo em `alternar()` (além de `pedirOutra()`), evitando que o anúncio antigo permaneça ativo após o utilizador alterar a seleção.
  - Removida a criação do worktree `worktrees/story-7-4-e07`: implementação autorizada direto na branch `main`.

## Review Triage Log

- `e2e/alvos.spec.ts:183-196` — `low` / `defer`: A varredura de `/consultar` em `e2e/alvos.spec.ts` mede o estado sem sessão (`[data-consulta-entrar]`), porque o ficheiro de teste ainda não tem fixture autenticada para renderizar o botão de envio `.m-consulta__barra .m-button` com sessão. O plano (`I/O & Edge-Case Matrix`) pediu explicitamente `[data-consulta-entrar]`; o botão com sessão fica para quando o harness E2E tiver sessão autenticada em `alvos.spec.ts`.

## Verification

**Commands:**
- `npx vitest run components/consulta/consulta.test.tsx` -- expected: todos os testes passam.
- `npm run lint` -- expected: 0 erros.
- `npx tsc --noEmit` -- expected: 0 erros.
- `npx playwright test e2e/alvos.spec.ts --project=telemovel-390` -- expected: todos os alvos de `/entrar` e `/consultar` passam.
- `npx playwright test e2e/consultar.spec.ts e2e/idioma.spec.ts` -- expected: todos os testes de consulta e idioma passam.

**Manual checks (if no CLI):**
- Entrar depois do desvio da S3 e confirmar que a região viva anuncia os dois serviços e que o anúncio não aparece numa visita sem escolha.

## Code Review

### 2026-12-26

**Code review complete.** 1 `decision-needed`, 6 `patch`, 0 `defer`, 4 rejected.

- [x] [Review][Defer] E2E checks E07-REQ-11 without session whereas ticket Verification table specifies "com sessão" [e2e/consultar.spec.ts] — deferred: component logic is session-agnostic and already unit-tested with comSessao: true.
- [x] [Review][Patch] Race condition between mount `requestAnimationFrame` and `alternar()`/`pedirOutra()` [components/consulta/consulta.tsx:115-130]
- [x] [Review][Patch] `pedirOutra()` clearing `anuncioRetorno` is not exercised by its unit test [components/consulta/consulta.test.tsx:469-478]
- [x] [Review][Patch] `anuncioRetorno` is not cleared in `pedir()` [components/consulta/consulta.tsx:167-215]
- [x] [Review][Patch] `nomesRepostos` does not deduplicate IDs and missing unknown-ID unit test [components/consulta/consulta.tsx:115-120]
- [x] [Review][Patch] `nome1`/`nome2` default to `""` without non-empty assertion [e2e/idioma.spec.ts:115-145]
- [x] [Review][Patch] `/consultar` at 320 px does not await `[data-consulta-entrar]` before measuring `scrollWidth` [e2e/alvos.spec.ts:198-212]

#### Rejected
- `R5` (`false`): `aria-live="polite"` is explicitly required by the plan's Acceptance Criteria and asserted by `consulta.test.tsx`; `role="status"` already implies `aria-atomic="true"`.
- `R7` (`low`): Toggling a checkbox clearing `[data-anuncio-retorno]` is already covered by unit test (`consulta.test.tsx:459-467`); adding E2E steps adds complexity for a minor/already-tested path.
- `R11` (`low`): Empty `## Implementation Notes` in the plan is cosmetic documentation with no code or test impact.
- `R13` (`low`): Authenticated submit-button target sweep on `/consultar` in `e2e/alvos.spec.ts` is already triaged and deferred in the plan's Review Triage Log.
