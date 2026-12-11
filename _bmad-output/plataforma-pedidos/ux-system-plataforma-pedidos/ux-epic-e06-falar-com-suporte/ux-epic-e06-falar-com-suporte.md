---
title: "UX do Epic E06 — Falar com suporte (Editora LUS)"
template: ux-epic
label: "Epic UX Design"
version: 1.0.0
category: ux-product
description: "Epic UX design for E06: inherits the initiative DESIGN.md; defines the client tab 'Falar com Suporte' with the conversation list, the new-conversation form with three types and optional order reference, the message thread with author and time, the per-side 'new' seals, the admin inbox with the hot count in the 'Fora do pedido' rail, the reply and close-without-deleting flow, states, trilingual microcopy and mockups."
not_for: "Initiative-wide design tokens and global IA (`ux-system`); public marketing site (`website-design`); a standalone small tool with no parent system (`ux-quick`); a single story fitting existing screens and tokens (`bmad-build`)."
agents: [bmad-agent-ux-designer]
companions: [EXPERIENCE.md]
facilitation_order: [context-and-inherited-system, screens-and-ia, flows-and-journeys, states-and-edge-cases, component-and-visual-deltas, microcopy-and-accessibility, mockups-and-visual-references, system-impact-and-deferred, open-questions]
guidance: C:\Dados\Marketi9\Projetos\EditoraLus\Editora-Lus\.agents\skills\bmod-method\doc-templates\guidance-method.md
rubric: C:\Dados\Marketi9\Projetos\EditoraLus\Editora-Lus\.agents\skills\bmod-method\doc-templates\rubric-ux.md
lint: uv run "{project-root}/_bmad/method/scripts/spec_lint.py" "{doc}" "{run}/EXPERIENCE.md"
status: final
created: "2026-12-13"
updated: "2026-12-13"
view: offer
mode: freeform
sources:
  - ../../tickets/epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md
  - ../../tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md
  - ../DESIGN.md
  - ../EXPERIENCE.md
  - ../ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md
  - ../ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - ../ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md
  - ../ux-epic-e05-operar-o-pedido/EXPERIENCE.md
  - ../../../doc/mesa-design-system.html
---

# UX do Epic E06 — Falar com suporte (Editora LUS)

## Table of Contents

