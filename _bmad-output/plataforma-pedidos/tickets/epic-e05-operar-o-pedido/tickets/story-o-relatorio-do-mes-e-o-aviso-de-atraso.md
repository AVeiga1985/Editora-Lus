---
id: 3
type: story
title: "O relatório do mês e o aviso de atraso"
parent: epic-e05-operar-o-pedido
covers: [E05-REQ-53, E05-REQ-54, E05-REQ-56, E05-REQ-57, E05-REQ-58, E05-REQ-75, E05-REQ-76, E05-REQ-77, E05-REQ-78, E05-REQ-79, E05-REQ-80]
okrs: [OKR-1, OKR-2, OKR-3, OKR-5]
invariants: [INV-4, INV-6, INV-7, INV-11, INV-12, INV-13]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md, _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-relatorio.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-papel.html]
after: [1]
refined: true
hitl: false
risk: medium
---

# O relatório do mês e o aviso de atraso

## Description

O administrador vê, num mês fechado, quantos blueprints e livros saíram dentro do prazo e quantos atrasos o painel mostrou antes de o cliente reclamar; o primeiro aviso de atraso fica registado no papel do pedido e a reclamação é anotada à mão. É a leitura mensal de OKR-1, OKR-2, OKR-3 e OKR-5, tirada das datas gravadas.

## Requirements

**O primeiro aviso de atraso (OKR-5)**

- **E05-REQ-57 (OKR-5) — Primeiro aviso de atraso:** WHEN o admin abre o papel de um pedido atrasado, o sistema shall registar o primeiro aviso daquele tipo uma única vez.

**O relatório do mês**

- **E05-REQ-75 — Relatório no painel:** O sistema shall abrir o relatório mensal numa rota do painel, protegida pelo mesmo guard do admin.
- **E05-REQ-79 — Mês de São Paulo:** O sistema shall fechar o mês do relatório em `America/Sao_Paulo`.
- **E05-REQ-53 (OKR-1) — Relatório do blueprint:** WHEN o admin abre o relatório mensal, o sistema shall mostrar por mês a percentagem de blueprints publicados até 24 h após a 22ª resposta.
- **E05-REQ-54 (OKR-2) — Relatório do livro:** WHEN o admin abre o relatório mensal, o sistema shall mostrar por mês a percentagem de livros publicados até 48 h após a aprovação.
- **E05-REQ-56 (OKR-3) — Prazos do mês:** WHEN o admin abre o relatório mensal, o sistema shall mostrar por mês a percentagem de pedidos com todos os prazos cumpridos.
- **E05-REQ-58 (OKR-5) — Atrasos vistos no mês:** WHEN o admin abre o relatório mensal, o sistema shall mostrar por mês a contagem de pedidos com primeiro aviso de atraso registado, por tipo.

**A reclamação, anotada à mão**

- **E05-REQ-76 — Reclamação anotada à mão:** O sistema shall mostrar no relatório os pedidos atrasados do mês para o admin anotar a reclamação recebida por WhatsApp.
- **E05-REQ-78 — Qualquer admin anota:** O sistema shall aceitar a anotação da reclamação de qualquer admin ativo.
- **E05-REQ-80 — Autor visível:** O sistema shall guardar e mostrar o autor da última anotação de cada linha.
- **E05-REQ-77 — Segunda fonte, a plataforma:** IF a reclamação chegar pelo suporte da plataforma (E06), THEN o sistema shall contá-la no OKR-5 do mês, ao lado da anotação manual.

## Invariants & Boundaries

- Binding invariants: `INV-13` (prazos sem marcação manual), `INV-11` (blueprint atrasado), `INV-12` (livro atrasado), `INV-4` (autoridade do admin), `INV-6` (interface trilíngue), `INV-7` (traduções no código)
- Must not change: o relatório não muda etapa, não grava aviso e não chama o n8n; quem trata o atraso volta ao papel do pedido.
- Must not change: a E06 escreve `app.conversas`; este relatório só as lê, como segunda fonte do OKR-5 (AD-36 do `arch-epic`).
- Must not change: o texto livre da reclamação («Memória do que ouviu») não ganha coluna; só escolha, dia e autor se gravam.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-57 | Admin abre duas vezes o papel do mesmo pedido atrasado | Uma única linha em `avisos_atraso` para o tipo | Teste da RPC |
| E05-REQ-75 | Cliente comum abre `/admin/relatorio` | Page neutra e tentativa registada, como qualquer rota do painel | Teste negativo |
| E05-REQ-79, E05-REQ-54 | Pedido com janela fechada a 21h30 de 30/11 em Brasília | Conta em novembro, não em dezembro | Teste com datas fixas |
| E05-REQ-53, E05-REQ-54, E05-REQ-56 | Pedidos com datas dentro e fora de cada prazo | Numerador, denominador e percentagem certos nas três linhas | Teste com fixture de datas |
| E05-REQ-58, E05-REQ-57 | Três pedidos atrasados, dois com aviso registado | Contagem 2 no mês, por tipo | Teste da vista `relatorio_mensal` |
| E05-REQ-76, E05-REQ-78, E05-REQ-80 | Dois admins anotam o mesmo pedido no mesmo mês | Uma linha por pedido e mês, com o autor da última anotação visível | Teste da RPC |
| E05-REQ-77 | Conversa de suporte com reclamação num pedido do mês | Entra no denominador do OKR-5 como segunda fonte, ao lado da anotação | Teste da vista |

Verify: Pedidos com datas deslocadas, um dentro e um fora de cada prazo, e o primeiro aviso de atraso aberto no papel: o relatório conta o numerador e o denominador certos nas quatro linhas e não conta nenhuma consulta.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/epic-e05-operar-o-pedido.md, section Requirements
- prd — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido.md, section Chunky story slice map (S3), Requirements e OKRs
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md, sections Relatório do mês, em ordem de leitura e Flows and journeys (Fluxo 3)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md, sections Component Patterns (`complaint-dialog`), Key Flows (Fluxo 3 — O atraso avisa) e Relatório
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-relatorio.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-papel.html
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md (AD-32, AD-35, AD-36), sections Data schema and migrations e Story seam contracts
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-4, AD-17)

## Notes

- Decision: 2026-12-14 — o conjunto de `covers` foi reescrito a partir da tabela de cobertura do PRD de E05: esta história não é o relatório «desenhado antes do tempo», é o registo do primeiro aviso de atraso mais as quatro linhas do relatório e a anotação da reclamação; a E05-REQ-80 (autor da anotação) entra aqui.
- Decision: 2026-12-14 — a E05-OQ-1 do PRD está fechada: o `ux-epic` de E05 já desenha o relatório (`/admin/relatorio`, `mockups/e05-relatorio.html`) e este ticket cita-o.
- Open question: as anotações de meses de 2026-12-13 do PRD e do `arch-epic` dizem que «a leitura das duas fontes no relatório é trabalho novo do Winston»; o `arch-epic` já fixa `relatorio_mensal` a lê-las (AD-36), por isso a linha fica satisfeita. Confirmar com o Winston se falta algum passo.
