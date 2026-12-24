---
name: "UX do Epic E01 — Entrar e pagar"
description: "Comportamento da conta e do pagamento: landing pública com a frase da editora, prazo de 24h e 48h e um botão para a entrada; conta com WhatsApp obrigatório e criação do livro opcional, catálogo público, pacote como linha própria, consulta de serviços sem preço numa superfície à parte, total parcial do servidor na mesma página, Pix do valor gravado, página separada de aguardando pagamento, link que não abre sessão, bandeiras de idioma e Google indisponível."
status: final
updated: "2026-12-14"
sources:
  - ../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - ../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - ../ux-system-plataforma-pedidos/DESIGN.md
  - ../ux-system-plataforma-pedidos/EXPERIENCE.md
  - ../../../doc/mesa-design-system.html
---

# UX do Epic E01 — Entrar e pagar

Este documento cobre **só o que o E01 acrescenta** ao [sistema](../ux-system-plataforma-pedidos/EXPERIENCE.md). Aparência, tokens, tipografia e o bloco Pix vêm do [`DESIGN.md`](../ux-system-plataforma-pedidos/DESIGN.md) do `ux-system` e não se repetem aqui. Em conflito entre prova, este documento e o `ux-system`, o par `DESIGN.md` + `EXPERIENCE.md` do sistema vence.

