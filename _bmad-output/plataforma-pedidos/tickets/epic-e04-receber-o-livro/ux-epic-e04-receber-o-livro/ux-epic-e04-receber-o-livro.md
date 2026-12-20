---
title: "E04 — Receber o livro"
template: ux-epic
label: "Epic UX Design"
version: 1.1.0
category: ux-product
status: final
created: "2026-12-20"
updated: "2026-12-20"
sources:
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/epic-e04-receber-o-livro.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
---

# E04 — Receber o livro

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
- **Ticket do épico:** [epic-e04-receber-o-livro.md](../epic-e04-receber-o-livro.md) (`CAP-5`, `CAP-7`, `CAP-8`; `OKR-2`, `OKR-3`; `INV-6`, `INV-7`, `INV-14`, `INV-15`, `INV-16`, `INV-17`).
- **PRD do épico:** [prd-epic-e04-receber-o-livro.md](../prd-epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro.md) (`E04-REQ-01` a `E04-REQ-16`).
- **Sistema visual e experiência pai:** [DESIGN.md](../../../ux-system-plataforma-pedidos/DESIGN.md) e [EXPERIENCE.md](../../../ux-system-plataforma-pedidos/EXPERIENCE.md).
- **Decisão de `DESIGN.md`:** omitido neste épico — E04 herda integralmente os tokens do MESA (`ux-system-plataforma-pedidos/DESIGN.md`) sem criar tokens locais novos.
- **Contrato detalhado:** [EXPERIENCE.md](./EXPERIENCE.md).

## Screens and IA
| Surface | Reached from | Purpose | Covers REQ/R |
| --- | --- | --- | --- |
| Espaço do autor — Entrega do livro (`/pedido/{id}`) | Login / link do painel após `livro_publicado` | Mostrar estado "entregue, não aberto" → abrir leitor PDF/EPUB (embutido + tela cheia) → concluir pedido → downloads PDF/EPUB/DOCX → copiar link público | `E04-REQ-03`, `E04-REQ-04`, `E04-REQ-05`, `E04-REQ-06`, `E04-REQ-07`, `E04-REQ-12`, `E04-REQ-13`, `E04-REQ-16`, `INV-6`, `INV-7` |
| Página pública do livro (`/l/[token]`) | Link público permanente partilhado pelo autor | Leitura sem sessão para convidados com contexto editorial da Editora LUS e download (PDF e EPUB) | `E04-REQ-06`, `E04-REQ-07`, `E04-REQ-10`, `E04-REQ-11`, `E04-REQ-13` |
| Upload de entrega no Admin (E05) | Painel do admin (`/admin/pedido/{id}`) | Receber PDF, EPUB e DOCX (≤ 50 MB) e publicar/atualizar livro sem marcação manual | `E04-REQ-01`, `E04-REQ-02`, `E04-REQ-08`, `E04-REQ-09`, `E04-REQ-10`, `INV-14`, `INV-15`, `INV-16`, `INV-17` |

- **Requisitos não-UI:** `E04-REQ-14 (OKR-2)` e `E04-REQ-15 (OKR-3)` são instrumentação de métricas no backend/operação (E05).

## Flows and journeys
- Detalhados em [EXPERIENCE.md#key-flows](./EXPERIENCE.md#key-flows):
  1. **Publicação e atualização pelo Admin (`E04-UJ-1`, `E04-UJ-4`):** upload via E05 valida tamanho/extensão, publica e mantém `/l/[token]`.
  2. **Leitura, conclusão e download no Espaço do autor (`E04-UJ-2`):** indicador "entregue, não aberto" → leitura embutida ou em tela cheia conclui o pedido (`concluido`) com celebração central (confetes e balões dispensáveis ao clicar fora) + carimbo `CONCLUÍDO` e faixa de estreia → download PDF/EPUB/DOCX e cópia do link permanente.
  3. **Leitura pública sem sessão (`E04-UJ-3`):** visitante abre `/l/[token]`, vê contexto editorial da Editora LUS, lê e descarrega em PDF ou EPUB sem expor dados privados.

## States and edge cases
- Matriz completa e storyboard (`K0 Entregue, não aberto -> K1 Primeira abertura -> K2 Concluído`) registados em [EXPERIENCE.md#state-patterns](./EXPERIENCE.md#state-patterns), cobrindo formato ausente (`E04-REQ-12`), erro de storage (`E04-REQ-13`), 404 neutro (`E04-REQ-11`) e re-upload (`E04-REQ-10`).

## Component and visual deltas
- Sem deltas visuais ou novos tokens em `DESIGN.md`: todos os componentes herdam `{colors.*}`, `{typography.*}` e `{components.*}` do sistema MESA.
- Comportamentos específicos do épico (leitor embutido + tela cheia, overlay de parabéns com confetes e balões na primeira abertura + faixa de estreia e carimbo `CONCLUÍDO`, barra de downloads diferenciada entre painel e página pública) documentados em [EXPERIENCE.md#component-patterns](./EXPERIENCE.md#component-patterns).

## Microcopy and accessibility
- Copy trilíngue (PT/EN/ES, `INV-6`, `INV-7`) e requisitos de acessibilidade (WCAG 2.2 AA herdado, `<dialog>` nativo com retorno de foco, `prefers-reduced-motion`) registados em [EXPERIENCE.md#microcopy-and-accessibility](./EXPERIENCE.md#microcopy-and-accessibility).

## Mockups and visual references
- Protótipo interativo estilizado no MESA: [mockups/e04-receber-o-livro.html](./mockups/e04-receber-o-livro.html) (cobre Espaço do autor, Página pública `/l/[token]`, leitor embutido + tela cheia, celebração editorial, estados de erro/ausência/404, PT/EN/ES e Claro/Escuro).

## System impact and deferred
- **Exceção pontual registada:** o `ux-system` pai proíbe confetes/animações festivas, mas por decisão explícita do dono do produto, E04 aplica confetes e balões exclusivamente na primeira abertura do livro (dispensáveis ao clicar fora e com `prefers-reduced-motion`), combinados com o carimbo e a faixa editorial do MESA. Nenhuma alteração global é necessária no `ux-system`.

## Open questions
- **E04-OQ-2 — Compatibilidade de EPUB em leitores Android:** verificar com ficheiro real do LUSNE no primeiro pedido (`Operação / E04`). Bloqueia validação final de `E04-REQ-03` e `E04-REQ-05` em campo.
