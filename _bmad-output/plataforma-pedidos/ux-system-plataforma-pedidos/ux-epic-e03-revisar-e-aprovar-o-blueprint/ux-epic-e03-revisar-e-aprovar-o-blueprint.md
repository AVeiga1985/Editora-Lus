---
title: "UX do Épico E03 — Revisar e aprovar o blueprint"
template: ux-epic
label: "Epic UX Design"
version: 1.1.0
category: ux-product
status: final
created: "2026-12-19"
updated: "2026-12-19"
view: offer
mode: freeform
sources:
  - ../DESIGN.md
  - ../EXPERIENCE.md
  - ../../tickets/epic-e03-revisar-e-aprovar-o-blueprint/epic-e03-revisar-e-aprovar-o-blueprint.md
  - ../../tickets/epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint.md
companions:
  - EXPERIENCE.md
---

# UX do Épico E03 — Revisar e aprovar o blueprint

## Table of Contents

- [Context and inherited system](#context-and-inherited-system)
- [Screens and IA](#screens-and-ia)
- [Flows and journeys](#flows-and-journeys)
- [States and edge cases](#states-and-edge-cases)
- [Component and visual deltas](#component-and-visual-deltas)
- [Microcopy and accessibility](#microcopy-and-accessibility)
- [Mockups and visual references](#mockups-and-visual-references)
- [System impact and deferred](#system-impact-and-deferred)
- [Open questions](#open-questions)

## Context and inherited system

- **Ticket do épico:** [E03 — Revisar e aprovar o blueprint](../../tickets/epic-e03-revisar-e-aprovar-o-blueprint/epic-e03-revisar-e-aprovar-o-blueprint.md)
- **PRD do épico:** [prd-epic-e03-revisar-e-aprovar-o-blueprint.md](../../tickets/epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint.md)
- **Sistema pai:** [DESIGN.md](../DESIGN.md) e [EXPERIENCE.md](../EXPERIENCE.md)
- **Delta visual (`DESIGN.md` local):** omitido — E03 herda integralmente os tokens do MESA (`{colors.paper}`, `{colors.ink}`, `{colors.signal}`, `{colors.signal-soft}`, Fraunces + IBM Plex Mono).

## Screens and IA

Ver matriz completa em [EXPERIENCE.md#screens-and-ia](EXPERIENCE.md#screens-and-ia):
- Espaço do Autor — etapa Blueprint (`/pedido/{id}`)
- Caixa ancorada de marcação/comentário (editável no rascunho; somente leitura após envio)
- Diálogo nativo de confirmação de aprovação (`<dialog>`)
- Papel do pedido no Admin — Respostas e Upload do Blueprint (`/admin/pedido/{id}`)
- Requisitos de instrumentação (`E03-REQ-20`, `E03-REQ-21`, `E03-REQ-22`) marcados como não-UI.

## Flows and journeys

Ver jornadas detalhadas em [EXPERIENCE.md#key-flows](EXPERIENCE.md#key-flows):
- `E03-UJ-1`: Luís lê as 22 respostas e publica o blueprint em `.pdf` (≤ 50 MB).
- `E03-UJ-2`: Marina lê o blueprint, marca trechos (com edição/remoção no rascunho e fallback de comentário geral), envia até 2 revisões, e Luís lê as marcações e publica correções.
- `E03-UJ-3`: Marina aprova com confirmação explícita em `<dialog>`, iniciando a janela de 48h do livro.

## States and edge cases

Ver matriz completa e keyframe storyboards (`K0 -> K1 -> K2`) em [EXPERIENCE.md#state-patterns](EXPERIENCE.md#state-patterns), incluindo o bloqueio do botão **"Aprovar blueprint"** durante o estado "em revisão" até a publicação da nova versão.

## Component and visual deltas

Ver [EXPERIENCE.md#component-patterns](EXPERIENCE.md#component-patterns): visualizador PDF com camada de marcações clicáveis usando `{colors.signal-soft}` e borda `{colors.signal}`, lista de rascunho com edição/remoção, fallback "Comentário geral" e zona de upload `.pdf` ≤ 50 MB sem marcação manual.

## Microcopy and accessibility

Ver [EXPERIENCE.md#microcopy-and-accessibility](EXPERIENCE.md#microcopy-and-accessibility): tabela Do/Don't em voz editorial LUS (trilíngue PT/EN/ES) e conformidade WCAG 2.2 AA.

## Mockups and visual references

- [Espaço do Autor — Blueprint (mockup interativo)](mockups/espaco-autor-blueprint.html) — linkado em [EXPERIENCE.md#screens-and-ia](EXPERIENCE.md#screens-and-ia)
- [Papel do pedido no Admin — Blueprint (mockup interativo)](mockups/admin-papel-pedido-blueprint.html) — linkado em [EXPERIENCE.md#screens-and-ia](EXPERIENCE.md#screens-and-ia)

## System impact and deferred

- **Alinhamento `E03-OQ-1`:** atualizado o Flow 3 em [EXPERIENCE.md pai](../EXPERIENCE.md#flow-3--revisar-e-aprovar-o-blueprint--uj-3) para remover a menção de WhatsApp na publicação do blueprint (aviso apenas no estado do painel, conforme `AD-12` e decisão de 2026-12-09).

## Open questions

Nenhuma questão bloqueante em aberto.