Requisitos citados do [E01 do PRD](../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#e01-entrar-e-pagar): **CAP-1** (conta), **CAP-2** (pedido pago), **CAP-7** (estado), **CAP-8** (idioma), **CAP-9** (expurgo), e do [spine](../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md): **AD-19** (total = base opcional + serviços, congelado na criação), **AD-20** (cancelar só antes do pagamento) e **AD-22** (a consulta é um objeto próprio, fora do pedido pago).

A revisão de 2026-12-12 tornou a criação do livro opcional, o catálogo público e os oito serviços sem preço. O E01 deixou de tratar a base como preço fixo do pedido e passou a tratá-la como a primeira escolha.

Esta revisão (2026-12-13) fecha o destino desses oito serviços: **saem da lista do pedido e passam a `/consultar`**, onde se escolhe um ou mais e se pede um orçamento; a consulta não tem preço, total nem Pix. O **pacote de três plataformas** passa a ser uma linha de R$ 247,00, não uma soma. E o **aviso aos admins** é operação do painel: falhar não desfaz a consulta nem muda o que o cliente vê.

A revisão (2026-12-14), depois da auditoria de frontend, fecha a **porta de entrada**. A landing `/` deixa de ser um lugar reservado e passa a ser a primeira superfície do epic, com a frase da editora, o prazo de 24h e 48h e um botão para `/entrar` (história 1.4). A auditoria vinha com duas contradições entre este documento e o `DESIGN.md`; fecham-se a favor do DESIGN: o **aviso de cópia dura 2,8 s** com feedback por alvo, e a **chave Pix usa `{typography.mono-display}`**.

## Information Architecture

Dez superfícies. Nenhuma reusa o layout do Espaço do autor confirmado: a entrada é uma página só, com a composição e o Pix aparecendo no fim quando a conta nasce. "Landing" é a única que não pede conta nem grava nada e que se lê fora do chrome; "Serviços a consultar" é a única que não termina em pedido; "Complemento do cadastro" é a única que a pessoa não pode adiar; "Perfil" é a única que existe só para corrigir um dado.

| Superfície | Rota | Sessão | Regra |
|---|---|---|---|
| Landing | `/` | não | O que a plataforma faz, o prazo de 24h e 48h, o preço de entrada na linha do total parcial e um botão para `/entrar`. Fora do chrome: logotipo, seletor de língua e salto para o conteúdo, sem "Espaço do autor" nem nome de cliente |
| Entrada | `/entrar` | opcional | Cadastro e login no mesmo formulário; criada a conta, a composição entra **abaixo** e o Pix só depois de o pedido existir |
| Complemento do cadastro | `/completar-cadastro` | obrigatória | Conta de Google com o perfil incompleto: nome, sobrenome e WhatsApp, todos obrigatórios; bloqueia todas as outras rotas do cliente |
| Perfil | `/perfil` | obrigatória | O próprio nome, sobrenome, WhatsApp e língua, editáveis; o e-mail em leitura |
| Serviços a consultar | `/consultar` | opcional para ler; obrigatória para enviar | Os oito serviços sem preço, com nome e descrição; a seleção e "Fazer consulta" exigem sessão. Sem sessão, o clique leva a `/entrar?destino=/consultar` e a escolha volta pela URL |
| Recuperar senha | `/entrar/recuperar` | não | Painel lateral sobre a entrada, um nível de modal |
| Redefinir senha | `/entrar/redefinir?token=` | não | Tela própria; token inválido volta à entrada com aviso |
| Aguardando pagamento | `/pedido/{id}` | obrigatória | Só o bloco de pagamento, com a composição congelada; sem formulário de entrada ao lado |
| Lista de pedidos | `/pedidos` | obrigatória | Uma ficha por pedido, com situação, total e data |
| Primeiro acesso do admin | `/admin/primeiro-acesso` | admin | Bloqueia o resto do admin até a senha provisória ser trocada |

**Chrome.** Logotipo por modo, rótulo "Espaço do autor", bandeiras de idioma e tema. O nome de quem tem sessão substitui o rótulo de espaço quando a pessoa já entrou. Sem menu: a entrada é uma coluna, e a lista de pedidos é alcançada pelo nome. A landing é a exceção e tem chrome próprio: logotipo, bandeiras e tema, sem rótulo de espaço e sem nome; o "Ir para o conteúdo" continua a ser o primeiro elemento alcançado por Tab.

**Destino guardado.** Qualquer rota protegida aberta sem sessão leva a `/entrar` e devolve a pessoa ao mesmo ponto depois do login. O link do WhatsApp é só mais um caso disso — **o link nunca carrega credencial nem abre sessão**.

**Retomar sem pedido.** `/entrar` com sessão e sem pedido pendente abre direto na composição, com a mesma conta; com sessão e pedido pendente, redireciona a `/pedido/{id}`. Nunca há dois pedidos pendentes para a mesma conta.

**O caminho da landing.** Toda a rota que só faz sentido depois do pedido leva a `/entrar`: o logotipo da landing também, porque fora do chrome ele é o único caminho para a conta de quem já é cliente. A landing não tem preço próprio nem lista paralela. Para os onze vendáveis, o preço na landing é exatamente o que a composição mostra; para os oito sem preço, ela diz "a consultar" e aponta `/consultar`, nunca uma caixa desabilitada.

### Três momentos na mesma página

| Momento | O que existe | O que não existe ainda |
|---|---|---|
| Conta | conta criada; o formulário vira `conta-ok` | pedido |
| Composição | catálogo ativo, escolha e total parcial do servidor | pedido e Pix |
| Pagamento | pedido com itens e total gravados; Pix do valor gravado | blueprint |

A ordem é fixa. A composição não é modal, não é rota e não aparece antes da conta — não porque o catálogo seja segredo (**é público**, com nome, descrição e preço, e a landing diz isso), mas porque um pedido sem dono não pode existir. O Pix nunca aparece antes de `pedido_criar` responder.

**A consulta fica fora dos três momentos.** Ela não é uma quarta etapa da compra: é uma saída lateral, ligada pela ponte no fim da composição. Quem vai a `/consultar` não perde o que escolheu no pedido, e quem volta não encontra a consulta misturada com os itens.

**Porquê a conta deixou de criar o pedido.** Com serviços, o pedido não pode nascer antes de a escolha fechar: cada mudança de ideias obrigaria a cancelar e recriar, e o cliente veria dois números para a mesma intenção. Agora o pedido nasce uma vez, no clique "Criar pedido e ver o Pix". Abandonar a composição não deixa pedido órfão.

## Component Patterns

### `landing` — a porta de entrada em `/`

Uma coluna de 720 px no máximo, centrada, na mesma moldura da entrada; seis peças e nada mais.

| Peça | O que é | Como está desenhado |
|---|---|---|
| Rótulo | "Editora LUS · pedido de livro" | `{typography.mono-label}` em `--ink-3`, acima do título, como o rótulo da entrada |
| Título | "Sua história já esperou demais." | `{typography.display}` em Fraunces; «já esperou demais» em itálico, que é a voz do autor |
| Frase | "{A editora} publica o seu livro: criação completa, capa e publicação, com Pix e sem sair da plataforma." | `{typography.body}`, `--ink-2`, máximo de 52ch |
| Prazo | "Blueprint em até 24h depois das 22 respostas. Livro em até 48h depois da aprovação." | `{typography.body}`, `--ink-2`; os dois números em `{typography.mono-data}` com `tabular-nums`, sem negrito e sem cronômetro |
| Total parcial | Filete de 2 px, "Total parcial" em rótulo mono, "{preco}" na mesma tipografia do total parcial da entrada e, por baixo, "Criação do livro · serviços à parte" | O número em `{typography.mono-display}` com `tabular-nums`, o mesmo do total da composição (`{typography.mono-display}`, `DESIGN.md#typography`); sem conta e sem selo do servidor, porque não é conta: é preço de entrada |
| Botão | "Começar o meu pedido →" | Único primário vermelho da página, largura cheia abaixo de 728 px, alvo de 44 px, liga a `/entrar`. Abaixo, "Já tenho conta" é ligação de texto para o mesmo `/entrar` |

- **O preço é o mesmo da composição.** {preco} é o preço da criação do livro (AD-19) e nasce do catálogo, não de uma constante na página; se o catálogo mudar, a landing e o total parcial mudam juntos. O valor chega formatado por `reais()` para a língua da página.
- **Uma intervenção vermelha.** O botão é o único vermelho; o filete do total é tinta. Nada de carimbo, chip ou ícone.
- **Sem catálogo na landing.** Os onze vendáveis continuam a ler-se na composição, com conta; a landing diz o que a plataforma faz e quanto custa chegar ao primeiro passo, não vende serviço a serviço.
- **Nada que fale ao construtor.** Nem "scaffold", nem "plataforma de pedidos", nem "em breve", nem nome de tecnologia, nem número de versão. A página fala ao autor e do que a editora entrega.
- **Todo o texto vem do catálogo** (INV-6, INV-7), nas três línguas e comandado pela bandeira do chrome. É o que a história 1.4 exige e um e2e o confirma.

### `form-entry` — o formulário de conta

- Cinco campos, todos obrigatórios: nome, sobrenome, e-mail, WhatsApp e senha. Rótulo em mono acima do campo; dica de senha em uma linha, antes do erro. Nenhum campo aceita vazio, nem o nome: o banco não guarda um cliente sem nome.
- Do lado do banco, a obrigatoriedade não fica só na tela: `not null` em `nome`, `sobrenome`, `email` e `telefone`, com `check` no formato do WhatsApp.
- **O WhatsApp é pedido uma vez só, aqui.** `type="tel"`, `inputmode="tel"`, `autocomplete="tel"`, `+55` fixo e máscara `(11) 98765-4321`. A nota "É para este número que enviamos o link do seu pedido." fica sempre visível; o número é guardado como E.164 e mostrado com espaços. Sem ele, o cliente paga e nunca recebe o link — por isso é obrigatório, ao contrário do nome.
- Um único botão primário, vermelho, de largura cheia: é a intervenção única do momento 1.
- Validação ao sair do campo e no envio. O erro mora no HTML, ligado por `aria-describedby`, e o primeiro campo errado recebe foco.
- Depois de criar a conta, o formulário **não some sem rastro**: vira a linha `conta-ok`, e a composição entra abaixo do filete.
- **Este botão não cria pedido.** Ele cria a conta e entrega a vez à composição.

### `completar-cadastro` — três dados depois do Google

Um cartão centrado, com o título «Só mais três dados» e o e-mail do Google em leitura com cadeado. Nome, sobrenome e WhatsApp, pela ordem do brief; um botão «Continuar». O bloco é do dado, não do momento: enquanto `profiles.cadastro_completo` for falso, todas as outras rotas do cliente devolvem aqui. Não há "voltar" nem "sair depois": quem sair volta a este mesmo ecrã no próximo início de sessão.

### `perfil` — o próprio cadastro, editável

Quatro campos em leitura editáveis — nome, sobrenome, WhatsApp e língua — e o e-mail com cadeado. Um botão "Guardar alterações", desabilitado enquanto nada muda, com "Sem alterações para guardar." por baixo. Gravar mostra "Suas alterações foram guardadas." por 4 s e não muda de ecrã: quem veio da composição volta lá. O chrome já usa o nome novo quando a pessoa sai.

### `conta-ok` — o e-mail depois da conta

Rótulo "Conta criada" em mono, o endereço em mono do tamanho de um dado de ficha, o WhatsApp em formato de leitura (`+55 11 98765-4321`) e "Sair" à direita. A linha fica no topo dos momentos 2 e 3, para a pessoa ver com que e-mail está a comprar e poder desfazer sem perder o que escolheu.

### `compor` — "O que entra no seu livro"

- Um `<fieldset>` com `<legend>` "Criação do livro e serviços complementares". A primeira linha é uma **caixa marcada por omissão**: "Criação do livro · R$ 147,90", com "Desmarque se já tem o livro pronto." na descrição.
- Os serviços seguem os seis grupos do guia (Capa e design; Registro e publicação; Produção editorial; Copy e posicionamento; Marketing e lançamento; Expansão de formato) e o grupo Pacotes, com um rótulo mono discreto antes de cada um.
- Cada serviço vendável é um `<label>` com caixa de seleção de 20 px, nome, descrição de uma linha e preço em mono à direita. O alvo da linha inteira tem 44 px. O pacote é uma dessas linhas, com a etiqueta **pacote** e o preço fechado.
- A nota do bloco: "Escolha a criação do livro, os serviços, ou os dois. Sem serviços também vale."
- Zero serviços é resposta válida enquanto a criação do livro estiver marcada: o total diz "Só a criação do livro". Zero **itens** não é: o total fica em R$ 0,00, o botão desabilita e a nota diz o que falta.
- Depois do último serviço, a **ponte** "Serviços a consultar" explica que os oito sem preço não entram no pedido e leva a `/consultar`. A ponte não é serviço e não muda o total.
- A escolha vive na URL: `?servicos=` com os ids e `?livro=0` quando a base está desmarcada (sem o parâmetro, marcada), para recarregar ou voltar devolver exatamente o mesmo ecrã sem gravar nada. Ids desconhecidos, inativos ou da secção `consulta` saem com a nota "Um dos serviços deixou de estar disponível e saiu da sua escolha."

### `servico-item` — a linha de serviço

**Selecionável.** Caixa à esquerda, nome em tinta cheia, descrição em `--ink-3` a 13 px, preço em mono tabular à direita. Sem ícone, sem cartão, sem sombra: é uma linha de ficha, não um produto de loja. Marcada, o nome ganha peso 500 e o preço continua legível — nada depende só da cor.

**Pacote.** A mesma linha, com uma etiqueta mono tracejada **pacote** ao lado do nome e o preço final. Não há soma de plataformas, nem preço antigo rasurado, nem "poupa R$ 44,00". A descrição pode dizer que o desconto já está no preço; a interface não o calcula.

**Sem variante "sob consulta" no checkout.** Serviço sem preço não é linha desabilitada: não está nesta lista. Quem o procura encontra a ponte para `/consultar` no fim do bloco.

### `consulta-ponte` — a saída para o orçamento

Faixa de uma linha entre o último serviço e o total: rótulo mono "Serviços a consultar", a frase "Sinopse, materiais, áudio, audiobook, tradução e os três pacotes não têm preço de tabela. Peça um orçamento à parte — não entram neste pedido." e o link "Ver os oito serviços e fazer consulta →". Sem caixa, sem preço e sem contagem: é uma porta, não um item.

### `total-parcial` — o total que o servidor confirmou

Filete de 2 px acima, "Total parcial" em rótulo mono, valor em Fraunces de 28 px com `font-variant-numeric: tabular-nums` e, à direita, o selo "calculado no servidor · 09:24". Abaixo, uma linha que muda com a composição:

- com livro e serviços: "O valor do Pix é o que fica gravado na criação do pedido."
- sem livro: "Sem criação do livro. Cada serviço tem o seu prazo, contado da confirmação do pagamento." — e o rótulo passa a "Total parcial · só serviços".
- sem livro e sem serviço: "Escolha a criação do livro ou ao menos um serviço para continuar." — R$ 0,00, botão desabilitado.
- só livro: "Só a criação do livro. O valor do Pix é o que fica gravado na criação do pedido."

Estados do número:

| Estado | O que o valor mostra | O que o selo diz |
|---|---|---|
| `compondo` | base | "calculando" |
| `simulando` | último valor confirmado, sem alterar | "a confirmar…" |
| `confirmado` | resposta nova | "calculado no servidor · {hora}" |
| `simulacao_falhou` | último valor confirmado | "não recalculado — o pedido usa o valor gravado" |
| `total_divergente` | valor gravado, com o simulado ao lado | "gravado na criação" |

O número **troca uma vez por resposta**, sem contagem a subir. Um número a animar sugere soma local — o contrário do que a AD-19 garante.

### `total-divergente` — quando o gravado não é o que estava no ecrã

Não é dialog por cima de dialog: é um passo na própria coluna, que substitui o botão de criar. Repete a composição com o valor gravado e diz "O total ficou R$ {novo} em vez de R$ {visto}." Duas saídas: "Seguir com este total" (mostra o Pix do valor gravado) e "Cancelar este pedido" (AD-20). O foco vai para o título; ao fechar, volta à origem.

### `consulta-item` — a linha que não tem preço

Caixa de 20 px, nome em tinta cheia, descrição do guia em `--ink-3` e **nenhum preço à direita** — o espaço fica vazio de propósito. Toda a linha é o alvo de 44 px. Não há etiqueta "sob consulta" repetida oito vezes: o cabeçalho da página já diz que tudo ali é consulta. O nome acessível não inventa valor: "Sinopse e descrição comercial. Cinco páginas de texto de venda, palavras-chave e estrutura."

### `consulta-bar` — a barra que conta, não soma

Barra fixa no fundo da coluna, com "2 serviços escolhidos" à esquerda e o botão "Fazer consulta · 2" à direita. **Não há valor, total, "a partir de" nem Pix.** A zero, o botão fica `disabled` e a nota diz "Escolha ao menos um serviço para continuar."; o motivo está ligado por `aria-describedby`. Durante o envio, o rótulo vira "A registar…" e as caixas ficam bloqueadas. O recibo entra com foco no título ("A editora vai falar com você.") e "Pedir outra consulta" devolve o foco ao início da lista.

### `consulta-recebida` — o recibo que não é pedido

Selo "Consulta recebida", título "A editora vai falar com você.", data e hora, os serviços em etiquetas, "Valor: a combinar", "Prazo: a combinar" e a linha "Pedido: não é um pedido · sem Pix". Duas saídas: "Pedir outra consulta" e "Voltar ao pedido". O foco vai ao título ao entrar; a página não pede pagamento, não mostra número de pedido e não promete prazo. Uma falha no aviso aos admins **não muda nada aqui**.

### Estados da consulta

| Estado | O que o ecrã mostra | Saídas |
|---|---|---|
| `escolhendo` | Lista, contagem e botão desabilitado a zero | Caixas; enviar com ≥ 1 |
| `enviando` | "A registar…", caixas bloqueadas | Nada |
| `recebida` | "Consulta recebida", data, serviços, "a combinar" | "Pedir outra consulta", "Voltar ao pedido" |
| `recebida_aviso_falhou` | **Igual a `recebida`**; nenhuma menção a falha | As mesmas |
| `erro_envio` | "Não foi possível registar a consulta. Sua escolha continua aqui; tente outra vez." | Caixas e enviar outra vez |
| `sem_sessao` | "Entre para pedir o orçamento. Sua escolha fica guardada." | Entrar |
| `com_aberta` | Nota "Sua consulta de {data} está com a equipe. Pode pedir outra." e seleção vazia | Caixas e enviar |

**Porque a falha do aviso não aparece.** A consulta é gravada antes do webhook (AD-22). Mostrar "aviso falhou" ao cliente faria parecer que o pedido de orçamento se perdeu, quando ele está na base e o painel o vê. O estado de aviso é da operação, não da pessoa.

### `pedido-new` — o pedido que nasce

Número (`#0001`), a linha do que o pedido contém ("Criação do livro + 2 serviços" ou "Serviços, sem criação de livro") e "R$ {total} gravados em {data}" em mono, na mesma ficha de obra do sistema, mais a lista do que ficou congelado (sem affordance de edição). Sem livro, a lista abre com "Criação do livro — não incluída" e fecha com "Sem criação do livro: não há formulário de 22 perguntas nem blueprint." É a dobradiça entre composição e pagamento: a ficha só aparece depois da resposta de `pedido_criar`.

### Pix em duas casas

O bloco Pix é o mesmo do sistema. Muda o contêiner e o que vem por cima:

- na entrada, fica abaixo da ficha do pedido;
- em `/pedido/{id}` pendente, é a página inteira, com a composição congelada em cima;
- em ambos, a faixa de composição (base, serviços, total) precede o QR, e a nota "Valor gravado na criação · não muda depois" fica sob o valor;
- em ambos, a **chave em `{typography.mono-display}`** e o **código copia e cola em `{typography.mono-small}`**, cada um com o seu botão de copiar e o aviso por alvo de 2,8 s (história 1.5, E01-REQ-61).

Abaixo do Pix, uma linha discreta: "Precisa de outro serviço? Cancele este pedido e crie outro." O desenho do cancelamento é do E01 e não se refaz aqui.

### `lang-pick` — bandeira e língua

- Um `<button>` por língua, dentro de um grupo com nome: "Português — Brasil", "English — United States", "Español — España".
- A bandeira é imagem decorativa (`alt` vazio). O código da língua (`PT`, `EN`, `ES`) fica visível em mono.
- A escolhida ganha fundo cheio e `aria-pressed="true"`; as outras ficam em contorno. Trocar de língua recarrega a mesma rota com o novo idioma.

### `google-btn` — presente e indisponível

O botão "Continuar com Google" aparece abaixo de "ou", com o mesmo contorno dos secundários, e a nota "Indisponível por enquanto — entre por e-mail e senha." Clicar mostra um aviso curto; não abre popup, não leva a erro técnico. O botão não fica escondido nem desabilitado sem explicação — a ausência é declarada.

## State Patterns

| Superfície | Carregando | Vazio | Erro de campo | Erro do sistema | Sem rede |
|---|---|---|---|---|---|
| Landing | Só a moldura e o logotipo; nenhum esqueleto pulsante | — | — | — | A página é servida pelo servidor; com a rede de volta, recarregar devolve tudo. O botão não promete carregamento |
| Entrada | botão com espera e `aria-busy`; campos em leitura | — | texto sob o campo, foco no primeiro; no WhatsApp: "Faltam dígitos: informe DDD e número." ou "Este número não parece um WhatsApp." | "Não conseguimos criar sua conta agora. Tente outra vez." | "Sem conexão. Seus dados continuam aqui." |
| Falta o WhatsApp | cartão "Falta o seu WhatsApp" com o campo vazio, depois do login por Google | — | mesmo texto da entrada | igual à entrada | igual à entrada |
| Composição | total "calculando"; serviços com preço já pintados e a ponte da consulta | sem livro e sem serviço: "Escolha a criação do livro ou ao menos um serviço." Zero serviços com livro: "Só a criação do livro · R$ 147,90" | — (escolha livre) | "Não conseguimos recalcular o total agora. O valor anterior continua na tela e o pedido usará o valor gravado." | "Sem conexão. Sua escolha fica aqui e o total é confirmado quando voltar." |
| Serviços a consultar | lista com as oito linhas; barra "0 serviços escolhidos" | "Escolha ao menos um serviço para continuar." Nenhuma consulta criada | — (escolha livre) | "Não foi possível carregar os serviços agora. Tente outra vez." | A escolha fica; "Fazer consulta" desabilitado até a rede voltar |
| Consulta recebida | data, serviços e "a combinar" | — | — | — | O recibo já está na base; reabrir não duplica a consulta |
| Aguardando | número, valor, composição e Pix pintados juntos | não existe | — | "Não conseguimos registrar seu aviso agora. Tente outra vez — seu pagamento não foi afetado." | mesma frase, botão volta ativo |
| Lista | três fichas em esqueleto | "Nenhum pedido por aqui ainda." | — | linha em erro com "tentar de novo" | fichas em cinza |

### Estados da composição

| Estado | Gatilho | Número | Botão "Criar pedido" |
|---|---|---|---|
| `compondo` | conta criada, nenhuma simulação | base | ativo |
| `simulando` | serviço ou base marcado/desmarcado | último confirmado + "a confirmar…" | desabilitado, com o motivo em `aria-describedby` |
| `confirmado` | resposta do servidor | novo total | ativo |
| `so_servicos` | base desmarcada, ao menos um serviço | soma dos serviços | ativo, com "Total parcial · só serviços" |
| `pedido_vazio` | base e serviços desmarcados | R$ 0,00 | desabilitado, com a nota do que falta |
| `simulacao_falhou` | erro ou tempo esgotado | último confirmado | ativo + "Recalcular" |
| `servico_indisponivel` | a criação recusou um item | total recalculado | ativo, com o nome do serviço que saiu |
| `total_divergente` | a criação gravou outro total | valor gravado | substituído por "Seguir com este total" |
| `pedido_criado` | criação respondeu | valor gravado | ausente; entra o Pix |
| `cancelado` | cancelou antes de pagar | — | "Começar outro pedido" |

**Uma resposta pinta tudo.** Cada mudança invalida a simulação anterior; só a resposta da última escolha pinta o número e os preços das linhas, juntos. Não há soma no browser, nem preço guardado entre simulações, nem Pix com o número simulado.

**Storyboard K.** `K0` formulário vazio com foco no nome · `K1` "Criando conta…" · `K2` filete cresce em 180 ms, `conta-ok` e composição entram, criação do livro marcada e total R$ 147,90 · `K3` serviço marcado, total "a confirmar…", criar indisponível · `K4` total confirmado R$ 341,90, criar ativo · `K5` "Criando pedido…", composição bloqueada · `K6` ficha do pedido e Pix com o valor gravado · `K7` total divergente com as duas saídas · `K8` erro sob o campo e botão ativo outra vez. Com `prefers-reduced-motion`, os passos aparecem direto.

**Storyboard C.** `C0` ponte fechada no fim da composição · `C1` lista das oito, zero selecionado e botão desabilitado · `C2` duas caixas marcadas, "2 serviços escolhidos" e o botão habilitado · `C3` "A registar…", caixas bloqueadas · `C4` "Consulta recebida", data, etiquetas e "a combinar" · `C5` "Pedir outra consulta", lista vazia com a nota da consulta anterior · `C6` erro de envio com a escolha intacta. Com `prefers-reduced-motion`, os passos aparecem direto.

**Expurgo (CAP-9 / INV-9), por silêncio.** Nenhuma contagem, nenhuma frase de exclusão. Depois dos 90 dias, o login responde "Não encontramos um pedido em análise. Crie outro quando quiser." e o mesmo e-mail pode criar conta nova, limpa. Nunca aparece "conta excluída" nem código de erro.

**Sessão.** Sessão expirada devolve à entrada com o e-mail preenchido e a escolha no URL. Duas abas não duplicam pedido: quem cria primeiro fecha a outra, que mostra "Você já tem um pedido pendente. Continuar com ele?". Senha redefinida noutro dispositivo derruba as sessões antigas.

## Interaction Primitives

- **Envio sem surpresa:** cada botão desabilita e troca o rótulo ("Criando conta…", "Criando pedido…"); nada some até a resposta chegar.
- **Seleção sem promessa:** marcar não mexe no dinheiro. O número só se move com a resposta do servidor, e "Criar pedido" espera por ela.
- **Ordem do aviso:** na página de aguardando, o clique em "Já fiz o pagamento" grava a fila do admin **antes** do webhook — a mesma regra do sistema.
- **Copiar:** cada alvo tem o seu botão, e o aviso é do botão, por alvo. No próprio botão, «Chave copiada» ou «Código copiado» por **2,8 s**, e depois o rótulo volta a "Copiar chave" ou "Copiar código"; a falha diz "Falhou · copie manualmente" e deixa o texto do alvo selecionado. O aviso é um `role="status"` com o texto fora do botão, ligado ao alvo pelo nome acessível ("Copiar a chave Pix" / "Copiar o código Pix completo"); o botão não desabilita durante o aviso, porque copiar é repetível e a segunda tentativa tem de continuar acessível. Sem toast: a ação é local. A mesma regra vale para o link público do livro, com o aviso "Link copiado".
- **A chave Pix em dado, não em texto corrido.** A chave aparece em `{typography.mono-display}` (26–34 px, `clamp`), com quebra de palavra, e o código copia e cola em `{typography.mono-small}` cortado a duas linhas visíveis. A chave é o dado que a pessoa vai copiar: tem de ler-se inteira no telemóvel sem rolagem horizontal.
- **Google:** clique só explica. Nunca um `window.open` vazio.
- **Sair:** encerra a sessão e volta à entrada, sem confirmação — é reversível e barato. A composição não é guardada sem sessão.
- **Consulta sem surpresa:** o botão conta os serviços no próprio nome e não mostra valor. A consulta é gravada antes do aviso; se o aviso falhar, o cliente não vê diferença. Uma segunda consulta nunca substitui a primeira.

## Accessibility Floor

| Requisito | Como se cumpre |
|---|---|
| Contraste | herdado do sistema: 15:1 tinta/papel; vermelho de texto 6,28:1 e nunca sozinho como informação |
| Teclado | formulário em ordem natural, bandeiras alcançáveis, caixas de serviço por espaço, foco visível de 2 px |
| Leitor de tela | rótulos ligados por `for`/`id`; erros em `role="alert"`; pedido criado e total por `role="status"` `aria-live="polite"` `aria-atomic="true"`, uma vez por resposta |
| Nome acessível do serviço | inclui o preço: "Design de capa e contra-capa, R$ 97,00"; a base diz "Criação do livro, R$ 147,90" |
| Consulta | `<fieldset>` com `<legend>` "O que você quer consultar"; cada linha é uma caixa com nome e descrição, sem preço. O botão diz "Fazer consulta · 2" e a contagem é `role="status"` |
| Foco | primeiro erro ao falhar; título do destino depois do login; título do `total-divergente` ao abrir e origem ao fechar |
| Zoom 200% | uma coluna até 728 px, sem rolagem horizontal; a chave Pix quebra de palavra em vez de cortar caracteres |
| Alvo | mínimo de 44×44 px nos botões de bandeira (bandeira decorativa `aria-hidden` de 16×11 px) e mínimo de 44 px de altura nos botões (incluindo quieto), ligações secundárias, ponte e linhas de serviço |
| Copiar | aviso por alvo em `role="status"` por 2,8 s, com o botão sempre ativo e o texto copiado completo, nunca o truncado |
| Movimento | respeita `prefers-reduced-motion` |

## Key Flows

### Fluxo 0 — chegar por um link · E01-REQ-55, OKR-1, OKR-2

1. Ana recebe por WhatsApp um link da editora e abre `/`, sem sessão e no telemóvel.
2. Lê o título, a frase e o prazo: blueprint em até 24h depois das 22 respostas, livro em até 48h depois da aprovação.
3. Vê o total parcial de R$ 147,90 e a nota "Criação do livro · serviços à parte": sabe quanto custa começar e que os serviços são a parte.
4. **Climax:** clica "Começar o meu pedido →"; chega a `/entrar` com o formulário à vista e o destino guardado a apontar à entrada, não a uma rota que ainda não existe.
5. Se escolher outra bandeira, o documento passa a dizer `en` ou `es` e as mesmas quatro peças ficam na mesma ordem, no mesmo sítio.

*Falha:* sem rede → a página é servida pelo servidor e o botão não promete carregamento; ao recuperar a rede, recarregar devolve a mesma página. *Já tem conta:* "Já tenho conta" leva ao mesmo `/entrar`, sem texto a diferenciar as duas portas.

### Fluxo 1 — primeira compra, na mesma página · CAP-1, CAP-2, AD-19

1. Ana chega da landing e vê o formulário.
2. Preenche nome, e-mail e senha; o botão mostra "Criando conta…".
3. O formulário vira "Conta criada", o filete cresce e a composição entra com a criação do livro marcada e o total parcial de R$ 147,90.
4. Marca "Design de capa e contra-capa" e "ISBN": as caixas mudam, o total entra em "a confirmar…", "Criar pedido" espera.
5. **Climax:** o total é R$ 341,90 e ela clica "Criar pedido e ver o Pix".
6. A ficha do pedido mostra `#0001`, "Criação do livro + 2 serviços" e "R$ 341,90 gravados em 11/12"; o Pix entra com o mesmo valor e a composição.
7. Toca "Copiar chave": o botão diz «Chave copiada» por 2,8 s e volta a "Copiar chave"; a chave está no app do banco em `{typography.mono-display}`.
8. Paga, anexa o comprovante (opcional) e confirma o aviso.

*Falha:* e-mail já usado → erro sob o campo com atalho "Entrar"; nada do que foi digitado se perde. Serviço que saiu do catálogo → nome + total recalculado. Total gravado diferente → passo de divergência, nunca Pix silencioso. Cópia recusada pelo navegador → "Falhou · copie manualmente", com o texto selecionado.

### Fluxo 1b — mudar de ideias antes de criar · AD-19

1. Ana desmarca "Design de capa e contra-capa": o total volta a "a confirmar…" e depois a R$ 244,90.
2. Desmarca a **criação do livro**: o total entra em "a confirmar…" e volta a R$ 97,00, com "Total parcial · só serviços".
3. Desmarca o ISBN: R$ 0,00, "Criar pedido" desabilitado e "Escolha a criação do livro ou ao menos um serviço para continuar."
4. Remarca a criação do livro: "Só a criação do livro · R$ 147,90" — seguir é permitido.
5. Fecha a aba e volta pelo mesmo URL: a escolha está lá, sem pedido criado.
6. Nada disto gravou uma linha em `pedidos` nem em `pedido_itens`.

### Fluxo 1c — quem já tem o livro · AD-19

1. Ana leu os preços na landing e cria a conta.
2. Na composição, **desmarca a criação do livro**; o total vira "a confirmar…" e volta com "Total parcial · só serviços".
3. Marca capa e ISBN: R$ 194,00.
4. **Climax:** a lista congelada abre com "Criação do livro — não incluída", segue com os dois serviços e fecha em R$ 194,00; a nota diz que não há formulário nem blueprint.
5. Paga e avisa. Em `/pedido/{id}`, a página diz que a editora entrega os serviços um a um, com o prazo de cada um contado da confirmação, e que o andamento fica no pedido.

### Fluxo 1d — pedir orçamento para um serviço sem preço · AD-22

1. Na composição, Ana lê a ponte e clica "Ver os oito serviços e fazer consulta →".
2. `/consultar` mostra as oito linhas com nome e descrição. Não há preço, total nem Pix.
3. Marca "Sinopse" e "Produção de áudio trailer": a barra diz "2 serviços escolhidos" e o botão "Fazer consulta · 2".
4. **Climax:** clica no botão; ele vira "A registar…" e as caixas bloqueiam. O servidor grava a consulta e a linha de aviso na mesma transação.
5. A página vira "Consulta recebida": data, os dois serviços, "Valor: a combinar", "Prazo: a combinar" e "A equipe entra em contato pelo WhatsApp".
6. "Pedir outra consulta" volta à lista vazia com a nota "Sua consulta de 12/12 está com a equipe." — uma segunda consulta é permitida e não altera a primeira.

*Falha do aviso:* o cliente vê o mesmo "Consulta recebida"; o painel do E05 mostra "aviso aos admins · falhou" e "reenviar". *Falha da RPC:* nada é gravado, a escolha fica e o ecrã diz "Não foi possível registar a consulta. Sua escolha continua aqui; tente outra vez." *Sem sessão:* o clique leva a `/entrar`, com os ids na URL e a escolha de volta depois do login.

### Fluxo 1e — o pacote de três plataformas · AD-19

1. Ana marca "Publicação em três plataformas" no grupo Pacotes.
2. A linha mostra **R$ 247,00** com a etiqueta "pacote"; nenhuma plataforma é marcada por baixo.
3. O total passa a **R$ 491,90** com a base e a capa, uma linha por item.
4. Se também marcar "Publicação em outras plataformas", são duas linhas: R$ 247,00 e R$ 97,00. O ecrã não soma plataformas nem sugere duplicação.

### Fluxo 2 — voltar horas depois · CAP-1, CAP-7

1. Ana abre `/entrar`; vê "Você tem um pedido em análise".
2. Entra com e-mail e senha.
3. **Climax:** cai na **página separada** de aguardando pagamento, só o bloco de pagamento, com a composição congelada.
4. Lê "Valor gravado na criação · não muda depois" e vê a hora do aviso; se ainda não avisou, o botão continua ali.

### Fluxo 3 — o link não abre a porta · CAP-1

1. Luís confirma o pagamento; o n8n manda o link por WhatsApp.
2. Ana abre `/pedido/{id}` sem sessão.
3. O sistema guarda o destino e leva à entrada.
4. Depois do login, ela volta **ao pedido**, não à lista.

### Fluxo 4 — esqueci a senha · CAP-1 (salvos)

1. "Esqueci minha senha" abre o painel lateral.
2. Ela digita o e-mail e lê "Se existir conta com este e-mail, o link chega em instantes."
3. O link abre `/entrar/redefinir?token=` com dois campos.
4. Ao salvar, entra direto no pedido pendente ou na composição.

A frase do passo 2 é idêntica exista ou não a conta: não se confirma e-mail alheio.

### Fluxo 5 — primeiro acesso do admin · "Salvos"

O admin semeado por `.env.local` entra com a senha provisória e cai em `/admin/primeiro-acesso`. Nenhuma outra rota do admin abre antes da troca. Depois, o painel normal.

## Voice and Tone

| Faça | Não faça |
|---|---|
| "Sua história já esperou demais." | "Bem-vindo à plataforma de pedidos" |
| "A editora publica o seu livro: criação completa, capa e publicação, com Pix e sem sair da plataforma." | "O scaffold está de pé. A entrada chega com o E01." |
| "Blueprint em até 24h depois das 22 respostas. Livro em até 48h depois da aprovação." | "Entrega em tempo recorde!" |
| "Total parcial · {preco} · criação do livro" | "A partir de R$ 147,90" |
| "Começar o meu pedido →" | "Continuar" |
| "Seu pedido começa aqui" | "Bem-vindo à plataforma de pedidos" |
| "Escolha os serviços que quiser. Pode seguir sem nenhum." | "Selecione os complementos desejados" |
| "Total parcial · R$ 341,90 · calculado no servidor às 09:24" | "Total: R$ 341,90*" |
| "Total parcial · só serviços · R$ 194,00" | "Total: R$ 194,00*" |
| "O valor do Pix é o que fica gravado na criação do pedido." | "Preço final sujeito a alteração" |
| "Sem criação do livro: não há formulário de 22 perguntas nem blueprint." | "Pedido sem livro" |
| "Serviços a consultar: peça um orçamento à parte, sem preço fechado." | "Serviços indisponíveis" |
| "Publicação em três plataformas · R$ 247,00 · pacote" | "3 × R$ 97,00 = R$ 291,00" |
| "Consulta recebida. A equipe entra em contato pelo WhatsApp para combinar o valor e o prazo." | "Em breve entraremos em contato." |
| "A consulta não tem valor fechado." | "Valor: R$ 0,00" |
| "O total ficou R$ 361,90 em vez de R$ 341,90." | "Erro de preço" |
| "Você tem um pedido em análise" | "Status: PENDING_PAYMENT" |
| "Continuar com Google · indisponível por enquanto" | "Google OAuth (em breve)" |
| "Não encontramos um pedido em análise. Crie outro quando quiser." | "Conta expirada (erro 403)" |
| "E-mail ou senha não conferem." | "Senha incorreta" |
| «Chave copiada» / «Código copiado» | "Copiado" |

Três línguas com a mesma estrutura; nenhuma frase cresce mais que 30% na tradução. As strings nascem no catálogo do E01 (CAP-8). A landing é o caso mais sensível: é a primeira frase que o autor lê, e o título e a frase vão revistos por língua, não traduzidos ao pé da letra — o idioma muda, o mesmo sítio do botão não.

### As três línguas da landing

O texto abaixo é o que a história 1.4 põe no catálogo (chaves `landing.*`, em `lib/i18n`) e o que a mesma página mostra em cada bandeira. O preenchimento de `{preco}` é o mesmo de `reais()`: `R$ 147,90` em português, `R$ 147.90` em inglês e espanhol.

| Peça | PT (original) | EN | ES |
|---|---|---|---|
| `landing.rotulo` | Editora LUS · pedido de livro | Editora LUS · book order | Editora LUS · pedido de libro |
| `landing.titulo` | Sua história **já esperou demais.** | Your story has **waited long enough.** | Tu historia **ya esperó demasiado.** |
| `landing.frase` | A editora publica o seu livro: criação completa, capa e publicação, com Pix e sem sair da plataforma. | The publisher brings out your book: full creation, cover and publishing, paid by Pix inside the platform. | La editorial publica tu libro: creación completa, portada y publicación, con Pix y sin salir de la plataforma. |
| `landing.prazo` | Blueprint em até 24h depois das 22 respostas. Livro em até 48h depois da aprovação. | Blueprint within 24h after the 22 answers. Book within 48h after approval. | Blueprint en hasta 24h después de las 22 respuestas. Libro en hasta 48h después de la aprobación. |
| `landing.total.rotulo` | Total parcial | Partial total | Total parcial |
| `landing.total.nota` | Criação do livro · serviços à parte | Book creation · services separate | Creación del libro · servicios aparte |
| `landing.cta` | Começar o meu pedido → | Start my order → | Empezar mi pedido → |
| `landing.entrar` | Já tenho conta | I already have an account | Ya tengo cuenta |

## Decisões registadas

| Data | Decisão | Porquê | O que muda |
|---|---|---|---|
| 2026-12-14 | A **Endpoint Cover de `/`** entra no contrato: título, frase do que a plataforma faz, prazo de 24h e 48h, total parcial de R$ 147,90 na tipografia do total parcial e um botão para `/entrar`, nas três línguas do catálogo | A história 1.4 (E01-REQ-55) não podia ser construída sem a frase; a auditoria chamou-lhe o primeiro bloqueio. A frase que existia em `/` falava de scaffold | IA passa de nove para dez superfícies; `landing` em Component Patterns; Fluxo 0; linha na matriz de estados; linha em Voice and Tone; preço na linha do `total-parcial` |
| 2026-12-14 | **Preço na landing:** o R$ 147,90 aparece como o total parcial mostra — mono, caixa tabular, sem símbolo de "mono sem ser dado" nem selo de servidor — e não como "a partir de" | O preço de entrada tem de bater certo com o primeiro total que a conta aberta mostra; a única matemática nova na página seria uma promessa a menos | `landing.total.*`; a nota "Criação do livro · serviços à parte" diz que os serviços são a soma, para o número não parecer preço fechado do livro |
| 2026-12-14 | **Aviso de cópia:** 2,8 s, feedback por alvo («Chave copiada» / «Código copiado»), `role="status"` com o texto fora do botão, botão sempre ativo | O `DESIGN.md` fixa-o em `copy-button`; o desenvolvimento ainda tem "Copiado" a 1,6 s num botão partilhado, e este documento repetia essa leitura. Copiar é repetível: desabilitar durante o aviso bloqueia a segunda tentativa | Primitiva **Copiar** reescrita; a chave e o código passam a ter um botão cada (`DESIGN.md`, `pix-code`); o `EXPERIENCE.md` do sistema e a história 1.5 passam a ler o mesmo contrato |
| 2026-12-14 | **A chave Pix em `{typography.mono-display}`** (o DESIGN ganha), não em "mono" | Era ambíguo, e a única leitura inicial possível não era a do token; a história 1.5 já segue o DESIGN e a prova desenhava a 17–21 px, abaixo do token | `pix` em Component Patterns, **Pix em duas casas**, primitiva de cópia e piso de acessibilidade (quebra de palavra, sem rolagem horizontal) |
| 2026-12-14 | **Chrome da landing:** logotipo (→ `/entrar`), bandeiras e tema, sem "Espaço do autor" nem nome; o salto "Ir para o conteúdo" continua a ser o primeiro foco | O rótulo de espaço não se justifica a quem ainda não tem espaço; o logotipo é o único caminho para a conta de quem já é cliente; o salto vale em todas as rotas | IA — Chrome; IA — o caminho da landing; linha da landing na matriz de estados |

**Porque estas decisões ficam aqui e não no `DESIGN.md`.** O aviso de 2,8 s e a chave em `mono-display` já estão no DESIGN: este documento só passa a concordar. A frase da landing, o preço de entrada e o chrome da `/` são decisões de experiência, não de aparência, e por isso vivem neste contrato até ao `ux-system` quando uma segunda superfície pública precisar delas.
