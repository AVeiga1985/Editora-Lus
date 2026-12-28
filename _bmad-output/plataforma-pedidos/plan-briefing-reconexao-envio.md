---
title: "Verificar reconexão durante envio do briefing"
type: chore
ticket: ""
created: "2026-12-28"
status: built
baseline_revision: "d686db91bdfeddf24e7ead01ee4e15cb00ffbe2a"
route: oneshot
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/ux-audit-frontend-2026-12-28/ux-audit-frontend.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e02-briefing-do-autor/EXPERIENCE.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A auditoria de UX deixa pendente verificar a reconexão durante o envio final do briefing. Os testes cobrem offline inicial e retry após falha separadamente, mas não cobrem uma queda e reconexão enquanto a ação final permanece pendente.

**Approach:** Adicionar um teste focado ao componente que atravessa envio pendente, eventos offline/online, falha de rede e retry com resposta idempotente já enviado. Corrigir o comportamento de UI apenas se o teste revelar uma lacuna.

**Success signal:** O teste prova que o estado de conexão é anunciado durante o envio, a falha mantém o diálogo e as respostas disponíveis, e o retry idempotente confirmado leva o briefing à leitura com o carimbo original.

</frozen-after-approval>

## Implementation Notes

One-shot: a mudança prevista é um único teste de componente, abaixo de 100 linhas; o estado de envio e a idempotência da RPC já existem e devem ser reutilizados.

O teste direcionado passa. A execução da suite inteira também expôs falha no teste preexistente de retry de resposta individual, fora deste cenário.

## Verification

**Commands:**
- `npm run test -- components/briefing/briefing.test.tsx -t "mantém o envio recuperável ao reconectar"` -- expected: SUCCESS; cenário de reconexão durante envio passa.

## Review Triage Log

- false — a revisão contestou o fechamento dos planos anteriores, mas o utilizador pediu explicitamente que todos os planos finalizados fossem atualizados para `done`; mantive essas alterações autorizadas.

## Code Review

### 2026-12-28

**Code review complete.** 1 decision-needed (resolved as patch), 6 patch, 0 defer, 1 rejected. (failed_layers: edge-case-hunter)

- [x] [Review][Patch] Offline banner rendered inside modal `<dialog>` during final submit so it remains visible and announced in the top layer [components/briefing/dialog-envio.tsx:41]
- [x] [Review][Patch] Test event ordering covers failure while offline (`offline` -> `reject` -> `online` -> retry) [components/briefing/briefing.test.tsx:526-536]
- [x] [Review][Patch] Test asserts saved answers remain rendered in final read-only view [components/briefing/briefing.test.tsx:545-551]
- [x] [Review][Patch] Test asserts `enviarFinalMock` call arguments (`{ pedidoId: PEDIDO_ID }`) [components/briefing/briefing.test.tsx:545]
- [x] [Review][Patch] Test asserts no duplicate submit on `online` while request is in-flight and button remains disabled [components/briefing/briefing.test.tsx:526-532]
- [x] [Review][Patch] Test explicitly asserts `<dialog>` and `role="alert"` clear after successful retry [components/briefing/briefing.test.tsx:545-550]
- [x] [Review][Patch] Use canonical lowercase `"datetime"` attribute lookup [components/briefing/briefing.test.tsx:548]

#### Rejected

- R6 (`false`, `intent-alignment`) — Network/server-action idempotency surface not exercised: outside the frozen component-test Intent.
