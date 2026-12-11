---
type: epic
title: "E02 — Briefing do autor"
parent: "plataforma-pedidos"
covers: ["CAP-3", "CAP-7", "CAP-8"]
okrs: ["OKR-1", "OKR-3", "OKR-4"]
invariants: ["INV-1", "INV-2", "INV-3", "INV-6", "INV-7"]
sources:
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - _bmad-output/formulario-blueprint-22-perguntas.md
companions:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
after: ["epic-e01-entrar-e-pagar", "epic-e05-operar-o-pedido"]
refined: false
risk: "medium"
---

# E02 — Briefing do autor

## Description

Entrega ao cliente com pagamento confirmado o formulário de 22 perguntas, uma de cada vez, com explicação e exemplo em corpo menor, progresso lateral, edição de respostas anteriores e confirmação antes do envio final. É a peça de que dependem OKR-1 e OKR-4: se o cliente desiste aqui, o prazo de 24h nem começa a contar.

## Outcome

O cliente responde as 22 perguntas sem pedir ajuda e o pedido passa a "aguardando blueprint" com a data que inicia o prazo.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured |
| --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Blueprint publicado nas 24h após o envio das respostas | não existe | ≥ 85% dos pedidos | ≥ 95% | 100% e mediana ≤ 12h | Envio final da 22ª resposta × upload do blueprint, lida mensalmente |
| OKR-3 | Pedidos com todos os prazos cumpridos no mês | não existe | ≥ 80% | ≥ 92% | 100% | Pedidos do mês em que o blueprint saiu até 24h após a 22ª resposta e o livro até 48h após a aprovação |
| OKR-4 | Clientes com pagamento confirmado que concluem o formulário sem pedir ajuda | não existe | ≥ 70% | ≥ 85% | ≥ 95% | Cadastros confirmados × envio final do formulário, lida mensalmente |

## Invariants

- **INV-1 — Leitura isolada:** Um cliente shall ler somente as próprias linhas.
- **INV-2 — Escrita isolada:** Um cliente shall escrever somente as próprias linhas.
- **INV-3 — Sem acesso cruzado:** Nenhum cliente shall aceder a dados de outro cliente.
- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface em português, inglês ou espanhol conforme a escolha do utilizador.
- **INV-7 — Traduções revistas:** As traduções da interface shall ser mantidas no código e revistas.

## Done when

- O cliente responde as 22 perguntas, volta a uma anterior, edita, confirma e o formulário fica enviado e travado.
- A resposta é salva ao enviar cada pergunta, e fechar o browser a meio não perde as anteriores.
- Ao enviar a 22ª, OK envia e trava, Cancelar devolve a livre escolha de pergunta.
- INV-1, INV-2 e INV-3 provadas nas respostas: um cliente não lê nem escreve as de outro.
- INV-6 e INV-7 provadas: as 22 perguntas, explicações e exemplos aparecem nos três idiomas, sem tradução em tempo de pedido.
- A instrumentação de OKR-4 regista o denominador do rácio (envio final do formulário); o numerador, o cadastro confirmado, é de E01.
- Banda alvo: OKR-4 ≥ 70%, OKR-1 ≥ 85% e OKR-3 ≥ 80% no primeiro mês de operação real, com os dois lados do rácio medidos.

## Boundaries

- Non-goal: o formulário não valida conteúdo nem sugere respostas; só garante que todas foram respondidas.
- Non-goal: o cliente não reabre o formulário depois de enviado; correções passam pelo admin e por E03.
- Touch point: E05 — só o pagamento confirmado liberta o formulário.

## References

- parent — _bmad-output/plataforma-pedidos/plataforma-pedidos.md, section Capabilities
- prd — _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md, section Epic map, E02: Briefing do autor
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md

## Notes

- Decision: 2026-12-09 — uma pergunta liberada por vez, com explicação e exemplo em fonte menor e cinza, e progresso lateral sempre visível.
- Open question: o texto das 22 perguntas e dos exemplos vem de _bmad-output/formulario-blueprint-22-perguntas.md; se mudar, muda o catálogo de textos em três idiomas.