- [Context and inherited system](#context-and-inherited-system)
- [Screens and IA](#screens-and-ia)
- [Flows and journeys](#flows-and-journeys)
- [States and edge cases](#states-and-edge-cases)
- [Component and visual deltas](#component-and-visual-deltas)
- [Microcopy and accessibility](#microcopy-and-accessibility)
- [Mockups and visual references](#mockups-and-visual-references)
- [System impact and deferred](#system-impact-and-deferred)
- [Open questions](#open-questions)

## Context and inherited system

O [PRD de E06](../../tickets/epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md), final a 2026-12-13, entrega a conversa entre cliente e editora dentro da conta: o cliente fala pela aba «Falar com Suporte» do painel dele, o admin responde na caixa de entrada do mesmo painel onde opera os pedidos, e nada sai por WhatsApp nem por e-mail — a plataforma é o único aviso (E06-REQ-23). O [arch-epic de E06](../../tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md) fixa as tabelas `conversas`/`conversas_mensagens`, as cinco RPCs `suporte_*`, as vistas `conversas_lista` e `suporte_contagens` e os selos de «nova» derivados por lado (AD-37 a AD-43). Este documento fecha a E06-OQ-8: as duas telas, desenhadas antes da S1.

| Herda de | O que já está decidido e não se redesenha aqui |
|---|---|
| [ux-system DESIGN.md](../DESIGN.md) | Tokens MESA, Fraunces na voz e IBM Plex Mono na máquina, uma intervenção vermelha por tela, filete de 1 px, raio 2 px, sombra só no botão primário em hover e no `<dialog>` |
| [ux-system EXPERIENCE.md](../EXPERIENCE.md) | Estados globais (carregando, vazio, erro, offline, sem permissão), alvos de 44 px, foco de 2 px, dialog nativo de um nível, `role="status"` nas contagens vivas |
| [UX de E01](../ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md) | O chrome do Espaço do autor, a conta como dono da conversa, a lista de pedidos que alimenta a referência opcional e o expurgo que leva as conversas junto do cadastro |
| [UX de E05](../ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md) | O grupo «Fora do pedido» da trilha, o tom de Consultas (conversa não é venda nem etapa de pedido), o painel lateral que abre na mesma página e a contagem quente como linguagem de pendência |
| [PRD, jornadas](../../tickets/epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md#journeys-and-flows) | E06-UJ-1 (perguntar antes de pagar), E06-UJ-2 (a resposta volta ao painel) e E06-UJ-3 (a reclamação que não se perde) |

`DESIGN.md` deste epic **não existe e não é criado**: nenhum token novo, nenhuma família tipográfica nova, nenhuma cor fora do sistema. A etiqueta «Reclamação» usa a variante quente que o `tag` do sistema já tem, e o fio de mensagens compõe `ficha`, `tag`, `status` e `field` sem peça inédita. O que muda é comportamento e composição, e mora em [`EXPERIENCE.md`](./EXPERIENCE.md).

### O que o arch fixa e a tela obedece

| Decisão | O que muda nestas telas |
|---|---|
| **AD-37 — a conversa vive na conta** | A lista do cliente nunca pergunta «de que pedido»; a referência é um campo opcional do formulário. A etiqueta «Reclamação» é derivada do tipo, não guardada à parte |
| **AD-38 — os dois lados escrevem por RPC** | Todo o envio desabilita com «A enviar…» e falha com o texto preservado; os códigos (`texto_obrigatorio`, `nao_admin`, `acesso_negado`) viram frases do catálogo, nunca `message` de banco |
| **AD-39 — a lista é política, abrir é RPC que marca lida** | A lista nunca mostra conversa alheia nem erro de filtro; abrir o fio grava a leitura do lado que abriu e devolve as mensagens em ordem |
| **AD-40 — «não lida» é derivado por lado** | O selo do cliente apaga-se ao abrir dele; o do admin continua. A contagem quente vem de `app.suporte_contagens` e recalcula a cada gravação |
| **AD-41 — encerrar não apaga; responder reabre** | Conversa encerrada continua na lista, no lugar por data, com histórico inteiro; não existe botão «reabrir» — a resposta de qualquer lado reabre |
| **AD-42 — a plataforma é o único aviso** | Nenhuma tela cita WhatsApp, e-mail, n8n ou cronómetro. O cliente sabe da resposta pelo selo quando entra; o admin, pela contagem quente |
| **AD-43 — a reclamação da plataforma é a segunda fonte do OKR-5** | A etiqueta «Reclamação» tem de se achar num relance nos dois painéis; a referência ao pedido é a outra metade da medição e mostra o número nos dois lados (E06-REQ-07) |

**Não-UI neste epic:** E06-REQ-18 a E06-REQ-22 (leitura isolada, tentativa cruzada, escrita por RPC, autoridade) vivem nas políticas e RPCs do arch; a interface mostra só a consequência — lista filtrada pelo dono, 404 neutro sem dados alheios, página neutra com registo para quem não é admin. E06-REQ-27 e E06-REQ-28 contam-se no relatório de E05; aqui entregam apenas a fonte etiquetada e referenciada.

## Screens and IA

Quatro superfícies: duas listas, um fio por lado, um formulário. Todas nascem de componentes que o `ux-system` já nomeia — folha, tag, status, field, dialog — e nenhuma cria token.

| Superfície | Rota | Sessão | Regra | Cobre |
|---|---|---|---|---|
| **Falar com Suporte (lista do cliente)** | `/suporte` | cliente | Lista as conversas da conta com assunto, tipo, estado, referência e última mensagem; «Nova conversa» abre o formulário; estado vazio quando nunca escreveu | E06-REQ-01, 02, 09 |
| **Nova conversa** | passo na própria `/suporte` | cliente | Formulário com assunto, tipo (Ajuda · Dúvida · Reclamação), referência opcional a pedido e primeira mensagem | E06-REQ-03, 04, 06 |
| **Fio do cliente** | `/suporte/{id}` | cliente | Todas as mensagens em ordem, com autor e hora; responder; abrir apaga o selo do lado dele | E06-REQ-08, 09, 10, 17 |
| **Suporte (caixa de entrada do admin)** | `/admin/suporte` | admin | Lista todas as conversas com cliente, assunto, tipo, referência e última mensagem; contagem quente na trilha | E06-REQ-11, 12, 13 |
| **Fio do admin** | painel lateral em `/admin/suporte`; rota própria `/admin/suporte/{id}` em telas estreitas | admin | O mesmo fio; responder com o nome gravado; encerrar sem excluir, com dialog próprio | E06-REQ-14, 15, 16, 17 |

### O chrome do cliente ganha abas

O [E01 desenha o chrome do cliente sem menu](../ux-epic-e01-entrar-e-pagar/EXPERIENCE.md#information-architecture): a lista de pedidos alcança-se pelo nome. Com o suporte, a conta passa a ter dois destinos, e o chrome ganha uma linha de abas depois do login: **Meus pedidos · Falar com Suporte**. O nome continua a abrir `/perfil`; as bandeiras, o tema e o logotipo não mudam. Quem não tem sessão nunca vê as abas — o destino guardado leva à `/entrar` e devolve à mesma aba depois do login.

### A lista do cliente, em ordem de leitura

| Faixa | Conteúdo |
|---|---|
| Chrome | Logotipo por modo · abas Meus pedidos · **Falar com Suporte** · bandeiras · nome · tema |
| Topo | Título «Falar com Suporte», meta «N conversas · a editora responde aqui, dentro da plataforma» e o botão **Nova conversa** |
| Lista | Uma folha por conversa, a mais recente primeiro: assunto, pílula de tipo, estado, referência quando existe, última mensagem com autor e hora, selo «resposta nova» quando há |
| Vazio | «Sem conversas. Quando escrever para a editora, a conversa aparece aqui.» — a frase do PRD (E06-UJ-1), com o botão Nova conversa ao lado |

A folha inteira é o alvo; abrir apaga o selo do próprio lado (E06-REQ-10) e nunca o do admin. A referência aparece como `pedido 12` em mono, ao lado da pílula de tipo; sem referência, o lugar fica vazio — a ausência é dita uma vez no formulário, não em cada linha.

### O formulário de nova conversa, em ordem de leitura

Passo na própria coluna, não dialog: a lista sai, o formulário entra, «Cancelar» devolve com a lista no lugar. Assunto em cima; os três tipos como botões de rádio com as palavras exatas **Ajuda · Dúvida · Reclamação**; o `select` de pedido, opcional, que diz «sem pedido para referenciar» e desabilita quando a conta não tem pedidos — a conversa nunca é travada por isso (E06-REQ-06); a primeira mensagem com contagem de carateres; o botão primário «Enviar». A conversa nasce com a primeira mensagem na mesma transação (AD-37): nunca existe conversa vazia, e por isso o fio não tem estado vazio.

### A caixa de entrada do admin, em ordem de leitura

| Faixa | Conteúdo |
|---|---|
| Chrome | Logotipo por modo · trilha lateral com os grupos de pedidos e o grupo «Fora do pedido» (Consultas · **Suporte** · Catálogo · Relatório do mês) · topo com perfil, idioma e tema |
| Topo da página | Título «Suporte», meta «N conversas · M com mensagem nova · a resposta mora aqui, não no WhatsApp» e a hora da última leitura |
| Aviso | «Conversa não é pedido. Não tem valor, Pix nem etapa: o pedido referenciado continua com o estado que tem.» |
| Lista | Uma folha por conversa, a mais recente primeiro: cliente, assunto, pílula de tipo, referência, estado, última mensagem com autor e hora, dot quente quando há mensagem nova do cliente |

**A contagem quente.** A entrada Suporte na trilha leva o número de conversas com mensagem nova do cliente (`app.suporte_contagens`), em `--signal-text`, anunciado por `role="status"` quando muda (E06-REQ-12). Consultas mantém a contagem neutra de abertas. A regra de E05 de que «só Consultas mostra contagem» muda com este épico — emenda feita no [ux-epic de E05](../ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md): o grupo tem duas filas, e só a do suporte é quente, porque é resposta a pessoa à espera.

### O fio dos dois lados

No admin, o fio abre por painel lateral na mesma página a partir de 1080 px — o padrão do papel do pedido de E05 — e vira rota própria `/admin/suporte/{id}` em telas estreitas; no cliente, é rota própria desde sempre, na coluna de 720 px. O fio lê-se igual nos dois lados: cabeçalho com assunto, pílula de tipo, referência e estado; as mensagens em ordem, cada uma com nome do autor, lado e `<time>`; na base, o compositor. O admin tem, ao lado de «Responder», o botão quieto «Encerrar conversa» com o seu dialog. Encerrada, a conversa mostra a tag `encerrada · {data}` e a frase «Responder reabre a conversa e conta de novo como nova.» — o histórico continua inteiro e visível, nunca some (E06-REQ-16).

### Rotas e modais

| Rota | Sessão | Regra |
|---|---|---|
| `/suporte` | cliente | A lista. Sem sessão: `/entrar?destino=/suporte`, com devolução ao mesmo lugar |
| `/suporte/{id}` | cliente | O fio. Conversa alheia: 404 neutro e registo na base (E06-REQ-19); o cliente nunca vê que a conversa existe |
| `/admin/suporte` | admin | A caixa de entrada. Sem papel: página neutra com registo (INV-4) |
| `/admin/suporte/{id}` | admin | Rota própria só em telas estreitas; no desktop abre por painel lateral |
| Modal | — | Um nível: só o dialog de encerrar. Nenhum dialog abre dialog |

## Flows and journeys

### Fluxo 1 — Marta pergunta antes de pagar · E06-UJ-1

Protagonista: **Marta**, cliente nova, sem pedido nenhum, no telemóvel.

| # | Marta vê | Marta faz | O que o sistema garante |
|---|---|---|---|
| 1 | A aba «Falar com Suporte» no chrome do Espaço do autor | Abre | A lista está vazia: «Sem conversas. Quando escrever para a editora, a conversa aparece aqui.» |
| 2 | O formulário de nova conversa | Toca «Nova conversa», escreve o assunto | Assunto obrigatório; erro só depois da interação |
| 3 | Os três tipos | Escolhe **Dúvida** | As palavras exatas do dono do produto; nenhuma marcada por omissão |
| 4 | O campo de pedido a dizer «sem pedido para referenciar» | Deixa em branco — nem tem um | A conversa nunca é travada por falta de pedido (E06-REQ-06) |
| 5 | O campo de mensagem | Escreve «Posso pagar só o blueprint?» e toca Enviar | Botão «A enviar…»; a mensagem grava com autor e hora, dentro da plataforma (E06-REQ-08) |
| 6 | O fio da conversa recém-aberta | Lê a própria mensagem com o nome e a hora | A conversa nasce aberta, com a primeira mensagem na mesma transação (AD-37) |

*Falha:* a RPC recusar, o texto permanece e o erro sobe — «Sua mensagem continua aqui; tente outra vez.» Sem rede, a mesma frase com o motivo dito; nada se mostra como enviado sem linha na base.

### Fluxo 2 — A resposta volta ao painel · E06-UJ-2

| # | Quem | O que acontece |
|---|---|---|
| 1 | Admin | A trilha mostra «Suporte 1» em vermelho; abre a caixa de entrada, lê a dúvida de Marta com nome, hora e a pílula de tipo |
| 2 | Admin | Abre o fio, responde; a mensagem grava com o nome do admin e a conversa conta para Marta |
| 3 | Marta | No dia seguinte entra: a folha mostra **resposta nova**; abre, lê, e o selo apaga-se ao voltar — só o dela; o do admin segue intacto (AD-40) |
| 4 | Marta | Responde de volta; a conversa continua, assíncrona, cada lado lendo quando entra |
| 5 | Admin | Dias depois, encerra a conversa resolvida no dialog; ela fica «encerrada», com todas as mensagens guardadas |
| 6 | Marta | Duas semanas depois responde à mesma; a conversa reabre e volta a contar como nova para o admin (E06-REQ-17) |

**Clímax:** o selo e a contagem quente são os únicos avisos — nenhum WhatsApp, nenhum e-mail (E06-REQ-23); a conversa encerrada nunca some da lista nem do histórico.

### Fluxo 3 — A reclamação que não se perde · E06-UJ-3

| # | Quem | O que acontece |
|---|---|---|
| 1 | Cliente com pedido atrasado | Abre o suporte, escolhe **Reclamação**, referencia o pedido 12 e escreve |
| 2 | Ambos | A etiqueta «Reclamação» aparece na lista e no fio, nos dois painéis (E06-REQ-05); `pedido 12` aparece junto à conversa nos dois lados (E06-REQ-07) |
| 3 | Admin | A contagem quente sobe; responde pela plataforma; o pedido 12 continua com o estado que tem (E06-REQ-24) |
| 4 | Relatório de E05 | A reclamação etiquetada da plataforma entra como segunda fonte do OKR-5 no mês da mensagem, fechado em São Paulo (AD-43) |

*Falha:* reclamação sem pedido referenciado responde-se como qualquer conversa e fica fora da medição (E06-REQ-28). Pedido referenciado expurgado: a referência some da lista e do fio; a conversa, a etiqueta e o histórico ficam (E06-REQ-25).

## States and edge cases

A matriz completa — carregando, vazio, erro de ação, erro do sistema, sem rede e permissão, para as cinco superfícies — vive em [`EXPERIENCE.md#state-patterns`](./EXPERIENCE.md#state-patterns). O que as provas mostram e as regras que decidem as bordas:

| Caso | O que a tela faz |
|---|---|
| Cliente nunca escreveu | Estado vazio com a frase do PRD e o botão Nova conversa ao lado — nunca uma página em branco |
| Cliente sem pedidos | O campo de referência diz «sem pedido para referenciar» e desabilita; a conversa nasce sem referência |
| Primeira mensagem | O formulário não envia sem assunto, tipo e mensagem; os erros aparecem só depois da interação (`:user-invalid`), com foco no primeiro campo |
| Conversa encerrada | Fica na lista no lugar por data, com tag `encerrada · {data}`; o fio lê-se inteiro; o compositor fica disponível nos dois lados — responder reabre (AD-41) |
| Dois admins na mesma conversa | Cada resposta é uma mensagem nova com o seu autor; nenhuma substitui outra; o fio mostra os dois nomes |
| Admin lê enquanto o cliente escreve | A contagem recalcula ao gravar; a mensagem nova entra no fio na próxima leitura — nada se perde nem se sobrepõe (mensagens append-only, AD-40) |
| Selo por lado | Abrir apaga só o selo de quem abriu; o storyboard S em [`EXPERIENCE.md#state-patterns`](./EXPERIENCE.md#state-patterns) mostra a sequência |
| Pedido referenciado expurgado | A referência some da folha e do cabeçalho do fio; etiqueta e histórico continuam (E06-REQ-25) |
| Tentativa cruzada | 404 neutro, sem dados, com registo na base; a tela não diz «existe mas não é seu» (E06-REQ-19) |
| Sem rede | A última leitura fica com «desatualizada às 09:12»; o texto digitado permanece no compositor |

## Component and visual deltas

**Nenhum token novo.** Tudo abaixo compõe o que o [`DESIGN.md`](../DESIGN.md) já define; comportamento em [`EXPERIENCE.md#component-patterns`](./EXPERIENCE.md#component-patterns).

| Componente | Nasce de | Comportamento |
|---|---|---|
| **Abas do cliente** `client-tabs` | `{components.rail-item}` em linha | `Meus pedidos · Falar com Suporte` no chrome do Espaço do autor, depois do login; `aria-current="page"` na ativa; o selo de resposta nova não entra no nome acessível da aba — vive na folha |
| **Folha de conversa** `conversa-row` | `{components.ficha}` | Assunto em Fraunces, pílula de tipo, estado, referência, última mensagem com autor e `<time>`; folha inteira clicável com foco; no admin, o nome do cliente abre a folha |
| **Pílula de tipo** `etiqueta-tipo` | `{components.tag}` | Mono, filete 1 px, raio 1 px: Ajuda e Dúvida neutras (`--rule-2` / `--ink-2`); Reclamação na variante quente existente (`--signal-text`) — mesma família da etiqueta CONSULTA, nenhuma cor nova |
| **Selo de nova** `selo-nova` | `{components.status}` | Dot + «resposta nova» para o cliente; dot quente na folha do admin; sempre com texto, nunca só cor; por lado, derivado (AD-40) |
| **Fio de mensagens** `fio` | `{components.ficha}` | Mensagens em ordem com cabeçalho mono (autor · lado · `<time>`) e texto em Fraunces sem truncar; lado da equipe com filete esquerdo de tinta; sem bolhas nem alinhamento oposto |
| **Tag de estado** `estado-tag` | `{components.tag}` | `aberta` em neutro; `encerrada · {data}` em neutro tracejado — encerrar não é vermelho, porque não é pendência |
| **Formulário de nova conversa** `nova-conversa` | `{components.field}` | Passo na coluna, não dialog: assunto, três rádios com as palavras exatas, select opcional de pedido («sem pedido para referenciar» quando não há), textarea com contagem, «Enviar» primário |
| **Compositor** `responder` | `{components.field}` + button | Textarea e botão primário na base do fio; o admin acrescenta «Encerrar conversa» quieto; falha preserva o texto |
| **Dialog de encerrar** `encerrar-dialog` | `{components.dialog}` | «Encerrar a conversa de {cliente}?» com a garantia de histórico guardado e reabertura ao responder; foco volta ao invocador |

### Densidade e tom

A caixa de entrada usa a densidade do admin (folhas justas, mono nos metadados); o lado do cliente usa a coluna de 720 px do Espaço do autor. O tom é o de Consultas: o aviso do topo diz uma vez que conversa não é venda nem etapa de pedido, e a tela nunca mostra valor, Pix, comprovante nem pílula de situação de pedido. A única intervenção vermelha por tela é a pendência — contagem quente e selos; no formulário, o botão Enviar.

## Microcopy and accessibility

### Voz

O suporte herda a voz de Consultas: estado primeiro, verbo depois, sem jargão e sem promessa que o sistema não controla. A conversa é assíncrona e a tela diz isso sem dizer «assíncrono».

| Faça | Não faça |
|---|---|
| «Sem conversas. Quando escrever para a editora, a conversa aparece aqui.» | «Caixa de entrada vazia» |
| «A editora responde aqui, dentro da plataforma.» | «Nossa equipe responderá em até 24h» |
| «Posso pagar só o blueprint?» seguido de «Marta · 13/12 · 09:24» | «Mensagem #1 · user_42» |
| «sem pedido para referenciar» | «—» ou «nenhum» solto no select |
| «Ajuda · Dúvida · Reclamação» | «Ticket · Consulta · Bug» |
| «A editora encerrou esta conversa em 11/12.» | «Conversa fechada» com histórico escondido |
| «Responder reabre a conversa e conta de novo como nova.» | «Reabrir ticket» |
| «Encerrar a conversa de Ana Beatriz Rocha?» | «Fechar caso» |
| «resposta nova» | «1 não lida» com badge numérico |
| «Não conseguimos abrir a conversa. Sua mensagem continua aqui; tente outra vez.» | «Erro 500: RPC failed» |
| «Conversa não é pedido. Não tem valor, Pix nem etapa.» | «Canal de atendimento ao consumidor» |
| «2 com mensagem nova» | «2 unread» |

**Nada de WhatsApp na tela.** Nem no aviso, nem no rodapé, nem no erro: a plataforma é o único aviso (E06-REQ-23), e citar outro canal seria prometer o que o sistema não faz.

### As chaves `suporte.*` nos três idiomas

Todas as strings nascem em `lib/i18n/{pt,en,es}.ts` (E06-REQ-26, INV-6). O conjunto mínimo que as telas exigem; a composição das frases segue a mesma estrutura nos três idiomas e nenhuma cresce mais de 30% na tradução:

| Chave | PT | EN | ES |
|---|---|---|---|
| `suporte.tab` | Falar com Suporte | Talk to Support | Hablar con Soporte |
| `suporte.titulo` | Falar com Suporte | Talk to Support | Hablar con Soporte |
| `suporte.admin_titulo` | Suporte | Support | Soporte |
| `suporte.meta_lista` | {n} conversas · a editora responde aqui, dentro da plataforma | {n} conversations · the publisher replies here, inside the platform | {n} conversas · la editorial responde aquí, dentro de la plataforma |
| `suporte.nova` | Nova conversa | New conversation | Nueva conversa |
| `suporte.vazio` | Sem conversas. Quando escrever para a editora, a conversa aparece aqui. | No conversations yet. When you write to the publisher, the conversation shows up here. | Sin conversas. Cuando escribas a la editorial, la conversa aparece aquí. |
| `suporte.assunto` | Assunto | Subject | Asunto |
| `suporte.assunto_erro` | Dê um assunto à conversa. | Give the conversation a subject. | Ponle un asunto a la conversa. |
| `suporte.tipo` | Tipo da conversa | Conversation type | Tipo de conversa |
| `suporte.tipo_ajuda` | Ajuda | Help | Ayuda |
| `suporte.tipo_duvida` | Dúvida | Question | Pregunta |
| `suporte.tipo_reclamacao` | Reclamação | Complaint | Reclamación |
| `suporte.tipo_erro` | Escolha o tipo da conversa. | Pick the conversation type. | Elige el tipo de conversa. |
| `suporte.pedido_referencia` | Pedido para referenciar · opcional | Order to reference · optional | Pedido para referenciar · opcional |
| `suporte.pedido_nenhum` | Nenhum pedido | No order | Ningún pedido |
| `suporte.pedido_sem` | sem pedido para referenciar | no order to reference | sin pedido para referenciar |
| `suporte.mensagem_primeira` | Primeira mensagem | First message | Primer mensaje |
| `suporte.mensagem_erro` | Escreva a primeira mensagem. | Write the first message. | Escribe el primer mensaje. |
| `suporte.enviar` | Enviar | Send | Enviar |
| `suporte.enviando` | A enviar… | Sending… | Enviando… |
| `suporte.responder` | Responder | Reply | Responder |
| `suporte.encerrar` | Encerrar conversa | Close conversation | Cerrar conversa |
| `suporte.encerrar_titulo` | Encerrar a conversa de {cliente}? | Close {client}'s conversation? | ¿Cerrar la conversa de {cliente}? |
| `suporte.encerrar_corpo` | A conversa fica marcada como encerrada. O histórico continua guardado e visível; se o cliente responder, ela reabre. | The conversation is marked closed. The history stays saved and visible; if the client replies, it reopens. | La conversa queda marcada como cerrada. El historial sigue guardado y visible; si el cliente responde, vuelve a abrirse. |
| `suporte.encerrada_em` | encerrada · {data} | closed · {date} | cerrada · {fecha} |
| `suporte.encerrada_nota` | A editora encerrou esta conversa em {data}. Responder reabre. | The publisher closed this conversation on {date}. Replying reopens it. | La editorial cerró esta conversa el {fecha}. Responder la reabre. |
| `suporte.selo_nova` | resposta nova | new reply | respuesta nueva |
| `suporte.contagem_trilha` | {n} com mensagem nova | {n} with a new message | {n} con mensaje nuevo |
| `suporte.ultimo_de` | {autor} · {data} · {hora} | {author} · {date} · {time} | {autor} · {fecha} · {hora} |
| `suporte.lado_cliente` | Cliente | Client | Cliente |
| `suporte.lado_equipe` | Equipe | Team | Equipo |
| `suporte.aviso_admin` | Conversa não é pedido. Não tem valor, Pix nem etapa: o pedido referenciado continua com o estado que tem. | A conversation is not an order. No total, no Pix, no stage: the referenced order keeps its own state. | La conversa no es un pedido. Sin total, sin Pix, sin etapa: el pedido referenciado sigue con su estado. |
| `suporte.erro_leitura` | Não conseguimos ler suas conversas. Tente outra vez. | We couldn't load your conversations. Try again. | No pudimos leer tus conversas. Inténtalo otra vez. |
| `suporte.erro_envio` | Não conseguimos abrir a conversa. Sua mensagem continua aqui; tente outra vez. | We couldn't start the conversation. Your message is still here; try again. | No pudimos abrir la conversa. Tu mensaje sigue aquí; inténtalo otra vez. |
| `suporte.desatualizada` | desatualizada às {hora} | outdated as of {time} | desactualizado a las {hora} |

### Acessibilidade

O piso é o do [sistema](../EXPERIENCE.md#accessibility-floor), aplicado às duas superfícies — a tabela completa em [`EXPERIENCE.md#accessibility-floor`](./EXPERIENCE.md#accessibility-floor). O que merece destaque no suporte:

- A folha inteira é alvo de teclado e o Enter abre o fio; o foco vai ao cabeçalho da conversa e volta à folha ao voltar à lista.
- O selo «resposta nova» e a contagem quente da trilha são texto + dot, anunciados por `role="status"`; nunca só cor.
- Cada mensagem do fio lê autor, lado, data e hora antes do texto; as horas vivem em `<time datetime>`.
- O formulário valida depois da interação (`:user-invalid` + `aria-invalid` sincronizado), com erro em `role="alert"` ligado por `aria-describedby` e foco no primeiro campo.
- A pílula «Reclamação» lê a palavra, não a cor; o vermelho de texto (6,28:1) nunca é a única informação.
- As três línguas partilham a estrutura; `lang` no `<html>` acompanha o seletor.

## Mockups and visual references

Duas provas interativas, uma por lado, com estados por botões na base e alternador de tema. [`mockups/e06-cliente.html`](./mockups/e06-cliente.html) desenha a aba do cliente — lista com selos, formulário de nova conversa com «sem pedido para referenciar», fio com autor e hora e o estado vazio; [`mockups/e06-suporte.html`](./mockups/e06-suporte.html) desenha a caixa de entrada do admin — trilha com «Suporte» quente no grupo «Fora do pedido», lista com pílulas de tipo e referências, o fio em painel lateral com Responder e o dialog de encerrar.

| Mockup · estados | O que mostra | Seção do `EXPERIENCE.md` |
|---|---|---|
| `e06-cliente.html` · `#lista` `#fio` `#nova` `#vazia` `#erro` | A aba do cliente: lista com «resposta nova» e pílula «Reclamação», fio com autor e hora, formulário com o campo de pedido desabilitado, vazio do PRD e erro de leitura | [#component-patterns](./EXPERIENCE.md#component-patterns), [#state-patterns](./EXPERIENCE.md#state-patterns) |
| `e06-suporte.html` · `#lista` `#fio` `#dialogo` `#vazia` `#erro` | A caixa de entrada: contagem quente na trilha, lista com cliente/tipo/referência, fio em painel lateral com Responder e Encerrar, dialog de encerrar, vazio e erro | [#component-patterns](./EXPERIENCE.md#component-patterns), [#state-patterns](./EXPERIENCE.md#state-patterns) |

### Telas

| Arquivo | Tela | Largura |
|---|---|---|
| `screens/01-e06-cliente-lista-1280.png` | A lista do cliente com as duas conversas de Ana: «resposta nova» na dúvida e a pílula «Reclamação» com `pedido 12` | 1280 |
| `screens/02-e06-cliente-fio-390.png` | O fio a 390 px: mensagens com autor e hora, compositor e a nota de conversa encerrada com histórico visível | 390 |
| `screens/03-e06-cliente-nova-390.png` | O formulário a 390 px para Marta, sem pedidos: «sem pedido para referenciar» e os três tipos com as palavras exatas | 390 |
| `screens/04-e06-suporte-lista-1440.png` | A caixa de entrada com a trilha «Suporte 2» quente no grupo «Fora do pedido» e a lista com as três conversas | 1440 |
| `screens/05-e06-suporte-fio-1280.png` | O fio em painel lateral, com a resposta do admin, o botão Encerrar e a pílula de tipo no cabeçalho | 1280 |
| `screens/06-e06-suporte-encerrar-1180.png` | O dialog «Encerrar a conversa de Ana Beatriz Rocha?» com a garantia de histórico e reabertura | 1180 |
| `screens/07-e06-suporte-390.png` | A caixa de entrada a 390 px: a trilha colapsada em faixa e as folhas em pilha | 390 |

## System impact and deferred

### O que o `ux-system` e os épicos vizinhos absorvem

| Item | Onde entra |
|---|---|
| **Abas no chrome do cliente** — o E01 desenhava o chrome sem menu; com o suporte, a conta tem dois destinos e o chrome ganha `Meus pedidos · Falar com Suporte` | A linha «Sem menu» do [ux-epic de E01](../ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md) muda quando E06 aterrissa; a emenda é do build de E06, contra o layout de E01 |
| **O grupo «Fora do pedido» passa a ter quatro itens e a regra «só Consultas mostra contagem» muda** — Suporte é a segunda fila do grupo e a única com contagem quente | Emendado a 2026-12-13 no [ux-epic de E05](../ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md) e no [EXPERIENCE.md de E05](../ux-epic-e05-operar-o-pedido/EXPERIENCE.md) (SP-E06-3) |
| **Nenhum token, pílula ou família nova volta para o `ux-system`** — a pílula de tipo é o `tag` existente, o selo é o `status` existente, o fio compõe `ficha` | Nada a dobrar a montante; o par `DESIGN.md` + `EXPERIENCE.md` do sistema fica intocado |

### Ficou fora deste epic

| Item | Por quê |
|---|---|
| Anexos nas mensagens | Fora do épico por decisão do PRD (E06-OQ-2); o compositor não tem zona de anexo |
| Notificação por WhatsApp ou e-mail da resposta | Fora do épico: a plataforma é o único aviso (E06-REQ-23, AD-42) |
| Tempo real ou «a escrever…» do outro lado | A conversa é assíncrona; cada lado lê o selo quando entra (E06-OQ-3) |
| Paginação da lista e do fio | As RPCs devolvem o conjunto completo (AD do arch); o envelope do spine não paga cursor — decisão de build |
| Atribuir conversa a um admin | Não existe dono de conversa (E06-OQ-6); qualquer admin ativo responde |
| Histórico de conversas de cadastro expurgado | Fora do épico (PRD); o expurgo leva conversas e mensagens na mesma transação (AD-42) |
| Converter conversa em etapa de pedido | Nunca: a conversa não muda o estado do pedido referenciado (E06-REQ-24, CAP-7) |

## Open questions

Nenhuma bloqueia o desenho; o PRD fechou as decisões de produto (E06-OQ-1 a E06-OQ-6) e o arch fechou as técnicas (AD-37 a AD-43). Fica registrado o que o build decide contra código vivo:

- **Composição exata dos componentes `app/(cliente)/suporte` e `app/(admin)/suporte`** — dono: Amelia, na S1/S2, contra este documento e o arch.
- **Lista completa de chaves `suporte.*` e `erros.*` no catálogo** — a tabela acima é o mínimo; o build completa o que os testes pedirem. Dono: Amelia, com revisão trilíngue (INV-7).
- **Testes de componente das duas telas** — dono: Amelia, na S1.
- **Aba do cliente no layout de E01** — a linha «Sem menu» do chrome muda com a aterrissagem de E06; a emenda ao ux-epic de E01 acontece quando o build tocar o layout. Dono: Amelia, com a S1.
