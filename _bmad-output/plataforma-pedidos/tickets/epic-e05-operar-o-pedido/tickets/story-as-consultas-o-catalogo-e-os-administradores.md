---
id: 4
type: story
title: "As consultas, o catálogo e os administradores"
parent: epic-e05-operar-o-pedido
covers: [E05-REQ-41, E05-REQ-42, E05-REQ-43, E05-REQ-44, E05-REQ-45, E05-REQ-46, E05-REQ-47, E05-REQ-48, E05-REQ-49, E05-REQ-50, E05-REQ-51, E05-REQ-52, E05-REQ-72, E05-REQ-73]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-6, INV-7]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md, _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-consultas.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-catalogo.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-administradores.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-perfil.html]
after: [1]
refined: true
hitl: false
risk: medium
---

# As consultas, o catálogo e os administradores

## Description

O administrador atende as consultas de orçamento, reenvia o aviso aos administradores quando falha, edita o catálogo sem reescrever os pedidos antigos, cria e desativa administradores e muda a própria senha, sem conseguir desativar a própria conta nem deixar a editora sem nenhum admin ativo.

## Requirements

**As consultas**

- **E05-REQ-51 — Consulta não é venda:** O sistema shall mostrar as consultas fora da fila de pedidos, sem valor, sem Pix, sem número e sem comprovante.
- **E05-REQ-52 — Aviso da consulta:** WHILE o aviso aos admins de uma consulta falhou, o sistema shall mostrar «falhou · reenviar» no cartão.
- **E05-REQ-73 — Falha não fecha a consulta:** WHEN o aviso aos admins de uma consulta falha, o sistema shall manter a consulta aberta e visível.
- **E05-REQ-50 — Atender consulta:** WHEN o admin marca uma consulta aberta como atendida, o sistema shall gravar a data e retirá-la da lista de abertas sem chamar o n8n.

**O catálogo**

- **E05-REQ-45 — Criar e editar serviço:** WHEN o admin guarda um serviço, o sistema shall gravar nome, descrição, secção, preço, prazo e ordem e a data e autor da alteração.
- **E05-REQ-46 — Secção manda no preço:** IF o serviço for da secção de consulta e tiver preço, THEN o sistema shall recusar com `secao_preco`.
- **E05-REQ-47 — Nome repetido:** IF o nome já existir na mesma secção, THEN o sistema shall recusar com `nome_repetido`.
- **E05-REQ-48 — Excluir serviço usado:** IF o serviço tiver pedidos ou consultas, THEN o sistema shall recusar a exclusão com `em_uso` e as contagens.
- **E05-REQ-49 — Ativar e desativar:** WHEN o admin alterna um serviço, o sistema shall tirá-lo ou voltá-lo a colocar no checkout e na consulta sem tocar em pedidos existentes.

**A equipa de administradores**

- **E05-REQ-41 — Senha trocada registada:** WHEN o admin troca a senha, o sistema shall gravar a data da troca e conduzi-lo à fila.
- **E05-REQ-42 — Criar administrador:** WHEN o admin cria um administrador, o sistema shall mostrar a senha provisória uma única vez.
- **E05-REQ-72 — Senha provisória não guardada:** O sistema shall nunca guardar uma senha provisória em documento, log ou evento.
- **E05-REQ-43 — Auto-desativação recusada:** IF um admin tentar desativar a própria conta, THEN o sistema shall recusar com `auto_desativacao` e não mostrar a ação.
- **E05-REQ-44 — Último admin:** IF a desativação deixaria zero admins ativos, THEN o sistema shall recusar com `ultimo_admin`.

## Invariants & Boundaries

