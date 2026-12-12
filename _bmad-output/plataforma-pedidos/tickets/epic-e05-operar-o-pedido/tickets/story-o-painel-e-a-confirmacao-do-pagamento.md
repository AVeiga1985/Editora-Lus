---
id: 1
type: story
title: "O painel e a confirmação do pagamento"
parent: epic-e05-operar-o-pedido
covers: [E05-REQ-01, E05-REQ-02, E05-REQ-03, E05-REQ-04, E05-REQ-05, E05-REQ-06, E05-REQ-07, E05-REQ-08, E05-REQ-09, E05-REQ-10, E05-REQ-11, E05-REQ-12, E05-REQ-13, E05-REQ-14, E05-REQ-15, E05-REQ-16, E05-REQ-17, E05-REQ-18, E05-REQ-19, E05-REQ-20, E05-REQ-21, E05-REQ-22, E05-REQ-23, E05-REQ-24, E05-REQ-40, E05-REQ-41, E05-REQ-46, E05-REQ-47, E05-REQ-48, E05-REQ-49, E05-REQ-50, E05-REQ-59, E05-REQ-60, E05-REQ-61, E05-REQ-62, E05-REQ-63, E05-REQ-64, E05-REQ-65, E05-REQ-66, E05-REQ-67, E05-REQ-68]
okrs: [OKR-1, OKR-2]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-6, INV-7, INV-11, INV-12, INV-13]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md, _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-fila.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-papel.html]
after: []
refined: true
hitl: false
risk: high
---

# O painel e a confirmação do pagamento

## Description

O administrador entra, troca a senha no primeiro acesso, filtra a fila pelos onze filtros, abre o papel do pedido e confirma o pagamento, que grava o estado antes de chamar o n8n; o aviso sai ou fica reenviável. Esta história nasce com a migração de operação, as vistas `app.pedidos_operacao` e `app.fila_contagens`, o guard do admin e o dispatcher de notificações, que as outras três histórias herdam.

## Requirements

**A entrada e a fila**

- **E05-REQ-40 — Primeiro acesso obrigatório:** WHILE o admin tem senha provisória por trocar, o sistema shall redirecionar toda rota do painel para `/admin/primeiro-acesso`.
- **E05-REQ-41 — Senha trocada registada:** WHEN o admin troca a senha, o sistema shall gravar a data da troca e abrir a fila.
- **E05-REQ-01 — Fila completa:** WHEN o admin abre `/admin`, o sistema shall listar os pedidos ordenados pelo último evento, o mais antigo primeiro.
- **E05-REQ-03 — Uma etapa por linha:** O sistema shall mostrar por pedido uma situação, o valor gravado, a data do último evento e o estado do comprovante.
- **E05-REQ-02 — Onze filtros:** O sistema shall oferecer os onze filtros da fila em quatro grupos: os oito estados guardados e os três intervalos de prazo.
- **E05-REQ-47 — Filtro `em_preenchimento`:** O sistema shall incluir `em_preenchimento` na trilha como o nono filtro.
- **E05-REQ-48 — Filtro `cancelado`:** O sistema shall incluir `cancelado` na trilha como o décimo filtro, ao lado dos oito de etapa.
- **E05-REQ-04 — Contagens que não somam:** O sistema shall mostrar a contagem de cada filtro em separado.
- **E05-REQ-59 — Contagens não somam:** O sistema shall nunca apresentar a soma dos filtros como total de pedidos.
- **E05-REQ-05 — Pedido cancelado visível:** WHILE um pedido está `cancelado`, o sistema shall mostrá-lo na fila com o valor que não entrou.
- **E05-REQ-60 — Cancelado sem ações:** WHILE um pedido está `cancelado`, o sistema shall não oferecer nenhuma ação de operação.

**O papel do pedido**

