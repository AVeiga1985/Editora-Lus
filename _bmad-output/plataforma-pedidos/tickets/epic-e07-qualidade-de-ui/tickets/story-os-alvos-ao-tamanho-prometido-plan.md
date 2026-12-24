---
title: 'Os alvos ao tamanho prometido'
type: feature
ticket: '1'
created: '2026-12-24'
status: built
baseline_revision: '4b0c8e6'
route: full
route_source: auto
risk: high
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/targets.md
  - playwright.config.mts
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E07-REQ-01, E07-REQ-02, E07-REQ-03, E07-REQ-04, E07-REQ-05, INV-6, INV-7

**Problem:** O botão quieto (`.m-button--quiet`, 36 px), os botões de bandeira do seletor de idioma (`.m-lang__botao`, 34×26 px), as ligações secundárias da entrada («Já tenho conta», «Esqueci minha senha», `[data-ponte]`) e o rótulo do comprovante (`[data-comprovante="escolher"]`, hoje estilizado como botão padrão em vez de quieto) violam o piso de 44 px de alvo no telemóvel (R6 da auditoria de UX), sem teste e2e automatizado que impeça regressões.

**Approach:** Elevar `.m-button--quiet` para altura ≥ 44 px, `.m-lang__botao` para ≥ 44×44 px (mantendo a bandeira decorativa a 16×11 px), converter `[data-comprovante="escolher"]` para `.m-button--quiet`, dar altura ≥ 44 px às ligações secundárias da entrada e da ponte, alinhar `DESIGN.md` e `EXPERIENCE.md` do E01, e adicionar `e2e/alvos.spec.ts` para varrer todos os alvos tocáveis visíveis a 390×844 conforme `targets.md`.

## Boundaries & Constraints

**Always:** `INV-6` (interface trilíngue em pt/en/es conforme escolha do utilizador), `INV-7` (traduções mantidas no código e revistas). Todo o trabalho de implementação decorre num worktree próprio em `worktrees/story-7-1-e07` (regra do projeto em `AGENTS.md`).

**Never:** Não alterar a aparência do botão principal de 44 px, o desenho da bandeira decorativa (16×11 px / `aria-hidden="true"`), nem a marcação da escolha na URL (`?servicos=`). Não alterar o comportamento do catálogo fechado nem o foco de teclado do catálogo (coberto pela S2, ref `7.2`). Não alterar a lógica de composição do pedido, total, Pix, aviso de pagamento ou a ponte `/consultar`. Não adicionar varredura de `/consultar` inteiro nesta história (coberto pela S4, ref `7.4`). Não remover nenhum worktree sem confirmação explícita do utilizador.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|---|
| E07-REQ-01 | Botão quieto em `/entrar` e `/perfil` | Viewport 390×844, `.m-button--quiet` visível | `getBoundingClientRect().height >= 44` | Falha no e2e nomeando o seletor e dimensões medidas |
| E07-REQ-02 | Rótulo do comprovante como botão quieto | Pedido pendente em `/entrar` a 390×844, `[data-comprovante="escolher"]` | Usa `.m-button.m-button--quiet`, altura ≥ 44 px, `setInputFiles` continua a carregar PDF | Falha no e2e se altura < 44 ou upload quebrar |
| E07-REQ-03 | Botões de idioma nas três línguas | Chrome 390×844 em `pt`, `en`, `es`, `.m-lang__botao` | Cada botão mede ≥ 44×44 px; `.m-lang__bandeira` mantém `aria-hidden="true"` | Falha no e2e se largura ou altura < 44 |
| E07-REQ-04 | Ligações secundárias e ponte | `/entrar` sem sessão e com sessão a 390×844 (e checagem adicional a 320 px sem corte) | «Já tenho conta», «Esqueci minha senha» e `[data-ponte]` medem ≥ 44 px de altura | Falha no e2e se altura < 44 |
| E07-REQ-05 | Varredura geral de alvos visíveis | `e2e/alvos.spec.ts` sobre `a, button, input, select, textarea, [tabindex]` visíveis a 390×844 | Passa quando todos ≥ 44×44 ou exceção declarada em `targets.md`; falha e nomeia qualquer novo alvo < 44 | Relatório detalhado com tag, texto/aria-label, seletor e `width×height` |
| INV-6, INV-7 | Interface trilíngue preservada | `/entrar`, `/consultar`, `/perfil` em `pt`, `en`, `es` | Textos da barra, ligações, seletor de idioma e comprovante permanecem traduzidos | `e2e/idioma.spec.ts` falha se houver regressão |

