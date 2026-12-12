---
id: 2
type: story
title: "A caixa de entrada do admin"
parent: epic-e06-falar-com-suporte
covers: [E06-REQ-11, E06-REQ-12, E06-REQ-13, E06-REQ-14, E06-REQ-15, E06-REQ-16, E06-REQ-17, E06-REQ-21, E06-REQ-22]
okrs: [OKR-5]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/EXPERIENCE.md, _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/mockups/e06-suporte.html, _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md]
after: [1]
refined: true
hitl: false
risk: medium
---

# A caixa de entrada do admin

## Description

«Suporte» entra na trilha do admin, no grupo que já junta Consultas, Catálogo e Relatório do mês, e é a única entrada do grupo com a contagem quente: as conversas com mensagem nova do cliente. O admin lê o fio inteiro, responde com o nome gravado e encerra sem apagar nada; se o cliente responder, a conversa reabre e volta a contar. É a segunda metade que fecha o circuito da conversa começada na S1.

## Requirements

**A entrada na trilha**

- **E06-REQ-11 — A entrada na trilha:** WHEN o admin entra no painel, o sistema shall mostrar «Suporte» no grupo «Fora do pedido» da trilha lateral.
- **E06-REQ-12 — A contagem de novas:** O sistema shall mostrar ao admin o número de conversas com mensagem nova do cliente.

**A lista e o fio**

- **E06-REQ-13 — A lista do admin:** WHEN o admin abre «Suporte», o sistema shall listar as conversas com cliente, assunto, tipo, referência e última mensagem.
- **E06-REQ-14 — A conversa aberta:** WHEN o admin abre uma conversa, o sistema shall mostrar todas as mensagens em ordem, com autor e hora.

**A resposta e o fecho**

- **E06-REQ-15 — A resposta do admin:** WHEN o admin responde, o sistema shall gravar a resposta com o nome dele e marcar a conversa para o cliente.
- **E06-REQ-16 — Encerrar:** WHEN o admin encerra uma conversa, o sistema shall marcá-la «encerrada» sem excluir nenhuma mensagem.
- **E06-REQ-17 — Reabrir:** IF o cliente responde a uma conversa encerrada, THEN o sistema shall reabri-la e contá-la de novo na contagem de novas.

**A autoridade**

- **E06-REQ-21 — A escrita do admin:** O sistema shall aceitar a resposta do admin só por RPC de admin que confirma o papel.
- **E06-REQ-22 — A tentativa sem autoridade:** IF uma chamada de escrita falha na autoridade, THEN o sistema shall registar a tentativa em `acessos_negados`.

## Invariants & Boundaries

