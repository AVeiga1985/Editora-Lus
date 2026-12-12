---
id: 1
type: story
title: "A conversa do cliente"
parent: epic-e06-falar-com-suporte
covers: [E06-REQ-01, E06-REQ-02, E06-REQ-03, E06-REQ-04, E06-REQ-05, E06-REQ-06, E06-REQ-07, E06-REQ-08, E06-REQ-09, E06-REQ-10, E06-REQ-18, E06-REQ-19, E06-REQ-20, E06-REQ-23, E06-REQ-24, E06-REQ-25, E06-REQ-26, E06-REQ-27, E06-REQ-28]
okrs: [OKR-5]
invariants: [INV-1, INV-2, INV-3, INV-6, INV-7, INV-9]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/EXPERIENCE.md, _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/mockups/e06-cliente.html, _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md]
after: []
refined: true
hitl: false
risk: high
---

# A conversa do cliente

## Description

A aba «Falar com Suporte» nasce no chrome do cliente, ao lado de «Meus pedidos», e a conta deixa de ter um destino só. O cliente abre uma conversa a partir do assunto, do tipo e da primeira mensagem, referencia um pedido sem ficar preso a ele, e responde no fio; o admin responde no mesmo fio e o selo «resposta nova» aparece para ele. Esta história nasce com a migração de suporte, as duas tabelas, as três RPCs do cliente e as duas vistas; sem ela não há suporte.

## Requirements

**A aba e a lista**

- **E06-REQ-01 — A aba do cliente:** WHEN o cliente entra na conta, o sistema shall mostrar a aba «Falar com Suporte» na navegação do painel do cliente.
- **E06-REQ-02 — A lista do cliente:** WHEN o cliente abre a aba, o sistema shall listar as conversas dele com assunto, tipo, estado e a última mensagem.
- **E06-REQ-09 — A resposta não lida:** IF o admin responde, THEN o sistema shall marcar a conversa com resposta nova para o cliente até ele abrir.

**A nova conversa**

- **E06-REQ-03 — Nova conversa:** WHEN o cliente inicia uma conversa, o sistema shall pedir o assunto, o tipo e a primeira mensagem.
- **E06-REQ-04 — Os três tipos:** O cliente shall escolher o tipo da conversa entre «Ajuda», «Dúvida» e «Reclamação».
- **E06-REQ-05 — A etiqueta da reclamação:** IF o cliente escolhe «Reclamação», THEN o sistema shall mostrar a etiqueta «Reclamação» ao cliente e ao admin.
- **E06-REQ-06 — A referência ao pedido:** WHEN o cliente cria a conversa, o sistema shall oferecer referenciar um pedido dele, sem obrigação.
- **E06-REQ-07 — O número do pedido:** IF a conversa referencia um pedido, THEN o sistema shall mostrar o número do pedido junto à conversa nos dois painéis.

**O fio**

- **E06-REQ-08 — A mensagem do cliente:** WHEN o cliente envia uma mensagem, o sistema shall gravá-la com o autor e a hora, sem sair da plataforma.
- **E06-REQ-10 — Abrir marca lida:** WHEN o cliente abre a conversa com resposta nova, o sistema shall marcar as mensagens do admin como lidas.

**Quem lê e quem escreve**

- **E06-REQ-18 — Leitura isolada:** O sistema shall mostrar ao cliente só as conversas criadas pela conta dele.
- **E06-REQ-19 — A tentativa cruzada:** IF alguém pede uma conversa de outra conta, THEN o sistema shall negar e registar a tentativa.
- **E06-REQ-20 — A escrita do cliente:** O sistema shall aceitar mensagens do cliente só por RPC que confirma a sessão e a propriedade.

**As fronteiras**

