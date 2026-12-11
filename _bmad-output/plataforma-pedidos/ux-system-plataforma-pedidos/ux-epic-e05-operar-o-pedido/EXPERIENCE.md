---
name: "UX do Epic E05 — Operar o pedido"
description: "Comportamento do painel do admin: fila por situação, papel do pedido, confirmação que dispara o n8n, uploads, onze situações com o serviço atrasado, fila de consultas como pedidos de orçamento, catálogo editável, relatório do mês com OKR-1 a OKR-5 e a reclamação anotada à mão, administradores e perfil."
status: final
updated: "2026-12-13"
sources:
  - ../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - ../ux-system-plataforma-pedidos/DESIGN.md
  - ../ux-system-plataforma-pedidos/EXPERIENCE.md
  - ../ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - ../../../doc/mesa-design-system.html
---

# UX do Epic E05 — Operar o pedido

Este documento cobre **só o que o E05 acrescenta** ao [sistema](../ux-system-plataforma-pedidos/EXPERIENCE.md). Tokens, tipografia e a anatomia das peças vêm do [`DESIGN.md`](../ux-system-plataforma-pedidos/DESIGN.md) e não se repetem aqui. Em conflito entre prova, este documento e o `ux-system`, o par `DESIGN.md` + `EXPERIENCE.md` do sistema vence.

