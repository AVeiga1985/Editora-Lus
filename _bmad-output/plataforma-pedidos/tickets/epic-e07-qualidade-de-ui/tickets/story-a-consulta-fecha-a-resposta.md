---
id: 5
type: story
title: "A consulta fecha a resposta"
parent: epic-e07-qualidade-de-ui
covers: ["E07-REQ-12", "E07-REQ-13", "E07-REQ-14", "E07-REQ-15"]
okrs: []
invariants: ["INV-6", "INV-7"]
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
after: [4]
refined: true
hitl: false
risk: medium
---

# A consulta fecha a resposta

## Description

Fecha o resto da R5: quem envia uma consulta fica no recibo com o foco onde está a resposta, e uma recusa do servidor — por sistema, por escolha vazia ou por identificador inválido — fica anunciada e recebe o foco sem perder a escolha, mesmo quando a falha é de rede e a pessoa tem sessão.

## Requirements

- **E07-REQ-12 — O foco no recibo:** WHEN a consulta ficar gravada, o sistema shall pôr o foco no título do recibo.
- **E07-REQ-13 — O erro anunciado:** IF o servidor recusar a consulta, THEN o sistema shall anunciar o motivo em `role="alert"`.
- **E07-REQ-14 — O foco no erro:** WHEN o alerta do erro aparecer, o sistema shall pôr-lhe o foco.
- **E07-REQ-15 — O erro de rede:** IF a consulta falhar por rede, THEN o sistema shall mostrar o alerta de erro na mesma rota.

## Invariants & Boundaries

- Binding invariants: `INV-6` (interface trilíngue), `INV-7` (traduções revistas)
- Must not change: o texto «A registar…» com as caixas bloqueadas e o `aria-busy` do botão, que a 1.3 do E01 já tem.
- Must not change: a escolha continua a não ser limpa por um erro, e `consulta_criar` continua a ser a única escrita.
- Must not change: a rota de `/consultar` não muda quando o pedido falha por rede, e o desvio de `E01-REQ-39` para quem não tem sessão continua igual na S3; esta história não lhe toca.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-12 | Consulta enviada com sessão | O recibo «Consulta recebida» aparece e o foco activo está no título do recibo | `e2e/consultar.spec.ts`, foco activo |
| E07-REQ-13 | Servidor a recusar o envio, por sistema, escolha vazia e identificador inválido | O alerta com cada um dos três motivos está anunciado e os serviços escolhidos continuam marcados | `e2e/consultar.spec.ts`, resposta de erro simulada |
| E07-REQ-14 | Qualquer um dos três motivos de erro | O foco activo está no alerta | `e2e/consultar.spec.ts`, foco activo |
| E07-REQ-15 | Com sessão, `page.route` a abortar o pedido da consulta | O alerta de erro aparece na mesma rota, `/consultar` | `e2e/consultar.spec.ts`, `page.route(…).abort()` |
| INV-6, INV-7 | Recibo e alerta em PT, EN e ES | O título do recibo e o motivo do alerta aparecem na língua escolhida | `e2e/idioma.spec.ts` |

Verify: Enviar uma consulta com sessão e confirmar o foco no título do recibo; provocar um erro de envio e confirmar o alerta com foco e a escolha ainda marcada.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/epic-e07-qualidade-de-ui.md, section Requirements
- ux-audit — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, section R5 — A consulta até ao fim (High)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, section Components
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, sections Estados da consulta e Storyboard C
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, AD-22

## Notes

- Decision: 2026-12-14 — a história não promete um título de documento próprio para o recibo: a auditoria pede que a resposta se anuncie em `role="alert"` e com foco, e é isso que `E07-REQ-13` e `E07-REQ-14` exigem.
- Decision: 2026-12-14 — o aviso ao vivo do erro de envio vive aqui e não na S3: o erro só existe depois de haver envio, e a S3 não envia nada. É a S5 que junta o recibo, a recusa e a falha de rede.
- Assumption: o e2e de `E07-REQ-15` simula a falha com `page.route(…).abort()` sobre o pedido de `consulta_criar` de quem tem sessão, sem servidor de rede.
