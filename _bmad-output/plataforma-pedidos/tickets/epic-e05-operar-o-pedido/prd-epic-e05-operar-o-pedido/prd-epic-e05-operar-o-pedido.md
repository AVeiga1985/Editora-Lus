---
title: "PRD do épico E05 — Operar o pedido"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: final
created: "2026-12-13"
updated: "2026-12-13"
view: offer
mode: freeform
parent: "plataforma-pedidos"
ticket: _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/epic-e05-operar-o-pedido.md
okrs: [OKR-1, OKR-2, OKR-3, OKR-5]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-6, INV-7, INV-11, INV-12, INV-13, INV-14, INV-15, INV-16, INV-17]
sources:
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/epic-e05-operar-o-pedido.md
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - _bmad-output/plataforma-pedidos/plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/tickets/tickets.toml
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos.md
  - .env.local
pending:
  - context
  - invariants
  - journeys-and-flows
  - requirements
  - rules-edge-cases-and-failure-modes
  - instrumentation
  - seams
  - changes-to-the-parent
  - chunky-story-slice-map
  - open-questions
---

# PRD do épico E05 — Operar o pedido

## Table of Contents

- [Context](#context)
- [Invariants](#invariants)
- [Journeys and flows](#journeys-and-flows)
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes)
- [Requirements](#requirements)
- [Instrumentation](#instrumentation)
- [Seams](#seams)
- [Product specifics](#product-specifics)
- [Changes to the parent](#changes-to-the-parent)
- [Chunky story slice map](#chunky-story-slice-map)
- [Open questions](#open-questions)

## Context
<!-- open -->

`[ASSUMPTION: este rascunho foi escrito a partir do ticket, do arch-spine, do arch-epic, do ux-epic e dos tickets de E01; cada decisão de produto espera confirmação tua.]`

**Documento pai:** [Plataforma de Pedidos de Blueprint](../../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#e05-operar-o-pedido). **Ticket do épico:** [E05 — Operar o pedido](../epic-e05-operar-o-pedido.md). **Desenho técnico:** [arch-epic de E05](../arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md). **UX:** [ux-epic de E05](../../../ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md).

**Objetivo, numa frase:** o administrador da editora abre o painel e sabe, numa tela, o que espera por ele e o que já está atrasado, e age sem perguntar a ninguém.

| Herdado do pai | Handle | O que obriga neste épico |
| --- | --- | --- |
| CAP-2, CAP-6, CAP-7, CAP-8 | capacidades | a metade da confirmação do pagamento, a operação do pedido, a projeção do estado no painel e as chaves `admin.*` nos três idiomas |
| OKR-1 → Passable ≥ 85% | blueprint em 24 h | a fila ordena pelo evento mais antigo e o upload vive no papel do pedido |
| OKR-2 → Passable ≥ 85% | livro em 48 h | o filtro «criação de livro pendente» e os três formatos no mesmo fluxo |
| OKR-3 → Passable ≥ 80% | prazos do mês | as mesmas duas superfícies; nenhum atraso marcado à mão |
| OKR-5 → Passable ≥ 80% | atraso visto antes da reclamação | a pílula de prazo na fila, o filtro de prazo e o primeiro aviso de atraso registado |
| INV-4 → autoridade do admin | autoridade | o painel nega e regista quem não é admin |
| INV-1, INV-2, INV-3 → isolamento | isolamento | o admin lê tudo; o cliente continua a ler só o que é dele |
| INV-6, INV-7 → trilíngue | três idiomas | toda a superfície nova fala as três línguas a partir de `lib/i18n` |
| INV-11 → «blueprint atrasado» | blueprint no prazo | o pedido sem blueprint 24 h depois da 22ª resposta entra num filtro próprio |
| INV-12 → «livro atrasado» | livro no prazo | o pedido sem livro 48 h depois da aprovação entra num filtro próprio |
| INV-13 → atraso por data | atraso por data | o atraso é uma conta sobre datas, nunca um campo |
| INV-14 → só upload | upload como publicação | só o registo do upload cria a linha de arquivo |
| INV-15 → sem marcação manual | sem marcação manual | nenhum ecrã oferece «marcar publicado» |
| INV-16 → 50 MB | limite de peso | 50 000 000 bytes, recusado em três pontos |
| INV-17 → extensões declaradas | extensões declaradas | blueprint `pdf`; livro `pdf`, `epub` e `docx` |

**Decidido em 2026-12-13, pelo dono do produto:**

- O relatório mensal vive no painel, numa rota própria do admin, e não num e-mail (E05-REQ-53 a E05-REQ-58, E05-REQ-75). O mês fecha em horário de São Paulo (E05-REQ-79).
- A reclamação do cliente continua a ser anotada à mão no relatório; qualquer admin ativo anota, e o sistema guarda o autor (E05-REQ-78). A anotação vive numa tabela própria, fixada no `arch-epic` de E05. **Ampliada em 2026-12-13:** a reclamação feita no suporte da plataforma (E06) passa a entrar também no OKR-5, como segunda fonte etiquetada (E05-REQ-77).
- O aviso do pagamento segue o `arch-spine`: o n8n avisa os administradores quando o cliente anuncia o pagamento e envia ao cliente o link de acesso quando o admin confirma. O texto da iniciativa e do pai é corrigido nesse sentido (ver [Changes to the parent](#changes-to-the-parent)).

**Fora deste épico:** o cliente não vê cronómetro de prazo; o admin não cancela pedidos; não há ações em massa; o LUSNE continua fora do sistema. O detalhe do `arch-spine` (tabelas, RPCs, vistas, buckets) é do desenho técnico e não se repete aqui.

## Invariants
<!-- open -->

Os invariantes são os do pai, citados por handle e ID. Este épico **não acrescenta invariante local**.

| Handle | ID | O que este épico impõe |
| --- | --- | --- |
| Autoridade do admin | INV-4 | o guard do layout do painel e cada RPC reconfirmam `app.e_admin()`; cada tentativa negada grava `acessos_negados` |
| Leitura isolada | INV-1 | o painel lê por vista com `security_invoker`; nenhuma vista contorna a RLS de quem consulta |
| Escrita isolada | INV-2 | o admin escreve só por RPC de admin; nenhum ecrã faz `update` direto |
| Sem acesso cruzado | INV-3 | o cliente nunca abre rota do painel nem recebe link do admin |
| Interface trilíngue | INV-6 | a superfície do admin lê todas as strings de `lib/i18n/{pt,en,es}` |
| Traduções revistas | INV-7 | as chaves `admin.*` nascem no código, nos três ficheiros, e são revistas |
| Blueprint atrasado | INV-11 | o pedido sem blueprint depois da 22ª resposta mais 24 h aparece no filtro de prazo |
| Livro atrasado | INV-12 | o pedido sem livro depois da aprovação mais 48 h aparece no filtro de prazo |
| Prazos sem marcação manual | INV-13 | nenhuma coluna guarda atraso; a data-limite do serviço é conta sobre a confirmação |
| Upload é a publicação | INV-14 | `app.arquivo_registar` é o único caminho que cria a linha de arquivo |
| Publicação sem marcação manual | INV-15 | nenhuma RPC nem ecrã oferece «marcar publicado» |
| Upload limitado | INV-16 | recusa acima de 50 000 000 bytes no autorizar, no bucket e no registo |
| Extensões declaradas | INV-17 | blueprint só `pdf`; livro `pdf`, `epub` e `docx` |

## Journeys and flows
<!-- open -->

Os protagonistas são **Luís**, administrador da editora, e, em duas jornadas, o **cliente autor** que nunca vê o painel. Cada jornada termina num valor concreto e cita os requisitos que a realizam.

### E05-UJ-1 — Confirmar o pagamento e abrir o formulário ao cliente

*Começa:* Luís entra no painel às 9h20. *Muda:* o Pix anunciado pelo cliente vira pagamento confirmado e o cliente recebe o link por WhatsApp.

1. A fila abre ordenada pelo evento mais antigo, com «18 pedidos · 3 fora do prazo» e as contagens de cada filtro (E05-REQ-01, E05-REQ-04).
2. Luís filtra por «pagamento realizado» e abre o papel da Marina Prado: valor gravado R$ 341,90, comprovante `pix-marina.pdf`, 22 respostas e «aviso ao cliente · na fila» (E05-REQ-02, E05-REQ-03, E05-REQ-07, E05-REQ-08, E05-REQ-09).
3. Luís confere o extrato e confirma no dialog «Confirmar pagamento» (E05-REQ-13).
4. **Valor:** o pedido fica `confirmado` e sai de «pagamento realizado» para «em preenchimento»; o n8n envia o WhatsApp de 09:24 com o link; o papel diz «pagamento confirmado às 09:24 · aviso ao cliente enviado» (E05-REQ-15, E05-REQ-17).
5. Se o n8n estiver fora, a linha mostra «aviso ao cliente · falhou · reenviar» e o pagamento continua confirmado; Luís reenvia e o aviso sai sem reconfirmar nada (E05-REQ-19, E05-REQ-20, E05-REQ-21).

### E05-UJ-2 — Publicar o blueprint e o livro sem depender da memória

*Começa:* o formulário da Marina está enviado. *Muda:* o blueprint e depois o livro ficam publicados e o pedido fecha.

1. Luís abre o filtro «formulário enviado», que mostra «22 respostas · produzir o blueprint», e a linha com 25 h conta também em «blueprint atrasado» (E05-REQ-04, E05-REQ-24).
2. Luís produz o blueprint no LUSNE e solta o PDF na zona de upload (E05-REQ-27).
3. **Valor:** o blueprint fica publicado com data e «abrir»; o pedido continua em «formulário enviado» e o relógio de 24 h para de contar (E05-REQ-28, E05-REQ-29).
4. Um ficheiro de 51 MB e um `.doc` são recusados com o peso e as extensões aceites; nenhuma linha de arquivo nasce (E05-REQ-32, E05-REQ-33).
5. Aprovado o blueprint, Luís publica `pdf`, `epub` e `docx`; com os três, o livro fica publicado, ele marca cada serviço como entregue e o pedido passa a «livro concluído» (E05-REQ-30, E05-REQ-36, E05-REQ-37).

```mermaid
flowchart TD
  A[Fila: 11 filtros] -->|pagamento realizado| B[Papel do pedido]
  B -->|Confirmar pagamento| C[Estado confirmado grava primeiro]
  C -->|POST n8n| D[WhatsApp com link]
  C -->|falha| E[Notificação falhou, reenviar]
  B -->|upload pdf| F[Blueprint publicado]
  F -->|cliente aprova| G[Upload pdf, epub, docx]
  G -->|livro publicado| H[Pedido concluído]
```

### E05-UJ-3 — Ver o atraso antes de o cliente reclamar

*Começa:* é 10h e ninguém abriu o painel desde ontem. *Muda:* Luís sabe qual serviço venceu e há quanto tempo.

1. O topo da fila diz «3 fora do prazo» e o filtro de prazo tem contagem própria (E05-REQ-04, E05-REQ-22).
2. A linha em «formulário enviado» há 25 h mostra a pílula vermelha «há 25 h» ao lado da etapa; o pedido aparece nos dois filtros e as contagens não somam (E05-REQ-23, E05-REQ-24).
3. Um pedido em «em preenchimento» com a capa vencida há três dias mostra «Capa atrasada há 3 dias»; o serviço sem prazo declarado não gera pílula (E05-REQ-25, E05-REQ-26).
4. **Valor:** ao abrir o papel de um pedido atrasado, Luís deixa registado o primeiro aviso de atraso, que é o numerador de OKR-5 (E05-REQ-55).
5. A entrega da capa tira o item do atraso e, quando não resta item nem livro pendente, o pedido fecha (E05-REQ-36, E05-REQ-37).

### E05-UJ-4 — Fechar o dia com a equipa e o próprio acesso

*Começa:* o admin semeado faz o primeiro login. *Muda:* a equipa entra com senha própria e o catálogo reflete a oferta de hoje.

1. No primeiro login o admin cai em `/admin/primeiro-acesso` e nenhuma outra rota do painel abre antes da troca de senha (E05-REQ-40, E05-REQ-41).
2. Luís cria o admin da produção e lê a senha provisória uma vez; o novo admin troca-a no primeiro acesso (E05-REQ-42).
3. Luís muda o preço da capa; os pedidos já criados continuam com R$ 97,00; tenta excluir um serviço usado em 6 pedidos e é recusado com as contagens e a saída «Desativar em vez de excluir» (E05-REQ-45, E05-REQ-46, E05-REQ-48).
4. A linha da própria conta não oferece «desativar» (E05-REQ-43).

### E05-UJ-5 — Atender o orçamento que não é venda

*Começa:* a Ana pediu orçamento de revisão e diagramação. *Muda:* a consulta sai da fila como atendida.

1. «Consultas» mostra «2 abertas · pedidos de orçamento, não vendas»; o cartão da Ana traz os serviços pedidos e «aviso aos admins · enviado» (E05-REQ-49, E05-REQ-51).
2. O cartão do Marcos mostra «aviso aos admins · falhou · reenviar»; reenviar não cria outra consulta e não a fecha (E05-REQ-52).
3. **Valor:** Luís marca a consulta da Ana como atendida no dialog; ela sai da lista e a contagem cai para 1, sem WhatsApp e sem tocar na receita (E05-REQ-50).

### E05-UJ-6 — Ler o mês em números que não foram escritos à mão

*Começa:* 1.º dia do mês seguinte. *Muda:* a editora sabe qual banda dos OKRs alcançou.

1. O admin abre o relatório do mês e lê, por OKR, numerador, denominador e percentagem (E05-REQ-53).
2. O denominador conta só pedidos cuja janela de 24 h ou 48 h fechou dentro do mês (E05-REQ-54).
3. **Valor:** OKR-5 compara os pedidos com primeiro aviso de atraso registado com as reclamações que chegaram por WhatsApp, que o sistema não conhece e o admin anota (E05-REQ-56).

## Rules, edge cases and failure modes
<!-- open -->

| Caso | O que o produto faz | Requisito |
| --- | --- | --- |
| Admin abre `/admin` sem papel | página neutra, sem dados; a tentativa fica em `acessos_negados` | E05-REQ-12 |
| Dois admins confirmam o mesmo pedido | o segundo recebe `estado_invalido`; uma única notificação | E05-REQ-14 |
| n8n fora ou lento (> 10 s) | pedido continua `confirmado`; aviso `falhou`; «reenviar» | E05-REQ-19, E05-REQ-20 |
| Notificação pendente há mais de 10 min | «na fila · reenviar», sem retentativa automática | E05-REQ-18 |
| Transferência interrompida | o upload recomeça sem perder o já enviado; nada é publicado até o registo | E05-REQ-34 |
| Objeto no Storage sem registo | varredura diária apaga o objeto ao fim de 24 h; nada fica publicado | E05-REQ-30 |
| Blueprint após a aprovação | recusado com `apos_aprovacao` | E05-REQ-35 |
| Pedido cancelado | visível com o valor que não entrou; nenhuma ação de operação | E05-REQ-05 |
| Serviço sem prazo | «sem prazo declarado»; nunca atraso | E05-REQ-26 |
| Serviço excluído em uso | recusa com contagens; saída «Desativar em vez de excluir» | E05-REQ-48 |
| Consulta já atendida noutra aba | «Esta consulta já foi atendida.» e a lista recarrega | E05-REQ-50 |
| Reenvio do aviso da consulta falha de novo | cartão fica aberto; consulta continua visível | E05-REQ-52 |
| Admin semeado entra pela primeira vez | `/admin/primeiro-acesso` bloqueia o resto | E05-REQ-40 |
| Último admin tenta desativar-se | a ação não existe na própria linha e o servidor recusa | E05-REQ-43, E05-REQ-44 |

## Product specifics
<!-- open -->

| Específico deste épico | Regra | Requisito |
| --- | --- | --- |
| Onze filtros | quatro grupos: antes do dinheiro, esperando a editora, em produção e fora do prazo; «fora do pedido» leva a Consultas e Catálogo e não conta pedidos | E05-REQ-02, E05-REQ-04, E05-REQ-59 |
| Tempo como linguagem | a pílula mostra o tempo desde a data-limite («há 25 h»); o cliente nunca vê um cronómetro | E05-REQ-22, E05-REQ-23, E05-REQ-24, E05-REQ-25 |
| Aviso em três estados | «enviado», «na fila» e «falhou · reenviar», por pedido e por consulta | E05-REQ-17, E05-REQ-18, E05-REQ-52 |
| Uma intervenção vermelha | o único vermelho da tela é a contagem de atraso e a pílula; herda o `DESIGN.md` | E05-REQ-24 |
| Upload sem segunda navegação | a zona de upload vive no papel do pedido, e não numa página de entregas | E05-REQ-27, E05-REQ-28 |
| Catálogo que não reescreve o passado | o pedido guarda o valor de quando nasceu; editar o catálogo muda só o que será vendido | E05-REQ-45, E05-REQ-49 |
| Consulta não é venda | sem valor, sem Pix, sem número e sem efeito no relatório | E05-REQ-50, E05-REQ-51 |

## Requirements
<!-- open -->

### Fila e papel do pedido

- **E05-REQ-01 — Fila completa:** WHEN o admin abre `/admin`, o sistema shall listar os pedidos ordenados pelo último evento, o mais antigo primeiro.
- **E05-REQ-02 — Onze filtros:** O sistema shall oferecer os onze filtros da fila em quatro grupos: os oito estados guardados e os três intervalos de prazo.
- **E05-REQ-03 — Uma etapa por linha:** O sistema shall mostrar por pedido uma situação, o valor gravado, a data do último evento e o estado do comprovante.
- **E05-REQ-04 — Contagens que não somam:** O sistema shall mostrar a contagem de cada filtro em separado.
- **E05-REQ-59 — Contagens não somam:** O sistema shall nunca apresentar a soma dos filtros como total de pedidos.
- **E05-REQ-05 — Pedido cancelado visível:** WHILE um pedido está `cancelado`, o sistema shall mostrá-lo na fila com o valor que não entrou.
- **E05-REQ-60 — Cancelado sem ações:** WHILE um pedido está `cancelado`, o sistema shall não oferecer nenhuma ação de operação.
- **E05-REQ-06 — Serviço com prazo:** WHEN o admin abre o papel de um pedido confirmado, o sistema shall mostrar cada serviço com o seu estado.
- **E05-REQ-61 — Data-limite do serviço:** WHILE um serviço declara prazo, o sistema shall calcular a data-limite a partir da confirmação do pagamento.
- **E05-REQ-07 — Comprovante só de leitura:** WHEN o cliente anexou um comprovante, o sistema shall mostrar nome, peso, hora e a ação abrir.
- **E05-REQ-62 — Painel não escreve comprovante:** O sistema shall não permitir anexar ou apagar comprovante pelo painel.
- **E05-REQ-08 — Respostas legíveis:** WHEN o formulário estiver enviado, o sistema shall mostrar as 22 respostas completas no papel do pedido.
- **E05-REQ-09 — Aviso sem comprovante:** WHERE o pedido não tem comprovante, o sistema shall mostrar «sem comprovante · pedir».
- **E05-REQ-63 — Confirmar sem comprovante:** WHERE o pedido não tem comprovante, o sistema shall aceitar a confirmação do pagamento.

### Confirmação do pagamento e aviso ao cliente

- **E05-REQ-10 — Confirmar só em análise:** O sistema shall aceitar a confirmação do pagamento apenas enquanto o pedido está `em_analise`.
- **E05-REQ-11 — Confirmação pede confirmação:** WHEN o admin carrega em «Confirmar pagamento», o sistema shall abrir um dialog que repete número, cliente e «Confirme após conferir o extrato».
- **E05-REQ-12 — Confirmar recusado a não-admin:** IF um utilizador sem papel de admin chamar a confirmação, THEN o sistema shall recusar com `nao_admin` e registar a tentativa.
- **E05-REQ-13 — Estado antes do WhatsApp:** WHEN a confirmação é aceita, o sistema shall gravar estado, data, evento e aviso pendente antes de chamar o n8n.
- **E05-REQ-14 — Confirmação dupla:** IF dois admins confirmarem o mesmo pedido ao mesmo tempo, THEN o sistema shall confirmar uma vez e recusar a segunda com `estado_invalido`.
- **E05-REQ-15 — Aviso ao cliente:** WHEN a confirmação grava, o sistema shall enviar ao cliente o fluxo `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO` com o link de acesso.
- **E05-REQ-16 — Payload fixo:** O sistema shall enviar ao n8n só os campos do fluxo.
- **E05-REQ-64 — Telefone em E.164:** O sistema shall enviar o telefone do cliente ao n8n em E.164.
- **E05-REQ-65 — Sem segredo no payload:** O sistema shall nunca enviar ao n8n o valor do header nem o comprovante.
- **E05-REQ-17 — Estado do aviso visível:** O sistema shall mostrar por pedido «enviado», «na fila» ou «falhou · reenviar».
- **E05-REQ-66 — Header nunca visível:** O sistema shall não mostrar o valor do header `Header-Auth-Editora-Lus` a nenhum utilizador.
- **E05-REQ-18 — Aviso atrasado:** WHILE uma notificação pendente tem mais de 10 minutos, o sistema shall mostrar «na fila · reenviar».
- **E05-REQ-19 — Falha não desfaz o pagamento:** IF o n8n falhar ou exceder 10 segundos, THEN o sistema shall manter o pedido `confirmado` e marcar a notificação como `falhou`.
- **E05-REQ-20 — Reenviar:** WHEN o admin carrega em «reenviar», o sistema shall repor a notificação em pendente.
- **E05-REQ-67 — Sem notificação nova:** WHEN o admin reenvia, o sistema shall não criar outra notificação.
- **E05-REQ-21 — Reenviar o que não falhou:** IF a notificação não estiver em `falhou`, THEN o sistema shall recusar o reenvio com `notificacao_nao_falhou`.

### Prazos

- **E05-REQ-22 — Blueprint atrasado (OKR-1):** WHEN um pedido está sem blueprint 24 h depois da 22ª resposta, o sistema shall listá-lo em «blueprint atrasado».
- **E05-REQ-23 — Livro atrasado (OKR-2):** WHEN um pedido está sem livro 48 h depois da aprovação, o sistema shall listá-lo em «criação de livro atrasada».
- **E05-REQ-24 — Pílula de prazo:** WHILE um pedido atrasado aparece na fila, o sistema shall mostrar a pílula com o tempo decorrido desde a data-limite, ao lado da etapa.
- **E05-REQ-25 — Serviço atrasado (OKR-3):** WHEN um serviço com prazo não está entregue depois da data-limite, o sistema shall listar o pedido em «serviço atrasado».
- **E05-REQ-68 — Serviço vencido nomeado:** WHILE um pedido está em «serviço atrasado», o sistema shall mostrar o nome do serviço vencido mais antigo.
- **E05-REQ-26 — Sem prazo não atrasa:** WHILE um serviço não declara prazo, o sistema shall mostrá-lo sem data-limite.
- **E05-REQ-69 — Serviço sem prazo nunca atrasa:** WHILE um serviço não declara prazo, o sistema shall nunca contá-lo como atrasado.
- **E05-REQ-55 — Atraso sem marcação (INV-13):** WHILE o relógio avança, o sistema shall recalcular os três atrasos das datas gravadas.
- **E05-REQ-74 — Atraso não é coluna:** O sistema shall não guardar atraso em nenhuma coluna.

### Publicação por upload

- **E05-REQ-27 — Upload assinado:** O sistema shall emitir a URL de upload só a um admin e só para o caminho do pedido e do tipo escolhidos.
- **E05-REQ-28 — Blueprint publicado:** WHEN o admin regista um PDF de blueprint, o sistema shall publicar a versão registada.
- **E05-REQ-70 — Blueprint não mexe na etapa:** WHEN o admin regista um blueprint, o sistema shall não alterar a situação do pedido.
- **E05-REQ-29 — Livro publicado:** WHEN os formatos `pdf`, `epub` e `docx` do livro estiverem registados, o sistema shall publicar o livro e gravar a data de publicação.
- **E05-REQ-30 — Upload é o único caminho:** O sistema shall publicar blueprint e livro somente pelo registo do upload.
- **E05-REQ-71 — Nada de marcar publicado:** O sistema shall não expor nenhuma ação de «marcar publicado».
- **E05-REQ-31 — Versão nova não apaga:** WHEN o admin publica uma versão nova, o sistema shall manter todas as versões anteriores.
- **E05-REQ-32 — Ficheiro grande recusado:** IF o ficheiro tiver mais de 50 000 000 bytes, THEN o sistema shall recusar o upload e mostrar o peso e o limite.
- **E05-REQ-33 — Extensão recusada:** IF a extensão do ficheiro não for a declarada para o tipo, THEN o sistema shall recusar o upload e mostrar as extensões aceites.
- **E05-REQ-34 — Objeto ausente:** IF o objeto não existir no Storage no momento do registo, THEN o sistema shall recusar com `objeto_ausente` e não criar linha de arquivo.
- **E05-REQ-35 — Blueprint depois da aprovação:** IF o admin tentar publicar um blueprint de um pedido aprovado, THEN o sistema shall recusar com `apos_aprovacao`.

### Entrega dos serviços e fecho do pedido

- **E05-REQ-36 — Marcar serviço entregue:** WHEN o admin marca um serviço da lista como entregue, o sistema shall gravar a data de entrega e registar o evento.
- **E05-REQ-37 — Fecho do pedido:** WHEN não resta serviço por entregar e o livro publicado existe quando o pedido o inclui, o sistema shall passar o pedido a `concluido`.
- **E05-REQ-38 — Item já entregue:** IF o admin marcar um serviço já entregue, THEN o sistema shall recusar com `item_entregue`.
- **E05-REQ-39 — Entrega sem pagamento:** IF o pedido não estiver confirmado ou estiver cancelado, THEN o sistema shall recusar a entrega do serviço com `estado_invalido`.

### Administradores, perfil e primeiro acesso

- **E05-REQ-40 — Primeiro acesso obrigatório:** WHILE o admin tem senha provisória por trocar, o sistema shall redirecionar toda rota do painel para `/admin/primeiro-acesso`.
- **E05-REQ-41 — Senha trocada registada:** WHEN o admin troca a senha, o sistema shall gravar a data da troca e abrir a fila.
- **E05-REQ-42 — Criar administrador:** WHEN o admin cria um administrador, o sistema shall mostrar a senha provisória uma única vez.
- **E05-REQ-72 — Senha provisória não guardada:** O sistema shall nunca guardar uma senha provisória em documento, log ou evento.
- **E05-REQ-43 — Auto-desativação recusada:** IF um admin tentar desativar a própria conta, THEN o sistema shall recusar com `auto_desativacao` e não mostrar a ação.
- **E05-REQ-44 — Último admin:** IF a desativação deixaria zero admins ativos, THEN o sistema shall recusar com `ultimo_admin`.

### Catálogo

- **E05-REQ-45 — Criar e editar serviço:** WHEN o admin guarda um serviço, o sistema shall gravar nome, descrição, secção, preço, prazo e ordem e a data e autor da alteração.
- **E05-REQ-46 — Secção manda no preço:** IF o serviço for da secção de consulta e tiver preço, THEN o sistema shall recusar com `secao_preco`.
- **E05-REQ-47 — Nome repetido:** IF o nome já existir na mesma secção, THEN o sistema shall recusar com `nome_repetido`.
- **E05-REQ-48 — Excluir serviço usado:** IF o serviço tiver pedidos ou consultas, THEN o sistema shall recusar a exclusão com `em_uso` e as contagens.
- **E05-REQ-49 — Ativar e desativar:** WHEN o admin alterna um serviço, o sistema shall tirá-lo ou voltá-lo a colocar no checkout e na consulta sem tocar em pedidos existentes.

### Consultas

- **E05-REQ-50 — Atender consulta:** WHEN o admin marca uma consulta aberta como atendida, o sistema shall gravar a data e retirá-la da lista de abertas sem chamar o n8n.
- **E05-REQ-51 — Consulta não é venda:** O sistema shall mostrar as consultas fora da fila de pedidos, sem valor, sem Pix, sem número e sem comprovante.
- **E05-REQ-52 — Aviso da consulta:** WHILE o aviso aos admins de uma consulta falhou, o sistema shall mostrar «falhou · reenviar» no cartão.
- **E05-REQ-73 — Falha não fecha a consulta:** WHEN o aviso aos admins de uma consulta falha, o sistema shall manter a consulta aberta e visível.

### Medição

- **E05-REQ-53 (OKR-1) — Relatório do blueprint:** WHEN o admin abre o relatório mensal, o sistema shall mostrar por mês a percentagem de blueprints publicados até 24 h após a 22ª resposta.
- **E05-REQ-54 (OKR-2) — Relatório do livro:** WHEN o admin abre o relatório mensal, o sistema shall mostrar por mês a percentagem de livros publicados até 48 h após a aprovação.
- **E05-REQ-56 (OKR-3) — Prazos do mês:** WHEN o admin abre o relatório mensal, o sistema shall mostrar por mês a percentagem de pedidos com todos os prazos cumpridos.
- **E05-REQ-57 (OKR-5) — Primeiro aviso de atraso:** WHEN o admin abre o papel de um pedido atrasado, o sistema shall registar o primeiro aviso daquele tipo uma única vez.
- **E05-REQ-58 (OKR-5) — Atrasos vistos no mês:** WHEN o admin abre o relatório mensal, o sistema shall mostrar por mês a contagem de pedidos com primeiro aviso de atraso registado, por tipo.
- **E05-REQ-75 — Relatório no painel:** O sistema shall abrir o relatório mensal numa rota do painel, protegida pelo mesmo guard do admin.
- **E05-REQ-76 — Reclamação anotada à mão:** O sistema shall mostrar no relatório os pedidos atrasados do mês para o admin anotar a reclamação recebida por WhatsApp.
- **E05-REQ-78 — Qualquer admin anota:** O sistema shall aceitar a anotação da reclamação de qualquer admin ativo.
- **E05-REQ-80 — Autor visível:** O sistema shall guardar e mostrar o autor da última anotação de cada linha.
- **E05-REQ-79 — Mês de São Paulo:** O sistema shall fechar o mês do relatório em `America/Sao_Paulo`.
- **E05-REQ-77 — Segunda fonte, a plataforma:** IF a reclamação chega pelo suporte da plataforma (E06), THEN o sistema shall contá-la no OKR-5 do mês, ao lado da anotação manual.

## Instrumentation
<!-- open -->

| OKR | Numerador | Denominador | Onde se lê | Quem lê | Requisito |
| --- | --- | --- | --- | --- | --- |
| OKR-1 | pedidos cujo blueprint foi publicado até 24 h após `respostas_enviadas_em` | pedidos cuja janela de 24 h fechou no mês | relatório mensal no painel, com o mês fechado em São Paulo | admin e dono do produto | E05-REQ-53, E05-REQ-75, E05-REQ-79 |
| OKR-2 | pedidos cujo livro foi publicado até 48 h após `aprovado_em` | pedidos cuja janela de 48 h fechou no mês | relatório mensal no painel, com o mês fechado em São Paulo | admin e dono do produto | E05-REQ-54, E05-REQ-79 |
| OKR-3 | pedidos do mês com blueprint e livro dentro dos prazos | pedidos do mês com as duas janelas fechadas | relatório mensal no painel, com o mês fechado em São Paulo | admin e dono do produto | E05-REQ-56, E05-REQ-79 |
| OKR-5 | pedidos com primeiro aviso de atraso registado antes da reclamação | pedidos atrasados do mês, com a reclamação anotada à mão ou feita no suporte da plataforma (E06) | relatório mensal no painel | dono do produto | E05-REQ-57, E05-REQ-58, E05-REQ-76, E05-REQ-77, E05-REQ-78 |

**O que não se regista:** nome, e-mail, telefone, texto de resposta, URL do webhook nem valor do header. O registo guarda IDs, datas e códigos de erro.

## Seams
<!-- open -->

| Outro lado | O que este épico precisa ou oferece | Dono | Se indisponível |
| --- | --- | --- | --- |
| n8n — `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO` | envia ao cliente o link de acesso quando o admin confirma o pagamento | E05 (call site); Luís (nós) | aviso `falhou`, reenvio manual; pagamento não regride |
| n8n — `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO` | avisa os administradores quando o cliente anuncia o pagamento | E01 (transação); E05 (dispatcher) | papel do pedido mostra «aviso aos admins · falhou · reenviar» |
| n8n — `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO` | avisa os admins de uma consulta | E01 (transação); E05 (dispatcher) | cartão «aviso aos admins · falhou · reenviar» |
| n8n — header `Header-Auth-Editora-Lus` | autentica os dois fluxos | Winston | nada sai; o valor vive só em `.env.local` |
| Supabase Auth | sessão do admin e criação de contas de admin | E01 | o painel não abre |
| Supabase Storage, bucket `entregas` | guarda blueprint e livro até 50 MB | `arch-spine` | upload recusado; nada publicado |
| LUSNE | produz os ficheiros que o admin carrega | equipa da editora | atraso visível no painel |
| E01 | pedido, estado, comprovante, consulta e RPCs de fundação | E01 | nenhuma operação começa |
| E02, E03, E04 | respostas, revisões e aprovação; consumo do upload | E02 a E04 | a fila mostra a etapa; o upload fica disponível |

```mermaid
sequenceDiagram
  actor A as Admin
  participant P as Painel
  participant DB as Postgres
  participant D as Dispatcher
  participant N as n8n
  A->>P: Confirmar pagamento
  P->>DB: pedido_confirmar_pagamento
  DB-->>P: estado confirmado e aviso pendente
  P->>D: enviar aviso
  D->>N: POST com Header-Auth-Editora-Lus
  alt 2xx
    D->>DB: aviso enviado
  else erro ou 10 s
    D->>DB: aviso falhou
  end
```

## Changes to the parent
<!-- open -->

**Nenhum noun, invariante, OKR ou entrada de outro épico muda.** Há uma correção de texto a aplicar no pai e na iniciativa, decidida em 2026-12-13:

| Onde | Texto atual | Texto correto |
| --- | --- | --- |
| Iniciativa, secção *Touch point: webhook n8n* | o fluxo `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO` é «aviso do pagamento aos administradores» | o fluxo avisa os administradores quando o cliente anuncia o pagamento; o link de acesso ao cliente sai no `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO`, quando o admin confirma |
| PRD pai, *Scope and non-goals* | «Aviso por WhatsApp com link de acesso pelo webhook n8n existente» | o link de acesso sai na confirmação do pagamento pelo admin, não no aviso do cliente |

O `arch-spine` e o `arch-epic` de E05 já dizem isto; o pai e a iniciativa ficam desatualizados até Sofia os corrigir ao sincronizar o ticket. Os requisitos deste documento seguem o spine.

## Chunky story slice map
<!-- open -->

As quatro histórias seguem a costura que já está em `tickets.toml` e no `arch-epic`; este documento não a propõe de novo.

| História | Resultado numa frase | Jornadas |
| --- | --- | --- |
| S1 — O painel e a confirmação do pagamento | o admin entra, filtra os onze filtros e confirma o pagamento, e o aviso ao cliente sai ou fica reenviável | E05-UJ-1, E05-UJ-3 (pílula e filtro) |
| S2 — O upload das entregas e a entrega dos serviços | blueprint e livro publicam por upload, os serviços são entregues e o pedido fecha | E05-UJ-2, E05-UJ-3 (entrega) |
| S3 — O relatório do mês e o aviso de atraso | o primeiro aviso de atraso fica registado e o mês lê-se em números | E05-UJ-3 (aviso), E05-UJ-6 |
| S4 — As consultas, o catálogo e os administradores | a equipa entra, o catálogo muda sem reescrever o passado e o orçamento fecha | E05-UJ-4, E05-UJ-5 |

**Cobertura de 100%.** O requisito de prazos do relatório (E05-REQ-56) pertence à S3; a pílula e o filtro de prazo pertencem à S1.

| Item | História |
| --- | --- |
| E05-REQ-01 | S1 |
| E05-REQ-02 | S1 |
| E05-REQ-03 | S1 |
| E05-REQ-04 | S1 |
| E05-REQ-05 | S1 |
| E05-REQ-06 | S1 |
| E05-REQ-07 | S1 |
| E05-REQ-08 | S1 |
| E05-REQ-09 | S1 |
| E05-REQ-10 | S1 |
| E05-REQ-11 | S1 |
| E05-REQ-12 | S1 |
| E05-REQ-13 | S1 |
| E05-REQ-14 | S1 |
| E05-REQ-15 | S1 |
| E05-REQ-16 | S1 |
| E05-REQ-17 | S1 |
| E05-REQ-18 | S1 |
| E05-REQ-19 | S1 |
| E05-REQ-20 | S1 |
| E05-REQ-21 | S1 |
| E05-REQ-22 | S1 |
| E05-REQ-23 | S1 |
| E05-REQ-24 | S1 |
| E05-REQ-25 | S2 |
| E05-REQ-26 | S2 |
| E05-REQ-27 | S2 |
| E05-REQ-28 | S2 |
| E05-REQ-29 | S2 |
| E05-REQ-30 | S2 |
| E05-REQ-31 | S2 |
| E05-REQ-32 | S2 |
| E05-REQ-33 | S2 |
| E05-REQ-34 | S2 |
| E05-REQ-35 | S2 |
| E05-REQ-36 | S2 |
| E05-REQ-37 | S2 |
| E05-REQ-38 | S2 |
| E05-REQ-39 | S2 |
| E05-REQ-40 | S4 |
| E05-REQ-41 | S4 |
| E05-REQ-42 | S4 |
| E05-REQ-43 | S4 |
| E05-REQ-44 | S4 |
| E05-REQ-45 | S4 |
| E05-REQ-46 | S4 |
| E05-REQ-47 | S4 |
| E05-REQ-48 | S4 |
| E05-REQ-49 | S4 |
| E05-REQ-50 | S4 |
| E05-REQ-51 | S4 |
| E05-REQ-52 | S4 |
| E05-REQ-53 (OKR-1) | S3 |
| E05-REQ-54 (OKR-2) | S3 |
| E05-REQ-55 | S1 |
| E05-REQ-56 (OKR-3) | S3 |
| E05-REQ-57 (OKR-5) | S3 |
| E05-REQ-58 (OKR-5) | S3 |
| E05-REQ-75 | S3 |
| E05-REQ-76 | S3 |
| E05-REQ-77 | S3 |
| E05-REQ-78 | S3 |
| E05-REQ-79 | S3 |
| E05-REQ-80 | S3 |
| E05-REQ-59 | S1 |
| E05-REQ-60 | S1 |
| E05-REQ-61 | S1 |
| E05-REQ-62 | S1 |
| E05-REQ-63 | S1 |
| E05-REQ-64 | S1 |
| E05-REQ-65 | S1 |
| E05-REQ-66 | S1 |
| E05-REQ-67 | S1 |
| E05-REQ-68 | S1 |
| E05-REQ-69 | S2 |
| E05-REQ-70 | S2 |
| E05-REQ-71 | S2 |
| E05-REQ-72 | S4 |
| E05-REQ-73 | S4 |
| E05-REQ-74 | S2 |
| INV-1 | S1 |
| INV-2 | S1 |
| INV-3 | S1 |
| INV-4 | S1 |
| INV-6 | S1 |
| INV-7 | S1 |
| INV-11 | S1 |
| INV-12 | S1 |
| INV-13 | S1 |
| INV-14 | S2 |
| INV-15 | S2 |
| INV-16 | S2 |
| INV-17 | S2 |

## Open questions
<!-- open -->

**Fechadas em 2026-12-13 pelo dono do produto:**

- **E05-OQ-1 — Relatório no painel.** O relatório mensal é uma rota do painel (E05-REQ-75). O UX de E05 não desenha a tela: o `ux-epic` de E05 precisa de a acrescentar antes de a S3 ser construída.
- **E05-OQ-2 — Reclamação anotada à mão.** A reclamação continua a chegar por WhatsApp e o admin anota-a no relatório (E05-REQ-76, E05-REQ-77). **Ampliada em 2026-12-13:** qualquer admin ativo anota, com o autor guardado, e a anotação vive numa tabela própria (E05-REQ-78). **Ampliada de novo em 2026-12-13:** a reclamação feita no suporte da plataforma (E06) entra também no OKR-5, como segunda fonte (E05-REQ-77); a leitura das duas fontes no relatório é trabalho novo do Winston no `arch` de E05.
- **E05-OQ-7 — Fuso do mês.** Fechado em 2026-12-13: o mês fecha em `America/Sao_Paulo`, não em UTC (E05-REQ-79). O `arch-epic` de E05 acompanha no AD-32.
- **E05-OQ-3 — Um aviso só, o do spine.** O n8n avisa os administradores no anúncio do pagamento e envia o link ao cliente na confirmação. O pai e a iniciativa corrigem o texto (ver [Changes to the parent](#changes-to-the-parent)).

Continua em aberto:

- **E05-OQ-4 — Histórico das consultas atendidas.** A lista mostra só as abertas. Dono: dono do produto, quando precisar de responder «o que combinámos?».
- **E05-OQ-5 — Um papel de editor de catálogo.** Hoje o catálogo é só de admin; um papel novo é mudança de modelo. Dono: Winston, se a operação o pedir.
- **E05-OQ-6 — Endereços de e-mail permanentes do admin (OQ-5 do pai).** Dono: dono do produto, antes do primeiro release.