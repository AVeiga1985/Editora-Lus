---
tracker_id: ""
id: 1
type: story
title: "Responder o briefing"
parent: epic-e02-briefing-do-autor
covers: ["E02-REQ-01", "E02-REQ-02", "E02-REQ-03", "E02-REQ-04", "E02-REQ-05", "E02-REQ-06", "E02-REQ-07", "E02-REQ-12", "E02-REQ-13", "E02-REQ-14", "E02-REQ-15", "E02-REQ-16", "E02-REQ-17", "E02-REQ-18", "E02-REQ-19", "E02-REQ-20", "E02-REQ-21", "E02-REQ-22", "E02-REQ-23", "E02-REQ-24", "E02-REQ-25", "E02-REQ-26", "E02-REQ-27", "E02-REQ-28", "E02-REQ-29", "E02-REQ-30", "E02-REQ-31", "E02-REQ-32", "E02-REQ-33", "E02-REQ-34", "E02-REQ-35", "E02-REQ-36", "E02-REQ-37", "E02-REQ-38"]
okrs: []
invariants: ["INV-1", "INV-2", "INV-5", "INV-6", "INV-7"]
context: ["_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e02-briefing-do-autor/ux-epic-e02-briefing-do-autor.md", "_bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor.md"]
after: []
assignee: ""
refined: true
hitl: false
risk: medium
---

# S1 — Responder o briefing

## Description

O autor abre o briefing com pagamento confirmado e responde pergunta a pergunta com explicação e exemplo, podendo voltar a corrigir respostas anteriores, com as respostas gravadas e isoladas.

## Requirements