</frozen-after-approval>

## Code Map

- `app/globals.css` -- `.m-button--quiet` (L174-179, hoje `min-height: 36px; padding: 8px 12px`), `.m-lang__botao` (L373-413, hoje `min-width: 34px; min-height: 26px`), `.m-ponte` (L544-548), `.m-label` (L93-101), `.m-field__hint` (L244-251). Não alterar `.m-button` (L131-160) nem `.m-button--primary` (L162-172).
- `components/pedido/campo-comprovante.tsx` -- `<label htmlFor="comprovante" className="m-button self-start" data-comprovante="escolher">` (L264-271): mudar para `m-button m-button--quiet self-start`.
- `components/entrada/formulario.tsx` -- Botões «Já tenho conta» / «Criar conta» (L273-279), «Esqueci minha senha» (L280-290) e «Fechar» em `#esqueci-painel` (L325-334): aplicar classe de alvo ≥ 44 px (`inline-flex min-h-11 items-center`).
- `components/compor/composicao.tsx` -- Ponte `<a className="m-field__hint underline" href="/consultar" data-ponte>` (L465-470): aplicar alvo ≥ 44 px (`inline-flex min-h-11 items-center`).
- `components/chrome/chrome.tsx` & `components/chrome/sair.tsx` -- Links/botões do chrome (`/perfil` em `chrome.tsx:69,84` e `Sair` em `sair.tsx:26-28`) para garantir que não falham na varredura geral quando autenticados.
- `e2e/alvos.spec.ts` -- Novo teste Playwright que varre todos os elementos interativos visíveis a 390×844 (`telemovel-390`) nas superfícies públicas (`/entrar` em `pt`/`en`/`es`, «Já tenho conta», «Esqueci minha senha», `[data-ponte]`, `.m-lang__botao`, `.m-button--quiet`) e executa checagem objetiva a 320 px (`scrollWidth <= innerWidth` e sem sobreposição horizontal entre `.m-lang__botao`).
- `e2e/pagamento.spec.ts` -- Adicionar asserções curtas no pedido pendente existente: `[data-comprovante="escolher"]` usa `.m-button--quiet` e mede altura ≥ 44 px antes do `setInputFiles` (cumpre E07-REQ-02 sem duplicar setup de sessão nem usar `test.fixme`).
- `e2e/conta.spec.ts` -- Adicionar asserções curtas na sessão existente para `/perfil` e ação `Sair` no chrome (altura ≥ 44 px), fechando a cobertura autenticada sem duplicar setup de sessão.
- `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md` -- Atualizar L78, L176 e L186 (botão quieto 44 px; `lang-pick` botão 44×44 com bandeira decorativa).
- `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md` -- Atualizar L266 (`Alvo`: 44×44 nos botões de bandeira, bandeira decorativa).

## Tasks & Acceptance

**Execution:**
- [ ] `app/globals.css` -- Elevar `.m-button--quiet` para `min-height: 44px` e `.m-lang__botao` para `min-width: 44px; min-height: 44px` mantendo `.m-lang__bandeira` a 16×11 px -- Cumpre E07-REQ-01 e E07-REQ-03 sem alterar o botão principal nem a bandeira decorativa.
- [ ] `components/pedido/campo-comprovante.tsx` -- Alterar `[data-comprovante="escolher"]` para `className="m-button m-button--quiet self-start"` -- Cumpre E07-REQ-02 mantendo o `setInputFiles` funcional.
- [ ] `components/entrada/formulario.tsx`, `components/compor/composicao.tsx`, `components/chrome/chrome.tsx`, `components/chrome/sair.tsx` -- Garantir altura ≥ 44 px (`inline-flex min-h-11 items-center`) em «Já tenho conta», «Esqueci minha senha», «Fechar», `[data-ponte]` e ações do chrome -- Cumpre E07-REQ-04 e evita falhas na varredura geral.
- [ ] `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md` & `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md` -- Atualizar as linhas de botão quieto (44 px) e `lang-pick` / `Alvo` (botão 44×44, bandeira decorativa) -- Alinha os documentos de design com a decisão de 2026-12-14.
- [ ] `e2e/alvos.spec.ts` -- Criar teste Playwright que varre todos os elementos tocáveis visíveis a 390×844 nas superfícies públicas (`/entrar` em `pt`/`en`/`es`, «Já tenho conta», «Esqueci minha senha», `[data-ponte]`, `.m-lang__botao`, `.m-button--quiet`) validando `targets.md`, mais checagem a 320 px (`scrollWidth <= innerWidth` e sem sobreposição entre `.m-lang__botao`) -- Cumpre E07-REQ-01, E07-REQ-03, E07-REQ-04 e E07-REQ-05 no fluxo público.
- [ ] `e2e/pagamento.spec.ts` & `e2e/conta.spec.ts` -- Reaproveitar as sessões já existentes para validar `.m-button--quiet` e altura ≥ 44 px em `[data-comprovante="escolher"]` (antes do `setInputFiles`), `/perfil` e `Sair` no chrome -- Cumpre E07-REQ-02 e fecha a cobertura autenticada sem `test.fixme` nem seed duplicado.
- [ ] Verificação -- Correr `npx playwright test e2e/alvos.spec.ts e2e/idioma.spec.ts e2e/entrada.spec.ts e2e/pagamento.spec.ts e2e/conta.spec.ts --project=telemovel-390`, `npm run lint`, `npx tsc --noEmit`, e confirmar layout a 320 px sem cortes -- Valida todos os requisitos e invariantes.