- **E05-REQ-06 — Serviço com prazo:** WHEN o admin abre o papel de um pedido confirmado, o sistema shall mostrar cada serviço com o seu estado.
- **E05-REQ-61 — Data-limite do serviço:** WHILE um serviço declara prazo, o sistema shall calcular a data-limite a partir da confirmação do pagamento.
- **E05-REQ-07 — Comprovante só de leitura:** WHEN o cliente anexou um comprovante, o sistema shall mostrar nome, peso, hora e a ação abrir.
- **E05-REQ-62 — Painel não escreve comprovante:** O sistema shall não permitir anexar ou apagar comprovante pelo painel.
- **E05-REQ-08 — Respostas legíveis:** WHEN o formulário estiver enviado, o sistema shall mostrar as 22 respostas completas no papel do pedido.
- **E05-REQ-09 — Aviso sem comprovante:** WHERE o pedido não tem comprovante, o sistema shall mostrar sem comprovante  pedir.
- **E05-REQ-63 — Confirmar sem comprovante:** WHERE o pedido não tem comprovante, o sistema shall aceitar a confirmação do pagamento.

**A confirmação**

- **E05-REQ-10 — Confirmar só em análise:** O sistema shall aceitar a confirmação do pagamento apenas enquanto o pedido está `em_analise`.
- **E05-REQ-11 — Confirmação pede confirmação:** WHEN o admin carrega em Confirmar pagamento, o sistema shall abrir um dialog que repete número, cliente e Confirme após conferir o extrato.
- **E05-REQ-12 — Confirmar recusado a não-admin:** IF um utilizador sem papel de admin chamar a confirmação, THEN o sistema shall recusar com `nao_admin` e registar a tentativa.
- **E05-REQ-13 — Estado antes do WhatsApp:** WHEN a confirmação é aceita, o sistema shall gravar estado, data, evento e aviso pendente antes de chamar o n8n.
- **E05-REQ-14 — Confirmação dupla:** IF dois admins confirmarem o mesmo pedido ao mesmo tempo, THEN o sistema shall confirmar uma vez e recusar a segunda com `estado_invalido`.

**O aviso ao cliente**

- **E05-REQ-15 — Aviso ao cliente:** WHEN a confirmação grava, o sistema shall enviar ao cliente o fluxo `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO` com o link de acesso.
- **E05-REQ-16 — Payload fixo:** O sistema shall enviar ao n8n só os campos do fluxo.
- **E05-REQ-64 — Telefone em E.164:** O sistema shall enviar o telefone do cliente ao n8n em E.164.
- **E05-REQ-65 — Sem segredo no payload:** O sistema shall nunca enviar ao n8n o valor do header nem o comprovante.
- **E05-REQ-17 — Estado do aviso visível:** O sistema shall mostrar por pedido enviado, na fila ou falhou  reenviar.
- **E05-REQ-66 — Header nunca visível:** O sistema shall não mostrar o valor do header `Header-Auth-Editora-Lus` a nenhum utilizador.
- **E05-REQ-18 — Aviso atrasado:** WHILE uma notificação pendente tem mais de 10 minutos, o sistema shall mostrar na fila  reenviar.
- **E05-REQ-19 — Falha não desfaz o pagamento:** IF o n8n falhar ou exceder 10 segundos, THEN o sistema shall manter o pedido `confirmado` e marcar a notificação como `falhou`.
- **E05-REQ-20 — Reenviar:** WHEN o admin carrega em reenviar, o sistema shall repor a notificação em pendente.
- **E05-REQ-67 — Sem notificação nova:** WHEN o admin reenvia, o sistema shall não criar outra notificação.
- **E05-REQ-21 — Reenviar o que não falhou:** IF a notificação não estiver em `falhou`, THEN o sistema shall recusar o reenvio com `notificacao_nao_falhou`.

**Os três atrasos derivados**

