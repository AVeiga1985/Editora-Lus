---
title: "Verificar falhas reais do leitor EPUB"
type: bugfix
ticket: ""
created: "2026-12-28"
status: built
baseline_revision: "971531a984a2f8596d7b792871511b3044f80f8e"
route: oneshot
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/ux-audit-frontend-2026-12-28/ux-audit-frontend.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e04-receber-o-livro/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md
  - _bmad-output/plataforma-pedidos/plan-leitor-epub-retry.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A auditoria pede validar arquivo inválido e carregamento real do leitor, mas a cobertura atual substitui `epubjs` por mocks. Com a versão instalada, um arquivo inválido emite `openFailed` e uma falha em `display()` emite `displayError` sem rejeitar a promessa; o componente observa apenas exceções e rejeições, podendo permanecer em carregamento.

**Approach:** Ouvir os eventos reais de falha do livro e da rendition e encaminhá-los ao alerta localizado com repetição e download já existente. Adicionar teste de componente sem mock de `epubjs`, usando bytes inválidos para confirmar que o leitor sai de carregamento após a falha real do parser.

**Success signal:** O parser real recebe um arquivo inválido, e o leitor apresenta alerta, repetir e download em vez de ficar indefinidamente a carregar.

</frozen-after-approval>

## Implementation Notes

One-shot: o comportamento fica no componente compartilhado e num teste novo, abaixo de 100 linhas. O componente ouve `openFailed` e `displayError` do epubjs, removendo os listeners no cleanup; os métodos são opcionais para manter compatibilidade com os doubles existentes. O teste usa o parser real e bytes inválidos, com shim de `requestAnimationFrame` para jsdom. A validação focada passou (2 arquivos, 4 testes). O repositório não contém o EPUB LUSNE; este teste valida falha real do parser, mas não resolve a compatibilidade de campo Android de E04-OQ-2.

## Verification

**Commands:**
- `npm run test -- components/livro/leitor-epub.real.test.tsx components/livro/leitor-epub.test.tsx` -- expected: SUCCESS; o arquivo inválido real mostra recuperação e os estados determinísticos existentes continuam verdes.