**Acceptance Criteria:**
- E07-REQ-01: WHEN `/entrar` ou `/perfil` é renderizado a 390×844, the system shall dar a cada `.m-button--quiet` visível altura ≥ 44 px.
- E07-REQ-02: WHEN o bloco de comprovante está aberto a 390×844, the system shall renderizar `[data-comprovante="escolher"]` com `.m-button--quiet` e altura ≥ 44 px mantendo o upload de PDF funcional.
- E07-REQ-03: WHEN o chrome é renderizado a 390×844 nas três línguas (`pt`, `en`, `es`), the system shall dar a cada `.m-lang__botao` dimensões ≥ 44×44 px com `.m-lang__bandeira` decorativa (`aria-hidden="true"`).
- E07-REQ-04: WHEN `/entrar` é renderizado sem sessão e com sessão a 390×844, the system shall dar altura ≥ 44 px a «Já tenho conta», «Esqueci minha senha» e `[data-ponte]`.
- E07-REQ-05: WHEN `e2e/alvos.spec.ts` corre em `telemovel-390`, the system shall varrer todas as ações tocáveis visíveis e falhar nomeando qualquer ação fora das exceções de `targets.md` abaixo de 44×44 px.
- INV-6, INV-7: WHEN `/entrar`, `/consultar` e `/perfil` abrem em `pt`, `en` e `es`, the system shall manter todas as traduções intactas.

## Implementation Notes

- Implementação feita no worktree `worktrees/story-7-1-e07` (branch `story-7-1-e07`, base `4b0c8e6`).
- `npm run lint`: 0 erros.
- `npx next typegen` + `npx tsc --noEmit`: 0 erros.
- Playwright E2E (`telemovel-390`): o `next dev` no worktree falhou ao arrancar (`ENOENT: .next/dev/server/pages/_app/build-manifest.json`), pelo que a execução de `e2e/alvos.spec.ts`, `e2e/idioma.spec.ts`, `e2e/entrada.spec.ts`, `e2e/pagamento.spec.ts` e `e2e/conta.spec.ts` ficou pendente para correr num ambiente onde o `next dev` arranque normalmente.
- `worktrees/story-7-1-e07` mantido intacto (sem merge nem remoção).

## Plan Change Log

- `2026-12-24` (Party Mode): Substituído `test.fixme` para rotas autenticadas por asserções curtas (altura ≥ 44 px / `.m-button--quiet`) em `e2e/pagamento.spec.ts` (`[data-comprovante="escolher"]`) e `e2e/conta.spec.ts` (`/perfil` e `Sair`), mantendo `e2e/alvos.spec.ts` independente de seed/sessão. Adicionada checagem objetiva a 320 px (`scrollWidth <= innerWidth` e sem sobreposição entre `.m-lang__botao`).

## Review Triage Log

## Design Notes

