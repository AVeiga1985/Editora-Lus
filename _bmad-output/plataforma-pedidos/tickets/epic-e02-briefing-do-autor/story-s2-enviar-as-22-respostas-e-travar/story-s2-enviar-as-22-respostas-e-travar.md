---
tracker_id: ""
id: 2
type: story
title: "Enviar as 22 respostas e travar"
parent: epic-e02-briefing-do-autor
covers: ["E02-REQ-08", "E02-REQ-09", "E02-REQ-10", "E02-REQ-11", "E02-REQ-39", "E02-REQ-40", "E02-REQ-41", "E02-REQ-42", "E02-REQ-43", "E02-REQ-44", "E02-REQ-45", "E02-REQ-46", "E02-REQ-47", "E02-REQ-48", "E02-REQ-49", "E02-REQ-50", "E02-REQ-51", "E02-REQ-52", "E02-REQ-53", "E02-REQ-54", "E02-REQ-55", "E02-REQ-65", "E02-REQ-66", "E02-REQ-67", "E02-REQ-68"]
okrs: ["OKR-1", "OKR-3", "OKR-4"]
invariants: ["INV-1", "INV-2", "INV-5", "INV-6", "INV-7"]
context: ["_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e02-briefing-do-autor/ux-epic-e02-briefing-do-autor.md", "_bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor.md"]
after: []
assignee: ""
refined: true
hitl: false
risk: medium
---

# S2 — Enviar as 22 respostas e travar

## Description

Na 22ª resposta, o autor confirma o envio final, o formulário trava, o pedido passa a `aguardando_blueprint` com a data do envio em UTC, iniciando o prazo de 24h para o blueprint.

## Requirements