- Binding invariants: `INV-4` (autoridade do admin), `INV-1` (leitura isolada), `INV-2` (escrita isolada), `INV-3` (sem acesso cruzado), `INV-6` (interface trilíngue), `INV-7` (traduções no código)
- Must not change: editar o catálogo não altera pedidos existentes, que guardam o valor de quando nasceram (AD-19).
- Must not change: o botão «Entrar com Google» e a recuperação de senha por e-mail continuam indisponíveis enquanto o OQ-2 não tiver provedor.
- Must not change: a conta semeada pelo `.env.local` e o primeiro acesso são da história 1.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-51 | Lista de consultas com duas abertas | «2 abertas», sem valor, sem Pix e sem comprovante | E2E |
| E05-REQ-52, E05-REQ-73 | Aviso de consulta com o n8n fora | Cartão mostra «falhou · reenviar» e a consulta continua aberta e visível | E2E com n8n simulado |
| E05-REQ-50 | Consulta aberta marcada como atendida noutra aba | «Esta consulta já foi atendida.», a lista recarrega e a contagem cai | E2E |
| E05-REQ-45, E05-REQ-49 | Muda o preço da capa com pedidos antigos abertos | O novo preço vale para o checkout; os pedidos existentes mantêm R$ 97,00; serviço desativado sai do checkout | E2E |
| E05-REQ-46, E05-REQ-47 | Serviço de consulta com preço e nome repetido na mesma secção | `secao_preco` e `nome_repetido` | Teste negativo |
| E05-REQ-48 | Exclusão de serviço usado em 6 pedidos | Recusa `em_uso` com as contagens e a saída «Desativar em vez de excluir» | E2E |
| E05-REQ-42, E05-REQ-72 | Criação de administrador | Senha provisória mostrada uma vez e ausente de documentos, logs e eventos | E2E e revisão de logs |
| E05-REQ-41 | Novo admin entra com a senha provisória | Data da troca gravada e fila aberta | E2E |
| E05-REQ-43, E05-REQ-44 | Admin tenta desativar-se; último admin ativo tenta sair | `auto_desativacao` sem a ação na própria linha; `ultimo_admin` | Teste negativo |
| E05-REQ-48 (sem histórico) | Serviço novo, sem pedidos nem consultas | A exclusão é aceite e o serviço desaparece do checkout | E2E |

Verify: Uma consulta aberta passa a atendida e sai da lista; excluir um serviço usado é recusado com as contagens e a saída é «Desativar em vez de excluir»; criar um administrador mostra a senha provisória uma vez e a linha da própria conta não oferece desativar.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/epic-e05-operar-o-pedido.md, section Requirements
- prd — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido.md, section Chunky story slice map (S4) e Requirements
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md, sections Consultas, em ordem de leitura, Catálogo, em ordem de leitura, Flows and journeys (Fluxos 4, 6 e 7) e Rotas e modais
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md, sections Component Patterns (`consulta-card`, `attend-dialog`, `catalog-table`, `service-form`, `delete-dialog`) e Key Flows (Fluxo 6, Fluxo 7)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-consultas.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-catalogo.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-administradores.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-perfil.html
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md (AD-30, AD-31, AD-33), section Story seam contracts
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-22, AD-23)

## Notes

- Decision: 2026-12-14 — o conjunto de `covers` foi reescrito a partir da tabela de cobertura do PRD de E05: o catálogo é a E05-REQ-45 a E05-REQ-49, as consultas a E05-REQ-50 a E05-REQ-52 e a E05-REQ-73, e a equipa a E05-REQ-42 a E05-REQ-44 e a E05-REQ-72; a E05-REQ-41 só entra aqui porque esta história mostra a data da troca no perfil.
- Note: a `tickets.toml` desta história não trazia `okrs`; fica vazia, porque nenhuma das quatro linhas do relatório é medida por esta história — atender consultas não é venda (E05-REQ-51).
- Open question: o histórico das consultas atendidas (E05-OQ-4) continua por desenhar; a lista mostra só as abertas.
- Assumption: excluir um serviço sem pedidos nem consultas é aceite; só o histórico bloqueia, como o PRD o escreve. Confirmar antes de construir.
