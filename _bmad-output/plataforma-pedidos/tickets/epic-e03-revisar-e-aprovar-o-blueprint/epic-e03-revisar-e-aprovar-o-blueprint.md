---
type: epic
title: "E03 — Revisar e aprovar o blueprint"
parent: "plataforma-pedidos"
covers: ["CAP-4", "CAP-7", "CAP-8"]
okrs: ["OKR-1", "OKR-2", "OKR-3"]
invariants: ["INV-6", "INV-7", "INV-10", "INV-14", "INV-15", "INV-16", "INV-17"]
sources:
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
companions:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
after: ["epic-e02-briefing-do-autor", "epic-e05-operar-o-pedido"]
refined: false
risk: "medium"
---

# E03 — Revisar e aprovar o blueprint

## Description

Entrega ao admin a leitura das respostas e o upload do blueprint, e ao cliente a leitura, o comentário com até duas revisões e a aprovação. É o épico onde o prazo de 24h se prova ou se perde, e onde o cliente decide se o livro avança.

## Outcome

O cliente lê o blueprint, comenta no máximo duas vezes e aprova sem sair do painel, e o admin sabe exatamente que pedidos esperam por ele.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured |
| --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Blueprint publicado nas 24h após o envio das respostas | não existe | ≥ 85% dos pedidos | ≥ 95% | 100% e mediana ≤ 12h | Envio final da 22ª resposta × upload do blueprint, lida mensalmente |
| OKR-2 | Livro publicado nas 48h após a aprovação | não existe | ≥ 85% | ≥ 95% | 100% e mediana ≤ 24h | Aprovação × upload do livro, lida mensalmente |
| OKR-3 | Pedidos com todos os prazos cumpridos no mês | não existe | ≥ 80% | ≥ 92% | 100% | Pedidos do mês em que o blueprint saiu até 24h após a 22ª resposta e o livro até 48h após a aprovação |

## Invariants

- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface em português, inglês ou espanhol conforme a escolha do utilizador.
- **INV-7 — Traduções revistas:** As traduções da interface shall ser mantidas no código e revistas.
- **INV-10 — Integridade do blueprint:** IF o pedido já tiver usado as duas revisões do blueprint, THEN o sistema shall impedir novo comentário e aceitar apenas a aprovação.
- **INV-14 — Publicação pelo upload:** O sistema shall registar a publicação do blueprint e do livro somente por upload do admin.
- **INV-15 — Publicação sem marcação manual:** O sistema shall não aceitar marcação manual de "publicado" em blueprint ou livro.
- **INV-16 — Upload limitado:** O sistema shall recusar ficheiros acima de 50 MB.
- **INV-17 — Extensões declaradas:** O sistema shall aceitar apenas as extensões declaradas para blueprint e livro.

## Done when

- O admin publica o blueprint por upload e o cliente vê o blueprint publicado no painel.
- O cliente comenta uma vez, recebe a correção, comenta a segunda, e na terceira tentativa já não consegue comentar, só aprovar.
- INV-10 provada por tentativa de terceiro comentário, recusada com mensagem clara.
- INV-16 e INV-17 provadas no upload do blueprint: 51 MB e extensão não declarada recusados.
- A aprovação regista a data que inicia o prazo de 48h do livro e aparece no painel do admin.
- A instrumentação de OKR-1 regista o upload do blueprint contra a data da 22ª resposta.
- Banda alvo: OKR-1 ≥ 85%, OKR-2 ≥ 85% e OKR-3 ≥ 80% no primeiro mês de operação real.

## Boundaries

- Non-goal: o cliente não edita o blueprint; só comenta ou aprova.
- Non-goal: o blueprint não é gerado no sistema; vem do LUSNE pelo upload do admin.
- Touch point: E05 — componente de upload e bucket `entregas`; este épico consome-o e fixa limite e extensões do blueprint.
- Touch point: LUSNE — produção do blueprint fora do sistema.

## References

- parent — _bmad-output/plataforma-pedidos/plataforma-pedidos.md, section Capabilities
- prd — _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md, section Epic map, E03: Revisar e aprovar o blueprint
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md

## Notes

- Decision: 2026-12-09 — duas revisões é o máximo por pedido; a terceira tentativa de comentário é recusada e só resta aprovar.
- Decision: 2026-12-09 — o aviso de blueprint publicado fica só no estado do painel, sem WhatsApp; o webhook n8n não é chamado aqui.