- **E02-REQ-08 — Ação primária:** WHILE as 22 respostas estiverem gravadas e o formulário não estiver enviado, o sistema shall oferecer a ação «Enviar as 22 respostas».
- **E02-REQ-09 — Briefing enviado:** WHEN o pedido está em `aguardando_blueprint`, o sistema shall mostrar o briefing em leitura, sem campos editáveis e sem ação de envio.
- **E02-REQ-10 — Prazo declarado:** WHEN o pedido está em `aguardando_blueprint`, o sistema shall declarar o prazo de 24h sem cronómetro.
- **E02-REQ-11 — Mensagem de recebimento:** WHEN o envio final é gravado, o sistema shall mostrar «Recebemos suas 22 respostas. Seu blueprint sai em até 24h.».
- **E02-REQ-39 — Dialog na 22ª:** WHEN o cliente envia a resposta da pergunta 22, o sistema shall abrir o dialog «Enviar as 22 respostas?».
- **E02-REQ-40 — Resposta gravada primeiro:** WHEN o cliente envia a resposta da pergunta 22, o sistema shall gravar essa resposta antes de abrir o dialog.
- **E02-REQ-41 — Explicação da trava:** O sistema shall informar no dialog que, ao confirmar, as 22 respostas são enviadas e não podem mais ser editadas.
- **E02-REQ-42 — Foco em Cancelar:** WHEN o dialog abre, o sistema shall colocar o foco no botão «Cancelar».
- **E02-REQ-43 — Cancelar devolve escolha:** WHEN o cliente cancela o dialog, o sistema shall fechá-lo sem enviar o formulário e manter todas as posições da régua reabríveis.
- **E02-REQ-44 — Envio disponível:** WHILE as 22 respostas estiverem gravadas e o formulário não estiver enviado, o sistema shall oferecer a ação «Enviar as 22 respostas».
- **E02-REQ-45 — Confirmação do envio:** WHEN o cliente carrega em «Enviar as 22 respostas», o sistema shall abrir o dialog «Enviar as 22 respostas?».
- **E02-REQ-46 — Exige 22 respostas:** IF faltar resposta em qualquer pergunta, THEN o sistema shall recusar o envio final e não travar o formulário.
- **E02-REQ-47 — OK envia e trava:** WHEN o cliente confirma no dialog, o sistema shall gravar o envio final e travar o formulário.
- **E02-REQ-48 (OKR-1) — Data do envio:** WHEN o envio final é gravado, o sistema shall gravar a data do envio que inicia a janela de 24 h do blueprint.
- **E02-REQ-49 — Estado aguardando:** WHEN o envio final é gravado, o sistema shall passar o pedido ao estado `aguardando_blueprint`.
- **E02-REQ-50 — Evento registado:** WHEN o envio final é gravado, o sistema shall registar a mudança na trilha de eventos do pedido.
- **E02-REQ-51 — Escrita após envio:** IF o cliente tentar gravar uma resposta depois do envio final, THEN o sistema shall recusar a gravação e manter o texto gravado.
- **E02-REQ-52 — Nenhuma reabertura:** O sistema shall não oferecer ao cliente nenhuma ação que reabra o formulário depois do envio final.
- **E02-REQ-53 — Envio duplicado:** IF o envio final já tiver sido gravado noutra aba, THEN o sistema shall mostrar o briefing enviado sem gravar de novo.
- **E02-REQ-54 — Falha no envio:** IF a gravação do envio final falhar, THEN o sistema shall manter o formulário aberto e anunciar o erro com tentar de novo.
- **E02-REQ-55 — Sem n8n:** O sistema shall não enviar nenhuma mensagem ao n8n quando o envio final é gravado.
- **E02-REQ-65 (OKR-4) — Envio no rácio:** O sistema shall registar o envio final do formulário como o denominador do OKR-4.
- **E02-REQ-66 (OKR-3) — Data em UTC:** O sistema shall gravar a data do envio final em UTC, para o relatório mensal contar os pedidos do mês.
- **E02-REQ-67 — Registo sem texto:** O sistema shall registar nos eventos e nos logs apenas IDs, datas e códigos de erro, nunca o texto das respostas.
- **E02-REQ-68 — Etapa na régua:** O sistema shall marcar a etapa «Briefing» como atual na régua de quatro etapas do Espaço do autor.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Leitura isolada), `INV-2` (Escrita isolada), `INV-5` (Sem tradução em pedido), `INV-6` (Perguntas nos três idiomas), `INV-7` (Textos pré-traduzidos no código)
- Must not change: estado do pedido fora de `confirmado` e `respondendo`, acesso a pedidos alheios, comportamento da sessão

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| [E02-REQ-39] | Envio da resposta 22 | Dialog «Enviar as 22 respostas?» com foco em Cancelar | Manual |
| [E02-REQ-40] | Envio da resposta 22 | Resposta 22 gravada antes do dialog | Manual |
| [E02-REQ-43] | Cancelamento do dialog | Dialog fechado, 22ª resposta gravada, posições reabertas | Manual |
| [E02-REQ-45] | Clique em «Enviar as 22 respostas» | Mesmo dialog pergunta confirmação | Manual |
| [E02-REQ-46] | Envio com resposta faltante | Recusa do envio, formulário não travado | Manual |
| [E02-REQ-47] | Confirmação do envio | Pedido em `aguardando_blueprint`, formulário travado | Manual |
| [E02-REQ-48] | Envio final gravado | Data do envio registrada em UTC (OKR-1, OKR-3, OKR-4) | CLI / Logs |
| [E02-REQ-51] | Tentativa de gravação pós-envio | Recusa da gravação, texto mantido | Manual |
| [E02-REQ-53] | Envio em outra aba | Dialog mostra briefing enviado, sem nova gravação | Manual |
| [E02-REQ-54] | Falha na gravação do envio | Erro anunciado, formulário mantido aberto | Manual |
| [E02-REQ-55] | Envio final | Nenhuma chamada ao n8n | Logs / Network |
| [E02-REQ-65] | Envio final | Contagem no OKR-4 (denominador) | Admin dashboard |
| [E02-REQ-66] | Envio final | Data em UTC no relatório mensal | Database / Logs |
| [E02-REQ-67] | Envio final | Eventos com IDs, datas, códigos - sem texto | Logs / Database |
| [E02-REQ-68] | Briefing enviado | «Briefing» atual na régua de 4 etapas | Manual |

Verify: O autor envia as 22 respostas, confirma no dialog, o formulário trava, o pedido muda para `aguardando_blueprint` com data UTC, e o admin vê o pedido na fila "formulário enviado".

## References

- parent — [_bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/epic-e02-briefing-do-autor.md, Requirements]
- design — [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e02-briefing-do-autor/ux-epic-e02-briefing-do-autor.md](https://github.com/your-org/editora-lus/blob/main/_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e02-briefing-do-autor/ux-epic-e02-briefing-do-autor.md)
- architecture — [_bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor.md](https://github.com/your-org/editora-lus/blob/main/_bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor.md)

## Notes

- Assumption: Com duas abas abertas, a última gravação vence (E02-REQ-26).
- Assumption: Com todas as 22 respondidas, voltar à pergunta 22 com o envio final disponível (E02-REQ-37).
- Decision: 2026-12-19 - Adopted chunky story slice map verbatim from PRD v1.2.0.