- **E06-REQ-23 — Nada sai da plataforma:** O sistema shall avisar uma mensagem de suporte só dentro da plataforma, sem WhatsApp nem e-mail.
- **E06-REQ-24 — O pedido não muda:** Nenhuma mensagem de suporte shall alterar o estado do pedido referenciado.
- **E06-REQ-25 — A referência expurgada:** IF o pedido referenciado é expurgado, THEN o sistema shall manter a conversa e limpar a referência.
- **E06-REQ-26 — Trilíngue:** A superfície de suporte shall ler todas as strings de `lib/i18n` nos três idiomas.
- **E06-REQ-27 (OKR-5) — A segunda fonte do OKR-5:** IF uma conversa de reclamação referencia um pedido atrasado, THEN o sistema shall contá-la no OKR-5 do mês da reclamação.
- **E06-REQ-28 — Reclamação sem pedido:** IF a reclamação não referencia pedido, THEN o sistema shall mantê-la fora da medição do OKR-5.

## Invariants & Boundaries

- Binding invariants: `INV-1` (leitura isolada), `INV-2` (escrita isolada), `INV-3` (sem acesso cruzado), `INV-6` (interface trilíngue), `INV-7` (traduções revistas), `INV-9` (expurgo sem pagamento)
- Must not change: o chrome do cliente de E01, que nasce sem menu; esta história acrescenta a linha de abas `Meus pedidos · Falar com Suporte` e o nome continua a abrir `/perfil`.
- Must not change: as políticas de leitura de E01 e a AD-6; a lista lê `app.conversas_lista` com `security_invoker`, e a escrita passa só por RPC `SECURITY DEFINER` (AD-38).
- A conversa nasce com a primeira mensagem na mesma transação e nunca existe conversa vazia (AD-37); o fio não tem estado vazio.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E06-REQ-01 | Cliente entra na conta | A linha de abas mostra «Meus pedidos · Falar com Suporte», com `aria-current="page"` na ativa, nos três viewports | E2E |
| E06-REQ-02 | Cliente com nenhuma conversa abre a aba | «Sem conversas. Quando escrever para a editora, a conversa aparece aqui.» e o botão «Nova conversa» | E2E |
| E06-REQ-03, E06-REQ-04 | «Nova conversa» sem assunto, sem tipo e sem mensagem | Erro em cada campo só depois da interação, foco no primeiro; nenhuma linha em `conversas` | E2E |
| E06-REQ-05, E06-REQ-07 | Conversa do tipo «Reclamação» com `pedido 12` | A pílula «Reclamação» e o `pedido 12` em mono na folha e no cabeçalho do fio, nos dois painéis | E2E |
| E06-REQ-06 | Cliente sem nenhum pedido abre o formulário | O campo de pedido diz «sem pedido para referenciar» e está desabilitado; a conversa cria-se assim mesmo | E2E |
| E06-REQ-08, E06-REQ-26 | Cliente escreve «Posso pagar só o blueprint?» nas três línguas | A mensagem grava com o nome do autor e a hora, em `<time>`; nenhuma string fora de `suporte.*` | E2E e revisão do catálogo |
| E06-REQ-09, E06-REQ-10 | O admin responde; o cliente abre a conversa | Antes de abrir, a folha mostra «resposta nova»; depois de abrir, o selo do cliente apaga-se e o do admin continua | E2E |
| E06-REQ-18, E06-REQ-19, E06-REQ-20 | Dois clientes; o cliente A chama `suporte_conversa_abrir` com a conversa de B | A lista de A só mostra as suas; a RPC devolve `acesso_negado` e grava uma linha em `acessos_negados` com `rota = 'suporte.conversa_abrir'` | Teste de RLS negativa e teste da RPC |
| E06-REQ-23 | Qualquer tela de suporte, nas três línguas | Nenhuma string cita WhatsApp, e-mail ou cronómetro; nenhuma chamada ao n8n parte desta história | Revisão da interface e do código |
| E06-REQ-24 | Conversa de reclamação referenciando o pedido 12 | O estado do pedido 12 em `app.pedidos_operacao` não muda depois da conversa e da resposta | Teste da RPC |
| E06-REQ-25 | Pedido referenciado removido | A conversa fica na conta com `pedido_id` nulo; etiqueta e histórico continuam | Teste da base com `delete` no pedido |
| E06-REQ-27, E06-REQ-28 | Reclamação às 21h30 de 30/11 em São Paulo com pedido atrasado; outra sem pedido | A primeira conta no denominador de OKR-5 de novembro; a segunda não conta em mês nenhum | Teste de `relatorio_mensal` (leitura de E05) |
| INV-9 | Cadastro de 90 dias sem pagamento com conversas, expurgado | `app.expurgar_sem_pagamento()` apaga perfil, conversas e mensagens na mesma transação | Função agendada chamada à mão na base local |

