---
id: 4
type: story
title: "Quem volta vê o que escolheu"
parent: epic-e07-qualidade-de-ui
covers: ["E07-REQ-11"]
okrs: []
invariants: ["INV-1", "INV-2", "INV-3", "INV-6", "INV-7"]
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/targets.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
after: [3]
refined: true
hitl: false
risk: medium
---

# Quem volta vê o que escolheu

## Description

Fecha o meio da R5: depois do desvio de `E01-REQ-39`, a pessoa chega a `/consultar` com a escolha reposta — mas sem uma palavra que lhe diga que a escolha voltou, e quem usa leitor de ecrã só a descobre se voltar a percorrer a lista. A história acrescenta o anúncio do retorno numa região viva e a varredura de alvos de `/consultar` e de `/entrar` no `e2e/alvos.spec.ts`.

## Requirements

- **E07-REQ-11 — O retorno anunciado:** WHEN o cliente regressar a `/consultar` com a escolha da URL, o sistema shall anunciar a escolha reposta numa região viva.

## Invariants & Boundaries

- Binding invariants: `INV-1` (leitura isolada), `INV-2` (escrita isolada), `INV-3` (sem acesso cruzado), `INV-6` (interface trilíngue), `INV-7` (traduções revistas)
- Must not change: a marcação da escolha na URL (`?servicos=`) e a contagem das caixas, que a S3 já deixou a funcionar.
- Must not change: a primeira carga de `/consultar` sem escolha na URL não anuncia nada.
- Must not change: a composição do pedido, o total e o Pix; a consulta continua sem preço e fora do pedido (AD-22).
- Not in this story: o recibo e o erro de envio são a S5; os alvos das superfícies novas continuam medidos com a lista de [`targets.md`](../targets.md).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-11 | Voltar a `/consultar` com a escolha da URL | Uma região viva anuncia quais serviços voltaram marcados | `e2e/consultar.spec.ts` com sessão |
| E07-REQ-11 | Abrir `/consultar` com sessão e sem escolha na URL | Nenhuma região viva anuncia serviços | `e2e/consultar.spec.ts`, leitura do `aria-live` |
| E07-REQ-05 | O `e2e/alvos.spec.ts` a varrer `/consultar` e `/entrar` a 390×844 | Cada ação visível destas rotas mede 44×44 ou mais, com as exceções de `targets.md` | `npx playwright test e2e/alvos.spec.ts --project=telemovel-390` |
| INV-1, INV-2, INV-3 | Um segundo cliente a pedir a mesma URL e a tentar gravar em nome do primeiro | O segundo cliente não lê nem grava linhas do primeiro | `supabase/tests/rls.test.sql`, secção de dois clientes de `E01-REQ-25` a `E01-REQ-27` |
| INV-6, INV-7 | O anúncio do retorno em PT, EN e ES | O texto aparece na língua escolhida e vive no catálogo | `e2e/idioma.spec.ts` |

Verify: Entrar depois do desvio da S3 e confirmar que a região viva anuncia os dois serviços e que o anúncio não aparece numa visita sem escolha.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/epic-e07-qualidade-de-ui.md, section Requirements
- companion — _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/targets.md, sections Ações medidas e Exceções declaradas
- ux-audit — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, section R5 — A consulta até ao fim (High)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, section Components
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, sections Consulta de serviços e Storyboard C
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, AD-22

## Notes

- Decision: 2026-12-14 — o anúncio do retorno é história própria: tem um estado que só existe no regresso e um teste próprio, e não arrasta consigo nem a barra da S3 nem o recibo da S5.
- Decision: 2026-12-14 — a varredura de alvos de `/consultar` e `/entrar` entra aqui e não na S1: a S1 mede o chrome e a entrada com as ligações, e estas duas rotas só ficam completas depois de a S3 mexer na barra da consulta.
- Assumption: a região viva é um `role="status"` junto da contagem das caixas e a mensagem nomeia os serviços repostos; a chave i18n é nova e entra nas três línguas.
- Parked: o foco visível (2 px `:focus-visible`, já presente em `globals.css:107-110`) e a ordem de tabulação a partir do chrome sem skip link — que depende de `E01-REQ-56` e da história 1.4 do E01 — continuam fora do épico, registados aqui para não se perderem.
