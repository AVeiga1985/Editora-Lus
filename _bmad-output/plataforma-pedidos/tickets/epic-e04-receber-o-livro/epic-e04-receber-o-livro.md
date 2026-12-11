---
type: epic
title: "E04 — Receber o livro"
parent: "plataforma-pedidos"
covers: ["CAP-5", "CAP-7", "CAP-8"]
okrs: ["OKR-2", "OKR-3"]
invariants: ["INV-6", "INV-7", "INV-14", "INV-15", "INV-16", "INV-17"]
sources:
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
companions:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
after: ["epic-e03-revisar-e-aprovar-o-blueprint", "epic-e05-operar-o-pedido"]
refined: false
risk: "medium"
---

# E04 — Receber o livro

## Description

Entrega ao admin o upload do livro e ao cliente a leitura em PDF ou EPUB, o download em PDF, EPUB e DOCX e um link público permanente para partilhar. Fecha o pedido e é a única ponta do sistema que fica exposta para fora.

## Outcome

O cliente recebe o livro dentro das 48h prometidas e partilha-o por um link que não expira.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured |
| --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | Livro publicado nas 48h após a aprovação | não existe | ≥ 85% | ≥ 95% | 100% e mediana ≤ 24h | Aprovação × upload do livro, lida mensalmente |
| OKR-3 | Pedidos com todos os prazos cumpridos no mês | não existe | ≥ 80% | ≥ 92% | 100% | Pedidos do mês em que o blueprint saiu até 24h após a 22ª resposta e o livro até 48h após a aprovação |

## Invariants

- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface em português, inglês ou espanhol conforme a escolha do utilizador.
- **INV-7 — Traduções revistas:** As traduções da interface shall ser mantidas no código e revistas.
- **INV-14 — Publicação pelo upload:** O sistema shall registar a publicação do blueprint e do livro somente por upload do admin.
- **INV-15 — Publicação sem marcação manual:** O sistema shall não aceitar marcação manual de "publicado" em blueprint ou livro.
- **INV-16 — Upload limitado:** O sistema shall recusar ficheiros acima de 50 MB.
- **INV-17 — Extensões declaradas:** O sistema shall aceitar apenas as extensões declaradas para blueprint e livro.

## Done when

- O admin publica o livro por upload e o pedido passa a concluído depois da leitura.
- O cliente abre o livro no painel, descarrega em PDF, EPUB e DOCX e o link público abre sem sessão.
- INV-14 e INV-15 provadas: o estado publicado só nasce do upload.
- INV-16 e INV-17 provadas no upload do livro, com as mesmas regras do blueprint.
- A instrumentação de OKR-2 e OKR-3 regista upload do livro contra a data de aprovação.
- Banda alvo: OKR-2 ≥ 85% e OKR-3 ≥ 80% no primeiro mês de operação real.

## Boundaries

- Non-goal: o sistema não edita o livro publicado; corrigir é um novo upload.
- Non-goal: o link público não é revogável na v1.
- Touch point: E05 — o livro chega por upload de E05; o download e o link público consomem esse ficheiro.
- Touch point: domínio do link público — a decidir (OQ-1).
- Touch point: LUSNE — produção dos ficheiros PDF, EPUB e DOCX.

## References

- parent — _bmad-output/plataforma-pedidos/plataforma-pedidos.md, section Capabilities
- prd — _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md, section Epic map, E04: Receber o livro
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md

## Notes

- Open question: OQ-1 — domínio, formato e base do link público permanente; decidir na inception.
- Decision: 2026-12-09 — o aviso de livro publicado fica só no estado do painel, sem WhatsApp.
- Assumption: o EPUB produzido pelo LUSNE abre nos leitores de Android; ainda não verificado (R-4 do PRD).
