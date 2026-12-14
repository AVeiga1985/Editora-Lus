---
id: 6
type: story
title: "A página do pagamento"
parent: epic-e01-entrar-e-pagar
covers: [E01-REQ-62, E01-REQ-63, E01-REQ-64, E01-REQ-65]
invariants: [INV-6]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md]
after: [3]
refined: true
hitl: false
risk: medium
---

# A página do pagamento

## Description

«Já fiz o pagamento» deixa de avisar num clique: pede confirmação com o número, o valor gravado e se há comprovante, no diálogo do DESIGN. A resposta do servidor — sucesso ou falha — passa a ser anunciada, e o único overlay do produto deixa de estar fora do sistema.

## Requirements

- **E01-REQ-62 — Confirmar antes de avisar:** WHEN o cliente carregar em «Já fiz o pagamento», o sistema shall abrir uma confirmação com o número, o valor gravado e o comprovante.
- **E01-REQ-62 — Nada sai antes de confirmar:** WHILE a confirmação estiver aberta, o sistema shall enviar nenhum pedido de aviso de pagamento.
- **E01-REQ-62 — Foco em «Cancelar»:** WHEN a confirmação abrir, o sistema shall pôr o foco em «Cancelar».
- **E01-REQ-62 — Esc devolve o foco:** WHEN o cliente carregar em Esc ou em «Cancelar», o sistema shall fechar a confirmação e devolver o foco ao botão de origem.
- **E01-REQ-62 — Um caminho para avisar:** WHEN o cliente carregar em «Enviar o aviso» na confirmação, o sistema shall enviar o aviso de pagamento e fechar a confirmação.
- **E01-REQ-63 — Diálogo do DESIGN:** O sistema shall desenhar a confirmação e o diálogo de cancelar com a componente de diálogo do DESIGN.
- **E01-REQ-63 — Escala do diálogo:** O sistema shall manter o diálogo com a borda de tinta, a sombra dura e a largura máxima do DESIGN.
- **E01-REQ-64 — Aviso anunciado:** WHEN o aviso de pagamento for registado, o sistema shall anunciar «Aviso registado» numa região viva durante seis segundos.
- **E01-REQ-64 — Comprovante anunciado:** WHEN o comprovante for enviado, o sistema shall anunciar o sucesso na mesma região viva.
- **E01-REQ-64 — Movimento reduzido:** WHILE o sistema pedir menos movimento, o sistema shall mostrar o anúncio sem transição.
- **E01-REQ-65 — Falha anunciada:** IF o envio do aviso ou do comprovante falhar, THEN o sistema shall anunciar o erro em `role="alert"` e devolver o foco ao aviso.

## Invariants & Boundaries

- **INV-6 — Interface trilíngue:** o texto do diálogo, do toast e dos erros vem do catálogo nas três línguas.
- Must not change: o anexo continua opcional (E01-REQ-52), a falha nunca perde o pedido (E01-REQ-51) e a ordem gravar-fila-antes-do-webhook (AD-22).
- Must not change: o erro de sistema do formulário de entrada que já usa `role="alert"` com foco.
- Not in this story: o recibo do comprovante com pré-visualização (auditoria, já existente) e o feedback do perfil, que usa o mesmo toast.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-62 | Abrir um pedido pendente e carregar em «Já fiz o pagamento» | A confirmação abre com número, valor e comprovante, e a aba de rede fica vazia até confirmar | E2E |
| E01-REQ-62 | Carregar em Esc e depois em «Cancelar» | A confirmação fecha e o foco está de novo no botão «Já fiz o pagamento» | E2E |
| E01-REQ-62 | Carregar em «Enviar o aviso» | O pedido passa a `em_analise` e a confirmação fecha | E2E + teste da RPC |
| E01-REQ-63 | Ler o diálogo aberto | A largura máxima é ≤ 440 px e a sombra contém `6px 6px 0` | E2E |
| E01-REQ-63 | Abrir o diálogo de cancelar | Usa a mesma componente de diálogo do DESIGN, sem classes ad hoc | Inspeção + E2E |
| E01-REQ-64 | Confirmar o aviso e enviar o comprovante | Um `[role="status"]` mostra o texto esperado e desaparece aos 6 s | E2E |
| E01-REQ-64 | Repetir com movimento reduzido | O anúncio aparece sem transição | E2E |
| E01-REQ-65 | Falhar a rede no envio do aviso | O texto de erro aparece em `role="alert"` com foco e o botão volta ativo | E2E |
| E01-REQ-65 | Falhar a rede no envio do comprovante | A falha do comprovante é anunciada em `role="alert"` e não fecha o formulário | E2E |

Verify: O clique em «Já fiz o pagamento» não faz pedido de rede e o diálogo mostra o número e o valor; confirmar anuncia «Aviso registado» numa região viva, e uma falha de rede é um alerta com foco e o botão outra vez ativo.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, sections Components (dialog, toast, comprovante) e Shapes
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, sections State Patterns, Interaction Primitives e Accessibility Floor
- ux-audit — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, sections Remediation backlog R3 e R4, State and edge coverage e Accessibility and keyboard
- architecture — _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md, section Component and state flows, aviso de pagamento

## Notes

- Risk: medium — um aviso enviado por engano põe um pedido na fila do admin e obriga a conferência manual; a confirmação é o que fecha esse caminho.
- Assumption: R3 e R4 ficam na mesma história porque o mesmo diálogo repete número, valor e comprovante e o anúncio do sucesso e da falha fecha o aviso; os dois vivem em `components/pedido` e no mesmo ficheiro de estilos.
- Must not change: o alvo de 44 px do rótulo do comprovante pertence à R6 e não entra aqui, para que nenhum critério dependa do épico de qualidade de UI.
