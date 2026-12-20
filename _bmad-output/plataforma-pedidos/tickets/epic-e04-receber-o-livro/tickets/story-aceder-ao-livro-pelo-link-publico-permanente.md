---
id: 3
type: story
title: "Aceder ao livro pelo link público permanente"
parent: "epic-e04-receber-o-livro"
covers: ["E04-REQ-06", "E04-REQ-11"]
okrs: []
invariants: []
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/mockups/e04-receber-o-livro.html
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md
after: [1]
refined: true
hitl: false
risk: low
---

# Aceder ao livro pelo link público permanente

## Description

Qualquer visitante sem sessão abre `/l/[token]`, vê o contexto editorial da Editora LUS e lê ou descarrega o livro publicado em PDF ou EPUB, sem expor DOCX nem dados privados do pedido ou do autor. Links inexistentes ou de livros não publicados devolvem `404` neutro.

## Requirements

- **E04-REQ-06 — Link público permanente:** WHILE o livro estiver publicado, the sistema shall disponibilizar um link público permanente (`/l/[token]`) que abre o livro sem exigir sessão.
- **E04-REQ-11 — Link de livro não publicado:** IF um visitante aceder a um link público de livro não publicado, THEN the sistema shall responder não encontrado sem expor dados.

## Invariants & Boundaries

- Must not change: o bucket `entregas` permanece privado (`public = false`) com acesso apenas por URL assinada de curta duração (`300s`, `AD-53`); nunca expor `docx` nem dados do cliente/pedido em `/l/[token]`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-06 | Visitante sem sessão acede a `/l/[token]` válido e publicado | Página abre com leitor/download PDF e EPUB, sem DOCX e sem dados do autor | Teste E2E |
| E04-REQ-11 | Visitante acede a `/l/[token]` inexistente ou não publicado | Resposta `404` neutra sem metadados do pedido | Teste negativo API/E2E |

Verify: Visitante sem sessão abre `/l/[token]` de um pedido publicado e lê/descarrega PDF ou EPUB sem ver dados privados; um token inexistente devolve `404` neutro.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/epic-e04-receber-o-livro.md, section Requirements
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
- design — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md#surfaces
- design — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/mockups/e04-receber-o-livro.html
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md (AD-53)
