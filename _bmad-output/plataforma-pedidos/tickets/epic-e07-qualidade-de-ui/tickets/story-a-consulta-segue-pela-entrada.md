---
id: 3
type: story
title: "Quem chega à consulta sem conta entra ali"
parent: epic-e07-qualidade-de-ui
covers: ["E07-REQ-08", "E07-REQ-09", "E07-REQ-10"]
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
after: [2]
refined: true
hitl: false
risk: medium
---

# Quem chega à consulta sem conta entra ali

## Description

Fecha o primeiro terço da R5 da auditoria: hoje, sem sessão, a barra de `/consultar` mostra o mesmo botão que envia, e a pessoa só descobre que precisa de conta ao carregar nele. A barra passa a dizer o que falta — «Entrar e pedir o orçamento» —, leva à entrada com a escolha preservada e devolve a pessoa à consulta com os serviços que tinha marcado. O anúncio do regresso fica na S4, porque a região viva que ele usa é a mesma S4 que serve o retorno vindo de `/entrar`.

## Requirements

- **E07-REQ-08 — Entrar a partir da consulta:** IF um visitante sem sessão abrir `/consultar`, THEN o sistema shall mostrar na barra «Entrar e pedir o orçamento» em vez do botão que envia.
- **E07-REQ-09 — A escolha atravessa a entrada:** WHEN o visitante carregar em «Entrar e pedir o orçamento», o sistema shall levá-lo a `/entrar?destino=/consultar` com os identificadores na URL.
- **E07-REQ-10 — O regresso à consulta:** WHEN o cliente entrar depois desse desvio, o sistema shall devolvê-lo a `/consultar` com a escolha anterior marcada.

## Invariants & Boundaries

- Binding invariants: `INV-1` (leitura isolada), `INV-2` (escrita isolada), `INV-3` (sem acesso cruzado), `INV-6` (interface trilíngue), `INV-7` (traduções revistas)
- Must not change: o desvio de `E01-REQ-39` e a verificação de `E01-REQ-39` na história 1.3 do E01 — só deixa de haver um botão de envio na barra para quem não tem sessão; o destino guardado, a URL com os identificadores e a devolução depois do login continuam os mesmos.
- Must not change: o contrato de `consulta_criar` da 1.3 do E01 e a marcação da escolha na URL (`?servicos=`).
- Must not change: a composição do pedido, o total e o Pix; a consulta continua sem preço e fora do pedido (AD-22).
- Not in this story: o anúncio em região viva do regresso é da S4, que também anuncia o retorno ao `/entrar`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-08 | `/consultar` aberto sem sessão | A barra mostra «Entrar e pedir o orçamento» e nenhum botão que envie a consulta | `e2e/consultar.spec.ts`, sem sessão |
| E07-REQ-09 | Sem sessão, dois serviços marcados, carregar em «Entrar e pedir o orçamento» | A rota é `/entrar`, o destino é `/consultar` e os dois identificadores seguem na URL | `e2e/consultar.spec.ts`, leitura de URL |
| E07-REQ-10 | Entrar depois desse desvio | A pessoa volta a `/consultar` com os dois serviços marcados e a contagem a dizer dois | `e2e/consultar.spec.ts` com sessão |
| E07-REQ-08 | O mesmo botão da barra a 390×844 | O botão mede 44 px de altura ou mais | Linha de `targets.md` marcada para a S4, que passa a varrer `/consultar` |
| INV-1, INV-2, INV-3 | Um segundo cliente a pedir a mesma URL e a tentar gravar em nome do primeiro | O segundo cliente não lê nem grava linhas do primeiro | `supabase/tests/rls.test.sql`, secção de dois clientes de `E01-REQ-25` a `E01-REQ-27` |
| INV-6, INV-7 | A barra em PT, EN e ES | O texto «Entrar e pedir o orçamento» aparece na língua escolhida e vive no catálogo | `e2e/idioma.spec.ts` |

Verify: Abrir `/consultar` sem sessão, escolher dois serviços, carregar em «Entrar e pedir o orçamento», entrar e confirmar os dois serviços ainda marcados.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/epic-e07-qualidade-de-ui.md, section Requirements
- companion — _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/targets.md, section Ações medidas
- ux-audit — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, section R5 — A consulta até ao fim (High)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, section Components
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, sections Consulta de serviços e Storyboard C
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, AD-22
- sibling — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos.md, section Verification E01-REQ-39

## Notes

- Decision: 2026-12-14 — a história não repete o desvio da 1.3 do E01 nem reescreve `E01-REQ-39`: muda só a barra da consulta, que hoje oferece o botão de envio a quem não tem sessão.
- Decision: 2026-12-14 — a S3 espera pela S2 porque a barra nova é um botão da rota `/entrar` na ida e o regresso passa pelo catálogo que a S2 tornou focável.
- Assumption: o catálogo de `lib/i18n` já tem `compor.catalogo.entrar` («Entrar e continuar o pedido») e o desvio já existe no código da 1.3 do E01; a história muda o rótulo da barra da consulta para «Entrar e pedir o orçamento» e reaproveita `escreverEscolha` (`lib/dominio/catalogo.ts`) para pôr a escolha na URL de `/entrar`.