- `.m-lang__bandeira` mantém `width: 16px; height: 11px` e `aria-hidden="true"`, enquanto `.m-lang__botao` sobe para `min-width: 44px; min-height: 44px` (sem pseudo-elementos `::after` sobrepostos). A 320 px de largura, 3 botões de 44 px (132 px + gap) mais o alternador de tema (44 px) devem caber no cabeçalho sem cortar a coluna nem sobrepor botões vizinhos (`e2e/alvos.spec.ts` verifica `scrollWidth <= innerWidth` e ausência de sobreposição entre `.m-lang__botao`).
- Estratégia de testes dividida para evitar duplicação de sessão/seed e eliminar `test.fixme`: `e2e/alvos.spec.ts` cobre todas as superfícies públicas (`/entrar` em `pt`/`en`/`es`, formulário «Já tenho conta», painel «Esqueci minha senha», `[data-ponte]`, `.m-lang__botao`, `.m-button--quiet`) e a checagem de 320 px; `e2e/pagamento.spec.ts` valida `[data-comprovante="escolher"]` (`.m-button--quiet` e altura ≥ 44 px antes do `setInputFiles`); `e2e/conta.spec.ts` valida os alvos autenticados do chrome (`/perfil` e `Sair`).

## Verification

**Commands:**
- `npx playwright test e2e/alvos.spec.ts --project=telemovel-390` -- expected: todos os testes ativos passam sem alvos abaixo de 44 px e sem corte/sobreposição a 320 px.
- `npx playwright test e2e/pagamento.spec.ts e2e/conta.spec.ts --project=telemovel-390` -- expected: asserções de altura ≥ 44 px e `.m-button--quiet` passam nas rotas autenticadas (`/perfil`, `Sair` e `[data-comprovante="escolher"]`).
- `npx playwright test e2e/idioma.spec.ts e2e/entrada.spec.ts --project=telemovel-390` -- expected: todas as asserções de idioma e entrada passam.
- `npm run lint` e `npx tsc --noEmit` -- expected: 0 erros.

**Manual checks (if no CLI):**
- Abrir `/entrar` a 390 px e a 320 px (com sessão e pedido pendente, se disponível) e confirmar que nenhum alvo fica abaixo de 44×44 e a coluna não corta horizontalmente.

## Code Review

### 2026-12-24

**Code review complete.** 2 `decision-needed`, 7 `patch`, 0 `defer`, 1 rejected.

- [x] [Review][Decision] E07-REQ-02 (`[data-comprovante="escolher"]`) assertions live inside a skipped `test.fixme` [e2e/pagamento.spec.ts:113-118] — Resolved: option 1 (added active Vitest component test in `components/pedido/painel.test.tsx`).
- [x] [Review][Decision] Authenticated chrome targets (`/perfil`, `Sair`) have no active e2e verification [e2e/conta.spec.ts] — Resolved: option 1 (added active Vitest component test in `components/chrome/sair.test.tsx`).
- [x] [Review][Patch] Playwright E2E suite was never executed (`next dev` failed in worktree) and plan tasks remain unchecked [story-os-alvos-ao-tamanho-prometido-plan.md]
- [x] [Review][Patch] `e2e/alvos.spec.ts` bypasses 44 px width check for non-language controls and short buttons (`Sair`, `/perfil`, `Fechar`) lack `min-w-11` [e2e/alvos.spec.ts:56-58, components/chrome/sair.tsx:30, components/chrome/chrome.tsx:77, components/entrada/formulario.tsx:325-334]
- [x] [Review][Patch] `e2e/alvos.spec.ts` general sweep omits `label[for]` controls (`label.m-caixa`, `[data-comprovante="escolher"]`) [e2e/alvos.spec.ts:24-50]
- [x] [Review][Patch] `e2e/alvos.spec.ts` does not exercise «Já tenho conta» login mode or assert presence of `[data-ponte]` / `.m-button--quiet` [e2e/alvos.spec.ts:84-126]
- [x] [Review][Patch] Hardcoded `http://127.0.0.1:3100` origin in `e2e/alvos.spec.ts` `addCookies` instead of `baseURL` [e2e/alvos.spec.ts:88,116,130]
- [x] [Review][Patch] `.m-lang__bandeira` loop can pass vacuously if 0 flags match (missing `toHaveCount(3)`) [e2e/alvos.spec.ts:101-105]
- [x] [Review][Patch] 320 px overlap check in `e2e/alvos.spec.ts` false-fails if `.m-lang__botao` wraps to a second line [e2e/alvos.spec.ts:149-154]

#### Rejected
- **320 px layout test only checks overlap among `.m-lang__botao` siblings** (`blind-hunter`, `e2e/alvos.spec.ts:142-154`): `low` — `scrollWidth <= innerWidth` already guards horizontal overflow; checking every adjacent chrome control adds complexity for a rare case.
