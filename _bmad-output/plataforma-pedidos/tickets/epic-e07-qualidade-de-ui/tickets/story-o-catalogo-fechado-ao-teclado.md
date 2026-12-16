---
id: 2
type: story
title: "O catálogo fechado aberto ao teclado"
parent: epic-e07-qualidade-de-ui
covers: ["E07-REQ-06", "E07-REQ-07"]
okrs: []
invariants: ["INV-6", "INV-7"]
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-porta-de-entrada.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos.md
after: [1]
refined: true
hitl: false
risk: medium
---

# O catálogo fechado aberto ao teclado

## Description

Fecha a segunda metade da R6 da auditoria: hoje, sem sessão, as caixas do catálogo de `/entrar` levam `disabled` e por isso o teclado salta-as todas — quem não usa o rato nunca fica a saber que existem, nem por que não as pode marcar. As caixas passam a ser focáveis e a dizer, por `aria-describedby`, por que estão fechadas, e continuam a não aceitar a marcação.

## Requirements

- **E07-REQ-06 — O catálogo fechado com teclado:** WHILE o visitante estiver sem sessão, o sistema shall manter as caixas do catálogo focáveis e marcadas como indisponíveis para leitores de ecrã.
- **E07-REQ-07 — O motivo na caixa fechada:** WHILE o catálogo estiver fechado, o sistema shall ligar a cada caixa o motivo de estar fechada por `aria-describedby`.

## Invariants & Boundaries

- Binding invariants: `INV-6` (interface trilíngue), `INV-7` (traduções revistas)
- Must not change: o catálogo fechado continua a não mudar a escolha — a caixa passa a ser focável e a dizer por que está fechada, e nunca a aceitar a marcação.
- Must not change: a caixa da base, que já cita o próprio motivo por `composicao.tsx:403` (`aria-describedby="compor-base-desc"`), e o bloco `data-apenas-catalogo` de `composicao.tsx:522-533`, que ganha `id` e continua a ser a fonte do motivo e a levar a `/entrar`.
- Must not change: o catálogo com sessão, onde as caixas funcionam como hoje.
- Must not change: nada da composição do pedido, do total, do Pix ou do aviso de pagamento.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-06 | `/entrar` sem sessão, só com Tab e barra de espaço | Cada caixa do catálogo recebe foco, tem `aria-disabled` e não muda a escolha | `e2e/composicao.spec.ts` com teclado |
| E07-REQ-07 | `/entrar` sem sessão | Cada caixa anuncia por `aria-describedby` o motivo e o bloco `data-apenas-catalogo` continua visível com o link para `/entrar` | `e2e/composicao.spec.ts` |
| E07-REQ-06 | `/entrar` com sessão | As caixas voltam a marcar e desmarcar como hoje, e o teclado não é bloqueado | `e2e/composicao.spec.ts` (os casos de hoje continuam verdes) |
| INV-6, INV-7 | `/entrar` sem sessão em PT, EN e ES | O motivo anunciado pelas caixas aparece na língua escolhida | `e2e/idioma.spec.ts` |

Verify: Abrir `/entrar` sem sessão, percorrer o catálogo só com Tab e confirmar que cada caixa recebe foco, anuncia o motivo e não fica marcada.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/epic-e07-qualidade-de-ui.md, section Requirements
- ux-audit — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, section R6 — Alvos e teclado ao tamanho prometido (Medium)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, section Components
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md, section Accessibility Floor
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, section Alvo
- sibling — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-porta-de-entrada.md
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, AD-22

## Notes

- Decision: 2026-12-14 — o teclado do catálogo é história própria por pedido do dono do produto: mexe na composição das caixas e tem aceite próprio, ao passo que a S1 é só medida de alvos.
- Decision: 2026-12-14 — o `disabled` das caixas fechadas sai e entra `aria-disabled` com `aria-describedby`; a escolha não muda e o envio continua a passar pelo desvio de `E01-REQ-39`.
- Decision: 2026-12-14 — sem sessão não há `<form>` no catálogo: o único destino é o link de `composicao.tsx:527-532` para `/entrar` com a escolha na URL, e nada grava. Basta portanto impedir a marcação na própria caixa, sem inventar um envio que não existe.
- Decision: 2026-12-14 — o e2e de teclado é novo: hoje nenhum ficheiro de `e2e/` usa `page.keyboard`, e os testes das caixas usam `locator.check()`. A história prova o foco com Tab e recusa com a barra de espaço.
- Assumption: a nota que explica o catálogo fechado já existe — `composicao.tsx:522-533`, `t("compor.catalogo.nota")` em `lib/i18n/{pt,en,es}.ts` — e recebe um `id` estável para as caixas a citarem; nenhuma chave nova entra nas três línguas.