- **E02-REQ-01 — Briefing aberto:** WHEN o cliente abre o link do briefing, o sistema shall mostrar o estado atual do pedido.
- **E02-REQ-02 — Pagamento não confirmado:** WHEN o pagamento não está confirmado, o sistema shall mostrar o estado do pagamento e não mostrar o briefing.
- **E02-REQ-03 — Pedido sem criação:** WHEN o pedido não inclui criação do livro, o sistema shall não mostrar o briefing.
- **E02-REQ-04 — Sem sessão:** WHEN o cliente não tem sessão, o sistema shall redirecionar para `/entrar` e voltar ao mesmo pedido após login.
- **E02-REQ-05 — Pedido alheio:** WHEN o cliente abre um pedido de outro, o sistema shall responder como pedido inexistente, sem dados.
- **E02-REQ-06 — Briefing em leitura:** WHEN o pedido está em `aguardando_blueprint`, o sistema shall mostrar o briefing em leitura, sem campos editáveis.
- **E02-REQ-07 — Briefing em andamento:** WHEN o pedido está em `respondendo`, o sistema shall mostrar o briefing com a pergunta atual e a régua.
- **E02-REQ-12 — Uma pergunta por vez:** O sistema shall mostrar apenas uma pergunta de cada vez, com sua explicação e exemplo.
- **E02-REQ-13 — Voz da pergunta:** O sistema shall mostrar a pergunta na voz Fraunces 24px, número e metadados em IBM Plex Mono 14px cinza.
- **E02-REQ-14 — Voz da explicação:** O sistema shall mostrar a explicação e exemplo em corpo menor e cinza.
- **E02-REQ-15 — Pergunta sem explicação:** WHEN a pergunta não tem explicação no catálogo, o sistema shall mostrar só a pergunta e os exemplos, sem espaço vazio.
- **E02-REQ-16 — Campo de resposta:** O sistema shall mostrar em cada pergunta um campo de resposta em texto com rótulo visível.
- **E02-REQ-17 — Régua de 22:** O sistema shall mostrar uma régua lateral com 22 posições, uma por pergunta, durante todo o preenchimento.
- **E02-REQ-18 — Posições da régua:** O sistema shall marcar na régua a atual em vermelho, as respondidas em tinta e as não respondidas em papel-3.
- **E02-REQ-19 — Posição atual:** O sistema shall marcar a posição da pergunta atual da régua com `aria-current="step"`.
- **E02-REQ-20 — Só feita reabre:** O sistema shall permitir clicar apenas nas posições feitas da régua e deixar as futuras sem ação de clique.
- **E02-REQ-21 — Régua em telemóvel:** O sistema shall manter a régua e a pergunta sem rolagem horizontal da página a 390 px de largura.
- **E02-REQ-22 — Resposta vazia:** IF o cliente enviar resposta vazia ou só com espaços, THEN o sistema shall manter a pergunta atual e indicar que a resposta é obrigatória.
- **E02-REQ-23 — Sem validação:** O sistema shall não validar o conteúdo das respostas nem sugerir respostas ao cliente.
- **E02-REQ-24 — Salvar ao enviar:** WHEN o cliente envia a resposta de uma pergunta, o sistema shall gravar o texto dessa pergunta no pedido.
- **E02-REQ-25 — Uma resposta por pergunta:** O sistema shall manter no máximo uma resposta gravada por pergunta de cada pedido.
- **E02-REQ-26 — Nova substitui:** WHEN o cliente grava uma resposta nova para a mesma pergunta, o sistema shall substituir o texto anterior.
- **E02-REQ-27 — Avançar:** WHEN a resposta é gravada e existe pergunta seguinte, o sistema shall mostrar a pergunta seguinte e marcar a anterior como feita.
- **E02-REQ-28 — Só grava ao enviar:** O sistema shall gravar a resposta apenas quando o cliente a envia, nunca a meio da digitação.
- **E02-REQ-29 — Primeira resposta:** WHEN o cliente grava a primeira resposta de um pedido confirmado, o sistema shall passar o pedido ao estado `respondendo`.
- **E02-REQ-30 — Falha mantém:** IF a gravação de uma resposta falhar, THEN o sistema shall manter a pergunta atual, o texto digitado e o estado do pedido.
- **E02-REQ-31 — Falha tenta de novo:** IF a gravação de uma resposta falhar, THEN o sistema shall anunciar «Não conseguimos falar com o servidor. Tente outra vez.» com tentar de novo.
- **E02-REQ-32 — Sem conexão:** WHILE o cliente está sem conexão, o sistema shall mostrar «Sem conexão — suas respostas salvas continuam aqui.» e não dar nenhuma resposta por gravada.
- **E02-REQ-33 — Mantém anteriores:** WHILE o cliente está sem conexão, o sistema shall manter visíveis as respostas já gravadas.
- **E02-REQ-34 — Fechar browser:** WHEN o cliente fecha e reabre o browser a meio, o sistema shall mostrar as respostas já gravadas e marcá-las como feitas na régua.
- **E02-REQ-35 — Reabrir feita:** WHEN o cliente clica numa posição feita da régua, o sistema shall reabrir essa pergunta com o texto da resposta gravada no campo.
- **E02-REQ-36 — Regravar substitui:** WHEN o cliente regrava uma resposta reaberta, o sistema shall substituir apenas essa resposta.
- **E02-REQ-37 — Volta à aberta:** WHEN o cliente regrava uma resposta reaberta, o sistema shall voltar à primeira pergunta sem resposta.
- **E02-REQ-38 — Mantém outras:** WHEN o cliente regrava uma resposta reaberta, o sistema shall manter intactas as respostas das outras perguntas.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Leitura isolada), `INV-2` (Escrita isolada), `INV-5` (Sem tradução em pedido), `INV-6` (Perguntas nos três idiomas), `INV-7` (Textos pré-traduzidos no código)
- Must not change: estado do pedido fora de `confirmado` e `respondendo`, acesso a pedidos alheios, comportamento da sessão

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| [E02-REQ-01] | Link do pedido com pagamento confirmado | Estado do pedido visível, briefing aberto | Manual |
| [E02-REQ-02] | Link com pagamento não confirmado | Mensagem de estado do pagamento, briefing fechado | Manual |
| [E02-REQ-05] | Link de pedido alheio | Resposta "Pedido inexistente", sem dados | Manual |
| [E02-REQ-22] | Resposta vazia na pergunta 1 | Pergunta 1 mantida, indicador de obrigatório | Manual |
| [E02-REQ-24] | Resposta enviada na pergunta 1 | Resposta gravada, avança para pergunta 2 | Manual |
| [E02-REQ-35] | Clique na posição 5 da régua | Pergunta 5 reaberta com resposta gravada | Manual |
| [E02-REQ-36] | Edição e reenvio na pergunta 5 | Apenas resposta 5 atualizada, outras intactas | Manual |
| [E02-REQ-32] | Desconexão durante digitação | Barra "Sem conexão", respostas anteriores visíveis | Manual |
| [E02-REQ-34] | Fechar e reabrir browser | Todas as respostas gravadas marcadas como feitas | Manual |

Verify: O autor completa as 22 perguntas, edita respostas anteriores, fecha e reabre o browser, e todas as respostas permanecem visíveis e intactas.

## References

- parent — [_bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/epic-e02-briefing-do-autor.md, Requirements]
- design — [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e02-briefing-do-autor/ux-epic-e02-briefing-do-autor.md](https://github.com/your-org/editora-lus/blob/main/_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e02-briefing-do-autor/ux-epic-e02-briefing-do-autor.md)
- architecture — [_bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor.md](https://github.com/your-org/editora-lus/blob/main/_bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor.md)

## Notes

- Assumption: Todas as 22 perguntas aceitam resposta em texto livre (E02-REQ-16).
- Decision: 2026-12-19 - Adopted chunky story slice map verbatim from PRD v1.2.0.