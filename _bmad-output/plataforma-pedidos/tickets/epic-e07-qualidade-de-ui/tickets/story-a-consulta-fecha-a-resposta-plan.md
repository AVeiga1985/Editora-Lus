---
title: 'A consulta fecha a resposta'
type: feature
ticket: '5'
created: '2026-12-26'
status: ready-for-dev
baseline_revision: '6b51b83f80012797a0f0b6c999ce53d58a21f734'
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
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E07-REQ-12, E07-REQ-13, E07-REQ-14, E07-REQ-15, INV-6, INV-7

**Problem:** Ao enviar uma consulta em `/consultar`, o recibo só recebe foco quando aberto por `?consulta=<id>` (e no container `<div data-consulta-recebida>`, não no título `<h1>`), e o alerta de erro (`role="alert"`, `[data-erro]`) não recebe foco automático quando o servidor recusa o envio ou ocorre falha de rede.

**Approach:** Em `components/consulta/consulta.tsx`, mover `inicioDoRecibo` (`tabIndex={-1}`) para `<h1 id="consulta-recebida-titulo">` com foco via `useEffect` sempre que `estado.nome === "recebida"`, e adicionar `alertaDeErro` (`tabIndex={-1}`) em `[data-erro]` (`role="alert"`) com foco via `useEffect` dependente de `[estado]` quando `estado.nome === "erro"`, mantendo a escolha marcada e a rota `/consultar` intactas.

## Boundaries & Constraints

**Always:** `INV-6` (interface trilíngue em `pt`, `en`, `es`), `INV-7` (traduções mantidas no código e revistas).

**Never:** Não alterar `actions/consultar.ts` nem a RPC `consulta_criar` (continua sendo a única escrita). Não limpar a escolha em caso de erro. Não alterar o texto «A registar…», as caixas bloqueadas nem o `aria-busy` do botão durante o envio. Não mudar a rota `/consultar` em falha de rede nem tocar no desvio `E01-REQ-39` sem sessão. Não remover nenhum worktree sem confirmação explícita do utilizador.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|---|
| E07-REQ-12 | Envio direto da consulta com sessão | `enviar()` resolve com `{ ok: true }` | Recibo aparece e `document.activeElement` é `#consulta-recebida-titulo` | N/A |
| E07-REQ-12 | Recibo aberto por `?consulta=<id>` | Prop `recibo` preenchida | `document.activeElement` é `#consulta-recebida-titulo` | N/A |
| E07-REQ-13, E07-REQ-14 | Recusa do servidor (sistema, vazia, inválido) | `enviar()` resolve com `{ ok: false, chave }` | `[data-erro]` (`role="alert"`) exibe o motivo na língua ativa, recebe foco ativo e mantém os serviços marcados | N/A |
| E07-REQ-15 | Falha de rede com sessão | `enviar()` rejeita (ou `page.route(...).abort()`) | `[data-erro]` (`role="alert"`) exibe `comum.erro.rede` na mesma rota `/consultar`, recebe foco ativo e mantém os serviços marcados | Permanece em `/consultar` |
| INV-6, INV-7 | Recibo e alerta em PT, EN e ES | `locale` em `pt`, `en`, `es` | Título do recibo e motivo do alerta aparecem na língua escolhida | N/A |

</frozen-after-approval>

## Code Map

- `components/consulta/consulta.tsx` -- Mover `inicioDoRecibo` (`useRef<HTMLHeadingElement>(null)`) para `<h1 id="consulta-recebida-titulo" tabIndex={-1}>` e disparar `focus()` em `useEffect` quando `estado.nome === "recebida"`. Adicionar `alertaDeErro` (`useRef<HTMLDivElement>(null)`) em `<div className="m-alert m-alert--acao mt-5" role="alert" data-erro tabIndex={-1}>` e disparar `focus()` em `useEffect` dependente de `[estado]` quando `estado.nome === "erro"`.
- `components/consulta/consulta.test.tsx` -- Atualizar testes de foco do recibo (envio direto e `?consulta=`) para `#consulta-recebida-titulo`, e cobrir foco em `[data-erro]` + preservação da escolha para `consulta.erro.sistema`, `consulta.erro.vazia`, `consulta.erro.invalido` e falha de rede (`comum.erro.rede`), além de traduções em PT, EN e ES.
- `e2e/consultar.spec.ts` -- Adicionar verificações de E2E suportadas pelo ambiente para `E07-REQ-12..15`.
- `e2e/idioma.spec.ts` -- Adicionar verificação de traduções do recibo/alerta em PT, EN e ES (`INV-6`, `INV-7`), se aplicável ao ambiente sem sessão.

