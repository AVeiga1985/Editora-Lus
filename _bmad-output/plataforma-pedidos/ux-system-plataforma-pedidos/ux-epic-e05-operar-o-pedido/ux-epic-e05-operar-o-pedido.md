---
title: "UX do Epic E05 — Operar o pedido (Editora LUS)"
template: ux-epic
label: "Epic UX Design"
version: 1.5.0
category: ux-product
description: "Epic UX design for E05: inherits the initiative DESIGN.md; defines the admin queue with eleven derived situations, the order sheet, uploads, the consultation queue, the editable catalogue, the monthly report with OKR-1 to OKR-5 and the late-order complaint annotation, admin management and profile screens, flows, states and mockups."
not_for: "Initiative-wide design tokens and global IA (`ux-system`); public marketing site (`website-design`); a standalone small tool with no parent system (`ux-quick`); a single story fitting existing screens and tokens (`bmad-build`)."
agents: [bmad-agent-ux-designer]
companions: [EXPERIENCE.md]
facilitation_order: [context-and-inherited-system, screens-and-ia, flows-and-journeys, states-and-edge-cases, component-and-visual-deltas, microcopy-and-accessibility, mockups-and-visual-references, system-impact-and-deferred, open-questions]
guidance: C:\Dados\Marketi9\Projetos\EditoraLus\Editora-Lus\/.agents/skills/bmod-method/doc-templates\guidance-method.md
rubric: C:\Dados\Marketi9\Projetos\EditoraLus\Editora-Lus\/.agents/skills/bmod-method/doc-templates\rubric-ux.md
lint: uv run "{project-root}/_bmad/method/scripts/spec_lint.py" "{doc}" "{run}/EXPERIENCE.md"
status: final
created: "2026-12-10"
updated: "2026-12-13"
view: offer
mode: freeform
sources:
  - ../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - ../ux-system-plataforma-pedidos/DESIGN.md
  - ../ux-system-plataforma-pedidos/EXPERIENCE.md
  - ../ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - ../../../doc/mesa-design-system.html
---

# UX do Epic E05 — Operar o pedido (Editora LUS)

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