- **E05-REQ-55 — Atraso sem marcação (INV-13):** WHILE o relógio avança, o sistema shall recalcular os três atrasos das datas gravadas.
- **E05-REQ-22 (OKR-1) — Blueprint atrasado:** WHEN um pedido está sem blueprint 24 h depois da 22 resposta, o sistema shall listá-lo em blueprint atrasado.
- **E05-REQ-23 (OKR-2) — Livro atrasado:** WHEN um pedido está sem livro 48 h depois da aprovação, o sistema shall listá-lo em criação de livro atrasada.
- **E05-REQ-24 — Pílula de prazo:** WHILE um pedido atrasado aparece na fila, o sistema shall mostrar a pílula com o tempo decorrido desde a data-limite, ao lado da etapa.
- **E05-REQ-68 — Serviço vencido nomeado:** WHILE um pedido está em serviço atrasado, o sistema shall mostrar o nome do serviço vencido mais antigo.

**O acesso e a tradução**

- **E05-REQ-46 — Painel negado e registado:** IF um utilizador sem papel de admin abrir uma rota do painel, THEN o sistema shall mostrar a página neutra e registar a tentativa.
- **E05-REQ-49 — Trilha em três idiomas:** O sistema shall apresentar a trilha, a fila e o papel do pedido em português, inglês ou espanhol conforme a escolha do utilizador.
- **E05-REQ-50 — Erros por código:** WHEN uma RPC recusa, o sistema shall mostrar a mensagem traduzida do código de erro.

## Invariants & Boundaries

- Binding invariants: `INV-1` (leitura isolada), `INV-2` (escrita isolada), `INV-3` (sem acesso cruzado), `INV-4` (autoridade do admin), `INV-6` (interface trilíngue), `INV-7` (traduções no código), `INV-11` (blueprint atrasado), `INV-12` (livro atrasado), `INV-13` (prazos sem marcação manual)
- Must not change: a situação nunca é coluna, só a vista `app.pedidos_operacao` (AD-3); a confirmação não regride quando o n8n falha (AD-11); o painel não anexa nem apaga comprovante (AD-34).
- Must not change: nenhum ficheiro de `entregas` é escrito nesta história; o upload é da história seguinte.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-40, E05-REQ-41 | Admin semeado com senha provisória abre qualquer rota do painel | Cai em `/admin/primeiro-acesso`; depois da troca, a data fica gravada e a fila abre | E2E Playwright |
| E05-REQ-01, E05-REQ-02, E05-REQ-47, E05-REQ-48 | Fila com pedidos em situações e datas diferentes | Onze filtros em quatro grupos; a linha mais antiga no topo; `em_preenchimento` e `cancelado` presentes | E2E e contagem da vista |
| E05-REQ-04, E05-REQ-59 | Dois filtros que partilham um pedido | Cada filtro mostra a sua contagem e a soma nunca aparece como total | E2E |
| E05-REQ-05, E05-REQ-60 | Pedido `cancelado` | Linha visível com o valor que não entrou e nenhuma ação de operação | E2E |
| E05-REQ-07, E05-REQ-09, E05-REQ-62, E05-REQ-63 | Pedido com comprovante e pedido sem comprovante | O primeiro mostra nome, peso, hora e abrir; o segundo mostra sem comprovante  pedir e aceita confirmar; o painel não oferece anexar nem apagar | E2E |
| E05-REQ-70, E05-REQ-10 | Blueprint registado e segundo registo do mesmo pedido | O primeiro não altera a situação; o segundo devolve `estado_invalido` | Teste de base na RPC |
| E05-REQ-12, E05-REQ-46 | Chamada de confirmação e abertura do painel por cliente comum | `nao_admin`, página neutra, linha em `acessos_negados` | Teste negativo de RLS |
| E05-REQ-11, E05-REQ-13, E05-REQ-14 | Admin confirma no dialog; dois admins confirmam ao mesmo tempo | Estado, data, evento e aviso pendente gravados antes do n8n; a segunda confirmação é recusada | E2E e teste de concorrência |
| E05-REQ-15, E05-REQ-16, E05-REQ-64, E05-REQ-65, E05-REQ-66 | Confirmação com n8n de teste | POST com os campos do fluxo, telefone em E.164, sem header, comprovante nem respostas | Teste do dispatcher |
| E05-REQ-17, E05-REQ-19, E05-REQ-20, E05-REQ-67 | n8n fora ou a responder em 12 s | Pedido continua `confirmado`, papel mostra falhou  reenviar; reenviar repõe pendente e não cria notificação nova | E2E com n8n simulado |
| E05-REQ-18 | Notificação pendente criada há 11 min | Papel mostra na fila  reenviar | Teste com data recuada |
| E05-REQ-21 | Reenvio de notificação enviada | `notificacao_nao_falhou` e a notificação fica como estava | Teste negativo |
| E05-REQ-22, E05-REQ-23, E05-REQ-24, E05-REQ-55 | Pedido a 25 h da 22 resposta e pedido a 49 h da aprovação | Os dois aparecem nos filtros de atraso, com a pílula ao lado da etapa, sem coluna de atraso | Teste com datas recuadas |
| E05-REQ-61, E05-REQ-68 | Serviço com prazo vencido há três dias | Capa atrasada há 3 dias; a data-limite conta da confirmação | E2E |
| E05-REQ-06, E05-REQ-08 | Pedido confirmado com formulário enviado | Cada serviço com o seu estado e as 22 respostas legíveis | E2E |
| E05-REQ-49, E05-REQ-50 | Trilha com o idioma em espanhol e uma RPC recusada | Trilha, fila e papel em espanhol; erro mostra a chave traduzida | E2E |