- Binding invariants: `INV-1` (leitura isolada), `INV-2` (escrita isolada), `INV-4` (autoridade do admin)
- Must not change: a trilha do admin de E05, do grupo «Fora do pedido» e da sua ordem; esta história acrescenta «Suporte» como segunda fila do grupo e não mexe nos grupos dos pedidos.
- Must not change: a regra de que só Consultas mostra contagem; o ux-epic de E05 já emenda a linha, e aqui a contagem do Suporte nasce quente (`--signal-text`, `role="status"`).
- As RPCs de admin reconfirmam `app.e_admin()` em cada chamada (AD-38); encerrar é idempotente, não apaga mensagem e a reabertura é interna ao enviar (AD-41).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E06-REQ-11, E06-REQ-12 | Cliente manda duas mensagens novas | A trilha mostra «Suporte» no grupo «Fora do pedido» com «2 com mensagem nova» em `--signal-text`, anunciado por `role="status"` | E2E |
| E06-REQ-13 | Admin abre «Suporte» | Uma folha por conversa, a mais recente primeiro, com cliente, assunto, pílula de tipo, `pedido 12` quando há, estado e última mensagem com autor e hora | E2E |
| E06-REQ-14 | Admin abre uma conversa | Todas as mensagens em ordem, com nome do autor, lado, data e hora em `<time>` | E2E |
| E06-REQ-15 | Admin responde | A resposta grava com o nome do admin e o selo «resposta nova» acende para o cliente, não para o admin | E2E |
| E06-REQ-16 | Admin encerra no dialog | Tag `encerrada · {data}` na lista e no fio; nenhuma linha de `conversas_mensagens` apagada | E2E e contagem na base |
| E06-REQ-17 | Cliente responde à conversa encerrada | A conversa volta a `aberta`, `encerrada_em` fica nulo e a contagem do admin sobe | Teste da RPC |
| E06-REQ-21, E06-REQ-22 | Cliente comum chama `suporte_mensagem_admin_enviar` e um admin desativado chama `suporte_conversa_encerrar` | `nao_admin` nas duas, com linha em `acessos_negados` e `rota = 'suporte.mensagem_admin_enviar'` / `'suporte.conversa_encerrar'` | Teste negativo da RPC |
| INV-1, INV-2, INV-4 | Admin ativo e cliente sem sessão abrem `/admin/suporte` | O admin lê tudo; o cliente cai na página neutra com registo em `acessos_negados` e nenhuma linha de conversa | Teste de RLS negativa |
| AD-40 | Admin lê a conversa com mensagem nova | A contagem devolve 0 no painel seguinte e o selo do cliente não muda | E2E |

Verify: O admin vê «Suporte» na trilha com a contagem de novas, lê a conversa, responde com o nome gravado, encerra sem perder mensagem, e a resposta do cliente reabre a conversa e a devolve à contagem.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/epic-e06-falar-com-suporte.md, section Done when
- prd — _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md, sections Journeys and flows (E06-UJ-1 admin, E06-UJ-2 admin), Requirements (A caixa de entrada do admin; Quem lê e quem escreve) e Chunky story slice map
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md, sections Story seam contracts, Component and state flows e Invariants and decisions (AD-38, AD-39, AD-40, AD-41)
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-2, AD-3, AD-5, AD-7, AD-13, AD-18)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/ux-epic-e06-falar-com-suporte.md, sections Screens and IA (a caixa de entrada do admin, a contagem quente, o fio dos dois lados, rotas e modais), Flows and journeys (Fluxos 2 e 3, lado admin) e States and edge cases
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/EXPERIENCE.md, sections Component Patterns (`suporte-lista`, `fio`, `encerrar-dialog`, `selo-nova`), State Patterns e Accessibility Floor
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/mockups/e06-suporte.html (estados #lista, #fio, #dialogo, #vazia, #erro)

## Notes

- Decision: 2026-12-14 — a história não cobre requisito novo nenhum além da tabela de cobertura do PRD: as RPCs de admin (`suporte_mensagem_admin_enviar` e `suporte_conversa_encerrar`), a contagem e o dialog de encerrar nascem aqui; a RPC `suporte_conversa_abrir` já nasceu na S1 e é a mesma dos dois lados.
- Decision: 2026-12-14 — a E06-REQ-17 (reabrir) fica na S2 porque o gesto é a resposta do cliente a uma conversa que o admin encerrou; o comportamento é interno a `suporte_mensagem_enviar`, já em pé na S1, e esta história prova-o.
- Assumption: a contagem quente da trilha lê `app.suporte_contagens` no mesmo carregamento da trilha de E05; sem a vista, o item aparece sem número — a entrada nunca bloqueia o painel.
- Assumption: o fio do admin abre em painel lateral a partir de 1080 px e em rota própria `/admin/suporte/{id}` nas telas estreitas, como o papel do pedido de E05; a prova corre nos três viewports do scaffold.
- Check extra: nenhuma chamada ao n8n nem linha em `notificacoes` parte desta história — a plataforma é o único aviso (AD-42) — e o `pedido_id` referenciado não sofre escrita nenhuma.
