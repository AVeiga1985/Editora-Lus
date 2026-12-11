---
id: 3
type: story
title: "A consulta de serviços"
parent: epic-e01-entrar-e-pagar
covers: [E01-REQ-36, E01-REQ-37, E01-REQ-38, E01-REQ-39, E01-REQ-40]
invariants: [INV-1, INV-2, INV-3]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# A consulta de serviços

# A consulta de serviços

## Description

O cliente escolhe em `/consultar` os serviços que não têm preço de tabela, pede orçamento e recebe o recibo com data e serviços, sem preço, sem total e sem Pix.

Fecha o outro lado do catálogo: os oito serviços que ficaram sem preço deixam de ser linhas mortas no checkout e passam a um pedido de orçamento com rasto, que a equipa atende pelo painel de E05. A consulta não é venda e não conta para OKR nenhum.

## Requirements

- **E01-REQ-36 — Consulta gravada:** WHEN o cliente confirma serviços a consultar, o sistema shall gravar a consulta e a linha de aviso aos admins na mesma transação.
- **E01-REQ-37 — Secção certa:** IF o pedido de consulta incluir um serviço vendável, THEN o sistema shall recusar a consulta e não gravar nada.
- **E01-REQ-38 — Sem preço:** O sistema shall mostrar a consulta sem preço, sem total e sem bloco de pagamento.
- **E01-REQ-39 — Consulta sem sessão:** IF um visitante sem sessão confirmar a consulta, THEN o sistema shall levá-lo a `/entrar` e devolver a escolha depois do login.
- **E01-REQ-40 — Consulta recebida:** WHEN a consulta ficar gravada, o sistema shall mostrar «Consulta recebida» qualquer que seja o estado do aviso.

## Invariants & Boundaries

- **INV-1 — Leitura isolada:** Um cliente shall ler somente as próprias linhas.
- **INV-2 — Escrita isolada:** Um cliente shall escrever somente as próprias linhas.
- **INV-3 — Sem acesso cruzado:** Nenhum cliente shall aceder a dados de outro cliente.
- **Decisão vinculativa — AD-22:** `consulta_criar(servicos)` exige sessão, recusa serviço da secção `catalogo` ou inativo e grava a consulta e a linha de `notificacoes` na mesma transação.
- **Decisão vinculativa — AD-11:** a linha da outbox nasce na transação da consulta; o envio é do dispatcher de E05 e falhar não desfaz a consulta.
- **Não muda:** a consulta não tem preço, total, Pix nem estado de pedido, e não entra em `pedido_eventos` nem no relatório mensal.
- **Não muda:** nenhum serviço da secção `consulta` entra no checkout (S2).
- **Fora do âmbito:** a fila de consultas no painel, `consulta_atender` e o dispatcher do WhatsApp (E05).
- **Touch point:** `/entrar?destino=/consultar` — a devolução da escolha depois do login reusa o destino guardado da S1; owner: S1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-36 | Com sessão, escolher dois serviços e «Fazer consulta» | Uma linha em `consultas`, duas em `consulta_itens` e uma em `notificacoes` com o fluxo da consulta | Teste de integração |
| E01-REQ-37 | Pedir `consulta_criar` com um `servico_id` da secção `catalogo` | A RPC recusa e nenhuma linha nasce em `consultas` nem em `notificacoes` | Teste da RPC |
| E01-REQ-38 | Ler o recibo da consulta | Data e serviços, sem preço, sem total e sem bloco Pix | E2E |
| E01-REQ-39 | Sem sessão, escolher serviços e carregar em «Fazer consulta» | Leva a `/entrar?destino=/consultar` e a escolha volta marcada depois do login | E2E |
| E01-REQ-40 | Desligar o dispatcher e confirmar uma consulta | «Consulta recebida» aparece com a consulta gravada e a linha pendente na outbox | Teste de integração |

**Verify:** Sem sessão, o pedido de consulta leva a `/entrar` e volta com a escolha; com sessão, dois serviços de consulta ficam gravados com a linha de aviso na mesma transação e o ecrã diz «Consulta recebida» mesmo com o aviso falhado.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, section Componentes
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, sections `consulta-ponte`, `consulta-item`, `consulta-bar`, `consulta-recebida` e Estados da consulta
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md, section Serviços a consultar: outra superfície, outro objeto
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-11, AD-22)
- architecture — _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md, section Component and state flows, fork da consulta

## Notes

- Assumption: `/consultar` mostra os oito serviços da secção `consulta` lidos de `servicos`, com nome e descrição das chaves de `lib/i18n`, e não uma lista escrita à mão.
- Assumption: o recibo mostra a data e os serviços pedidos, sem preço sugerido; o valor combina-se por WhatsApp, como o guia de serviços promete.