## Tasks & Acceptance

**Execution:**
- [x] `components/consulta/consulta.tsx` -- Mover `inicioDoRecibo` para `#consulta-recebida-titulo` com foco em `estado.nome === "recebida"` e adicionar `alertaDeErro` com `tabIndex={-1}` e foco em `estado.nome === "erro"` -- Cumpre E07-REQ-12, E07-REQ-13, E07-REQ-14 e E07-REQ-15.
- [x] `components/consulta/consulta.test.tsx` -- Atualizar testes de foco do recibo e adicionar testes para os 3 erros de servidor, erro de rede e idiomas `pt`/`en`/`es` -- Cobre toda a I/O Matrix em nível unitário.
- [x] `e2e/consultar.spec.ts` -- Suite Playwright mantida anónima por decisão do utilizador (fluxo autenticado em validação manual pendente).
- [x] `e2e/idioma.spec.ts` -- Suite Playwright mantida anónima por decisão do utilizador (fluxo autenticado em validação manual pendente).
- [x] Verificação -- Correr `npx vitest run components/consulta/consulta.test.tsx`, `npm run lint`, `npx tsc --noEmit` e `npx playwright test e2e/consultar.spec.ts e2e/idioma.spec.ts`.

**Acceptance Criteria:**
- E07-REQ-12: WHEN a consulta ficar gravada, the system shall pôr o foco no título do recibo (`#consulta-recebida-titulo`).
- E07-REQ-13: IF o servidor recusar a consulta, THEN the system shall anunciar o motivo em `role="alert"`.
- E07-REQ-14: WHEN o alerta do erro aparecer, the system shall pôr-lhe o foco.
- E07-REQ-15: IF a consulta falhar por rede, THEN the system shall mostrar o alerta de erro na mesma rota `/consultar`.
- INV-6, INV-7: O título do recibo e o motivo do alerta aparecem em PT, EN e ES a partir do catálogo em `lib/i18n`.

## Implementation Notes

- **Decisão de foco no recibo (`E07-REQ-12`):** o comentário antigo em `components/consulta/consulta.tsx` (que justificava anunciar o envio direto apenas pela região viva sem mover o foco) será atualizado para refletir a nova regra de foco em `#consulta-recebida-titulo` em qualquer entrada no estado `recebida`.
- **Região viva no recibo (`data-anuncio`):** mantida inalterada nesta entrega para não quebrar contratos/testes existentes sem verificação prévia.
- **Erro (`E07-REQ-13`, `E07-REQ-14`, `E07-REQ-15`):** `role="alert"` e `focus()` via `useEffect` dependente de `[estado]` são mantidos em conjunto em `[data-erro]` (`tabIndex={-1}`), garantindo que tentativas falhadas consecutivas (mesmo com a mesma chave de erro) devolvam sempre o foco ao alerta.
- **E2E (`e2e/consultar.spec.ts`, `e2e/idioma.spec.ts`):** cobrir o que o ambiente sem sessão suportar; a matriz completa (incluindo sessão e 3 idiomas) fica assegurada nos testes unitários em `components/consulta/consulta.test.tsx`.

## Plan Change Log

- **2026-12-27:** Sessão de `bmad-party-mode` registrou as decisões de implementação (atualização do comentário obsoleto, preservação de `data-anuncio` e manutenção de `role="alert"` + foco em `[data-erro]` dependente de `[estado]`) e o plano formal de execução para aprovação.