O [E05 do PRD](../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#e05-operar-o-pedido) entrega ao admin da editora o outro lado do primeiro relance: onde ele vê o pedido chegar, confirma o pagamento, publica o blueprint e o livro, entrega os serviços no prazo e não deixa passar um atraso — e, desde o AD-22/AD-23, onde ele atende os pedidos de orçamento que não são vendas e edita o catálogo que o checkout mostra.

| Herda de | O que já está decidido e não se redesenha aqui |
|---|---|
| [ux-system DESIGN.md](../ux-system-plataforma-pedidos/DESIGN.md) | Tokens MESA, tipografia Fraunces + IBM Plex Mono, uma intervenção vermelha por tela, contornos de 1 px, sombra só no botão primário em hover e no `<dialog>` |
| [ux-system EXPERIENCE.md](../ux-system-plataforma-pedidos/EXPERIENCE.md) | Chrome do admin com trilha de filtros, tabela que vira ficha a 620 px, trilha que colapsa a 860 px, modal de um nível, confirmação que chama o n8n **depois** de gravar, upload de 50 MB e atrasos derivados por data |
| [EXPERIENCE.md do E01](../ux-epic-e01-entrar-e-pagar/EXPERIENCE.md) | Quem entra, como o pedido nasce, a consulta como objeto à parte, a regra "link nunca abre sessão" e o expurgo de 90 dias por silêncio |
| [PRD, jornadas](../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#journeys) | UJ-5 (operar o dia), UJ-6 (produzir o blueprint) e UJ-7 (produzir o livro) |

`DESIGN.md` deste epic **não existe e não é criado**: nenhum token novo, nenhuma família tipográfica nova, nenhum componente de aparência que o `ux-system` não tenha. O que muda é comportamento e densidade, e mora em [`EXPERIENCE.md`](./EXPERIENCE.md).

### O que o epic cobre do PRD, citado

| Requisito citado | Handle | Onde aparece aqui |
|---|---|---|
| CAP-2 — pedido pago: confirmação pelo admin | confirmacao | `## Flows and journeys`, `## Component and visual deltas` |
| CAP-6 — operação do pedido pelo admin | operacao | `## Screens and IA` (fila, papel, **Consultas**, **Catálogo**) |
| CAP-7 — estado do pedido como fonte única | estado | `## States and edge cases` |
| E05-REQ-53 a E05-REQ-58, E05-REQ-75 a E05-REQ-77 — relatório mensal, OKR-1 a OKR-5 e a reclamação anotada à mão | medicao | `## Screens and IA` (relatório), `## Flows and journeys` (fluxo 8), `## States and edge cases` |
| E05-REQ-53 a E05-REQ-58, E05-REQ-75 a E05-REQ-77 — relatório mensal, OKR-1 a OKR-5 e reclamação anotada à mão | medicao | `## Screens and IA` (relatório), `## Flows and journeys` (fluxo 8), `## States and edge cases` |
| CAP-8 — interface trilíngue já pré-traduzida | idioma | `## Microcopy and accessibility` |
| INV-11 / INV-12 / INV-13 — atrasos calculados por data | atraso | `## States and edge cases` |
| INV-14 / INV-15 / INV-16 / INV-17 — publicação só por upload, 50 MB, extensões declaradas | upload | `## Component and visual deltas` |
| R-5 — webhook pode falhar sem erro visível | webhook | `## States and edge cases` |
| OQ-3 e OQ-6 do PRD | oq | `## Open questions` (OQ-6 fechado por AD-3) |
| AD-25 e AD-32 do `arch-epic` — prazos por data e `relatorio_mensal` por mês em São Paulo (o mês mudou de UTC para São Paulo em 2026-12-13) | ad | `## Screens and IA`, `## States and edge cases` |
| AD-3, AD-11, AD-19, AD-21, AD-22, AD-23 do spine | ad | `## Screens and IA`, `## States and edge cases`, `## Component and visual deltas` |

**Não-UI neste epic:** políticas de RLS e catálogo de textos continuam no fio da arquitetura (`arch-spine`) e no E01. Aparecem aqui só quando mudam o que o admin vê.

### As decisões do spine que este desenho obedece

| Decisão | O que muda nesta tela |
|---|---|
| **AD-3 — a situação é derivada** (`pedidos_operacao`, `security_invoker`) | A trilha tem **onze filtros de pedidos**, e nenhum deles é um campo editável; três são recortes de prazo, não etapas. A tabela mostra **uma** etapa por pedido; o prazo é uma marca à parte. |
| **AD-11 — a falha do webhook mora na outbox** | Quando o aviso ao cliente falha, o pedido **continua confirmado**. O painel mostra "falhou · reenviar" na notificação; nada reverte para "pagamento realizado". O mesmo vale para o aviso da consulta (AD-22). |
| **AD-19 — o valor nasce na criação** | A linha e o papel mostram o total gravado e a sua composição (base + serviços), sem recalcular. Pedido cancelado mostra o valor que **não entrou**. O pacote é uma linha com preço próprio. |
| **AD-21 — a entrega é manual e o prazo conta da confirmação** | Cada serviço tem o seu estado e o seu prazo; o pedido só fecha quando não resta item por entregar. A fila mostra o atraso do serviço, não só o do livro. |
| **AD-22 — a consulta é um objeto próprio** | **Consultas** é uma superfície distinta da fila de pedidos: sem valor, Pix, número ou relatório. O aviso aos admins falha no painel, nunca no cliente. |
| **AD-23 — o catálogo edita-se no painel** | **Catálogo** é superfície de administração: criar, editar, ativar/desativar e excluir sem uso. Editar não reescreve pedidos já criados. |
| **AD-25 — o atraso não é coluna** (`app.pedidos_operacao`, um estágio por pedido) | O relatório não lê atraso gravado: lê as datas e a janela que fechou. Um pedido que ainda está dentro do prazo **não entra no denominador** do mês, porque ainda pode ser cumprido. |
| **AD-32 — o primeiro aviso é registo e o relatório é vista** | O relatório lê `relatorio_mensal` (uma linha por mês, em São Paulo) e `avisos_atraso_vistos`. O primeiro aviso grava-se no **papel do pedido** (REQ-57); o relatório só **mostra** a contagem por tipo. A reclamação não vive no sistema: o admin anota-a à mão no relatório e o confronto é manual. |

O detalhe da derivação está em [`../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md`](../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md#máquina-de-estados-e-situação-derivada); aqui fica só o que o admin vê.

## Screens and IA

Nove superfícies. Todas nascem de componentes que o `ux-system` já nomeia — a tabela com filtros, a ficha do pedido, o cartão de comprovante, o upload e o dialog — mas nenhuma existe ainda, então este epic fecha o desenho. **Consultas** e **Catálogo** chegaram na revisão anterior e não são pedidos: uma lê pedidos de orçamento, a outra edita o que o checkout oferece. **Relatório do mês** é a nova nesta revisão: não opera pedido nenhum, lê o mês fechado e anota o que o cliente reclamou.

| Superfície | Chega-se por | Serve para | Cobre |
|---|---|---|---|
| **Fila de pedidos** `/admin` | Login do admin | Ver todos os pedidos por situação, com contagem quente e alerta de atraso | operacao, estado, atraso |
| **Papel do pedido** — painel lateral em `/admin`, rota própria em telas estreitas | Linha da fila | Ler as 22 respostas, o comprovante, o estado da notificação e confirmar o pagamento | confirmacao, webhook |
| **Upload de entrega** — dentro do papel do pedido | Pedido em "formulário enviado" ou "criação de livro pendente" | Publicar o blueprint ou o livro por upload | upload |
| **Consultas** `/admin/consultas` | Trilha lateral, grupo "Fora do pedido" | Ler os pedidos de orçamento abertos, ver o aviso aos admins e fechar como atendidos | operacao, webhook |
| **Catálogo** `/admin/catalogo` | Trilha lateral, grupo "Fora do pedido" | Criar, editar, ativar/desativar e excluir serviços sem uso | operacao |
| **Administradores** `/admin/administradores` | Trilha lateral | Criar administrador por e-mail e desativar um existente | operacao |
| **Perfil** `/admin/perfil` | Trilha lateral | Nome e troca de senha do próprio admin | operacao |
| **Relatório do mês** `/admin/relatorio` | Trilha lateral, grupo "Fora do pedido"; cada linha anotada tem dialog próprio | Ler OKR-1 a OKR-5 do mês, com numerador, denominador e banda, e anotar a reclamação dos pedidos atrasados | medicao, atraso |
| **Primeiro acesso** `/admin/primeiro-acesso` — herdada do E01 | Primeiro login do admin semeado | Trocar a senha provisória antes de qualquer outra rota | operacao |

### A fila, em ordem de leitura

| Faixa | Conteúdo |
|---|---|
| Chrome | Logotipo por modo · trilha lateral com os onze filtros em quatro grupos de pedidos e o grupo "Fora do pedido" (Consultas, Suporte, Catálogo, Relatório do mês) · topo com perfil, idioma e tema |
| Topo da fila | Título da situação escolhida, "N pedidos", "N fora do prazo" e o recorte de atraso |
| Tabela | Cliente · pedido · situação · valor · último evento · comprovante |

**Regra de ouro da fila:** a linha mais velha sem ação fica no topo, e "último evento" é a coluna que o admin lê antes de tudo.

### As onze situações, em quatro grupos

A trilha não é um menu de etapas inventadas: cada item é a expressão da vista `pedidos_operacao` (AD-3), e o admin nunca escolhe a situação de um pedido.

| Grupo | Filtro | Expressão na vista | O que o admin lê |
|---|---|---|---|
| **Antes do dinheiro** | `pendente_pagamento` | `estado = aguardando_pagamento` | "criado 09:12 · Pix emitido · ninguém pagou" |
| | `cancelado` | `estado = cancelado` | "desistiu antes do pagamento · R$ 341,90 não entrou" |
| **Esperando a editora** | `pagamento_realizado` | `estado = em_analise` | "cliente avisou às 11:04 · conferir o extrato" |
| **Em produção** | `em_preenchimento` | `estado in (confirmado, respondendo)` | "link enviado · formulário em aberto" |
| | `formulario_enviado` | `estado in (aguardando_blueprint, em_revisao)` e sem revisão aberta | "22 respostas · produzir o blueprint" |
| | `revisao` | `estado = em_revisao` e revisão com `atendida_em` nulo | "cliente comentou · responder" |
| | `criacao_livro_pendente` | `estado = aprovado` | "blueprint aprovado · produzir o livro" |
| | `livro_concluido` | `estado = concluido` | "PDF, EPUB e DOCX publicados" |
| **Fora do prazo** | `blueprint_atrasado` | AD-4: sem blueprint e `now() > respostas_enviadas_em + 24h` | "25h sem blueprint" |
| | `criacao_livro_atrasada` | AD-4: sem livro e `now() > aprovado_em + 48h` | "50h sem livro" |
| | `servico_atrasado` | AD-21: algum item em `a_entregar` com `now() > pagamento_confirmado_em + prazo_horas` em `pedido_itens_prazo` | "Capa atrasada há 3 dias" |

**O grupo "Fora do pedido" também não é grupo de situações.** Consultas, Suporte, Catálogo e Relatório do mês levam a superfícies de administração, não recortam a vista `pedidos_operacao`. Duas são filas e mostram contagem: Consultas leva o número de abertas em neutro, e Suporte — entrada do [E06](../ux-epic-e06-falar-com-suporte/ux-epic-e06-falar-com-suporte.md), desenhada no ux-epic dele — leva a contagem quente de conversas com mensagem nova do cliente. Catálogo e Relatório do mês não recebem número. Por isso o relatório abre com o mesmo guard e a mesma trilha, sem alterar nenhum número da fila.

**Os três últimos não são uma etapa nova.** São o mesmo pedido visto pelo prazo: um pedido em `formulario_enviado` há 25h aparece em "formulário enviado" **e** em "blueprint atrasado"; um pedido em "em preenchimento" com a capa vencida aparece também em "serviço atrasado". Por isso as contagens da trilha **não somam** o total de pedidos, e o topo diz "18 pedidos · 3 fora do prazo" em vez de somar os grupos.

**A linha mostra uma etapa e, ao lado, o prazo.** A pílula de situação é uma só (a etapa); quando há atraso, uma pílula vermelha "há 25h" senta ao lado dela. No serviço, a pílula nomeia o item: "Capa atrasada há 3 dias". O filtro "Fora do prazo" recorta os três prazos: `formulario_enviado` (blueprint), `criacao_livro_pendente` (livro) e qualquer pedido com item em `pedido_itens_prazo` vencido (serviço).

**A tabela não mente sobre o dinheiro.** A coluna "Valor" mostra o total gravado na criação (AD-19) — base mais os serviços escolhidos. Ela não recalcula, não aplica desconto e não muda quando o catálogo muda.

### Consultas, em ordem de leitura

| Faixa | Conteúdo |
|---|---|
| Cabeçalho | "Consultas" · "2 abertas · pedidos de orçamento, não vendas" · "Atualizado às 09:24" |
| Aviso | "Consulta não é pedido. Não tem valor, Pix, número de pedido nem entrega." |
| Lista | Um cartão por consulta aberta: nome e e-mail do cliente, data e hora, os serviços pedidos em etiquetas e o estado do aviso aos admins |
| Ação | "Marcar como atendida" em contorno, com um dialog de confirmação que nomeia o cliente |

**A consulta não se parece com uma venda.** O cartão tem **borda esquerda tracejada**, a etiqueta **CONSULTA** em mono e o selo **sem valor**; não há coluna de total, composição, comprovante nem número. O botão é de contorno, não vermelho: a única intervenção vermelha da tela é o aviso que falhou. Quem abre a página percebe em dois segundos que está a ler pedidos de orçamento, não receita.

**O aviso que falhou.** Quando o webhook dos admins falha, o cartão mostra "aviso aos admins · falhou" em vermelho e o botão "reenviar". A consulta continua na lista, aberta; reenviar só repete o aviso e não cria outra consulta. A falha **nunca** esconde o cartão nem o marca como atendido. O cliente não vê nada disto (AD-22).

**Atender.** O clique abre "Marcar a consulta de {nome} como atendida?" com "A consulta sai da fila. O cliente continua a poder pedir outra." Confirmar grava `atendida_em`, retira o cartão com 180 ms e atualiza "N abertas". A atendida não é excluída: fica fora da lista por omissão, e o histórico é uma questão aberta.

**Vazia.** "Nenhuma consulta aberta. Quando um cliente pedir um orçamento, ele aparece aqui." — e a frase não promete que o WhatsApp foi entregue.

### Catálogo, em ordem de leitura

| Faixa | Conteúdo |
|---|---|
| Cabeçalho | "Catálogo" · "12 vendáveis · 8 a consultar · a alteração vale a partir de agora" · "Novo serviço" |
| Aviso | "Editar nunca reescreve o passado. Cada pedido guarda o nome, o valor e o prazo do serviço no momento da criação. Desativar tira o serviço do checkout e da consulta sem excluir nada; excluir só é possível a quem nunca foi usado." |
| Secção "Vendáveis · vão ao checkout" | 12 linhas: serviço, descrição, preço, prazo, ordem, estado e ações. Preço é a coluna que o admin procura primeiro |
| Secção "A consultar · sem preço, nunca no checkout" | 8 linhas: serviço, descrição, "sob consulta" no lugar do preço, ordem, estado e ações |
| Linha | Nome e descrição; "EDITAR" e "APAGAR"; quando desativado, a pílula "DESATIVADO" e "REATIVAR" ao lado de editar |

**O que a linha mostra.** O nome do serviço em tinta cheia, a descrição de uma linha em `--ink-3`, o preço em mono (ou "sob consulta"), o prazo em horas quando existe, a ordem e a pílula de estado. Desativado fica com o nome em tinta secundária e a pílula "DESATIVADO"; não desaparece da lista, porque voltar a ativá-lo é uma ação de catálogo, não uma edição.

**O formulário.** Um dialog de um nível: nome, descrição, secção (`Vendável · vai ao checkout` / `A consultar · sem preço`), preço, prazo (`Sem prazo declarado` ou 24/48/72 h), ordem. O preço fica **desabilitado e vazio** quando a secção é "A consultar", com a nota "Serviço de consulta não tem preço de tabela."; ao trocar para vendável, volta a exigir preço. Nome e preço são obrigatórios no vendável; o erro mora em `role="alert"` no topo do dialog e o campo errado recebe `aria-invalid`.

**Excluir.** O dialog "Excluir {serviço}?" só aparece quando o serviço nunca foi usado. Se estiver em pedidos ou consultas, o sistema **recusa** com "Não é possível excluir." e mostra as contagens: "6 pedidos com este serviço · 1 consulta · último em 11/12". A saída é "Desativar em vez de excluir", que fecha o dialog e atualiza a linha. A recusa não é um erro de rede: é uma regra, e o texto diz porquê.

**Editar não mexe no passado.** O pedido já criado guarda o nome, o valor e o prazo do momento; o catálogo pode mudar à vontade. A frase do topo diz isso uma vez, não em cada linha.

### Relatório do mês, em ordem de leitura

| Faixa | Conteúdo |
|---|---|
| Cabeçalho | "Relatório do mês" · "{Mês} {ano} · horário de São Paulo" · "Atualizado às 09:12" · botão "Os atrasos do mês" |
| Aviso | "Tudo sai de datas. A percentagem compara a data de publicação com a data-limite: 24 h depois da 22.ª resposta (OKR-1) e 48 h depois da aprovação (OKR-2). O denominador conta só os pedidos cuja janela já fechou no mês — quem ainda está dentro do prazo não entra, porque ainda pode ser cumprido." |
| Mês | Campo `type="month"` com o mês fechado mais recente, botão "Ver o mês" e a nota "O primeiro mês com números é dezembro de 2026" |
| "Os três prazos" | OKR-1, OKR-2 e OKR-3, cada um com título, uma linha do que mede, a percentagem grande em mono, "22 de 25" e a régua de bandas com **Passable** ou **Good** marcada |
| "O atraso visto antes da reclamação" | OKR-5 com a mesma estrutura, mais o bloco "Reclamações do mês": pedidos atrasados, reclamaram, sem reclamação (= denominador), visto antes (= numerador) e primeiro aviso sem data |
| "Pedidos atrasados do mês" | A tabela `late-orders-table`: pedido, atraso, primeiro aviso, reclamação por WhatsApp e quem anotou |
| Ação | O dialog "Anotar a reclamação" abre pela linha, não pelo topo da página |

**A percentagem é uma conta dita em voz alta.** Cada OKR mostra `numerador ÷ denominador` já resolvido e, ao lado da percentagem, os dois números ("22 de 25"). O admin não faz a conta no papel e o dono do produto não precisa de exportar nada para ler o mês. A percentagem é inteira, arredondada; o decimal só aparece quando muda a banda, e a régua então diz "abaixo de Passable por 0,4 ponto".

**O denominador é a parte que se explica.** OKR-1 e OKR-2 contam só os pedidos cuja janela de 24 h ou 48 h **fechou dentro do mês** (AD-32); OKR-3 conta os pedidos do mês com as duas janelas fechadas. Por isso o mês a correr tem denominador menor do que o número de pedidos, e a nota do topo diz isso uma vez. A tela nunca completa o denominador com o que ainda está a correr.

**A banda é texto, não cor.** A régua marca a banda atingida e a legenda escreve o nome dela; nenhum OKR fica verde, âmbar ou vermelho. A única marca vermelha possível é a reclamação de um pedido ("Reclamaram") ou a coluna "primeiro aviso · sem data", que é a falha da REQ-57 — e dá-se uma de cada vez.

**A reclamação anota-se à mão, e por isso a tela diz de onde vem.** O sistema não recebe reclamação por nenhum canal (REQ-77): a mensagem chega no WhatsApp da editora e o admin transcreve-a para a linha do pedido. A linha guarda três coisas — "Reclamaram" ou "Sem reclamação", o dia da mensagem e quem anotou — e o bloco de OKR-5 refaz a conta com os números do mês: 12 atrasados − 5 reclamaram = 7 de denominador; 7 vistos antes fecharia 100%. Sem a conta à vista, o admin não vê que anotar uma reclamação **muda** o denominador do próprio mês.

**Só o número do pedido e o atraso.** A tabela do mês não mostra nome, e-mail nem telefone do cliente: a reclamação já foi lida à mão e o relatório só precisa de dizer de que pedido se fala. Quem quiser o resto abre o papel do pedido pela fila.

**O primeiro aviso vem do papel.** Ele nasce quando o admin abre o papel de um pedido atrasado (REQ-57, AD-32); o relatório não grava aviso nenhum e não tem "marcar como visto". O que ele faz é expor a ausência: "primeiro aviso · sem data" é o trabalho que falta, e essa coluna é a única da tabela que leva de volta à fila.

### O papel do pedido, em ordem de leitura

| Faixa | Conteúdo |
|---|---|
| Cabeçalho | Número, cliente, situação e o botão de confirmação quando cabível |
| Valor | Composição gravada: "Criação do livro R$ 147,90 · Capa R$ 97,00 · ISBN R$ 97,00 · **Total R$ 341,90**" e "não muda depois" |
| Comprovante | Cartão com nome, peso, hora e "abrir em nova aba" — ou "sem comprovante · pedir". Chega do cliente, anexado em E01 (AD-34); o painel só mostra |
| Notificação | "aviso ao cliente · enviado 09:24", "falhou · reenviar" ou "na fila" |
| Respostas | As 22 respostas em pares pergunta/resposta |
| Entregas | Os uploads já publicados, cada um com data, formato e "abrir" |
| Upload | Zona de arranjo e escolha conforme o próximo passo do pedido |

### Rotas e modais

| Rota | Sessão | Regra |
|---|---|---|
| `/admin` | admin | A fila. Sem papel: página neutra e registro da tentativa (INV-4) |
| `/admin/pedido/{id}` | admin | Rota própria só em telas estreitas; no desktop abre por painel lateral |
| `/admin/consultas` | admin | Só consultas abertas por omissão; atender fecha sem excluir |
| `/admin/catalogo` | admin | Duas secções: vendáveis e a consultar; excluir só sem uso |
| `/admin/relatorio` | admin | Mesmo guard do admin (INV-4, REQ-75); só lê o mês fechado; anotar a reclamação é ação do dono do produto |
| `/admin/administradores` | admin | Só admins ativos entram |
| `/admin/perfil` | admin | Nome e troca de senha do próprio admin |

Modal empilha **um nível**: confirmação nunca abre dialog sobre dialog. Fechar o papel do pedido devolve o foco à linha invocadora, sem recarregar a fila.

## Flows and journeys
### Fluxo 1 — Confirmar um pagamento · `confirmacao`, `webhook`

Protagonista: **Luís**, admin da editora, às 9h20, antes de produzir.

| # | Luís vê | Luís faz | O que o sistema garante |
|---|---|---|---|
| 1 | Fila com "pagamento realizado" e a contagem quente | Filtra por "pagamento realizado" | Quem avisou sai de "pendente de pagamento" |
| 2 | Linha com aviso, espera, comprovante e estado da notificação | Abre o papel do pedido | Respostas do cliente e comprovante já carregados |
| 3 | O comprovante em cartão, com "abrir em nova aba" | Confere no extrato do banco | O sistema não afirma que pagou; ele confere |
| 4 | **Clímax:** botão "Confirmar pagamento" e o dialog "Confirme após conferir o extrato" | Confirma | O novo estado grava **antes** de chamar o n8n |
| 5 | A linha sai de "pagamento realizado" e aparece em "em preenchimento" com "link enviado"; o papel diz "aviso ao cliente · enviado 09:24" | — | O cliente recebe o WhatsApp com o link, que exige login |

*Falha do webhook:* o pedido **continua confirmado e em "em preenchimento"** — o pagamento é um fato gravado, e revertê-lo esconderia o dinheiro que entrou. O que falha é a notificação: "último evento" e o papel mostram "aviso ao cliente · falhou" com **reenviar**. Reenviar repete só a notificação; não reconfirma o pagamento nem cria outro pedido. Se falhar sempre, o cliente ainda pode entrar com e-mail e senha (o link nunca abre sessão) e a operação continua.

### Fluxo 2 — Publicar o blueprint · `upload`

| # | Luís vê | Luís faz |
|---|---|---|
| 1 | Filtro "formulário enviado", com os 25h já marcados | Abre o papel do pedido |
| 2 | As 22 respostas completas | Produz o blueprint no LUSNE, fora do sistema |
| 3 | **Clímax:** a zona de upload | Solta o PDF do blueprint |
| 4 | Linha de entrega com data, formato e "abrir" | Confere e fecha |

O upload é o único caminho para publicar (INV-14, INV-15), mas **não inventa uma situação**: o pedido continua em `formulario_enviado` e a linha passa a "blueprint publicado · à espera do cliente". Só o primeiro comentário do cliente o leva a `revisao`; a revisão aberta é o que a vista conta.

### Fluxo 3 — O atraso avisa · `atraso`

| # | O que acontece |
|---|---|
| 1 | 24h depois da 22ª resposta sem blueprint, o pedido **não muda de etapa**: aparece também em "Fora do prazo · blueprint atrasado" |
| 2 | 48h depois da aprovação sem livro, o mesmo em "criação de livro atrasada" |
| 3 | 72h depois da confirmação do pagamento sem a capa entregue, o mesmo pedido aparece em "serviço atrasado", com "Capa atrasada há 3 dias" |
| 4 | **Clímax:** a linha em `formulario_enviado` ganha a pílula vermelha "há 25h" e o topo diz "3 fora do prazo" |

O serviço atrasado não espera o livro: o prazo de cada item conta da confirmação do pagamento (AD-21) e aparece no painel mesmo que o pedido esteja em "em preenchimento". O admin vê **qual** serviço venceu, não só que o pedido tem um problema.

A data vem do sistema (INV-13), nunca de uma marcação. O cliente continua sem cronómetro: o atraso é linguagem interna do admin. Como o recorte de prazo se sobrepõe às etapas, **as contagens não somam** — e a tela nunca finge que somam.

### Fluxo 4 — Criar e desativar um administrador · `operacao`

| # | Luís vê | Luís faz |
|---|---|---|
| 1 | "Administradores" na trilha lateral | Abre |
| 2 | Lista com nome, e-mail, último acesso e estado | Clica em "Criar administrador" |
| 3 | Dialog com e-mail e confirmação | Escreve o e-mail da equipe |
| 4 | **Clímax:** a linha nova aparece como "senha provisória" | O novo admin entra com a senha entregue em mão e troca no primeiro acesso |

*Falha:* desativar quem é o próprio Luís. A ação não existe na própria linha; desativar outra pessoa pede confirmação e mostra o nome.

### Fluxo 5 — Trocar a senha provisória · `operacao`

O admin semeado por `.env.local` faz o primeiro login, cai em `/admin/primeiro-acesso` e nenhuma outra rota do admin abre antes da troca. Depois, cai na fila.

### Fluxo 6 — Atender uma consulta · `operacao`, `webhook`

Protagonista: **Luís**, às 9h40, entre um pagamento e um blueprint.

| # | Luís vê | Luís faz | O que o sistema garante |
|---|---|---|---|
| 1 | A trilha com "Consultas" e a contagem **2** | Abre Consultas | A lista não mistura consultas com pedidos; sem valor, sem Pix |
| 2 | Cartão da Ana: três serviços, 12/12 09:24, "aviso aos admins · enviado" | Lê o que ela pediu | O cartão é de consulta, não de venda: borda tracejada, CONSULTA, sem valor |
| 3 | Cartão do Marcos: tradução, 11/12 17:02, "aviso aos admins · falhou" | Clica "reenviar" | A consulta continua na lista; o reenvio não cria outra nem a fecha |
| 4 | **Climax:** "Marcar como atendida" no cartão da Ana | Confirma no dialog | `atendida_em` grava; o cartão sai em 180 ms; a contagem cai para 1 |
| 5 | A lista com o Marcos e "1 aberta" | — | A consulta atendida não vira pedido, não entra no relatório e não recebe Pix |

*Falha do reenvio:* "Continua a falhar. A consulta segue aberta; o cliente pode pedir outra." O cartão fica e o botão volta. *Consulta já atendida noutra aba:* a lista recarrega e diz "Esta consulta já foi atendida."

### Fluxo 7 — Editar o catálogo sem reescrever o passado · `operacao`

| # | Luís vê | Luís faz | O que o sistema garante |
|---|---|---|---|
| 1 | Catálogo com 12 vendáveis e 8 a consultar | Clica "Novo serviço" | O formulário abre num dialog de um nível |
| 2 | Secção, nome, descrição, preço, prazo e ordem | Escolhe "A consultar" e escreve "Revisão de prova" | O preço desabilita e esvazia; não há valor a inventar |
| 3 | **Climax:** a linha nova em "A consultar" | Guarda | A linha aparece com "sob consulta"; o checkout só a vê na próxima carga |
| 4 | Um serviço usado em 6 pedidos e 1 consulta | Clica "Excluir" | O sistema recusa e mostra as contagens; a saída é "Desativar em vez de excluir" |
| 5 | A linha desativada com "REATIVAR" | Reativa | O serviço volta ao checkout/consulta sem tocar nos pedidos antigos |

*Editar preço:* o pedido já criado continua com o valor congelado; o catálogo só muda o que será vendido a partir de agora (AD-23). *Nome e descrição:* a mesma regra.

### Fluxo 8 — Fechar o mês e anotar a reclamação · `medicao`

Protagonista: **o dono do produto**, no primeiro dia do mês, com o WhatsApp aberto ao lado.

| # | Ele vê | Ele faz | O que o sistema garante |
|---|---|---|---|
| 1 | "Relatório do mês" na trilha, em "Fora do pedido", ao lado de Consultas e Catálogo | Abre `/admin/relatorio` | A fila não muda de contagem: o relatório não é um filtro de pedidos |
| 2 | Novembro de 2026: OKR-1 88% (22 de 25), OKR-2 75% (12 de 16), OKR-3 82% (9 de 11), com a banda Passable marcada em duas delas | Lê os três números e as réguas | O denominador traz só as janelas que fecharam no mês; a nota do topo diz porquê |
| 3 | "O atraso visto antes da reclamação": 70% (7 de 10) e o bloco que mostra 12 − 5 = 7 | Entende que a reclamação anotada **é** o denominador do OKR-5 | A conta está à vista; nada é recalculado às escondidas |
| 4 | **Clímax:** "Pedidos atrasados do mês" com cinco linhas, duas com "Sem reclamação" | Clica "Anotar" no #0141, diz "Reclamaram", o dia 03/12 e quem ouviu | O dialog é de um nível e exige a escolha; salvar atualiza a linha e o bloco de OKR-5 sem recarregar a página |
| 5 | "Reclamaram · 03/12 · Luís" na linha e o denominador de OKR-5 em 6 | Confere e fecha o mês | O pedido continua atrasado na fila; o relatório não mexe na etapa de ninguém |

*Falha:* o #0135 já foi anotado e a tentativa de o alterar é recusada com "O dono do produto anotou esta reclamação em 02/12. Para corrigir, fale com ele." *Sem rede na hora de anotar:* a anotação fica na fila e grava quando a ligação volta; a linha diz "a guardar…" e a tela não promete o que não gravou.

*O que o dono do produto precisa decidir antes da S3.* A anotação tem hoje três campos — a escolha, o dia e quem anotou — e nenhum deles está no PRD nem no `arch-epic`. O campo livre "Memória do que ouviu" aparece no mockup **desligado**, com a marca "não guardado", para mostrar o lugar onde a decisão cai; guardá-lo exige coluna nova e é decisão de arquitetura (AD-32), não de tela.


## States and edge cases

### Matriz por superfície

| Superfície | Carga inicial | Vazia | Erro de ação | Erro do sistema | Sem rede | Permissão |
|---|---|---|---|---|---|---|
| Fila | Esqueleto de 6 linhas com as colunas no lugar | "Nenhum pedido nesta situação. Quando um cliente avisar o pagamento ou o blueprint ficar pronto, aparece aqui." | Reenviar o webhook | "Não conseguimos ler a fila. Tente outra vez." + botão | A última leitura fica com o rótulo "desatualizada às 09:12" | Página neutra; a tentativa fica registrada (INV-4) |
| Papel do pedido | Cabeçalho e respostas juntos, sem salto | Pedido sem respostas ainda | Confirmação desabilitada | "Não conseguimos abrir este pedido." | Mantém o que estava | Pedido inexistente: 404 neutro |
| Upload | Zona de upload pronta | Lista de entregas vazia: "Publicado pelo upload" | Arquivo recusado explica extensão e peso | Falha na transferência: retomar sem perder o enviado | Botão "Tentar outra vez" | — |
| Administradores | Lista de 4 linhas | "Você é o único administrador ativo." | E-mail inválido ou já admin | Erro genérico com reenvio | Lista em cinza | — |
| Perfil | Nome e e-mail em leitura | — | Senha fraca antes do envio | Erro genérico | Bloqueia | — |
| Consultas | Dois cartões em esqueleto | "Nenhuma consulta aberta. Quando um cliente pedir um orçamento, ele aparece aqui." | Reenvio do aviso falha | "Não conseguimos ler as consultas. Tente outra vez." | A última leitura fica com "desatualizada às 09:12" | Página neutra; a tentativa fica registrada |
| Catálogo | Duas secções com linhas em esqueleto | "Nenhum serviço nesta secção." | Excluir usado é recusado com contagens | "Não conseguimos guardar o serviço. Tente outra vez." | A última leitura fica; editar bloqueia | Página neutra |
| Relatório do mês | "Carregando o relatório de {mês}" com três barras finas no lugar das réguas | "Ainda não há janelas fechadas em {mês}. O primeiro mês com números é dezembro de 2026." | Anotar sem escolher recusa: "Diga se o cliente reclamou." | "Não conseguimos ler o relatório. Tente outra vez." + botão | Última leitura fica com "desatualizada às 09:12"; anotar entra na fila e grava ao voltar a rede | Página neutra; a tentativa fica registada; anotar só o dono do produto |


### Storyboard K — a confirmação

| Quadro | Fila | Papel do pedido |
|---|---|---|
| **K0 padrão** | Linha selecionada; confirmar disponível no papel | Comprovante e respostas prontos |
| **K1 confirmando** | Linha mantém a posição; a contagem ainda não muda | Dialog aberto; botão "Confirmando…" e campos em leitura |
| **K2 sucesso** | A contagem quente cai uma unidade e a linha sai em 180 ms | Papel fecha com "pagamento confirmado às 09:24" |
| **K3 falha do webhook** | A linha **fica** em "em preenchimento"; a coluna "último evento" diz "aviso ao cliente · falhou" com "reenviar" | Dialog já fechado; "pagamento confirmado às 09:24 · aviso ao cliente falhou" fica no papel, com "reenviar". "Confirmar pagamento" não reaparece. |

O quadro K3 é o teste da regra: **o pagamento não regride quando o aviso falha**. Quem volta ao topo da fila é a notificação, não a etapa.

### Upload: o que é recusado

| Motivo | Mensagem | O que sobra |
|---|---|---|
| Extensão fora do declarado (INV-17) | "Este formato não abre. Envie PDF, DOCX ou EPUB." | O arquivo anterior, se havia |
| Acima de 50 MB (INV-16) | "O arquivo tem 62 MB. O limite é 50 MB." | O arquivo anterior, se havia |
| Transferência interrompida | "A transferência parou em 43%. Tentar outra vez." | O upload retoma do ponto |

**Publicação sem reupload:** não existe. Corrigir um arquivo é publicar outro; o admin vê "publicar nova versão".

### Atraso: a única linha vermelha do admin

O atraso é o uso legítimo da intervenção vermelha na fila: contagem quente e a pílula "há 25h". Nenhum outro elemento da tela usa vermelho ao mesmo tempo.

### Serviço atrasado: o prazo que não é do livro

O atraso do serviço nasce de `pedido_itens_prazo`, não do estado do pedido. Um pedido em "em preenchimento" pode ter a capa vencida há três dias e o blueprint ainda nem ter sido pedido; a fila mostra os dois fatos sem escolher um.

- **Prazo nulo não atrasa.** Serviço sem `prazo_horas` nunca entra em "serviço atrasado"; a linha diz "sem prazo declarado", e isso não é uma falha.
- **Entregue sai do atraso.** `app.item_entregar` grava `entregue_em`; o item deixa de contar, mesmo que o pedido continue aberto.
- **Vários itens vencidos.** A pílula nomeia o mais antigo ("Capa atrasada há 3 dias") e o papel lista todos os itens com prazo; a contagem do filtro é por pedido, não por item.
- **O pedido só fecha quando nada resta.** `app.pedido_fechar` exige livro publicado (quando incluído) e zero itens `a_entregar`; um serviço atrasado mantém o pedido fora de "concluído" (AD-21).
- **O cliente não vê cronómetro.** O atraso é linguagem interna; o cliente vê o prazo prometido na página do pedido, não a pílula vermelha.

## Component and visual deltas

**Nenhum token novo.** Tudo abaixo usa o que o [`DESIGN.md`](../ux-system-plataforma-pedidos/DESIGN.md) já define.

| Componente | Nasce de | Comportamento |
|---|---|---|
| **Tabela da fila** `queue-table` | `{components.table}` | Cliente · pedido · situação · valor · último evento · comprovante; vira ficha a 620 px por container query (herdado); cada linha é clicável e recebe foco; o comprovante abre em nova aba sem sair da fila |
| **Trilha de situações** `situations-rail` | `{components.rail-item}` | Onze filtros em quatro grupos de pedidos, mais o grupo "Fora do pedido" com Consultas, Catálogo e Relatório do mês; a contagem quente fica nas etapas, o recorte de prazo tem contagem própria; o mesmo pedido pode contar em dois itens |
| **Pílula de situação** `state-pill` | `{components.tag}` | Uma etapa por linha, derivada da vista; `cancelado` usa o papel excluído, nunca o vermelho |
| **Pílula de prazo** `deadline-chip` | `{components.tag}` | "há 25h" em vermelho de texto, ao lado da etapa e nunca sozinha: a hora é a informação, a cor é o reforço |
| **Bloco de valor** `value-block` | `{components.ficha}` | Composição congelada da criação (base + serviços) e total; sem edição, sem recálculo, com "não muda depois" |
| **Estado da notificação** `notification-chip` | `{components.tag}` | "enviado", "na fila" ou "falhou · reenviar"; o reenvio é a única ação da linha e não toca na situação |
| **Cartão de comprovante** `receipt-card` | `{components.comp}` | Nome, peso, hora e "abrir em nova aba"; miniatura tipográfica, nunca imagem recortada. Só leitura: o anexo é do cliente, em E01 |
| **Ficha de respostas** `answers-sheet` | `{components.ficha}` | Texto corrido do cliente em pares rótulo/resposta, largura máxima de 72 ch, sem truncar |
| **Zona de upload** `dropzone` | `{components.upload}` | O mesmo `<label>` arrasta e escolhe; barra de progresso fina de 1 px; 50 MB e extensões declaradas |
| **Dialog de confirmação** `confirm-dialog` | `{components.dialog}` | Repete número, cliente e "Confirme após conferir o extrato"; o foco volta ao invocador ao fechar |
| **Cartão de consulta** `consulta-card` | `{components.ficha}` + tag | Borda esquerda tracejada, etiqueta CONSULTA, cliente, data, serviços e aviso; **sem valor nem Pix**. Ação "Marcar como atendida" em contorno |
| **Tabela do catálogo** `catalog-table` | `{components.table}` | Duas secções com contagem no cabeçalho; colunas serviço, descrição, preço, prazo, ordem, estado e ações. A 620 px vira ficha, mantendo a secção |
| **Formulário de serviço** `service-form` | `{components.dialog}` | Nome, descrição, secção, preço, prazo e ordem; preço desabilitado na consulta; erro em `role="alert"` no topo, campo com `aria-invalid` |
| **Dialog de excluir/recusar** `delete-dialog` | `{components.dialog}` | Excluir pergunta e confirma; usado, recusa com contagens de pedidos/consultas e oferece "Desativar em vez de excluir" |
| **Vazio de consultas** `consulta-empty` | `{components.empty}` | "Nenhuma consulta aberta."; sem gráfico, sem sugestão de venda |
| **Número de OKR com régua de bandas** `okr-readout` | `{components.ficha}` + mono | Rótulo do OKR, o que mede, percentagem grande em mono, "{n} de {d}" e a régua de três faixas com a banda atingida marcada; a régua é `role="img"` com o nome da banda no rótulo acessível. Nunca cor de semáforo |
| **Tabela de atrasos do mês** `late-orders-table` | `{components.table}` | Pedido · atraso · primeiro aviso · reclamação por WhatsApp · quem anotou; cada linha tem o par "Sem reclamação"/"Reclamaram" (`aria-pressed`) e o botão "Anotar"/"Alterar". A 620 px vira ficha com `data-r` |
| **Dialog de anotar reclamação** `complaint-dialog` | `{components.dialog}` | Um nível; a escolha é obrigatória (erro em `role="alert"`), o dia vem preenchido com hoje e o campo livre é dito não guardado; foco volta ao botão da linha |

**Onde a notificação aparece.** A coluna "situação" fica pura — só a etapa derivada. O estado do aviso mora em "último evento" (a linha) e no bloco de notificação (o papel). Assim o reenvio não contamina o filtro e a etapa não depende do WhatsApp.

### Densidade do admin contra o cliente

| Propriedade | Cliente (E01) | Admin (E05) |
|---|---|---|
| Largura máxima | 720 px, uma coluna | 1140 px com tabela; 860 px quando a trilha colapsa |
| Texto corrido | 16 px / 1,65 | 15 px / 1,5 nas linhas de tabela |
| Intervenção vermelha | botão primário | contagem de atraso, nada mais |

**Nenhuma ação em massa.** A v1 opera um pedido por vez; não existe "confirmar todos".

## Microcopy and accessibility

### Voz

Mesma voz de editora do sistema, agora com pressa: o admin opera com um cliente à espera. Estado primeiro, verbo depois, nunca jargão técnico.

| Faça | Não faça |
|---|---|
| "Confirmar pagamento" + "Confirme após conferir o extrato" | "Solicitar aprovação do Pix (integração n8n)" |
| "falhou · reenviar" | "ERRO 500: webhook_error" |
| "Pagamento confirmado · aviso ao cliente falhou" | "Pagamento não confirmado" |
| "Cancelado antes do pagamento · R$ 341,90 não entrou" | "Pedido cancelado" |
| "Blueprint atrasado · há 25h" | "SLA violado (INV-11)" |
| "Este formato não abre. Envie PDF, DOCX ou EPUB." | "Tipo MIME inválido" |
| "Você é o único administrador ativo." | "Lista vazia" |
| "Consulta não é pedido. Não tem valor, Pix, número de pedido nem entrega." | "Pedido de orçamento pendente" |
| "aviso aos admins · falhou · reenviar" | "Erro ao notificar" |
| "Marcar a consulta de Ana como atendida?" | "Fechar consulta" |
| "Esta consulta já foi atendida." | "Registro não encontrado" |
| "Editar nunca reescreve o passado." | "Alterações retroativas" |
| "Não é possível excluir. 6 pedidos com este serviço · 1 consulta." | "Erro ao excluir" |
| "Desativar em vez de excluir" | "Remover do catálogo" |
| "Tudo sai de datas." | "Cálculo de métricas" |
| "22 de 25" ao lado de "88%" | "88,00%" sozinho |
| "Ainda não há janelas fechadas em novembro de 2026." | "Denominador zero" |
| "Reclamaram · 03/12 · Luís" | "Flag de reclamação ativa" |
| "Primeiro aviso · sem data" | "Nenhum registo de visualização" |
| "A reclamação chega por WhatsApp: anote aqui." | "Sincronizar reclamações" |

### Erros, ação a ação

| Ação | Erro |
|---|---|
| Confirmar com webhook fora | "O pagamento foi confirmado. O aviso ao cliente falhou: reenviar." |
| Reenviar e falhar de novo | "Continua a falhar. O pedido segue confirmado; o cliente pode entrar com e-mail e senha." |
| Upload recusado | "O arquivo tem 62 MB. O limite é 50 MB." |
| Desativar o próprio admin | a ação não existe; sem mensagem de erro |
| Atender consulta já atendida | "Esta consulta já foi atendida." e a lista recarrega |
| Excluir serviço usado | "Não é possível excluir. {n} pedidos e {m} consultas usam este serviço. Desative em vez de excluir." |
| Anotar reclamação sem escolher | "Diga se o cliente reclamou." e a linha fica por salvar |
| Alterar reclamação já anotada por outro | "O dono do produto anotou esta reclamação em 02/12. Para corrigir, fale com ele." |
| Guardar serviço sem nome/preço | "Dê um nome ao serviço." / "Diga o preço do serviço vendável. Sem preço, ele não pode ir ao checkout." |

### Acessibilidade

| Requisito | Como se cumpre |
|---|---|
| Contraste | herdado: a pílula de atraso usa o vermelho de texto (6,28:1) e nunca é a única informação — ao lado há sempre a hora |
| Teclado | cada linha recebe foco (`tabindex="0"`) e Enter abre o papel; Esc fecha o dialog; a trilha lateral é um `<nav>` com `aria-current` |
| Leitor de tela | a contagem quente é anunciada por `role="status"` quando muda; "atualizado às 09:12" em `<time>`; a pílula de prazo é lida como "25 horas sem blueprint", não "vermelho" |
| Valor e cancelamento | a composição é lida como lista (base, cada serviço, total); a linha cancelada diz "não entrou" no texto, não só na cor |
| Foco | ao fechar o painel, volta à linha invocadora; ao confirmar, ao cabeçalho do pedido |
| Zoom 200% | a tabela vira ficha antes de cortar; a trilha colapsa a 860 px |
| Movimento | a linha que sai usa 180 ms e some com `prefers-reduced-motion` |
| Erro de upload | anunciado em `role="alert"`, com nome e peso do arquivo no texto |
| Consultas | os cartões são uma lista; "Marcar como atendida" é um botão por cartão, com o nome do cliente no rótulo acessível; a contagem "N abertas" é `role="status"` |
| Catálogo | tabela com cabeçalhos reais; ações têm nome acessível ("Editar Design de capa", "Excluir Design de capa"); o formulário prende o foco no dialog nativo e devolve ao invocador |
| Sem valor na consulta | a ausência de preço é dita ("sem valor"), não apenas omitida; nenhum leitor de tela deve inferir R$ 0,00 |
| Relatório — leitura | `<caption>` em cada tabela e `scope="col"` em cada cabeçalho; a régua de bandas é `role="img"` com o nome da banda no rótulo ("Banda Passable marcada: 88 por cento, entre 85 e 95"), nunca a cor sozinha |
| Relatório — atualização | o `aria-live` cobre só as confirmações ("Anotação guardada"), nunca o corpo inteiro do relatório; mudar o mês é navegação, não anúncio |
| Relatório — teclado | o par "Sem reclamação"/"Reclamaram" é um `<button>` com `aria-pressed`; "Anotar" tem nome acessível com o número do pedido ("Anotar a reclamação do pedido 0141"); o dialog nativo prende o foco e o devolve ao botão da linha |
| Relatório — números | a percentagem é lida como "88 por cento, 22 de 25"; a conta do OKR-5 é uma lista lida em ordem (atrasados, reclamaram, sem reclamação, vistos antes) |

## Mockups and visual references

[`mockups/e05-fila.html`](./mockups/e05-fila.html) é a porta de entrada — a fila com a trilha de situações e o filtro de alertas; [`mockups/e05-papel.html`](./mockups/e05-papel.html) abre o pedido ao lado dela. **Consultas** e **Catálogo** são as duas superfícies novas; os outros mockups mostram as telas de apoio.

| Mockup · estados | O que mostra | Seção do `EXPERIENCE.md` |
|---|---|---|
| `e05-fila.html` · `#vazio`, `#erro`, `#offline` | Fila com trilha de situações, filtro de atraso e a linha mais velha no topo | [#component-patterns](./EXPERIENCE.md#component-patterns) |
| `e05-papel.html` · `#dialogo`, `#falhou` | Papel do pedido: valor gravado, comprovante, notificação, respostas e o dialog; `#falhou` mostra o aviso que falhou sem reverter a etapa | [#key-flows](./EXPERIENCE.md#key-flows) |
| `e05-upload.html` · `#enviando`, `#erro` | A zona de entrega, o arquivo anexado, a barra de 1 px e a recusa explicada | [#component-patterns](./EXPERIENCE.md#component-patterns) |
| `e05-administradores.html` · `?criar=1` | Administradores com senha provisória, último acesso e a linha própria sem desativar | [#component-patterns](./EXPERIENCE.md#component-patterns) |
| `e05-perfil.html` · `?estado=erro` | Nome, e-mail em leitura e a troca de senha com o medidor de força | [#component-patterns](./EXPERIENCE.md#component-patterns) |
| `e05-consultas.html` · `?estado=vazia`, `?estado=erro` | A fila de consultas abertas: cartões tracejados, aviso falhado com reenviar, "Marcar como atendida" e o dialog de confirmação | [#component-patterns](./EXPERIENCE.md#component-patterns) |
| `e05-catalogo.html` · `?novo=1`, `?recusa=1` | As duas secções do catálogo, o formulário, a recusa de excluir com contagens e a saída "Desativar em vez de excluir" | [#component-patterns](./EXPERIENCE.md#component-patterns) |
| `e05-relatorio.html` · `?estado=carregando`, `?estado=vazio`, `?estado=erro`, `?estado=offline`, `?anotar=1` | O mês: três OKRs com régua de bandas, OKR-5 com a conta da reclamação, a tabela de atrasos com "Anotar" e o dialog de anotação | [#component-patterns](./EXPERIENCE.md#component-patterns), [#key-flows](./EXPERIENCE.md#key-flows) |

Os estados abrem por âncora nas três telas da fila: `#vazio`, `#erro` e `#offline` na fila, `#dialogo` e `#falhou` no papel, `#enviando` e `#erro` no upload. As telas novas usam a query: `?criar=1` nos administradores, `?estado=erro` no perfil, `?estado=vazia` e `?estado=erro` nas consultas, `?novo=1` e `?recusa=1` no catálogo, `?estado=carregando|vazio|erro|offline` e `?anotar=1` no relatório. O resto acontece ao clicar — confirmar o pagamento, publicar o livro, atender uma consulta, guardar um serviço, desativar —, e cada ação só se completa depois de um clique na tela.

### Telas

| Arquivo | Tela | Largura |
|---|---|---|
| `screens/01-fila-1440.png` | Fila em "blueprint atrasado": os onze filtros em grupos, etapa + prazo na mesma linha, coluna Valor, aviso que falhou em "último evento" | 1440 |
| `screens/02-papel-1440.png` | Papel do pedido ao lado da fila (≥1080 px), com o valor gravado na criação | 1440 |
| `screens/03-confirmar-pagamento-1180.png` | O dialog "Confirmar o pagamento?" sobre o papel | 1180 |
| `screens/04-upload-enviando-1280.png` | O livro anexado, a barra de 1 px e "Publicar o livro" | 1280 |
| `screens/05-upload-erro-1280.png` | "O arquivo tem 62 MB. O limite é 50 MB." | 1280 |
| `screens/06-administradores-1280.png` | Lista com senha provisória e a própria linha sem desativar | 1280 |
| `screens/07-perfil-1280.png` | Troca de senha com o erro das senhas diferentes | 1280 |
| `screens/08-fila-390.png` | A mesma fila a 390 px: cada linha vira ficha, com etapa, prazo e valor | 390 |
| `screens/09-papel-390.png` | O papel a 390 px, sem painel lateral | 390 |
| `screens/10-upload-390.png` | A entrega a 390 px | 390 |
| `screens/11-criar-administrador-1180.png` | O dialog de convidar administrador | 1180 |
| `screens/12-e05-consultas.png` | As consultas abertas: cartão com aviso enviado, cartão com aviso falhado e reenviar, "Marcar como atendida" | 1440 |
| `screens/12b-e05-consultas-vazia.png` | A consulta vazia: "Nenhuma consulta aberta." | 1440 |
| `screens/13-e05-catalogo.png` | As duas secções do catálogo, com o pacote marcado e dois serviços desativados com reativar | 1440 |
| `screens/14-e05-catalogo-form.png` | O formulário de serviço: secção, preço, prazo e ordem | 1440 |
| `screens/15-e05-catalogo-recusa.png` | "Não é possível excluir." com as contagens e "Desativar em vez de excluir" | 1440 |
| `screens/16-e05-relatorio.png` | O mês com OKR-1 88%, OKR-2 75% e OKR-3 82%: percentagem, "22 de 25" e a banda marcada na régua | 1280 |
| `screens/17-e05-relatorio-vazio.png` | "Ainda não há janelas fechadas em novembro de 2026." com o campo de mês | 1280 |
| `screens/18-e05-relatorio-erro.png` | "Não conseguimos ler o relatório. Tente outra vez." | 1280 |
| `screens/19-e05-relatorio-anotar.png` | "Anotar a reclamação do pedido #0144?" sobre o mês, com a escolha, o dia e o campo livre marcado "não guardado" | 1280 |

## System impact and deferred

### O que o `ux-system` precisa absorver

| Item | Onde entra |
|---|---|
| **Pílula de situação** (`state-pill`) e **pílula de prazo** (`deadline-chip`), com a regra "o atraso é a única contagem vermelha da fila" | `DESIGN.md#components` do `ux-system` |
| **Regra "prazo não é etapa"** — a contagem de atraso não soma à contagem da etapa | `EXPERIENCE.md#state-patterns` do `ux-system` |
| **Regra "nada é marcado publicado à mão"** já está no `ux-system`; falta a versão visível da fila | `EXPERIENCE.md#component-patterns` |
| **Rótulo do estado vazio com dois gatilhos** — a fila vazia fala de pagamento e de blueprint na mesma frase | `EXPERIENCE.md#state-patterns` |
| **Cartão de consulta** (`consulta-card`) e a regra "consulta não é venda: sem valor, sem Pix, sem número" | `DESIGN.md#components` e `EXPERIENCE.md#component-patterns` do `ux-system` |
| **Tabela de catálogo editável** (`catalog-table`) e o dialog de recusa de excluir com "Desativar em vez de excluir" | `EXPERIENCE.md#component-patterns` do `ux-system` |
| **Leitura de OKR** (`okr-readout`) e a regra "percentagem sempre com numerador e denominador ao lado" | `DESIGN.md#components` do `ux-system` |
| **Regra "denominador só conta janela fechada"** — o mês a correr tem denominador menor, e isso não é erro | `EXPERIENCE.md#state-patterns` do `ux-system` |
| **Regra "reclamação à mão"** — nenhum canal de reclamação; a anotação é manual e muda o denominador do OKR-5 | `EXPERIENCE.md#data-display` do `ux-system` |

### Ficou de fora deste epic

| Item | Por quê |
|---|---|
| Relatórios além do mês (série histórica, comparar meses, exportar) | A tela lê **um** mês por vez, como o PRD pede (REQ-53, 54, 56, 58). Ver a curva de doze meses ou baixar CSV não está pedido e não foi desenhado; a 1.3.0 punha aqui o próprio relatório mensal, e a decisão do dono do produto de 2026-12-13 o trouxe para a tela |
| Enviar o relatório por e-mail ao dono do produto | O n8n sabe enviar; não há prazo pedido e o relatório abre no painel |
| Somar os grupos da trilha num total | As contagens se sobrepõem por desenho (etapa × prazo); um total exigiria uma consulta que não conta o mesmo pedido duas vezes |
| Aviso ao cliente sobre atraso | O cliente nunca vê cronómetro (escopo do PRD) |
| Reatribuir um pedido entre administradores | Não existe no PRD |
| Histórico de consultas atendidas | Decisão em aberto: a fila mostra só as abertas; ver as atendidas exige um filtro ou uma secção que ainda não está desenhada |
| Conversão de consulta em pedido | Não existe no spine (AD-22): o aceite do orçamento passa por um pedido normal |
| Reordenar o catálogo por arrasto | A ordem é um número editável no formulário; arrastar é conveniência não pedida |
| Auditar quem mudou o preço | O spine grava `atualizado_em` e `atualizado_por`; a tela não mostra o histórico por linha |

## Open questions

Nenhuma bloqueia o desenho; as três primeiras do relatório bloqueiam a **S3**.

- **Quem pode anotar a reclamação** — **fechado em 2026-12-13**: qualquer admin ativo anota qualquer linha. A linha anotada por outro admin mostra o par e o botão "Alterar" como qualquer outra; a recusa "Protegido — só o dono do produto anota" sai do desenho. O autor continua guardado e visível, porque a conta de OKR-5 depende de saber quem anotou.
- **Onde a reclamação fica gravada** — o PRD não define campo e o AD-32 fecha só o lado do aviso: o `relatorio_mensal` devolve numerador e denominador de OKR-1 a OKR-5, e o denominador de OKR-5 depende da reclamação anotada. Sem coluna definida, a anotação não persiste. É a lacuna que a S3 tem de fechar antes de desenhar o DOM: uma tabela de anotação por pedido, com escolha, dia, autor e `atualizado_em`. O campo livre "Memória do que ouviu" fica fora até essa decisão. Dono: Winston + dono do produto.
- **O limiar de "Excellent"** — o spine guarda Passable e Good (≥ 85/≥ 95 no OKR-1 e OKR-2; ≥ 80/≥ 92 no OKR-3; ≥ 80/≥ 95 no OKR-5) e a iniciativa define Excellent como "100% e mediana ≤ 12h" (OKR-1) e "100% e mediana ≤ 24h" (OKR-2). A mediana não existe num relatório que lê uma linha por mês, então a tela marca só Passable e Good e a terceira faixa diz "> Good". Prometer limite de Excellent exige uma coluna a mais na vista. Dono: Winston.
**Fechadas em 2026-12-13 pelo dono do produto:**

- **Quem anota a reclamação — qualquer admin** (era a primeira destas três).
- **O mês é o de São Paulo** — o mês fecha em `America/Sao_Paulo`, o fuso em que a editora opera. Um pedido publicado às 21h30 de 30/11 em Brasília conta em novembro. O cabeçalho deixa de dizer "dias do mês em UTC" e diz "{Mês} {ano} · horário de São Paulo". O AD de Winston acompanha.

Continua em aberto:

- **Onde a reclamação fica gravada** — o PRD não define campo e o AD-32 fecha só o lado do aviso. Decidido em 2026-12-13: **cria-se uma tabela própria de reclamações**, uma linha por pedido e mês, com a escolha, o dia da mensagem, o autor e `atualizado_em`. O desenho da tabela é do Winston; a tela lê o que ele fixar.
- **O mês em UTC ou em São Paulo** — **fechado**: São Paulo (ver acima).
- **O primeiro mês com números** — a frase "O primeiro mês com números é dezembro de 2026" vem do primeiro mês com janelas fechadas; até lá a tela mostra o vazio, não 0%. Quando a operação arrancar antes ou depois, o texto acompanha a vista sem mudar o desenho.

- **OQ-3 — Formato do payload e credencial Header Auth do n8n** — **fechado no ambiente**: o `.env.local` tem `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO` e `N8N_HEADER_AUTH`; os valores nunca entram em documento, mockup ou log. Falta só o código.
- **OQ-6 — Situação derivada ou campo explícito** — **fechado por AD-3**: a vista `pedidos_operacao` calcula a situação e nenhuma coluna a guarda. Este desenho já segue os onze filtros da vista; o que resta é código, não decisão.
- **Cancelamento pelo admin** — o spine fecha o cancelamento só pelo cliente, antes do pagamento (AD-20). O painel hoje **lê** o cancelado, não o produz. Se a operação precisar encerrar um pedido abandonado ou fraudado, é decisão de produto nova: quem pode, com que motivo e se o valor "não entrou" muda. Dono: produto.
- **Reenvio automático do webhook** — hoje o reenvio é ato do admin (fluxo 1). Retentativa automática é arquitetura, não UX. Dono: Winston.
- **Aviso de atraso por WhatsApp aos admins** — o n8n já sabe enviar; a interface não precisa de tela nova. Dono: dono do produto, se quiser.
- **Histórico de consultas atendidas** — a fila mostra só as abertas, e o `atendida_em` existe. Ver quem foi atendido, quando e o que pediu é útil para responder "o que combinámos?", mas a superfície não está desenhada. Dono: dono do produto.
- **Aviso aos admins falhou e ninguém abriu o painel** — a falha aparece na fila de consultas, mas se ninguém entrar o cliente espera sem que a editora saiba. Reenviar é manual; retentativa automática é arquitetura (Winston). Decidir se o admin recebe também um e-mail ou um segundo canal. Dono: Winston + dono do produto.
- **Pacote e plataformas na mesma compra** — o catálogo vende o pacote de três por R$ 247,00 e "outras plataformas" por R$ 97,00. Nada impede marcar os dois; o painel mostra duas linhas e o admin entrega o que cada uma pede. Se o dono quiser uma regra de exclusão, é decisão de produto. Dono: dono do produto.
- **Quem edita o catálogo** — o spine dá a escrita a admin (AD-23). Se a operação quiser um papel de "editor de catálogo" sem acesso aos pedidos, é um papel novo no modelo, não só uma tela. Dono: Winston.
- **Desativar um serviço no meio de uma consulta aberta** — a consulta guarda o que o cliente pediu em `consulta_itens`; desativar não a altera e não avisa o cliente. Se a editora deixa de oferecer, cancelar a consulta manualmente é combinar por WhatsApp. Sem tela. Dono: dono do produto.