Requisitos citados do [E05 do PRD](../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#e05-operar-o-pedido): **CAP-2** (confirmação), **CAP-6** (operação), **CAP-7** (estado), **CAP-8** (idioma), **INV-11** a **INV-17** e **R-5**; e do [spine](../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md): **AD-21** (entrega manual e prazo por serviço), **AD-22** (a consulta é um objeto próprio) e **AD-23** (o catálogo edita-se no painel).

Esta revisão (2026-12-13) acrescenta duas superfícies ao painel: **Consultas**, a fila de pedidos de orçamento que não são vendas, e **Catálogo**, onde a editora muda o que o checkout oferece. A fila passa a ter **onze** situações, com `servico_atrasado`.

## Information Architecture

| Superfície | Rota | Regra |
|---|---|---|
| Fila de pedidos | `/admin` | Trilha lateral com os onze filtros em quatro grupos, mais o grupo "Fora do pedido"; a linha mais velha sem ação no topo |
| Papel do pedido | painel lateral em `/admin`; rota própria `/admin/pedido/{id}` em telas estreitas | Um nível de modal; Esc fecha e devolve o foco à linha |
| Consultas | `/admin/consultas` | Pedidos de orçamento abertos; sem valor, sem Pix, sem número. Atender fecha, não exclui |
| Catálogo | `/admin/catalogo` | Duas secções: vendáveis e a consultar. Editar não reescreve pedidos; excluir só sem uso |
| Relatório do mês | `/admin/relatorio` | OKR-1 a OKR-5 de um mês fechado, com numerador, denominador e banda; os atrasos do mês com a reclamação anotada à mão. `?estado=carregando\|vazio\|erro\|offline` e `?anotar=1` mostram os estados na prova |
| Administradores | `/admin/administradores` | Criar por e-mail, desativar; a própria linha não tem "desativar" |
| Perfil | `/admin/perfil` | Nome e troca de senha |
| Primeiro acesso | `/admin/primeiro-acesso` | Herdado do E01; bloqueia o resto do admin |

**Sem papel de admin:** página neutra, nenhum dado, e a tentativa fica registrada (INV-4). O cliente nunca vê link do admin (INV-3).

## Component Patterns

### `queue-table` — a fila

- Colunas: número, cliente, situação, valor, tempo desde o último evento e comprovante.
- A tabela vira ficha a 620 px do contêiner (container query herdada); cada linha é clicável e recebe foco visível.
- O comprovante abre em nova aba: conferir não faz perder a fila.
- Atrás da linha, a contagem quente da situação que a trilha mostra.

### `situations-rail` — onze filtros, quatro grupos e uma saída

| Grupo | Filtros |
|---|---|
| Antes do dinheiro | `pendente_pagamento` · `cancelado` |
| Esperando a editora | `pagamento_realizado` |
| Em produção | `em_preenchimento` · `formulario_enviado` · `revisao` · `criacao_livro_pendente` · `livro_concluido` |
| Fora do prazo | `blueprint_atrasado` · `criacao_livro_atrasada` · `servico_atrasado` |
| Fora do pedido | Consultas (contagem de abertas) · Suporte (contagem quente, do E06) · Catálogo · Relatório do mês |

**"Fora do pedido" não é um grupo de situações.** Não sai da vista `pedidos_operacao` e não conta pedidos: leva a quatro superfícies de administração. Duas são filas e mostram contagem no rail — Consultas em neutro, e Suporte em quente, com o número de conversas com mensagem nova do cliente (`role="status"`), desenhada no [ux-epic do E06](../ux-epic-e06-falar-com-suporte/EXPERIENCE.md#information-architecture). Catálogo e Relatório do mês não recebem número. Fica depois de um filete, para não se confundir com a fila.

A ativa fica sobre papel cheio; a etapa carrega a contagem; o recorte de prazo carrega a única contagem vermelha da tela.

**Os três últimos não são etapas.** São o mesmo pedido visto pelo prazo: um pedido em `formulario_enviado` há 25h conta em "formulário enviado" **e** em "blueprint atrasado"; um pedido com a capa vencida conta em "em preenchimento" **e** em "serviço atrasado". As contagens da trilha **não somam** e o topo nunca apresenta uma soma. Na tabela, a linha mostra **uma** etapa (a pílula) e, ao lado, a pílula de prazo "há 25h".

### `state-pill` e `deadline-chip` — etapa e prazo

A etapa vem de `pedidos_operacao` (AD-3) e nunca é editada. `cancelado` usa papel excluído e o texto "não entrou" com o valor; não é vermelho, porque não é urgência. O prazo é a única coisa vermelha: "há 25h", "há 50h", "Capa atrasada há 3 dias", sempre com o tempo no texto.

**O prazo do serviço nomeia o item.** Nas entradas de blueprint e livro, a pílula é genérica ("há 25h"). Em serviço, ela diz **qual** serviço venceu, porque um pedido pode ter três prazos diferentes e o admin precisa de saber qual entregar primeiro. Serviço sem `prazo_horas` não gera pílula: "sem prazo declarado" não é atraso.

### `value-block` — o dinheiro que ficou gravado

Base + serviços escolhidos na criação (AD-19), em lista e com total; "não muda depois". O admin lê, não recalcula. Pedido `cancelado` mostra a mesma composição com "não entrou". Serviço a mais depois da criação não existe: seria outro pedido.

### `consulta-card` — a consulta que não é venda

Cartão de `{components.ficha}` com **borda esquerda tracejada**, etiqueta **CONSULTA** em mono, nome e e-mail do cliente, data e hora, serviços pedidos em etiquetas e o estado do aviso aos admins. **Sem valor, sem total, sem Pix, sem número de pedido, sem comprovante e sem entrega.**

- O botão "Marcar como atendida" é de contorno; a única intervenção vermelha da tela é "aviso aos admins · falhou".
- O aviso falhado fica no cartão, com "reenviar" ao lado. Reenviar não cria outra consulta, não fecha a consulta e não muda a data.
- A consulta atendida sai da lista; não é excluída. A lista não mostra histórico nesta versão.
- O cartão não usa a ficha de pedido: se parecer uma venda, a pessoa procura um valor que não existe.

### `okr-readout` — a percentagem com a conta ao lado

Cada OKR ocupa uma faixa: rótulo (`OKR-1`), título ("Blueprint em 24 h"), uma linha do que mede, a percentagem grande em IBM Plex Mono e, ao lado dela, "{numerador} de {denominador}". Abaixo, a régua de três faixas com a banda atingida marcada — **Passable**, **Good** ou **Excellent** — e o valor da faixa ao pé.

- A percentagem é `numerador ÷ denominador`, inteira e arredondada. O decimal só aparece quando muda a banda, e aí a régua diz "abaixo de Passable por 0,4 ponto".
- Sem denominador, não há percentagem: a faixa diz "sem janelas fechadas neste mês" e não 0%.
- A banda é **texto**, não cor: nenhuma faixa fica verde, âmbar ou vermelha. A régua é `role="img"` com o nome da banda no rótulo.
- O denominador de OKR-1 e OKR-2 conta só pedidos cuja janela fechou no mês (AD-32); por isso o mês a correr tem denominador menor do que o número de pedidos, e a nota do topo diz isso uma vez.

### `late-orders-table` — os atrasos do mês e a reclamação

Tabela de `{components.table}`, uma linha por pedido atrasado do mês: pedido, atraso, primeiro aviso, reclamação por WhatsApp e quem anotou. A 620 px vira ficha, com rótulo por célula (`data-r`).

- Só o número do pedido e o tempo: nem nome, nem e-mail, nem telefone do cliente. Quem quiser o resto abre o papel daquele pedido pela fila.
- O primeiro aviso vem do papel do pedido (REQ-57); a coluna diz a data ou "sem data", e só o "sem data" é vermelho — é o trabalho que falta, não um erro do sistema.
- Cada linha tem o par "Sem reclamação"/"Reclamaram" como `<button>` com `aria-pressed` e o botão "Anotar" ("Alterar" quando já há anotação). Marcar no par é um atalho; a anotação com dia e autor passa sempre pelo dialog.
- A linha anotada mostra "Reclamaram · 03/12 · Luís". Qualquer admin altera a anotação de outro; o autor da última anotação fica visível na linha.

### `complaint-dialog` — transcrever o que o cliente disse

`<dialog>` nativo com o número do pedido no título, a escolha obrigatória ("Reclamaram" / "Sem reclamação"), o dia da mensagem preenchido com hoje e quem anotou. Cancelar não grava nada.

- Sem escolha, o erro "Diga se o cliente reclamou." aparece em `role="alert"` e o botão de guardar não faz nada.
- O campo livre "Memória do que ouviu" está no mockup **desligado**, com a marca "não guardado": consultar, não citar. Nenhum campo novo nasce aqui antes de o PRD e o `arch-epic` dizerem onde a anotação vive.
- O dialog não promete sincronizar nada: "A reclamação chega por WhatsApp: anote aqui. O sistema não recebe reclamação por nenhum outro canal (E05-REQ-77)."

**Por que o OKR-5 depende disto.** O denominador de OKR-5 é "atrasados do mês menos os que reclamaram"; anotar uma reclamação **muda** o denominador. O bloco "Reclamações do mês" mostra a conta a refazer-se (12 − 5 = 7; 7 vistos antes), para o admin ver o efeito da sua própria anotação.

### `attend-dialog` — fechar a consulta

`<dialog>` nativo com "Marcar a consulta de {nome} como atendida?", a frase "A consulta sai da fila. O cliente continua a poder pedir outra.", "Cancelar" e "Marcar como atendida". O foco vai ao título e volta ao cartão. A ação grava `atendida_em`; não chama o n8n.

### `catalog-table` — o catálogo em duas secções

Tabela de `{components.table}` com duas secções e contagem no cabeçalho: **"Vendáveis · vão ao checkout" (12)** e **"A consultar · sem preço, nunca no checkout" (8)**. Colunas: serviço (nome + descrição), preço, prazo, ordem, estado, ações. A 620 px vira ficha, mantendo a secção e a ordem.

- "sob consulta" ocupa o lugar do preço na segunda secção; nunca R$ 0,00 e nunca vazio.
- Desativado continua na lista, com a pílula "DESATIVADO" e "REATIVAR". Não desaparece: sumir esconderia a ação de voltar atrás.
- "EDITAR" e "APAGAR" são botões de texto; "APAGAR" não é vermelho até o dialog de confirmação, porque apagar é destrutivo mas não urgente.

### `service-form` — criar e editar

Dialog de um nível com nome, descrição, secção, preço, prazo e ordem. Na secção "A consultar", o preço fica **desabilitado e vazio**, com a nota "Serviço de consulta não tem preço de tabela."; ao voltar a "Vendável", o preço é exigido outra vez. Nome e preço (no vendável) são obrigatórios; o erro fica em `role="alert"` no topo do dialog, o campo errado recebe `aria-invalid` e o foco vai para ele.

**Editar não reescreve o passado.** O formulário não avisa por linha: a frase do topo da página já diz que o pedido guarda nome, valor e prazo do momento da criação. Não há campo "aplicar aos pedidos existentes" — essa opção não existe.

### `delete-dialog` — excluir ou desativar

Sem uso, o dialog pergunta "Excluir {serviço}?" e avisa que a ação não se desfaz. Com uso, **não pergunta**: o título é "Não é possível excluir." e o corpo mostra "{n} pedidos com este serviço · {m} consultas · último em {data}". A única saída destrutiva é "Desativar em vez de excluir"; "Fechar" não muda nada.

### `receipt-card` — o comprovante

Nome, peso, hora e "abrir em nova aba", sobre `{components.comp}`. O comprovante chega do cliente, anexado no aviso de pagamento de E01 (E01-REQ-51 a E01-REQ-53); o painel só lê e mostra, nunca anexa em nome de ninguém. Sem comprovante, o cartão diz "sem comprovante · pedir" em vez de desaparecer: a ausência também informa, e um pedido pode ser confirmado sem anexo. Com mais de um envio, mostra o mais recente e a contagem dos anteriores.

### `answers-sheet` — as 22 respostas

Pares rótulo/resposta, texto do cliente em 72 ch no máximo, sem truncar. Uma ficha, não uma tabela: o admin lê, não compara.

### `dropzone` — publicar por upload

Um `<label>` que arrasta e escolhe; barra de progresso fina de 1 px. 50 MB e extensões declaradas (INV-16, INV-17). Publicar é o único caminho: não há botão "marcar publicado" (INV-15). Corrigir é publicar outra versão.

### `notification-chip` — o aviso ao cliente

"enviado 09:24", "na fila" ou "falhou · reenviar". Vive na coluna "último evento" e no bloco de notificação do papel; nunca na coluna de situação. "reenviar" repete só o aviso — não reconfirma o pagamento, não cria outro pedido e não muda a etapa.

### `confirm-dialog` — confirmar o pagamento

`<dialog>` nativo, um nível, repetindo número, cliente e "Confirme após conferir o extrato". O botão diz o que vai acontecer; o cancelamento devolve o foco ao invocador.

## State Patterns

| Superfície | Carga inicial | Vazia | Erro de ação | Sem rede |
|---|---|---|---|---|
| Fila | Esqueleto de 6 linhas | "Nenhum pedido nesta situação. Quando um cliente avisar o pagamento ou o blueprint ficar pronto, aparece aqui." | reenviar o webhook | "desatualizada às 09:12" sobre a última leitura |
| Papel do pedido | Cabeçalho, valor e respostas juntos | pedido sem respostas | confirmação desabilitada; notificação com "reenviar" | mantém o que estava |
| Pedido cancelado | Composição e "não entrou", só leitura | — | nenhuma ação | mantém o que estava |
| Upload | zona pronta | "Publicado pelo upload" | tipo, extensão e peso explicados em `role="alert"` | "A transferência parou em 43%. Tentar outra vez." |
| Administradores | lista de 4 linhas | "Você é o único administrador ativo." | e-mail inválido ou já admin | lista em cinza |
| Consultas | dois cartões em esqueleto | "Nenhuma consulta aberta. Quando um cliente pedir um orçamento, ele aparece aqui." | reenvio do aviso falha; atender já atendida | "desatualizada às 09:12" sobre a última leitura |
| Catálogo | duas secções em esqueleto | "Nenhum serviço nesta secção." | excluir usado é recusado com contagens; guardar sem nome/preço | editar bloqueia e a última leitura fica |
| Relatório do mês | "Carregando o relatório de {mês}" com três barras finas | "Ainda não há janelas fechadas em {mês}. O primeiro mês com números é dezembro de 2026." | anotar sem escolher: "Diga se o cliente reclamou." | última leitura com "desatualizada às 09:12"; anotar entra na fila e grava ao voltar a rede |

**Storyboard K — confirmação.** `K0` linha selecionada e dialog fechado · `K1` dialog aberto, botão "Confirmando…", campos em leitura · `K2` a linha sai de "pagamento realizado", aparece em "em preenchimento" em 180 ms e o papel fecha com "pagamento confirmado às 09:24" · `K3` a linha **fica** em "em preenchimento"; "último evento" diz "aviso ao cliente · falhou" com "reenviar", o papel repete "confirmado às 09:24 · aviso falhou" e "Confirmar pagamento" não reaparece. Com `prefers-reduced-motion`, `K2` aparece direto.

**Ordem que não se inverte.** O novo estado grava **antes** da chamada ao n8n. O webhook falhar não desfaz o pagamento nem esconde a etapa: deixa a notificação em "falhou", reenviável.

**Atraso sem marcação.** `há 25h` vem de data, nunca de campo (INV-13). O cliente não vê atraso nem cronômetro: é linguagem interna. O prazo é um **recorte sobre a etapa**: o pedido atrasado não sai de "formulário enviado" para entrar em "blueprint atrasado", ele aparece nos dois. Por isso a trilha não soma.

**O serviço tem prazo próprio.** A data-limite de cada item é `pagamento_confirmado_em + prazo_horas` (AD-21), não a data do livro. Um pedido em "em preenchimento" com a capa vencida aparece em "serviço atrasado" e a pílula diz "Capa atrasada há 3 dias"; o livro ainda pode estar longe do fim. Entregar o item tira-o do atraso, mesmo que o pedido continue aberto; o pedido só fecha quando não resta nenhum item e o livro, se incluído, está publicado.

## Interaction Primitives

- **Confirmação:** dialog → grava → chama o webhook → fecha. Falha mantém o pagamento confirmado, marca a notificação e oferece "reenviar"; a etapa não regride.
- **Reenvio:** mesmo webhook, mesma credencial (`N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO` + `N8N_HEADER_AUTH`). Nenhum valor aparece na tela ou no log.
- **Upload:** escolher e arrastar são o mesmo controle; recusa explica o motivo com o nome e o peso do arquivo.
- **Desativar admin:** pede confirmação e mostra o nome; a própria conta não tem a ação.
- **Atender consulta:** dialog → grava `atendida_em` → retira o cartão → atualiza "N abertas". Sem webhook. Reenviar o aviso é ação separada e não fecha a consulta.
- **Catálogo:** guardar → fecha o dialog → atualiza a linha. Excluir é bloqueado pelo servidor; a tela transforma a recusa em saída ("Desativar em vez de excluir"), nunca em beco sem saída.
- **Relatório:** escolher o mês → ler os OKRs → tratar os atrasos no papel → anotar a reclamação. O relatório **não** muda etapa, não grava aviso e não confirma pagamento: a única escrita dele é a anotação da reclamação.
- **Anotação:** dialog → escolha obrigatória → grava → a linha e o bloco do OKR-5 atualizam sem recarregar a página. Sem rede, fica "a guardar…" e grava quando a ligação volta; a tela não promete o que não gravou.

## Accessibility Floor

| Requisito | Como se cumpre |
|---|---|
| Contraste | herdado; o vermelho de texto (6,28:1) marca só a contagem de atraso e vem sempre com a hora ao lado |
| Teclado | tabela por linha, Esc fecha o papel, a trilha é um `<nav>` com marcas |
| Leitor de tela | a contagem é anunciada por `role="status"`; erros de upload em `role="alert"` com nome e peso |
| Foco | volta à linha invocadora ao fechar; ao cabeçalho após confirmar; nas consultas, o cartão de origem; no catálogo, o botão que abriu o dialog |
| Zoom 200% | a tabela vira ficha antes de cortar |
| Movimento | 180 ms, e some com `prefers-reduced-motion` |
| Consultas | lista de cartões; "Marcar como atendida, consulta de Ana" no nome acessível; a contagem de abertas é `role="status"` e a falha do aviso é `role="status"` sem depender da cor |
| Catálogo | cabeçalhos de tabela reais; botões com o nome do serviço ("Editar Design de capa"); o formulário devolve o foco ao invocador e o erro ao primeiro campo inválido |
| Relatório — leitura | `<caption>` e `scope="col"` na tabela de atrasos; a régua de bandas é `role="img"` com a banda no rótulo ("Banda Passable marcada: 88 por cento, entre 85 e 95"), nunca só a cor |
| Relatório — anúncios | o `aria-live` cobre só as confirmações ("Anotação guardada"): a tabela e as réguas não são reanunciadas quando mudam |
| Relatório — teclado | o par "Sem reclamação"/"Reclamaram" é botão com `aria-pressed`; "Anotar a reclamação do pedido 0141" no nome acessível; Esc fecha e o foco volta ao botão da linha |

## Key Flows

### Fluxo 1 — Confirmar um pagamento · CAP-2, R-5

1. Luís filtra "pagamento realizado" e abre o papel do pedido.
2. Confere o comprovante no extrato do banco.
3. **Clímax:** confirma no dialog; o estado grava e o n8n envia o link.
4. A linha sai de "pagamento realizado" e aparece em "em preenchimento", com "link enviado".

*Falha do webhook:* o pedido **continua** em "em preenchimento"; "último evento" e o papel dizem "aviso ao cliente · falhou" com "reenviar". Reenviar repete só a notificação. Se falhar sempre, o cliente ainda entra com e-mail e senha.

### Fluxo 2 — Publicar o blueprint · INV-14

Filtro "formulário enviado" → as 22 respostas → upload do PDF no LUSNE produzido → linha de entrega com data e formato. O upload publica, mas não inventa etapa: o pedido continua em `formulario_enviado` e a linha diz "blueprint publicado · à espera do cliente". Só o primeiro comentário o leva a `revisao`.

### Fluxo 3 — O atraso avisa · INV-11, INV-12, INV-13

24h após a 22ª resposta sem blueprint, o pedido **não muda de etapa**: passa a contar em "Fora do prazo · blueprint atrasado" e a linha ganha "há 25h"; 48h após a aprovação sem livro, o mesmo em "criação de livro atrasada"; e, a contar da confirmação do pagamento, cada serviço com `prazo_horas` vencido entra em "serviço atrasado", com o nome do item. A fila ganha a contagem quente e o topo diz "3 fora do prazo".

*Sobreposição:* o recorte de prazo cruza as etapas `formulario_enviado`, `criacao_livro_pendente` e qualquer pedido com item vencido; as contagens da trilha **não somam**.

### Fluxo 4 — Administradores · CAP-6

Criar pede e-mail e mostra a senha provisória uma única vez, para o admin que cria entregá-la em mão: não há provedor de e-mail (AD-31). A linha nova aparece como "senha provisória" até a pessoa trocar no primeiro acesso. Desativar mostra o nome e não mexe em pedidos já feitos.

### Fluxo 5 — Primeiro acesso do admin · E01

O admin semeado entra com a senha provisória e cai em `/admin/primeiro-acesso`; nenhuma outra rota abre antes da troca.

### Fluxo 6 — Atender uma consulta · AD-22

1. Luís vê "Consultas 2" na trilha e abre a fila de orçamentos.
2. Lê o cartão da Ana, com três serviços e "aviso aos admins · enviado"; e o do Marcos, com tradução e "aviso aos admins · falhou".
3. **Climax:** clica "reenviar" no cartão do Marcos. A consulta continua aberta; o aviso é retentado.
4. Clica "Marcar como atendida" no cartão da Ana, confirma no dialog e o cartão sai em 180 ms; "1 aberta".

*Falha:* o reenvio continua a falhar e o cartão diz "Continua a falhar. A consulta segue aberta." O cliente não recebe aviso de falha. Atender não dispara nada.

### Fluxo 7 — Editar o catálogo · AD-23

1. "Novo serviço" abre o formulário; Luís escolhe "A consultar" e o preço esvazia.
2. Escreve "Revisão de prova" e guarda: a linha entra em "A consultar", com "sob consulta".
3. Tenta excluir um serviço usado: o dialog recusa, mostra "6 pedidos · 1 consulta" e oferece "Desativar em vez de excluir".
4. Desativa; a linha fica com "DESATIVADO" e "REATIVAR". Nenhum pedido antigo muda.


### Fluxo 8 — Fechar o mês e anotar a reclamação · E05-REQ-53 a 58, 75 a 77, AD-32

1. O dono do produto abre "Relatório do mês" na trilha, em "Fora do pedido". A fila não muda de contagem.
2. Lê novembro de 2026: OKR-1 88% (22 de 25), OKR-2 75% (12 de 16), OKR-3 82% (9 de 11), com a banda marcada em duas delas.
3. Desce ao OKR-5: 70% (7 de 10), e o bloco mostra 12 atrasados − 5 reclamaram = 7 de denominador.
4. **Clímax:** na tabela, anota o #0141 — "Reclamaram", 03/12, quem ouviu — e o denominador do OKR-5 passa a 6 sem recarregar a página.
5. O pedido continua atrasado na fila; o relatório não mexeu em etapa nenhuma.

*Falha:* anotar sem escolher recusa com "Diga se o cliente reclamou."; alterar a anotação de outro admin é recusado com o nome e a data de quem anotou. *Sem rede:* a linha diz "a guardar…" e grava ao voltar a ligação.

## Voice and Tone

| Faça | Não faça |
|---|---|
| "Confirmar pagamento" | "Aprovar transação PIX" |
| "falhou · reenviar" | "ERROR 500 webhook_error" |
| "Pagamento confirmado · aviso ao cliente falhou" | "Pagamento não confirmado" |
| "Cancelado antes do pagamento · R$ 341,90 não entrou" | "Pedido cancelado" |
| "Blueprint atrasado · há 25h" | "SLA violado (INV-11)" |
| "Este formato não abre. Envie PDF, DOCX ou EPUB." | "Tipo MIME inválido" |
| "Consulta não é pedido. Não tem valor, Pix, número de pedido nem entrega." | "Pedido de orçamento" |
| "aviso aos admins · falhou · reenviar" | "Erro no webhook" |
| "Marcar a consulta de Ana como atendida?" | "Fechar consulta" |
| "Editar nunca reescreve o passado." | "Aplicar alterações retroativas" |
| "Não é possível excluir. 6 pedidos e 1 consulta usam este serviço." | "Erro ao excluir" |
| "Tudo sai de datas." | "Cálculo de métricas" |
| "22 de 25" ao lado de "88%" | "88,00%" sozinho |
| "Ainda não há janelas fechadas em novembro de 2026." | "Denominador zero" |
| "Reclamaram · 03/12 · Luís" | "Flag de reclamação ativa" |
| "Primeiro aviso · sem data" | "Nenhum registo de visualização" |
| "A reclamação chega por WhatsApp: anote aqui." | "Sincronizar reclamações" |

Três línguas com a mesma estrutura; as strings nascem no catálogo (CAP-8) e são revistas no E01. No relatório, o mês é texto: "novembro de 2026", "November 2026", "noviembre de 2026" — nunca `2026-11` na tela.
