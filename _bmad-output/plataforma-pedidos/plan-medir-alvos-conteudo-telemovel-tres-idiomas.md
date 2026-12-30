---
title: 'Medir alvos e conteúdo em telemóvel nos três idiomas'
type: feature
ticket: ''
created: '2026-12-29'
status: done
baseline_revision: ''
route: full
route_source: auto
risk: medium
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - e2e/alvos.spec.ts
  - e2e/idioma.spec.ts
  - playwright.config.mts
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A varredura de alvos em telemóvel (`e2e/alvos.spec.ts`) já cobre `/entrar` e `/consultar` em `pt`, `en` e `es` a 390×844, mas os submodos de `/entrar` («Esqueci minha senha», «Já tenho conta») e as checagens de corte/rolagem horizontal a 320 px só são medidos em `pt`. Falta confirmar e garantir que todos os alvos tocáveis (≥ 44 px) e o conteúdo em telemóvel (390 px e 320 px) passam nos três idiomas (`pt`, `en`, `es`).

**Approach:** Estender `e2e/alvos.spec.ts` para medir os submodos de `/entrar` e as verificações de 320 px nos três idiomas (`pt`, `en`, `es`), executar `npx playwright test e2e/alvos.spec.ts --project=telemovel-390` e corrigir apenas eventuais falhas reais de alvo mínimo ou overflow encontradas.

## Boundaries & Constraints

**Always:**
- Todos os alvos interativos visíveis (exceto exceções já declaradas em `e2e/alvos.spec.ts`: `.m-lang__bandeira` decorativa, inputs de texto/email/password/tel/checkbox/file, `.visually-hidden`, `.sr-only`) devem medir ≥ 44 px de largura e altura a 390×844.
- Sem rolagem horizontal (`scrollWidth <= innerWidth`) e sem sobreposição entre `.m-lang__botao` a 320 px em `pt`, `en` e `es`.
- Preservar integralmente a identidade visual, paleta, tipografia e espaçamentos do design system.

**Never:**
- Não alterar ficheiros sagrados (`.env*`, `migrations/*`, configs de produção, contratos de API, CI/CD).
- Não remover ou enfraquecer as asserções existentes em `e2e/alvos.spec.ts`.
- Não alterar `worktrees/` nem executar `git worktree remove`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| UX-01 | `/entrar` em 390×844 (`pt`, `en`, `es`) | Cookie `lang` = `pt`/`en`/`es` | Todos os alvos visíveis ≥ 44 px e 3 `.m-lang__bandeira` com `aria-hidden="true"` | Falha lista seletor, texto, largura e altura |
| UX-02 | `/entrar` submodos em 390×844 (`pt`, `en`, `es`) | Painel «Esqueci minha senha» aberto; modo «Já tenho conta» | Todos os alvos visíveis ≥ 44 px nos 3 idiomas | Falha lista alvos abaixo de 44 px |
| UX-03 | `/entrar` e `/consultar` a 320 px (`pt`, `en`, `es`) | Viewport `320×640`, cookie `lang` = `pt`/`en`/`es` | `scrollWidth <= innerWidth` e sem sobreposição entre `.m-lang__botao` | Falha reporta largura e coordenadas |

</frozen-after-approval>

## Code Map

- `e2e/alvos.spec.ts` -- Suite Playwright de medição de alvos tocáveis (≥ 44 px) e overflow a 320 px para `/entrar` e `/consultar`.
- `playwright.config.mts` -- Configura o projecto `telemovel-390` (Pixel 7, `390×844`) e o `webServer` em `127.0.0.1:3100`.
- `e2e/idioma.spec.ts` -- Referência dos textos localizados em `pt`, `en` e `es` para `/entrar` e `/consultar`.

## Tasks & Acceptance

**Execution:**
- [x] `e2e/alvos.spec.ts` -- Parametrizar os testes do painel «Esqueci minha senha», modo «Já tenho conta» e as checagens de 320 px (`/entrar` e `/consultar`) por `lang` em `["pt", "en", "es"]` -- Garante cobertura de alvos e conteúdo nos três idiomas.
- [x] Execução e triagem -- Correr `npx playwright test e2e/alvos.spec.ts --project=telemovel-390` -- Mede o estado real em telemóvel nos três idiomas.
- [x] Correções pontuais (se houver falhas) -- Ajustar apenas os estilos/componentes que falharem na medição (≥ 44 px ou overflow a 320 px), mantendo o design system -- Fecha eventuais regressões sem alterar comportamento.
- [x] Revalidação -- Voltar a correr `npx playwright test e2e/alvos.spec.ts --project=telemovel-390` -- Confirma que todos os testes passam.

**Acceptance Criteria:**
- UX-01: WHEN `/entrar` e `/consultar` são abertos em `pt`, `en` e `es` a `390×844`, the system shall apresentar todos os alvos visíveis com pelo menos 44 px.
- UX-02: WHEN o painel «Esqueci minha senha» e o modo «Já tenho conta» são abertos em `/entrar` em `pt`, `en` e `es` a `390×844`, the system shall apresentar todos os alvos visíveis com pelo menos 44 px.
- UX-03: WHEN `/entrar` e `/consultar` são abertos em `pt`, `en` e `es` a `320×640`, the system shall evitar rolagem horizontal e sobreposição entre botões de idioma.

## Implementation Notes

- Primeira execução (`telemovel-390`): 6/18 passaram (todas as verificações de `320×640` em `pt`, `en` e `es` passaram sem rolagem horizontal nem sobreposição); 12/18 falharam apenas por causa do `<Link>` do logo em `components/chrome/chrome.tsx` (`a.flex.items-center`, `45.3–48.3 × 26 px`).
- Correção aplicada em `components/chrome/chrome.tsx`: adicionadas as classes `min-h-11 min-w-11` ao `<Link>` do logo, preservando o tamanho visual da imagem.
- Revalidação (`npx playwright test e2e/alvos.spec.ts --project=telemovel-390`): **18 passed (30.3s)**.

## Plan Change Log

## Review Triage Log

## Verification

**Commands:**
- `npx playwright test e2e/alvos.spec.ts --project=telemovel-390` -- expected: todos os testes em `pt`, `en` e `es` passam sem alvos < 44 px e sem overflow a 320 px.
