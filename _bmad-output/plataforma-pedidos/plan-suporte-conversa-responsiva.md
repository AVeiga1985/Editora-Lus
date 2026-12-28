---
title: "Manter conversa selecionada acessível no suporte administrativo"
type: bugfix
ticket: ""
created: "2026-12-28"
status: in-progress
review: none
review_source: pinned
baseline_revision: "73e5d07f467c1fc8d71867b94d888b6b89d42b"
route: oneshot
route_source: pinned
risk: medium
review: ""
review_source: ""
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** No suporte administrativo, a conversa selecionada só é apresentada a partir de 1080 px. Uma URL que abre uma conversa e o redimensionamento para menos de 1080 px deixam a pessoa apenas com a lista, sem acesso ao fio selecionado.

**Approach:** Manter o fio selecionado visível em larguras inferiores a 1080 px e adicionar uma ação localizada para voltar à lista. Preservar a apresentação lado a lado em telas maiores.

</frozen-after-approval>

## Implementation Notes

- A página de detalhe já reutiliza `FioConversaAdmin` com o link «Voltar à caixa de entrada». A inbox passará a renderizar o mesmo fio também abaixo de 1080 px e usará navegação por query string para voltar à lista.
- Alterações em `components/admin/suporte-inbox.tsx` e cobertura em `components/admin/suporte-inbox.test.tsx`.
- Verificação: testes dos dois componentes de suporte e typecheck.

</plan>

## Code Review

### 2026-12-28

**Code review complete.** 0 `decision-needed`, 6 `patch`, 0 `defer`, 0 rejected.

- [x] [Review][Patch] Conflicting `flex` and `hidden` Tailwind classes on the conversation list `<ul>` [components/admin/suporte-inbox.tsx:123-125]
- [x] [Review][Patch] Thread pane responsive visibility classes (`block` vs `hidden min-[1080px]:block`) are untested [components/admin/suporte-inbox.tsx:217]
- [x] [Review][Patch] Conversation list responsive hiding classes (`hidden min-[1080px]:flex`) are untested [components/admin/suporte-inbox.tsx:123-125]
- [x] [Review][Patch] Status filter bar remains visible below 1080px while the list is hidden [components/admin/suporte-inbox.tsx:77-98]
- [x] [Review][Patch] Decorative arrow `←` is exposed in the back link's accessible name [components/admin/suporte-inbox.tsx:220-225]
- [x] [Review][Patch] Hardcoded Portuguese copy in test query instead of i18n key [components/admin/suporte-inbox.test.tsx:93]

#### Rejected

_None._