Verify: O admin semeado entra, troca a senha no primeiro acesso, filtra por pagamento realizado, confirma um pedido e o aviso ao cliente sai; com o n8n fora, o pedido fica confirmado e o papel mostra falhou  reenviar, que repõe a linha em pendente.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/epic-e05-operar-o-pedido.md, section Requirements
- prd — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido.md, section Chunky story slice map (S1) e Requirements
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md, sections Screens and IA, Flows and journeys (Fluxo 1), States and edge cases (Storyboard K)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md, section Component Patterns (`queue-table`, `situations-rail`, `state-pill`, `deadline-chip`, `value-block`, `receipt-card`, `notification-chip`, `confirm-dialog`)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-fila.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-papel.html (estados #vazio, #erro, #offline, #dialogo, #falhou)
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md (AD-24 a AD-27, AD-32, AD-34), sections Story seam contracts e Data schema and migrations
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-1, AD-2, AD-3, AD-4, AD-5, AD-7, AD-11, AD-17)

## Notes

- Decision: 2026-12-14 — a E05-REQ-40 e a E05-REQ-41, que o `tickets.toml` já punha nesta história, entram no `covers`, porque o primeiro acesso da conta semeada abre a fila. A E05-REQ-49 e a E05-REQ-50 entraram no lugar delas: a migração de operação, as vistas e o guard do admin são o que as outras três herdam.
- Decision: 2026-12-14 — o conjunto de `covers` foi reescrito a partir da tabela de cobertura do PRD de E05, que a `tickets.toml` não seguia: os identificadores tinham deslizado uma posição (a E05-REQ-05 era `pedido_confirmar` e a E05-REQ-46 era `confirmação em análise`), e faltavam nesta história as onze situações da E05-REQ-47 e da E05-REQ-48, o recálculo da E05-REQ-55, as três costuras do comprovante (E05-REQ-62 e E05-REQ-63), a E05-REQ-66, a E05-REQ-67 e a E05-REQ-68, enquanto entravam as cinco do catálogo (E05-REQ-46 a E05-REQ-50) e as sete do relatório (E05-REQ-52 a E05-REQ-57), que são das histórias 4 e 3.
- Assumption: só o admin com senha provisória por trocar é redirecionado, e a troca é marcada por `app.senha_alterada()`; não há reposição de senha por e-mail (OQ-2, em E01).
- Decision: 2026-12-14 — a vista derivada dos pedidos chama-se `app.pedidos_operacao` (AD-3 do spine); o `pedido_situacao` do `arch-epic` de E01 era lapso de escrita e não entra em nenhum requisito.
- Check extra (risco alto): correr `supabase db reset` e provar as vistas e a RLS no esquema do zero, além dos casos da tabela de verificação.