Verify: Um cliente sem pedidos cria a conta, abre a aba «Falar com Suporte», cria uma conversa de dúvida sem referência e a mensagem fica gravada com autor e hora; com o pedido 12 referenciado numa reclamação, a etiqueta aparece nos dois painéis e o estado do pedido 12 não muda; a leitura de outro cliente é negada com registo.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/epic-e06-falar-com-suporte.md, section Done when
- prd — _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md, sections Journeys and flows (E06-UJ-1, E06-UJ-2, E06-UJ-3), Requirements (A aba do cliente e a conversa; Quem lê e quem escreve; Fronteiras), Instrumentation e Chunky story slice map
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md, sections Story seam contracts, Data schema and migrations, Component and state flows e Invariants and decisions (AD-37 a AD-40, AD-42, AD-43)
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-2, AD-5, AD-6, AD-7, AD-13, AD-16, AD-17, AD-18)
- architecture — _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md, sections Data schema and migrations e Invariants and decisions (AD-16 — expurgo diário)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/ux-epic-e06-falar-com-suporte.md, sections Screens and IA (o chrome do cliente ganha abas, a lista do cliente, o formulário de nova conversa, o fio dos dois lados, rotas e modais), Flows and journeys (Fluxos 1 e 2) e States and edge cases
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/EXPERIENCE.md, sections Component Patterns (`suporte-lista`, `etiqueta-tipo`, `fio`, `nova-conversa`, `responder`, `selo-nova`), State Patterns e Accessibility Floor
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/mockups/e06-cliente.html (estados #lista, #fio, #nova, #vazia, #erro)

## Notes

- Decision: 2026-12-14 — o conjunto de `covers` segue a tabela de cobertura do PRD de E06 sem re-slicing: a S1 entrega a superfície do cliente, as RPCs `suporte_conversa_criar`, `suporte_mensagem_enviar` e `suporte_conversa_abrir`, as duas tabelas e as vistas `app.conversas_lista` e `app.suporte_contagens`; as duas vistas nascem aqui porque a S2 as lê e a migração é uma só.
- Decision: 2026-12-14 — o que a S1 entrega do OKR-5 é a **fonte**, não a soma: a conversa de reclamação com `pedido_id` não nulo e o seu mês em São Paulo (AD-43). A leitura das duas fontes vive no relatório mensal de E05-S3, e E06 não cria vista de relatório.
- Decision: 2026-12-14 — a E06-REQ-09 (selo «resposta nova» do cliente) fica aqui e não na S2, porque o requisito fala do lado do cliente; a S2 cobre o selo e a contagem do admin (E06-REQ-12) e a marcação que a S2 grava é lida pela vista desta história.
- Assumption: a linha de abas do chrome do cliente é uma emenda ao layout de E01, que o `ux-epic` de E01 ainda desenha «sem menu»; o build de E06 toca essa linha e atualiza o documento de E01 na mesma passagem.
- Assumption: a conta sem pedidos é o caso normal da dúvida antes do pagamento (E06-UJ-1); o campo de referência desabilita com «sem pedido para referenciar» e a RPC recusa `pedido_alheio` quando o id não pertence a quem chama.
- Check extra (risco alto): correr `supabase db reset` e provar a migração de suporte do zero, incluindo o `on delete cascade` do perfil, o `on delete set null` do pedido e as permissões `revoke all on … from anon, public` nas duas tabelas.
