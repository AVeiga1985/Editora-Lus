---
title: "Verificar suporte em diferentes larguras"
type: chore
ticket: ""
created: "2026-12-29"
status: built
baseline_revision: "81e6533353866dfb681eb801245a5f2bcfaf8d91"
route: oneshot
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/ux-audit-frontend-2026-12-28/ux-audit-frontend.md
  - _bmad-output/plataforma-pedidos/plan-suporte-conversa-responsiva.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/EXPERIENCE.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A auditoria ainda pede verificar a conversa selecionada a 390, 1079, 1080 e 1440 px e durante redimensionamento. Os testes existentes verificam as strings de classes, mas não o CSS compilado no navegador; o E2E da caixa de entrada não tem fixture autenticada.

**Approach:** Acrescentar um teste Playwright Chromium que carrega o CSS real da aplicação e exercita uma fixture DOM com as mesmas classes responsivas da vista selecionada nas larguras auditadas e ao redimensionar. Os testes de componente existentes verificam que a inbox usa essas classes.

**Success signal:** A 390/1079 px, o fio selecionado e o regresso à lista ficam visíveis e lista/filtros ficam ocultos; a 1080/1440 px, lista e fio ficam lado a lado e o regresso fica oculto. Ao redimensionar, o fio e a seleção mantêm-se e não há overflow horizontal a 390 px.

</frozen-after-approval>

## Implementation Notes

One-shot: a interface já implementa os estados; a lacuna é validar o CSS responsivo real sem introduzir uma sessão admin fictícia. O Playwright usará a folha global compilada e uma fixture DOM com as classes responsivas que o teste de componente verifica na inbox. Isto valida o layout compilado, mas não autenticação, rota nem leituras de dados do backend; não altera código de produto.

O novo teste Playwright passou em Chromium (1 teste); o teste de componente existente passou (3 testes). O worktree precisou de `npm ci --legacy-peer-deps` porque o Turbopack não resolve dependências fora da raiz do worktree. Sem `.env.local` no worktree, o servidor de desenvolvimento registra erros de ambiente/leitura do catálogo enquanto o teste usa apenas o CSS global e não grava dados.

## Review Triage Log

- patch — a revisão encontrou filtros como terceiro item do grid, permitindo que o fio caísse numa segunda linha em desktop. Os filtros foram movidos para fora do grid e o teste agora compara a posição vertical da lista e do fio a 1080/1440 px.

## Verification

**Commands:**
- `npm run test -- components/admin/suporte-inbox.test.tsx` -- expected: SUCCESS; a inbox mantém os estados selecionado e lista sem alteração funcional.
- `npm run e2e -- e2e/suporte-admin-responsive.spec.ts --project=desktop-1440` -- expected: SUCCESS; Chromium aplica o breakpoint de 1080 px em 390, 1079, 1080 e 1440 px e mantém a conversa durante redimensionamento.