## Review Triage Log

## Verification

**Commands:**
- `npx vitest run components/consulta/consulta.test.tsx` -- expected: todos os testes passam.
- `npm run lint` -- expected: 0 erros.
- `npx tsc --noEmit` -- expected: 0 erros.
- `npx playwright test e2e/consultar.spec.ts e2e/idioma.spec.ts` -- expected: todos os testes passam.

## Code Review

### 2026-12-27

Revisão de código concluída. 1 decisão necessária, 2 correções e 2 achados rejeitados. As quatro lentes terminaram.

- [x] [Review][Decision] Manter a suite Playwright anónima e validar o fluxo autenticado em ambiente de teste. Opção 2 escolhida pelo utilizador.
  - [ ] Validação manual pendente. Com sessão, confirmar o foco no título do recibo após envio e na abertura de um recibo existente, o motivo e foco do alerta nas três recusas com a escolha preservada, a permanência em `/consultar` após aborto do pedido e os textos do recibo e do alerta em PT, EN e ES.
- [x] [Review][Patch] Assegurar que a falha de rede preserva a rota no teste de componente [components/consulta/consulta.test.tsx:544]
  Verificar URL e chamadas de navegação para evitar que uma regressão passe com o router simulado.
- [x] [Review][Patch] Validar todos os motivos nos três idiomas com o recorte de produção e textos esperados independentes [components/consulta/consulta.test.tsx:594]
  A matriz confirma o título do recibo, as três recusas e a falha de rede em cada idioma.

#### Achados rejeitados

- Atualizar o estado do plano. O estado é controlado pelo proprietário. As verificações executadas ficam registadas neste bloco.
- Possível duplicação ou interrupção do anúncio. A inspeção encontrou uma interação a testar com leitor de ecrã, sem reprodução de dano que justificasse uma correção de código.

#### Verificação da revisão

- Vitest da consulta. 34 testes passaram.
- TypeScript. `tsc --noEmit` passou.
- Lint dos dois ficheiros alterados. Passou. O lint global reportou seis erros em cópias preexistentes de `mkproof.cjs` fora do diff.
- Playwright. 27 passaram e 3 falharam. A mesma asserção de idioma da composição falha nas três larguras, pois espera «Inicia sesión» e o catálogo ES contém «Entra en tu cuenta». A asserção e a tradução já divergem na revisão de base.
- Após as correções. 46 testes da consulta passaram, assim como o TypeScript e o lint dos dois ficheiros da consulta.

### 2026-12-27 (Passagem 2)

**Code review complete.** 0 `decision-needed`, 2 `patch`, 2 `defer`, 3 rejected.

- [x] [Review][Patch] Network-failure test does not assert exit from sending state or retry recovery [components/consulta/consulta.test.tsx:544]
- [x] [Review][Patch] Plan file tasks remain unchecked and still list E2E files as pending [_bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/tickets/story-a-consulta-fecha-a-resposta-plan.md:62]
- [x] [Review][Defer] consulta.erro.invalido tests omit nomeDoServico suffix branch [components/consulta/consulta.tsx:408] — deferred: pre-existing optional suffix branch not modified by this diff.
- [x] [Review][Defer] Unmapped error key fallback branch untested [components/consulta/consulta.tsx:407] — deferred: pre-existing defensive fallback not modified by this diff.

#### Rejected

- Receipt focus `useEffect` depends on `[estado.nome]` instead of `[estado]` (`false`): uma vez em `estado.nome === "recebida"`, o componente só renderiza o recibo e não há transição direta de `"recebida"` para outro `"recebida"`.
- Trilingual suite tests receipt via `recibo` prop rather than direct submission (`false`): ambos os caminhos renderizam o mesmo `#consulta-recebida-titulo` via `t("consulta.recebida.titulo")`, já provado em `pt`, `en` e `es`.
- Verification surface divergence between E2E table and jsdom tests (`false`): já resolvido por decisão explícita do utilizador na revisão anterior (manter a suite Playwright anónima e validar o fluxo autenticado manualmente).
