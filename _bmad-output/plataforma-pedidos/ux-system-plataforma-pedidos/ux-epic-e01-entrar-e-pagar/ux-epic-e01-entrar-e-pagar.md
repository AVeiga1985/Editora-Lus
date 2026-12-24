---
title: "UX do Epic E01 — Entrar e pagar (Editora LUS)"
template: ux-epic
label: "Epic UX Design"
version: 1.6.0
description: "Epic UX design for E01: inherits the initiative DESIGN.md; defines the public landing with the publisher's line, the 24h and 48h promise and the way into the entry, the entry with the WhatsApp field, the Google completion screen, the client profile page, the public catalogue, the optional book creation, the package as one catalogue line, the separate consultation surface for services without price, the server-side partial total, the frozen Pix, and the payment notice."
agents: [bmad-agent-ux-designer]
companions: [EXPERIENCE.md]
facilitation_order: [context-and-inherited-system, screens-and-ia, flows-and-journeys, states-and-edge-cases, component-and-visual-deltas, microcopy-and-accessibility, mockups-and-visual-references, system-impact-and-deferred, open-questions]
guidance: C:\Dados\Marketi9\Projetos\EditoraLus\Editora-Lus/.agents/skills/bmod-method/doc-templates/guidance-method.md
rubric: C:\Dados\Marketi9\Projetos\EditoraLus\Editora-Lus/.agents/skills/bmod-method/doc-templates/rubric-ux.md
status: final
created: "2026-12-10"
updated: "2026-12-13"
mode: freeform
view: offer
sources:
  - ../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - ../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - ../ux-system-plataforma-pedidos/DESIGN.md
  - ../ux-system-plataforma-pedidos/EXPERIENCE.md
  - ../formulario-blueprint-22-perguntas.md
  - ../../../brief-plataforma-blueprint.md
  - ../../../doc/mesa-design-system.html
---

# UX do Epic E01 — Entrar e pagar (Editora LUS)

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

O [E01 do PRD](../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#e01-entrar-e-pagar) entrega ao cliente autor o caminho da landing até o aviso de pagamento: conta (e-mail e senha, Google, recuperação de senha), a escolha de serviços complementares, Pix e aviso de pagamento, e o pedido passa a existir como "em análise". A fundação deste epic — autenticação, RLS por papel, modelo de pedido, catálogo de textos e expurgo de 90 dias — é de arquitetura; aqui só o que o cliente vê e faz.

A revisão de 2026-12-11 resolveu a [questão aberta do ticket](../tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md) "onde a escolha de serviços aparece no checkout" e pôs a superfície de acordo com o [spine](../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md), **AD-19** (total = criação do livro mais os serviços escolhidos, calculado e congelado na criação) e **AD-20** (cancelamento só antes do pagamento).

A revisão de 2026-12-12 tornou a **criação do livro opcional** (quem já tem o livro compra só serviços), tornou o **catálogo público** (a landing mostra nome, descrição e preço antes da conta) e deixou **oito serviços sem preço** fora do checkout. Recebeu também a entrega manual dos serviços no painel, com o prazo de cada um a contar da confirmação do pagamento — o E01 só promete o que o E05 vai operar.

A revisão de 2026-12-13 fechou o que essa versão deixou em suspenso: **os oito serviços sem preço deixam de ser linhas mortas no checkout e passam a uma superfície própria, a consulta** (pedido de orçamento, não pedido pago, AD-22); **"Publicação em três plataformas" deixa de ser uma soma e passa a ser uma linha do catálogo com o preço de R$ 247,00 já com desconto** (AD-19); e o painel do E05 ganha as superfícies de **Consultas** e **Catálogo** (AD-23), que este ticket apenas cita no impacto de sistema.

Esta revisão (2026-12-14) vem da auditoria de frontend e fecha três frentes. **A landing `/` passa a ser superfície deste epic**: a Endpoint Cover vive em [`EXPERIENCE.md#landing--a-porta-de-entrada-em-`](./EXPERIENCE.md), com a frase da editora, o prazo de 24h e 48h, o preço de entrada na linha do total parcial e um botão para `/entrar` (história 1.4). As duas contradições entre o `EXPERIENCE.md` e o `DESIGN.md` fecham a favor do DESIGN, e ficam registadas em [`EXPERIENCE.md#decisões-registadas`](./EXPERIENCE.md): o **aviso de cópia dura 2,8 s com feedback por alvo** e a **chave Pix usa `{typography.mono-display}`**. Os pedidos de linguagem da entrada e da consulta foram alinhados à voz e ao código que existem.

| Herda de | O que já está decidido e não se redesenha aqui |
|---|---|
| [ux-system DESIGN.md](../ux-system-plataforma-pedidos/DESIGN.md) | Tokens MESA (papel, tinta, uma intervenção vermelha por tela), tipografia Fraunces + IBM Plex Mono, logotipo por modo, componentes `pix`, `qr`, `pix-code`, `copy-button`, `comprovante`, `comp`, `dialog`, `upload` |
| [ux-system EXPERIENCE.md](../ux-system-plataforma-pedidos/EXPERIENCE.md) | Acesso fechado até a confirmação, três vias de pagamento, comprovante opcional, fila gravada antes do webhook, voz da editora, piso de acessibilidade |
| [AD-19 do spine](../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md#ad-19--o-total-é-a-criação-do-livro-mais-os-serviços-escolhidos-congelado-na-criação) | Base **opcional** mais serviços, preços relidos do catálogo no servidor, total parcial por `app.pedido_simular`, total e itens imutáveis depois da criação |
| [AD-20 do spine](../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md#ad-20--o-cliente-cancela-antes-do-pagamento-e-abre-outro-pedido) | Cancelamento só antes do pagamento; um pedido cancelado não recebe blueprint |
| [AD-22 do spine](../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md#ad-22--o-pedido-de-consulta-é-um-objeto-próprio-fora-do-pedido-pago) | A consulta é `consultas` + `consulta_itens`, exige sessão e ao menos um serviço da secção `consulta`; não tem preço, total, Pix, estado de pedido nem relatório mensal |
| [PRD, jornadas](../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#journeys) | UJ-1 (comprar e entrar) e UJ-5 (operar o dia), no trecho que toca a conta e o Pix |
| [UX audit R1](../../tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md#r1--a-porta-de-entrada-critical) | A porta de entrada: `/` diz o que a plataforma faz e leva a `/entrar`, salto para o conteúdo, língua do documento e 404 na língua escolhida (E01-REQ-55 a E01-REQ-58, história 1.4) |
| [UX audit R2](../../tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md#r2--o-pix-chega-inteiro-critical) | O Pix inteiro: QR, chave em `mono-display` e aviso de cópia por alvo de 2,8 s (E01-REQ-59 a E01-REQ-61, história 1.5) |

`DESIGN.md` deste epic **não existe e não é criado**: nenhum token novo, nenhuma componente de aparência nova. Tudo o que muda é composição e comportamento, e mora em [`EXPERIENCE.md`](./EXPERIENCE.md).

### Decisões do dono do produto para este epic

| Tema | Decisão | Consequência na tela |
|---|---|---|
| Entrada | **A página de cadastro mostra o checkout inteiro na mesma página.** Quem cria a conta desce para a escolha de serviços e só depois para o Pix | Uma tela (`/entrar`) com três momentos: formulário, composição e pagamento, sob o mesmo filete |
| Landing | **A `/` fala ao autor e leva à entrada.** Título, uma frase do que a plataforma faz, o prazo de 24h e 48h, o preço de entrada e um botão para `/entrar`; todo o texto no catálogo, nas três línguas | Uma superfície nova fora do chrome do cliente, com o total parcial ({preco}) em `{typography.mono-display}` e nenhum texto que fale ao construtor |
| Serviços | **O cliente escolhe zero, um ou vários serviços complementares antes de criar o pedido** (AD-19) | Bloco de composição entre a conta e o Pix; escolher não grava nada |
| Criação do livro | **É opcional.** Quem já tem o livro tira a base e compra só serviços; o pedido exige ao menos um item, de livro ou de serviço | A base é a primeira caixa do bloco, marcada por omissão; desmarcá-la recalcula o total e muda o resumo |
| Catálogo | **É público desde a v1.** A landing mostra nome, descrição e preço de cada serviço antes de haver conta | A entrada não esconde preço; a conta serve para o pedido ter dono, não para abrir o catálogo |
| Serviços sem preço | **Saem do checkout.** Os oito serviços sem preço — sinopse, materiais de divulgação, áudio trailer, audiobook, tradução e os três pacotes — não aparecem na lista do pedido; vivem em "Serviços a consultar", onde o cliente escolhe um ou mais e carrega em "Fazer consulta" | Uma segunda superfície (`/consultar`), ligada por uma ponte no fim da composição. A consulta não tem preço, total, Pix nem número de pedido; é um pedido de orçamento que cai no painel e avisa os admins por WhatsApp (AD-22) |
| Pacote | **"Publicação em três plataformas" é uma linha do catálogo com o preço de R$ 247,00 já com desconto.** Não é a soma de três plataformas | Uma caixa, a etiqueta "pacote" e o preço final; nada de "poupa R$ 44,00" nem de três linhas somadas. O benefício vive na descrição do catálogo |
| Aviso da consulta | **A consulta é gravada antes do aviso.** Se o webhook falhar, o cliente continua a ver "Consulta recebida"; o painel é que mostra a falha e permite reenviar | Sucesso do cliente não depende do WhatsApp; o estado de aviso é operação, não promessa. A consulta existe na base e o painel a mostra mesmo sem aviso (AD-22) |
| Segunda consulta | **É permitida.** Cada consulta é um objeto próprio, com a sua data e os seus serviços; a nova não substitui nem altera a anterior | Ao voltar à lista, uma nota diz que a consulta anterior está com a equipe; a seleção começa vazia e o cliente pode pedir outra |
| Entrega dos serviços | **É passo manual do admin no painel**, com o prazo de cada serviço contado da confirmação do pagamento (E05) | O E01 não promete data por serviço; diz que cada prazo conta da confirmação e que o andamento fica no pedido |
| Total | **O total parcial é calculado no servidor e o Pix mostra só o valor gravado na criação** | Linha de total com o selo "calculado no servidor"; o número simulado nunca é reaproveitado como valor do Pix |
| Retorno | **Quem volta faz login e cai numa página de "aguardando pagamento" separada** | Rota própria (`/pedido/{id}` em estado pendente), sem formulário de entrada ao lado |
| Conta sem pedido | **Conta criada e composição abandonada não criam pedido** | Ao voltar, `/entrar` reabre a composição com a mesma conta e a escolha restaurada pelo URL |
| Link do WhatsApp | **O link nunca abre sessão.** Sempre há login antes, mesmo com o link na mão | Nenhum token mágico na URL; o link leva à entrada |

### O que o epic cobre do PRD e do spine, citado

| Requisito citado | Handle | Onde aparece aqui |
|---|---|---|
| CAP-1 — conta: e-mail e senha, Google, recuperação | conta | `## Screens and IA`, `## Flows and journeys` |
| CAP-2 — pedido pago | pedido | `## Screens and IA`, `## Flows and journeys` |
| CAP-7 — estado | estado | `## States and edge cases` |
| CAP-8 — idioma | idioma | `## Microcopy and accessibility` |
| CAP-9 — expurgo aos 90 dias | expurgo | `## States and edge cases` |
| AD-19 — o total é a criação do livro (opcional) mais os serviços escolhidos | preco | `### A composição do pedido`, `## Flows and journeys`, `## States and edge cases` |
| AD-20 — cancelamento só antes do pagamento | cancelamento | `### A composição do pedido`, `## Open questions` |
| E01-REQ-55 a E01-REQ-58 — a porta de entrada (R1) | landing | `## Screens and IA`, `### A landing`, `## Flows and journeys` |
| E01-REQ-59 a E01-REQ-61 — o Pix inteiro (R2) | copiar | `### A landing` (chave e cópia), `## Component and visual deltas`, `## Microcopy and accessibility` |

**As três línguas da landing.** O texto das quatro peças está escrito em PT, EN e ES em [`EXPERIENCE.md`](./EXPERIENCE.md), secção `### As três línguas da landing`, com as chaves `landing.*` e o `{preco}` formatado por `reais()` em cada língua. Nenhuma frase cresce mais que 30% entre línguas, e o botão continua no mesmo sítio.

## Screens and IA

Dez superfícies. Nenhuma reusa o layout do Espaço do autor confirmado: a entrada é uma página só, com a composição e o Pix aparecendo no fim quando a conta nasce. A primeira, "Landing", é a única que se lê sem conta e fora do chrome do cliente. A oitava, "Serviços a consultar", é a única que não termina em pedido.

| Superfície | Rota | Sessão | Regra |
|---|---|---|---|
| Landing | `/` | não | O que a plataforma faz, o prazo de 24h e 48h, o total parcial ({preco}) e um botão para `/entrar`; fora do chrome do cliente (E01-REQ-55 a E01-REQ-58) |
| Entrada | `/entrar` | opcional | Cadastro e login no mesmo formulário; criada a conta, a composição entra **abaixo** e o Pix só depois de o pedido existir |
| Complemento do cadastro | `/completar-cadastro` | obrigatória | Só para conta criada por Google com o perfil incompleto; nome, sobrenome e WhatsApp, todos obrigatórios; bloqueia todas as outras rotas do cliente até gravar |
| Perfil | `/perfil` | obrigatória | O próprio nome, sobrenome, WhatsApp e língua, editáveis; o e-mail em leitura. A única saída para corrigir um dado do cadastro |
| Serviços a consultar | `/consultar` | opcional para ler; obrigatória para enviar | Lista os oito serviços sem preço, com nome e descrição. A seleção e o botão "Fazer consulta" exigem sessão; sem sessão, o clique leva a `/entrar?destino=/consultar` e a escolha volta pela URL |
| Recuperar senha | `/entrar/recuperar` | não | Painel lateral sobre a entrada, um nível de modal |
| Redefinir senha | `/entrar/redefinir?token=` | não | Tela própria; token inválido volta à entrada com aviso |
| Aguardando pagamento | `/pedido/{id}` | obrigatória | Só o pagamento: composição congelada, Pix do total gravado, aviso. Sem formulário de entrada ao lado |
| Lista de pedidos | `/pedidos` | obrigatória | Uma ficha por pedido, com situação, total e data |
| Primeiro acesso do admin | `/admin/primeiro-acesso` | admin | Bloqueia o resto do admin até a senha provisória ser trocada |

A **landing** é superfície deste epic desde 2026-12-14 (E01-REQ-55, história 1.4): a Endpoint Cover está em [`EXPERIENCE.md`](./EXPERIENCE.md), secção `landing`. O contrato que o E01 assume continua a ser o de que o preço lido lá é exatamente o que a composição mostra, e o de que todo o serviço sem preço lido lá abre `/consultar` em vez de uma caixa desabilitada. A landing não tem preço próprio nem lista paralela; para os oito sem preço, ela diz "a consultar" e aponta a superfície.

**Chrome.** Logotipo por modo, rótulo "Espaço do autor", bandeiras de idioma e tema. O nome de quem tem sessão substitui o rótulo de espaço quando a pessoa já entrou e continua a abrir `/perfil`. *(Emenda E06, 2026-12-24: com sessão ativa, o chrome do cliente exibe a linha de abas «Meus pedidos · Falar com Suporte» com `aria-current="page"` na rota ativa; o modo público permanece sem abas.)* A landing é a exceção: logotipo (que leva a `/entrar`), bandeiras e tema, sem rótulo de espaço e sem nome; o salto "Ir para o conteúdo" é o primeiro foco em todas as rotas.

**Destino guardado.** Qualquer rota protegida aberta sem sessão leva a `/entrar` e devolve a pessoa ao mesmo ponto depois do login. O link do WhatsApp é só mais um caso disso — **o link nunca carrega credencial nem abre sessão**.

**Retomar sem pedido.** `/entrar` com sessão e sem pedido pendente abre direto na composição, com a mesma conta; com sessão e pedido pendente, redireciona para `/pedido/{id}`. Nunca há dois pedidos pendentes para a mesma conta.

### A landing

A primeira frase que o autor lê, e a única que não depende de conta. Seis peças numa coluna de 720 px: o rótulo "Editora LUS · pedido de livro", o título "Sua história já esperou demais.", a frase "{A editora} publica o seu livro: criação completa, capa e publicação, com Pix e sem sair da plataforma." e o prazo "Blueprint em até 24h depois das 22 respostas. Livro em até 48h depois da aprovação." Abaixo, o total parcial **{preco}** com a nota "Criação do livro · serviços à parte" e o botão **"Começar o meu pedido →"**, que leva a `/entrar`; "Já tenho conta" leva ao mesmo sítio.

- **O preço usa o formato do total parcial:** mesmo filete de 2 px, rótulo mono, número em `{typography.mono-display}` tabular. Não há selo "calculado no servidor" porque não há conta: é o preço de entrada, e bate certo com o primeiro total que a entrada mostra.
- **O prazo é a régua de 24h e 48h da ficha, declarada uma vez.** Sem cronômetro, sem "últimas vagas", sem promessa além da que OKR-1 e OKR-2 medem.
- **Nada fala ao construtor.** Nem "scaffold", nem "plataforma de pedidos", nem "em breve", nem nome de tecnologia.
- **Todo o texto vem do catálogo,** chaves `landing.*`, nas três línguas e comandado pela bandeira. O título, a frase e o prazo estão escritos nas três línguas em [`EXPERIENCE.md`](./EXPERIENCE.md), secção `### As três línguas da landing`.
- **A chave Pix não aparece aqui.** `/` não mostra Pix, QR nem chave: o pagamento só existe depois do pedido. O que muda no Pix é o aviso de cópia por alvo (2,8 s, «Chave copiada» / «Código copiado») e a chave em `{typography.mono-display}`, como o DESIGN manda (história 1.5).

### A composição do pedido

**Onde vive.** Entre a conta e o Pix, na mesma página, dentro do mesmo filete. Não é rota nem modal. A conta vem antes porque o pedido precisa de dono — não porque o preço seja segredo.

**O catálogo é público desde a v1.** A landing mostra os **11 itens vendáveis em seis grupos** — a criação do livro como base, dez serviços e o pacote — cada um com nome, uma linha de descrição e o preço em mono; as **oito entradas sem preço** aparecem com a etiqueta **a consultar** e apontam para `/consultar`, não para uma caixa. O visitante lê tudo antes de ter conta. A entrada não repete a vitrine: mostra só os vendáveis com caixas de seleção, e é isso que a conta desbloqueia.
<!-- Contagem corrigida a 2026-12-13: eram "12 itens" contando a criação do livro como linha do catálogo; a semente tem 11 vendáveis e a base é preço, não linha (S1-AS-1, AD-19). -->

**Os três momentos.**

| Momento | O que já existe | O que ainda não existe |
|---|---|---|
| Conta | conta criada; o formulário vira a linha `conta-ok` | pedido |
| Composição | catálogo ativo, escolha, total parcial do servidor | pedido e Pix |
| Pagamento | pedido com itens e total gravados; Pix do valor gravado | blueprint |

**Porquê separar a conta do pedido.** Até aqui, "Criar conta" criava a conta e o pedido no mesmo clique. Com serviços, o pedido não pode nascer antes de a escolha fechar: cada mudança de ideias obrigaria a cancelar e recriar, e o cliente veria dois números. Agora o pedido nasce uma vez, no clique **"Criar pedido e ver o Pix"**, com a lista fechada. Abandonar a composição não deixa pedido órfão: ao voltar, a conta está lá e a composição reabre.

**O que o ecrã mostra sempre.** A criação do livro como primeira caixa, marcada por omissão; os serviços vendáveis nos seis grupos do guia, cada um com nome, uma linha de descrição e o preço em mono à direita; **o pacote como linha própria no grupo "Pacotes"**, com a etiqueta e o preço fechado; a **ponte "Serviços a consultar"** no fim do bloco, com o link para os oito; e o total parcial.

### A criação do livro é opcional

A primeira linha é uma **caixa de seleção**, não um preço fixo: "Criação do livro · R$ 147,90", com a descrição "As 22 perguntas, o blueprint e o livro em PDF, EPUB e DOCX. Desmarque se já tem o livro pronto." Quem já tem o livro desmarca e compra só o que quiser.

Desmarcar não mexe nos serviços marcados, não limpa a escolha e não apaga o total anterior antes da resposta: o número entra em "a confirmar…" e volta com a soma dos serviços. O servidor recebe a composição sem a base e devolve o total; o browser não subtrai 147,90 por conta própria.

| Criação do livro | Serviços | Total que o servidor devolve | O que o total diz | "Criar pedido" |
|---|---|---|---|---|
| marcada | nenhum | R$ 147,90 | "Total parcial" · nota "Só a criação do livro." | ativo |
| marcada | um ou mais | R$ 147,90 + serviços | "Total parcial" | ativo |
| desmarcada | um ou mais | soma dos serviços | "Total parcial · só serviços" · nota "Sem criação do livro. Cada serviço tem o seu prazo, contado da confirmação do pagamento." | ativo |
| desmarcada | nenhum | — (não simula) | "Total parcial", **R$ 0,00** · selo "escolha ao menos um item" · nota "Escolha a criação do livro ou ao menos um serviço para continuar." | **desabilitado** |

**O que o resumo mostra quando o pedido não cria livro.** A lista congelada abre com a linha atenuada **"Criação do livro — não incluída"**, seguem os serviços e o total; sob ela, a frase "Sem criação do livro: não há formulário de 22 perguntas nem blueprint." A ficha do pedido diz "Serviços, sem criação de livro" em vez de contar serviços de um livro que não existe. Em `/pedido/{id}`, a página promete a entrega manual: "a editora começa os serviços; cada um tem o seu prazo, contado da confirmação do pagamento."

**Zero serviços continua válido; zero itens não.** Só a criação do livro é um pedido completo ("Só a criação do livro · R$ 147,90"). Sem livro e sem serviço não há o que cobrar nem o que entregar: a composição **não chama `pedido_simular`**, mostra R$ 0,00, desabilita o botão e diz o que falta. Nada é enviado a `pedido_criar`.

### O pacote é uma linha, não uma soma

"Publicação em três plataformas" é **um serviço do catálogo com o preço de R$ 247,00 já com desconto**. Não é a soma de "Amazon" + "outras plataformas" + uma terceira linha, e a interface não faz essa conta em lado nenhum.

- **A linha.** Uma caixa no grupo **Pacotes**, com o nome, a etiqueta **pacote**, a descrição "As três plataformas numa só linha, com o desconto já no preço." e o preço **R$ 247,00** em mono.
- **O que não aparece.** Nem "poupa R$ 44,00", nem "3 × R$ 97,00", nem um total rasurado ao marcar. O desconto é um facto do catálogo, não uma conta que o cliente tenha de ver.
- **Composição.** Base + capa + pacote = **R$ 491,90**, uma linha por item. O resumo do pedido mostra "Publicação em três plataformas · R$ 247,00" e não três plataformas.
- **A linha de "outras plataformas" continua a existir** por R$ 97,00, para quem publica fora das três. Ela não é o pacote e não muda de preço quando o pacote está marcado.

### Serviços a consultar: outra superfície, outro objeto

Os oito serviços sem preço — **sinopse, materiais de divulgação, áudio trailer, audiobook, tradução e os três pacotes** — **não aparecem na lista do pedido**. Não são linhas desabilitadas, não são "sob consulta" no checkout e não entram em `?servicos=`, na simulação nem em `pedido_criar`. Vivem em **`/consultar`**, uma superfície própria, ligada por uma ponte no fim da composição.

**A ponte.** Depois do último serviço, e antes do total, uma faixa com o rótulo **"Serviços a consultar"**, a frase "Sinopse, materiais, áudio, audiobook, tradução e os três pacotes não têm preço de tabela. Peça um orçamento à parte — não entram neste pedido." e o link **"Ver os oito serviços e fazer consulta →"**. A ponte não é uma caixa e não participa do total.

**A lista.** Oito linhas, cada uma com nome e a descrição do guia, agrupadas em "Serviços" e "Pacotes". Toda a linha é uma caixa de seleção; não há preço, nem "a partir de", nem etiqueta "sob consulta" repetida oito vezes — a página inteira é a consulta, e o cabeçalho diz isso uma vez.

**O que a consulta não é.** Não tem preço, total, Pix, número de pedido, estado de pedido, prazo prometido nem entrada no relatório mensal. É um **pedido de orçamento** que cai no painel do E05 e avisa os administradores por WhatsApp (AD-22). O valor e o prazo combinam-se depois, na conversa.

**O que o cliente vê depois de enviar.** "Consulta recebida", a data e hora, os serviços escolhidos em etiquetas, "Valor: a combinar" e "Prazo: a combinar". A frase é **"A equipe entra em contato pelo WhatsApp para combinar o valor e o prazo"** — sem prometer quanto nem quando. **Não há pagamento nem Pix nesta etapa.**

**Se o aviso aos admins falhar.** O cliente vê **"Consulta recebida"** na mesma, porque a consulta já está gravada; a falha do webhook aparece só no painel, com "aviso aos admins · falhou" e o botão "reenviar". O sucesso do cliente não é refém do WhatsApp.

**Segunda consulta.** É permitida, e cada uma é um objeto à parte. Quem volta à lista vê a nota "Sua consulta de 12/12 está com a equipe." e uma seleção vazia; a nova consulta não altera nem substitui a anterior. Não há deduplicação por cliente nem por serviços.

**Se o envio falhar.** Nada é gravado, o ecrã diz "Não foi possível registar a consulta. Sua escolha continua aqui; tente outra vez." e as caixas ficam como estavam. Nunca se mostra "recebida" sem linha em `consultas`.

**A escolha vive na URL.** Os `servico_id` escolhidos ficam em `?servicos=`; a base desmarcada é `?livro=0` (sem o parâmetro, a base está marcada). Assim recarregar, voltar atrás ou abrir noutra aba devolve exatamente a mesma composição sem gravar nada, e "sem livro" não se confunde com "URL ainda sem escolha". Ids desconhecidos, inativos ou da secção `consulta` são descartados na entrada, com a nota "Um dos serviços deixou de estar disponível e saiu da sua escolha."

**O que muda no ecrã quando acrescenta ou retira.**

1. A caixa muda de estado no mesmo instante; o número **não** muda.
2. O total entra em "a confirmar…" e o valor confirmado anterior fica legível; "Criar pedido" fica indisponível até a resposta chegar.
3. A resposta pinta o total e os preços das linhas **juntos**, num só movimento. Nada conta a subir.
4. Cada mudança invalida a simulação anterior: só a resposta da última escolha pinta o ecrã.

**O que nunca acontece.** Soma no browser; preço guardado em memória entre simulações; Pix com o número da simulação; serviço da secção `consulta` na simulação. O total parcial é sempre a resposta de `app.pedido_simular`; o valor do Pix é `valor_total_centavos` devolvido por `pedido_criar`.

**Serviço que saiu do catálogo entre a simulação e a criação.** `pedido_criar` relê os serviços ativos e recusa com `servico_indisponivel`. O ecrã diz qual saiu, recalcula o total e pede confirmação outra vez; nenhum pedido é criado.

**Total divergente na criação.** Se o total gravado vier diferente do simulado que estava no ecrã, o Pix **não** aparece em silêncio. Um passo `total-divergente` repete a composição com o valor gravado e oferece dois caminhos: "Seguir com este total" (mostra o Pix desse valor) ou "Cancelar este pedido" (AD-20). O ecrã nunca promete um valor que o servidor não gravou.

**Depois de criado.** Itens e total são imutáveis. A linha discreta sob o Pix diz "Precisa de outro serviço? Cancele este pedido e crie outro." O desenho do cancelamento pertence ao E01 e não se refaz nesta passagem; a composição só aponta a saída.

### A entrada, em ordem de leitura

Uma coluna de 720 px no máximo, centrada, com o mesmo filete entre os momentos.

| Faixa | O que tem |
|---|---|
| Chrome | Logotipo, "Espaço do autor", bandeiras, tema |
| Título | "Seu pedido começa aqui" e a linha de apoio "Crie a conta para guardar o pedido e acompanhar cada etapa. O pagamento é por Pix e o briefing abre depois que a equipe confirma." |
| Formulário | Nome, e-mail, WhatsApp, senha, botão "Criar conta", "ou", Google indisponível |
| Aviso de idioma | Uma linha: a interface segue a bandeira escolhida |
| Filete | `---` de 1 px, o marcador de mudança de momento |
| Conta criada | "Conta criada · ana.rocha@exemplo.com · Sair" — o formulário vira esta linha |
| Composição | "O que entra no seu livro": criação do livro como caixa, seis grupos de serviços vendáveis, o pacote e a ponte "Serviços a consultar" |
| Total parcial | "Total parcial" (ou "· só serviços") com o valor em mono e o selo "calculado no servidor" |
| Criar pedido | Botão primário vermelho "Criar pedido e ver o Pix" |
| Pedido criado | Número (`#0001`), "valor gravado em {data}" e a lista do que ficou congelado |
| Pix | Bloco herdado do `ux-system`: QR, chave, copia e cola, valor = total gravado |
| Comprovante e aviso | Campo opcional, "Já fiz o pagamento" |

**Regra de ouro da entrada:** o Pix só existe quando há pedido; a composição só existe quando há conta; o número do total só aparece depois de o servidor responder. Nenhum dos três aparece por antecipação. **A consulta é a exceção que confirma a regra:** não tem total nem Pix, e o "recebida" só aparece depois de o servidor gravar a consulta.

### O WhatsApp do cliente

**Porque existe.** É o número para onde a equipe manda o link de acesso quando confirma o pagamento. O n8n não adivinha o número: recebe o que está no perfil (AD-27 do `arch-epic` de E05). Sem o número, o pagamento fica confirmado e o cliente não recebe o link — o pior desfecho possível deste fluxo.

**Onde entra.** O formulário da entrada tem **quatro campos**, todos obrigatórios: **nome**, **sobrenome**, **e-mail** e **WhatsApp**, mais a **senha**. O WhatsApp fica entre o e-mail e a senha: rótulo "WhatsApp", `type="tel"`, `inputmode="tel"`, `autocomplete="tel"`, `+55` já preenchido e a máscara `(11) 98765-4321` a partir do segundo dígito. Não há seletor de país na v1: a editora vende em português e a Supabase Auth não depende do número.

**O que o cliente lê.** Nota de campo, em cinza, sempre visível: "É para este número que enviamos o link do seu pedido." Quando o campo perde o foco com um número curto, a mensagem é "Faltam dígitos: informe DDD e número. Exemplo: (11) 98765-4321." O número inválido nunca apaga os outros campos.

**Guardado como texto, mostrado como número.** O perfil guarda E.164 (`+5511987654321`), sem espaços nem parênteses; a tela mostra `+55 11 98765-4321`. É o mesmo formato que o payload leva ao n8n, para não haver duas verdades.

**A via Google.** Depois da autenticação, a pessoa cai num ecrã de complemento, e não na composição. O e-mail vem do Google e aparece em leitura, com cadeado: "Conta Google". Faltam três campos obrigatórios: **nome**, **sobrenome** e **WhatsApp**, pela ordem do brief. O botão é "Continuar", e até os três estarem preenchidos não há saída para o resto do produto — nem rota, nem endereço, nem aba nova. O LoginLink de retorno não é usável enquanto o perfil estiver incompleto.

**A rota e o guarda.** O complemento vive em `/completar-cadastro`. O `middleware.ts` e o layout do cliente verificam `profiles.cadastro_completo` antes de renderizar qualquer outra rota autenticada: incompleto é sempre `/completar-cadastro`. A regra é a mesma do `/admin/primeiro-acesso` — um bloco, não um aviso. Quem já tem o perfil completo e abre a rota é levado à composição sem ver o formulário.

**Não há campo de senha.** A conta nasce na via Google, sem senha própria; a pessoa continua a entrar pelo Google. O botão "Esqueci a senha" não aparece nesta via, porque não há senha para recuperar.

**Uma vez só.** O complemento aparece na primeira autenticação e nunca mais: gravados os três campos, `cadastro_completo` fica verdadeiro e a rota deixa de existir para essa pessoa. Se o perfil for incompleto por qualquer outra razão (uma conta criada antes da regra), o mesmo ecrã aparece — o bloco é do dado, não do momento.

**Onde o cliente vê o número depois.** Na linha `conta-ok` ("Conta criada · ana.rocha@exemplo.com · +55 11 98765-4321 · Sair") e em `/perfil`, num campo editável com "Alterar meu WhatsApp". Trocar o número não afeta pedidos existentes: a próxima mensagem vai para o número novo.

**O que não muda.** O número não vira login, não recebe código, não confirma identidade e não aparece em nenhum endereço. O link continua a exigir e-mail e senha (E01-REQ-06).

### Perfil: corrigir o que o cadastro gravou

**Porque existe no E01.** O cadastro é obrigatório em todos os campos e não há provedor de e-mail: quem escrever o nome mal não se corrige sozinho. Escrever o nome errado num livro impresso é caro para o cliente e para a editora. O `/perfil` é, por isso, parte da conta, não uma preferência de conta.

**O que o ecrã mostra.** Uma coluna centrada, quatro campos em leitura editáveis e um em leitura fixa: **nome**, **sobrenome**, **WhatsApp**, **língua** (as três bandeiras, as mesmas do chrome) e **e-mail** com cadeado e a nota "O e-mail da conta não muda aqui." Um botão primário "Guardar alterações", desabilitado enquanto nada mudou.

**Como chega lá.** Pelo nome no chrome, igual à lista de pedidos: o nome de quem tem sessão abre `/perfil`, com "Meus pedidos" e "Sair" ao lado. Não há item novo na navegação.

**O que muda no ecrã depois.** A linha `conta-ok` passa a mostrar o nome novo? Não: `conta-ok` mostra o e-mail, e o nome aparece no chrome, que se atualiza ao voltar. O número novo é o que a próxima mensagem usa; nenhum pedido anterior é reescrito.

**O que não se edita.** O e-mail, que é a identidade da conta (mudá-lo é E04 de conta, não E01); o nome que ficou gravado dentro de uma declaração ou de um documento judicial que já saiu; e o histórico de mensagens já enviadas.

**Validação.** As mesmas regras do cadastro: nenhum campo aceita vazio, o WhatsApp em E.164. Gravar não bloqueia nada: a pessoa volta ao que estava a fazer.

### Rotas e estados de entrada

| Situação | Para onde vai |
|---|---|
| Sem sessão em qualquer rota protegida | `/entrar` com o destino guardado |
| Conta criada por Google, perfil incompleto | `/completar-cadastro`, qualquer que seja o destino guardado |
| Conta criada, sem pedido | `/entrar`, direto na composição |
| Quer corrigir um dado do cadastro | `/perfil`; sair de lá volta ao ponto anterior (composição, pedido ou lista) |
| Pedido pendente de pagamento | `/pedido/{id}` |
| Pedido cancelado | `/pedidos`, com "Cancelado · crie outro quando quiser" |
| Pedido pago, aguardando confirmação | `/pedido/{id}`, só o aviso e os dados do Pix |
| Consulta enviada | `/consultar`, no estado "Consulta recebida", com data, serviços e "a combinar" |
| Consulta com aviso falhado | `/consultar`, no mesmo "Consulta recebida"; o painel do E05 mostra a falha |

## Flows and journeys

### Fluxo 1 — Primeira compra · `UJ-1`

| # | Ecrã | O que a pessoa faz | O que o sistema mostra |
|---|---|---|---|
| 1 | Landing | Lê o título, a frase, o prazo de 24h e 48h e o total parcial {preco} e clica "Começar o meu pedido →" | "Seu pedido começa aqui" e o formulário, com o WhatsApp e o exemplo do formato |
| 2 | Entrada | Escreve nome, sobrenome, e-mail, WhatsApp e senha e clica "Criar conta" | Botão "Criando conta…"; o formulário não some antes da resposta |
| 3 | Entrada | — | Vira "Conta criada · ana.rocha@exemplo.com · +55 11 98765-4321 · Sair"; a composição entra com a criação do livro marcada e o total parcial R$ 147,90 |
| 4 | Composição | Marca "Design de capa e contra-capa" e "Aquisição e cadastro de ISBN" | As caixas mudam; o total entra em "a confirmar…" |
| 5 | Composição | Espera | Total **R$ 341,90**, com a composição inteira visível e "calculado no servidor" |
| 6 | Composição | Clica "Criar pedido e ver o Pix" | Botão "Criando pedido…"; a composição fica bloqueada |
| 7 | Entrada | — | Filete; ficha do pedido com `#0001`, "Criação do livro + 2 serviços" e "R$ 341,90 gravados em 11/12"; o Pix entra com o mesmo valor e a composição |
| 8 | Pix | Copia a chave, paga no banco | A chave em `{typography.mono-display}` e o botão "Copiar chave" diz «Chave copiada» por 2,8 s; nenhum botão fica desabilitado |
| 9 | Pix | Anexa o comprovante (opcional) e clica "Já fiz o pagamento" | Dialog com valor, número e comprovante; a linha do painel é gravada antes do n8n |
| 10 | Pix | Fecha o dialog | "Aguardando a confirmação do pagamento." e o caminho para `/pedido/{id}` |

*Falha — sem rede na landing:* a página chegou do servidor e o botão não promete carregamento; ao recuperar a rede, recarregar devolve a mesma página, no mesmo idioma.

*Falha — cópia recusada pelo navegador:* "Falhou · copie manualmente", com o texto do alvo selecionado; a chave continua legível na tela.

*Falha — e-mail já usado:* "Este e-mail já tem conta. Entre com a senha." e o foco vai para o campo de senha.

*Falha — simulação não responde:* o último total confirmado continua na tela, com "Não conseguimos recalcular agora. O valor anterior continua e o pedido usará o valor gravado." e o botão de criar continua disponível, porque a criação relê tudo.

*Falha — serviço desapareceu:* "Design de capa e contra-capa deixou de estar disponível e saiu da sua escolha. O total foi recalculado." Nada é criado.

*Falha — total divergente:* passo `total-divergente` com o valor gravado e as duas saídas.

### Fluxo 1b — Mudar de ideias antes de criar

1. Ana desmarca "Design de capa e contra-capa": o total entra em "a confirmar…" e volta a R$ 244,90.
2. Desmarca também a **criação do livro**: as duas linhas mudam, o total volta a "a confirmar…" e depois a R$ 97,00, com o rótulo "Total parcial · só serviços".
3. Desmarca o ISBN: R$ 0,00, "Criar pedido" desabilitado e "Escolha a criação do livro ou ao menos um serviço para continuar."
4. Remarca a criação do livro sem serviços: "Só a criação do livro · R$ 147,90" — seguir é permitido.
5. Fecha a aba e volta pelo mesmo URL: a escolha está lá, sem pedido criado.

Voltar a marcar pede nova simulação; nada disto gravou uma linha em `pedidos` nem em `pedido_itens`.

### Fluxo 1c — Quem já tem o livro · AD-19

1. Ana chega da landing, onde já leu o preço de cada serviço, e cria a conta.
2. Na composição, **desmarca a criação do livro**. O total entra em "a confirmar…" e volta com "Total parcial · só serviços".
3. Marca "Design de capa e contra-capa" e "ISBN": R$ 194,00, o valor dos dois serviços.
4. **Climax:** o resumo não finge um livro. A lista começa em "Criação do livro — não incluída", segue com os dois serviços e fecha em R$ 194,00; a nota diz "Sem criação do livro: não há formulário de 22 perguntas nem blueprint."
5. Ela paga e avisa. `/pedido/{id}` diz que a editora vai entregar os serviços um a um, cada prazo contado da confirmação, e que o andamento fica no pedido.

O painel recebe o mesmo pedido, sem etapa de blueprint: o admin marca cada serviço como entregue (E05). Este ecrã não inventa prazos por serviço — só diz de onde eles contam.

### Fluxo 1d — Pedir orçamento para um serviço sem preço · AD-22

| # | Ecrã | O que a pessoa faz | O que o sistema mostra |
|---|---|---|---|
| 1 | Composição | Lê a ponte e clica "Ver os oito serviços e fazer consulta →" | Vai a `/consultar`; a composição fica como estava, não é enviada |
| 2 | Serviços a consultar | Lê as oito linhas com nome e descrição | Nenhum preço, nenhum total, nenhum Pix. "A consulta não tem valor fechado." |
| 3 | Serviços a consultar | Marca "Sinopse" e "Produção de áudio trailer" | Contagem "2 serviços escolhidos"; botão "Fazer consulta · 2"; sem valor |
| 4 | Serviços a consultar | Desmarca tudo | Botão desabilitado, "Fazer consulta"; motivo "Escolha ao menos um serviço para continuar." |
| 5 | Serviços a consultar | Clica "Fazer consulta · 2" | Botão "A registar…" e desabilitado; as caixas ficam bloqueadas |
| 6 | Serviços a consultar | Espera | **"Consulta recebida"**, "12/12, às 09:24", os dois serviços em etiquetas, "Valor: a combinar", "Prazo: a combinar" e "A equipe entra em contato pelo WhatsApp". Nada de Pix, nada de promessa de prazo |
| 7 | Serviços a consultar | Clica "Pedir outra consulta" | Volta à lista vazia, com a nota "Sua consulta de 12/12 está com a equipe." |
| 8 | Serviços a consultar | Fecha e volta pelo histórico | A lista está disponível; a consulta anterior não aparece como pedido em `/pedidos` |

*Falha — webhook dos admins:* a consulta é gravada, o cliente vê "Consulta recebida" e o painel mostra "aviso aos admins · falhou · reenviar". **O cliente nunca vê "falhou o aviso"**, porque o aviso é operação e a consulta existe.

*Falha — `consulta_criar` recusou:* "Não foi possível registar a consulta. Sua escolha continua aqui; tente outra vez." Nada é mostrado como recebido e as caixas continuam marcadas.

*Sem sessão:* o clique em "Fazer consulta" leva a `/entrar?destino=/consultar`; a escolha viaja nos ids do URL e volta depois do login. **O link do WhatsApp continua a não abrir sessão** (Fluxo 4).

### Fluxo 1e — Levar o pacote de três plataformas

1. Ana marca "Publicação em três plataformas" no grupo Pacotes.
2. A linha mostra **R$ 247,00**, com a etiqueta "pacote"; nenhuma linha de plataforma é marcada por baixo.
3. O resumo diz "Publicação em três plataformas · R$ 247,00" e o total passa a **R$ 491,90** com a base e a capa.
4. Se ela também marcar "Publicação em outras plataformas", são duas linhas distintas: o pacote continua R$ 247,00 e a outra R$ 97,00. O ecrã não avisa de duplicação, porque uma é "as três" e a outra é "fora das três".

### Fluxo 2 — Voltar e pagar · `UJ-1`

Quem já tem conta abre `/entrar`, entra, e cai em `/pedido/{id}`: a composição congelada, o Pix do valor gravado e o aviso. Sem formulário e sem composição editável ao lado — a página diz "Valor gravado na criação" e, se a pessoa quiser outro serviço, "Cancele este pedido e crie outro."

### Fluxo 3 — Recuperar e redefinir senha · `UJ-1`

1. Em `/entrar`, "Esqueci a senha" abre o painel lateral com um campo de e-mail.
2. Ao enviar, "Se existir conta com este e-mail, o link chega em instantes." — igual exista ou não.
3. O link abre `/entrar/redefinir?token=` com dois campos.
4. Ao salvar, entra direto no pedido pendente ou na composição.

A frase do passo 2 é idêntica exista ou não a conta: não se confirma e-mail alheio.

### Fluxo 4 — Pagamento pelo WhatsApp, sem abrir sessão · `UJ-1`

O link leva a `/entrar?destino=/pedido/{id}`. Depois do login, a pessoa vê o próprio pedido e o Pix. O link nunca abre sessão sozinho.

### Fluxo 5 — primeiro acesso do admin · "Salvos"

O admin semeado por `.env.local` entra com a senha provisória e cai em `/admin/primeiro-acesso`. Nenhuma outra rota do admin abre antes da troca. Depois, o painel normal.

## States and edge cases

### Matriz por superfície

| Superfície | Carga inicial | Vazia | Erro de validação | Erro do sistema | Sem rede |
|---|---|---|---|---|---|
| Landing | Logotipo, título, frase, prazo, total parcial e botão, pintados pelo servidor | — | — | — | A página já chegou; recarregar com a rede de volta devolve o mesmo. O botão não promete carregamento |
| Entrada | Campos vazios com o botão ativo | — | Erro no HTML, ligado por `aria-describedby`, primeiro campo com foco; o WhatsApp inválido é o único campo que pode falhar sozinho | "Não conseguimos criar a conta agora. Tente outra vez." | O botão fica ativo e o envio falha com a mesma frase |
| Complemento do cadastro | Três campos vazios e o e-mail do Google em leitura | — | Erro no HTML, ligado por `aria-describedby`, primeiro campo com foco | "Não conseguimos guardar seus dados agora. Tente outra vez." | "Sem conexão. Seus dados continuam aqui." |
| Perfil | Campos preenchidos com o que está gravado; "Guardar alterações" desabilitado | — | Erro no HTML, ligado por `aria-describedby`, primeiro campo com foco | "Não conseguimos guardar agora. Seus dados continuam na tela." | "Sem conexão. Seus dados continuam aqui." |
| Composição | Catálogo vendável com preços, o pacote e a ponte da consulta; total parcial a caminho | Sem livro e sem serviço: "Escolha a criação do livro ou ao menos um serviço." Zero serviços com livro: "Você pode seguir só com a criação do livro." | — (a escolha é livre) | "Não conseguimos recalcular o total agora. O valor anterior continua na tela." | "Sem conexão. Sua escolha fica aqui e o total é confirmado quando voltar." |
| Serviços a consultar | Oito linhas, nenhuma marcada, botão desabilitado | "Escolha ao menos um serviço para continuar." Nenhuma consulta é criada | — (a escolha é livre) | "Não foi possível carregar os serviços agora. Tente outra vez." | A escolha fica; "Fazer consulta" fica desabilitado até a rede voltar |
| Consulta recebida | Data, serviços e "a combinar" | — | — | — | O comprovativo de receção já está na base; a página pode ser reaberta |
| Consulta com aviso falhado | "Consulta recebida" igual à anterior | — | — | — | O painel mostra a falha; o cliente não vê diferença |
| Total divergente | Composição com o valor gravado | — | — | — | — |
| Aguardando pagamento | Composição congelada + Pix | — | — | "Não encontramos este pedido. Entre outra vez." | O Pix já copiado continua válido; o aviso fica para quando voltar |
| Lista de pedidos | Duas fichas de esqueleto | "Nenhum pedido ainda. Comece um quando quiser." | — | "Não foi possível carregar seus pedidos." | "Desatualizada às 09:12" |
| Primeiro acesso | Um cartão, dois campos | — | "A senha precisa de 8 caracteres." | Igual à entrada | Igual à entrada |

### Estados da composição e do total

| Estado | Quando | O que o ecrã diz | O que fica clicável |
|---|---|---|---|
| `compondo` | Conta criada, nenhuma simulação ainda | Criação do livro marcada, serviços e "Total parcial · calculando" | Serviços |
| `simulando` | Depois de marcar ou desmarcar | "a confirmar…" ao lado do valor anterior; sem promessa | Serviços, não "Criar pedido" |
| `confirmado` | Resposta do servidor chegou | Valor novo + "calculado no servidor · {hora}" | Serviços e "Criar pedido" |
| `so_servicos` | Livro desmarcado, ao menos um serviço marcado | "Total parcial · só serviços" + a nota dos prazos | Serviços e "Criar pedido" |
| `pedido_vazio` | Livro e serviços desmarcados | R$ 0,00, "escolha ao menos um item" e o que falta | Nada: "Criar pedido" desabilitado |
| `simulacao_falhou` | Erro ou tempo esgotado | "O valor anterior continua; o pedido usará o valor gravado." | Serviços, "Criar pedido" e "Recalcular" |
| `servico_indisponivel` | A criação recusou um item | Nome do serviço que saiu + total recalculado | Serviços e "Criar pedido" |
| `total_divergente` | A criação gravou outro total | "O total ficou R$ {novo} em vez de R$ {visto}." | "Seguir com este total" / "Cancelar este pedido" |
| `pedido_criado` | A criação respondeu | Número, "R$ {total} gravados em {data}" | Copiar o Pix; nada de composição |
| `sem_pedido` | Composição abandonada | "Seu pedido ainda não foi criado." | "Criar pedido" |
| `cancelado` | Pedido cancelado antes do Pix | "Pedido cancelado. Você pode começar outro." | "Começar outro pedido" |

### Estados da consulta

| Estado | Quando | O que o ecrã diz | O que fica clicável |
|---|---|---|---|
| `escolhendo` | A lista abriu; nenhuma ou algumas caixas | "0 serviços escolhidos" / "2 serviços escolhidos"; "A consulta não tem valor fechado." | Caixas; "Fazer consulta" só com ≥ 1 |
| `enviando` | `consulta_criar` a caminho | "A registar…"; botão desabilitado; caixas bloqueadas | Nada |
| `recebida` | A RPC gravou a consulta | "Consulta recebida", data, serviços, "Valor: a combinar", "Prazo: a combinar", "A equipe entra em contato pelo WhatsApp" | "Pedir outra consulta", "Voltar ao pedido" |
| `recebida_aviso_falhou` | A RPC gravou, o webhook dos admins falhou | **Igual a `recebida`.** Nenhuma menção a falha | Os mesmos |
| `erro_envio` | A RPC recusou ou a rede caiu | "Não foi possível registar a consulta. Sua escolha continua aqui; tente outra vez." | Caixas e "Fazer consulta" |
| `sem_sessao` | Leitura sem conta, clique em enviar | "Entre para pedir o orçamento. Sua escolha fica guardada." e o caminho para `/entrar` | "Entrar" |
| `com_aberta` | Já existe uma consulta não atendida | Nota "Sua consulta de {data} está com a equipe. Pode pedir outra."; seleção vazia | Caixas e "Fazer consulta" |

**O que o estado nunca faz.** Não mostra total, não calcula "a partir de", não bloqueia a segunda consulta e não trata a falha do aviso como falha da consulta. O botão "Fazer consulta · {n}" anuncia a contagem no nome acessível; a contagem também é `role="status"`.

### Storyboard da entrada

| Estado | Formulário | Composição | Pix | O que prova |
|---|---|---|---|---|
| K0 | Vazio, botão ativo | Ausente | Ausente | A página abre sem prometer preço |
| K1 | "Criando conta…" | Ausente | Ausente | Nada aparece antes de a conta existir |
| K2 | Vira linha `conta-ok` | Entra com a criação do livro marcada e o total R$ 147,90 | Ausente | A conta não cria pedido |
| K3 | Linha `conta-ok` | Um serviço marcado, total "a confirmar…", criar indisponível | Ausente | O número não muda antes do servidor |
| K4 | Linha `conta-ok` | Dois serviços, total R$ 341,90, criar ativo | Ausente | O total é do servidor e a composição fecha |
| K5 | Linha `conta-ok` | Bloqueada, "Criando pedido…" | Ausente | Um clique, um pedido |
| K6 | Linha `conta-ok` | Ficha do pedido com total gravado | Presente, mesmo valor | O Pix nunca mostra o simulado |
| K7 | Linha `conta-ok` | Divergente, com o valor gravado | Ausente | A promessa quebra com saída honesta |

### Casos-limite

- **Zero serviços:** permitido com a criação do livro marcada. O total é R$ 147,90; o resumo diz "Criação do livro, sem serviços".
- **Zero itens:** criação do livro desmarcada e nenhum serviço marcado. Total R$ 0,00, criar desabilitado, nada é gravado.
- **Serviço sem preço:** não aparece na composição; a ponte leva à consulta. Não entra no URL do pedido, na simulação, no Pix nem no relatório mensal. Nunca é lido como desconto ou como "grátis".
- **Serviço que ganhou preço:** só passa a caixa do checkout na próxima carga do catálogo; a composição aberta não muda debaixo do cliente. Se um serviço vendável perder o preço, sai na próxima carga e a ponte passa a incluí-lo.
- **Pacote:** é uma linha como qualquer outra, com o seu preço fechado. Marcar o pacote não marca nem desmarca plataformas; nenhuma soma paralela é feita.
- **Consulta e pedido ao mesmo tempo:** são objetos independentes. Ter uma consulta aberta não impede criar um pedido, e um pedido pendente não impede pedir outro orçamento.
- **Duas abas:** o URL de cada aba carrega a própria escolha; quem cria pedido primeiro fecha a outra, que ao tentar criar vê "Você já tem um pedido pendente" e o link para ele.
- **Recarregar a meio da criação:** o botão não repete o clique; se o pedido já existe, a entrada mostra a ficha e o Pix.
- **Expurgo aos 90 dias:** a conta e o pedido pendente sem pagamento somem ao 90.º dia; o ecrã de retorno diz "Não encontramos um pedido em análise. Crie outro quando quiser." — nunca "erro".
- **Serviço indisponível a meio:** a criação recusa e nada é gravado (ver acima).

## Component and visual deltas

| Componente | O que é | O que muda |
|---|---|---|
| `form-entry` | O formulário de conta | Deixa de criar o pedido. Cria a conta e entrega a vez à composição |
| `conta-ok` | A linha "Conta criada · e-mail · Sair" | Passa a ser o cabeçalho dos momentos 2 e 3 |
| `compor` | O bloco "O que entra no seu livro" | `fieldset` com legenda, a criação do livro como caixa, os serviços vendáveis em seis grupos, o pacote e a ponte da consulta |
| `servico-item` | Uma linha de serviço | **Selecionável**: caixa de 20 px, nome, uma linha de descrição, preço em mono à direita, alvo de 44 px. Sem variante "sob consulta" dentro do checkout |
| `servico-pacote` | A linha do pacote | Mesmo `servico-item`, com a etiqueta **pacote** em mono tracejado ao lado do nome e o preço final; sem soma de plataformas e sem "poupa" |
| `consulta-ponte` | A faixa depois do último serviço | Rótulo "Serviços a consultar", uma frase e o link. Não é caixa, não é serviço, não entra no total |
| `servico-consulta-item` | Uma linha de `/consultar` | Caixa de 20 px, nome, descrição do guia, sem preço; alvo de 44 px. Não é `servico-item` porque não tem valor nem total |
| `consulta-bar` | A barra fixa de `/consultar` | Contagem "2 serviços escolhidos", botão "Fazer consulta · 2" e o motivo quando zero; não há total |
| `consulta-recebida` | O recibo da consulta | Selo, título, data/hora, serviços em etiquetas, "Valor: a combinar", "Prazo: a combinar", "não é um pedido · sem Pix" e as duas saídas |
| `total-parcial` | A linha do total | Novo: filete de 2 px acima, rótulo "Total parcial" ou "· só serviços", valor grande em mono, selo "calculado no servidor · 09:24" e a nota de prazos quando não há livro |
| `total-divergente` | O passo de confirmação do valor gravado | Novo: repete a composição gravada e duas saídas; não é dialog por cima de dialog |
| `pedido-new` | A ficha do pedido criado | Passa a mostrar número, o que o pedido contém ("Criação do livro + 2 serviços" ou "Serviços, sem criação de livro"), valor gravado e data, e a lista do que ficou congelado |
| `pix` | O bloco herdado | Recebe a composição em cima e a nota "Valor gravado na criação · não muda depois"; a chave em `{typography.mono-display}` com quebra de palavra, o código em `{typography.mono-small}` |
| `copy-button` | O botão quieto ao lado da chave e do código | Aviso por alvo («Chave copiada» / «Código copiado») por 2,8 s num `role="status"` com o texto fora do botão; o botão nunca desabilita; a falha diz "Falhou · copie manualmente" com o texto selecionado |

**O que muda no bloco Pix herdado.** Nada de aparência: QR, chave, copia e cola e os botões continuam como no `ux-system`. O que entra é uma faixa de composição (base, serviços, total) e a frase que explica por que o valor não muda. O valor do Pix é sempre o devolvido por `pedido_criar`. A exceção é a tipografia da chave, que sobe a `{typography.mono-display}`, e o aviso de cópia, que passa a ser por alvo e a durar 2,8 s, como o `DESIGN.md` fixa; a prova desenhava a chave a 17–21 px e trocava um "Copiado" único aos 1,6 s, e não acompanha o DESIGN.

**Uma intervenção vermelha por momento.** "Criar conta" é o vermelho do momento 1; "Criar pedido e ver o Pix" é o do momento 2; no momento 3, o vermelho é o "Já fiz o pagamento". Os três nunca aparecem juntos.

**Sem número a contar.** O total troca de valor uma vez por resposta, sem animação de contagem: a editora não é um site de vendas, e um número a subir sugere cálculo local — o oposto do que a AD-19 garante.

## Microcopy and accessibility

| Faça | Não faça |
|---|---|
| "Sua história já esperou demais." | "Bem-vindo à plataforma de pedidos" |
| "A editora publica o seu livro: criação completa, capa e publicação, com Pix e sem sair da plataforma." | "O scaffold está de pé." |
| "Blueprint em até 24h depois das 22 respostas. Livro em até 48h depois da aprovação." | "Entrega garantida em 24h!" |
| "Total parcial · {preco} · criação do livro" | "A partir de R$ 147,90" |
| "Começar o meu pedido →" | "Continuar" |
| "O que entra no seu livro" | "Configure seu pacote" |
| "Escolha a criação do livro, os serviços, ou os dois. Sem serviços também vale." | "Selecione os complementos desejados" |
| "Criação do livro · R$ 147,90 · desmarque se já tem o livro pronto" | "Livro (opcional)" |
| "Total parcial · só serviços · R$ 194,00" | "Total: R$ 194,00*" |
| "Serviços a consultar: sinopse, materiais, áudio, audiobook, tradução e os três pacotes. Peça um orçamento à parte." | "Serviços indisponíveis" |
| "Publicação em três plataformas · R$ 247,00 · pacote" | "3 × R$ 97,00 = R$ 291,00" |
| "Consulta recebida. A equipe entra em contato pelo WhatsApp para combinar o valor e o prazo." | "Recebemos seu pedido. Em breve entraremos em contato." |
| "Sua consulta de 12/12 está com a equipe. Pode pedir outra quando quiser." | "Já existe uma consulta." |
| "A consulta não tem valor fechado." | "Valor: R$ 0,00" |
| "Sem criação do livro: não há formulário de 22 perguntas nem blueprint." | "Pedido sem livro" |
| "Total parcial · R$ 341,90 · calculado no servidor às 09:24" | "Total: R$ 341,90*" |
| "O valor do Pix é o que fica gravado na criação do pedido." | "Preço final sujeito a alteração" |
| "O total ficou R$ 361,90 em vez de R$ 341,90." | "Erro de preço" |
| "Design de capa e contra-capa deixou de estar disponível e saiu da sua escolha." | "Item inválido" |
| "Precisa de outro serviço? Cancele este pedido e crie outro." | "Itens não editáveis" |
| "WhatsApp · (11) 98765-4321 · é para este número que enviamos o link do seu pedido" | "Telefone" / "Celular (opcional)" |
| "Falta o seu WhatsApp. É por ele que a equipe manda o link do seu pedido." | "Complete seu cadastro antes de continuar" |
| "Só mais três dados e o seu espaço abre." | "Cadastro incompleto" |
| "Nome" e "Sobrenome" como campos separados | "Nome completo" num campo só |
| "Guardar alterações" e "Suas alterações foram guardadas." | "Salvar" e "Sucesso!" |
| "O e-mail da conta não muda aqui." | "E-mail não editável" |
| «Chave copiada» / «Código copiado» | "Copiado" |

| Erro | Texto no ecrã |
|---|---|
| Simulação falhou | "Não conseguimos recalcular o total agora. O valor anterior continua na tela e o pedido usará o valor gravado." |
| Serviço indisponível | "{Serviço} deixou de estar disponível e saiu da sua escolha. O total foi recalculado." |
| Total divergente | "O total ficou R$ {novo}. Seguir com este valor ou cancelar o pedido?" |
| Pedido já pendente | "Você já tem um pedido aguardando pagamento. Continuar com ele?" |
| Criação falhou | "Não conseguimos criar o pedido. Sua escolha continua aqui; tente outra vez." |
| Consulta falhou | "Não foi possível registar a consulta. Sua escolha continua aqui; tente outra vez." |
| Consulta sem sessão | "Entre para pedir o orçamento. Sua escolha fica guardada." |
| Expurgo | "Não encontramos um pedido em análise. Crie outro quando quiser." |
| WhatsApp incompleto | "Faltam dígitos: informe DDD e número. Exemplo: (11) 98765-4321." |
| WhatsApp inválido | "Este número não parece um WhatsApp. Confira o DDD e o número." |

**Acessibilidade.**

- O bloco é um `<fieldset>` com `<legend>`: "Criação do livro e serviços complementares".
- O nome acessível de cada caixa inclui o preço: "Design de capa e contra-capa, R$ 97,00"; a criação do livro diz "Criação do livro, R$ 147,90".
- Em `/consultar`, o grupo é um `<fieldset>` com `<legend>` "O que você quer consultar"; cada linha é uma caixa com nome e descrição no nome acessível, sem preço.
- O total é `role="status"` `aria-live="polite"` `aria-atomic="true"`; anuncia uma vez por resposta confirmada, nunca por tecla.
- "a confirmar…" é texto, não só opacidade; nada depende de cor.
- O botão de criar é `disabled` durante a simulação e com o pedido vazio; o motivo fica sempre visível na nota ligada por `aria-describedby`: "Aguardando o total do servidor" ou "Escolha a criação do livro ou ao menos um serviço para continuar."
- Alvos de 44 px nas linhas de serviço; a página funciona a 320 px e com zoom a 200%.
- O campo WhatsApp é `type="tel"` com `inputmode="tel"`, para o teclado numérico abrir no telemóvel; o rótulo diz "WhatsApp" e não "Telefone", porque é isso que a pessoa tem na mão. O erro fica ligado por `aria-describedby` e o foco vai para o campo.
- O `/perfil` recebe foco no título; "Guardar alterações" desabilitado não é o único sinal de "nada mudou" — a frase "Sem alterações para guardar." fica sob o botão.
- O ecrã `/completar-cadastro` recebe foco no título «Só mais três dados», tem três campos com `autocomplete="given-name"`, `"family-name"` e `"tel"`, e não tem saída para o resto do produto até gravar os três.
- O passo `total-divergente` recebe foco no título e devolve o foco à origem ao fechar.
- O botão "Fazer consulta · 2" anuncia a contagem no próprio nome; a contagem "2 serviços escolhidos" é `role="status"`. A zero, o botão fica `disabled` com o motivo em `aria-describedby`.
- "Consulta recebida" recebe foco no título; "Pedir outra consulta" devolve o foco ao início da lista. Nada de foco preso.
- Três idiomas com a mesma estrutura; nenhuma frase cresce mais de 30% na tradução. As strings nascem no catálogo do E01 (CAP-8).

## Mockups and visual references

| Prova | Ficheiro | O que mostra |
|---|---|---|
| Composição | [`mockups/screens/05-e01-composicao.png`](./mockups/screens/05-e01-composicao.png) | Total parcial de R$ 341,90, dois serviços, os seis grupos, o pacote e a ponte "Serviços a consultar" |
| Composição com pacote | [`mockups/screens/02b-e01-com-pacote.png`](./mockups/screens/02b-e01-com-pacote.png) | "Publicação em três plataformas · R$ 247,00 · pacote" e total de R$ 491,90, sem soma de plataformas |
| Serviços a consultar | [`mockups/screens/09-e01-consultar.png`](./mockups/screens/09-e01-consultar.png) | "Consulta recebida": data, dois serviços, "a combinar", sem Pix |
| Serviços a consultar, lista | [`mockups/screens/09b-e01-consultar-aberta.png`](./mockups/screens/09b-e01-consultar-aberta.png) | As oito linhas com descrição, a nota de consulta aberta e o botão desabilitado a zero |
| Composição só com serviços | [`mockups/screens/07-e01-so-servicos.png`](./mockups/screens/07-e01-so-servicos.png) | A criação do livro desmarcada, "Total parcial · só serviços" e R$ 194,00 |
| Composição em telemóvel | [`mockups/screens/06-e01-composicao-390.png`](./mockups/screens/06-e01-composicao-390.png) | Linhas de serviço e total em coluna única, alvos de 44 px |
| Ecrã de entrada | [`mockups/screens/01-e01-entrada.png`](./mockups/screens/01-e01-entrada.png) | Pix depois do pedido, com a composição e o total gravado |
| Entrada em telemóvel | [`mockups/screens/03-e01-entrada-390.png`](./mockups/screens/03-e01-entrada-390.png) | Pix em coluna única |
| Formulário de conta | [`mockups/screens/01b-e01-entrada-form.png`](./mockups/screens/01b-e01-entrada-form.png) | O momento anterior: só conta |
| Formulário em telemóvel | [`mockups/screens/04-e01-entrada-390-form.png`](./mockups/screens/04-e01-entrada-390-form.png) | Conta em coluna única |
| Aguardando pagamento | [`mockups/screens/02-e01-aguardando.png`](./mockups/screens/02-e01-aguardando.png) | O mesmo total, congelado |
| Aguardando, pedido só de serviços | [`mockups/screens/08-e01-aguardando-servicos.png`](./mockups/screens/08-e01-aguardando-servicos.png) | "Criação do livro — não incluída", R$ 194,00 e a promessa de entrega manual |
| Entrada, estados | [`mockups/e01-entrada.html`](./mockups/e01-entrada.html) | Estados K0 a K7, inclusive composição, simulação, pacote e total divergente |
| Consulta, estados | [`mockups/e01-consultar.html`](./mockups/e01-consultar.html) | Lista, consulta aberta, recebida e erro de registo; a barra conta os serviços e desabilita a zero |
| Aguardando, estados | [`mockups/e01-aguardando.html`](./mockups/e01-aguardando.html) | Pix com composição congelada, comprovante, aviso enviado |

**A landing ainda não tem prova.** `/` hoje é o scaffold (título, rótulo e nenhum botão); a prova de `mockups/e01-landing.html` nasce com a história 1.4, depois da [Endpoint Cover de `EXPERIENCE.md`](./EXPERIENCE.md), secção `landing`. As provas do Pix acima desenham a chave a 17–21 px e o aviso "Copiado" aos 1,6 s: ficam desatualizadas na história 1.5, que põe a chave em `{typography.mono-display}` e o aviso por alvo aos 2,8 s.

O protótipo usa os dados fictícios de sempre e uma barra de estados no topo. Os preços dos serviços são os do [guia](../tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md) (R$ 97, 197 e 297); a base de R$ 147,90 é decisão fechada e não se redesenha. O catálogo nasce em migração, com estes nomes e valores.

## System impact and deferred

| Achado | Destino |
|---|---|
| `compor`, `servico-item`, `total-parcial` e `total-divergente` são padrões do cliente, não deste epic | `ux-system`, quando o E02 herdar a composição |
| A nota "valor gravado na criação" pertence ao bloco `pix` do sistema, não só ao E01 | `ux-system EXPERIENCE.md` |
| O passo de total divergente é comportamento, não aparência nova | [`EXPERIENCE.md`](./EXPERIENCE.md) |
| A Endpoint Cover de `/` (desenho da landing pública, chrome próprio, frase e preço de entrada) é padrão público da iniciativa, não só do E01 | `ux-system`, quando uma segunda superfície pública precisar dela |
| O `DESIGN.md` do sistema fixa o aviso de cópia em `copy-button` (`hold: '2.8s'`), e o `EXPERIENCE.md` do sistema diz o botão por alvo mas não diz quanto dura o aviso | `ux-system EXPERIENCE.md`, na primitiva de cópia: acrescentar a duração — registado aqui, não editado |
| A chave Pix também aparece em `e01-entrada.html` e `e01-aguardando.html` a 17–21 px com um único "Copiado" aos 1,6 s | Provas do epic na história 1.5 |
| Desenho do cancelamento (superfície completa) | Fora desta passagem: comportamento fechado na AD-20; aqui só a saída "cancele e crie outro" |
| **Catálogo legível sem sessão** | Fechado no spine: `servicos` é legível por qualquer sessão, inclusive anónima; a landing lê a mesma lista |
| **Serviço sem preço** | Fechado no spine (AD-19/AD-22): `servicos` tem as secções `catalogo` e `consulta`; `preco_centavos` é nulo na consulta. `pedido_simular` e `pedido_criar` recusam a secção `consulta`; só `consulta_criar` a aceita |
| **Consulta como objeto próprio** | Spine AD-22: `consultas` + `consulta_itens`, RPC `consulta_criar(servicos)`, outbox `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO`; painel do E05 com a fila e `app.consulta_atender` |
| **Pacote como linha** | Spine AD-19: "Publicação em três plataformas" é um serviço da secção `catalogo` com preço próprio; nenhuma soma derivada |
| **Edição do catálogo** | E05 / AD-23: RPCs `app.servico_criar`, `app.servico_editar`, `app.servico_alternar`, `app.servico_apagar`; apagar é recusado quando há uso |
| **Base opcional** | Spine: `pedido_simular` e `pedido_criar` aceitam composição sem a base e recusam zero itens |
| **Entrega manual dos serviços e prazo por serviço** | E05, já atualizado no ticket do painel; o E01 só diz de onde o prazo conta |
| **WhatsApp do cliente** | Fechado a 2026-12-13: recolhido no cadastro (E01-REQ-43), completado na via Google (E01-REQ-44) e guardado em `profiles.telefone` como E.164; aparece na linha `conta-ok` e é editável em `/perfil`, já no E01. O `ux-system` recebe o padrão quando a linha `conta-ok` for promovida lá |
| **Perfil do cliente (`/perfil`)** | Novo no E01 (2026-12-13): nome, sobrenome, WhatsApp e língua editáveis; e-mail em leitura. O `/admin/perfil` do E05 é do administrador e não muda |

## Open questions

Nenhuma bloqueia o desenho. As de produto não travam a arquitetura; as restantes já têm dono.

- **Histórico de consultas atendidas.** A fila do E05 mostra só as abertas. Ver as atendidas (quem, quando, o que pediu) é útil para responder "o que combinámos?" e fica **em aberto**; o `atendida_em` já existe, mas a superfície não está desenhada. Dono: dono do produto + E05.
- **Uma consulta pode virar pedido?** Não há conversão automática: quando o cliente aceita o orçamento, cria um pedido normal com os serviços que tiverem preço. Se o dono quiser "converter esta consulta em pedido" com um clique, é decisão nova. Dono: dono do produto.
- **Aviso da consulta: reenvio manual.** O E05 desenha "reenviar" depois da falha; não há reenvio automático nem limite de tentativas. Se o webhook ficar dias em baixo, quem olha o painel resolve à mão. Dono: E05 / Winston.
- **Cliente paga um valor diferente do gravado.** O admin confirma à mão contra o extrato; não há tela nova. Se acontecer com frequência, abre decisão de reembolso (deferred no spine). Dono: dono do produto.
- **Alterar o e-mail da conta** — o `/perfil` mostra-o com cadeado. Trocar de e-mail exige reenvio de confirmação, que depende do provedor de e-mail (OQ-2); enquanto isso, um erro no e-mail resolve-se abrindo outra conta. Dono: dono do produto, com o OQ-2.
- **Conta Google** — sem credencial no `.env.local`. O botão fica visível e indisponível até haver projeto OAuth; quem decide: dono do produto. Sem bloqueio: a tela já está desenhada para os dois casos.
- **Provedor de e-mail** — o fluxo de redefinição está desenhado, mas sem provedor o envio não acontece. Dono do produto + Winston. O texto da tela já responde "recurso indisponível" sem parecer erro.
- **E-mail provisório do admin** `admin@…` — precisa de um domínio real antes do primeiro release (R-7 do PRD cita o projeto Supabase vazio). Winston.
- **Formato do link de WhatsApp** — hoje é um link de app (`https://{domínio}/pedido/{id}`). Se o dono quiser um encurtador próprio, é mudança de infra, não de UX.
- **Expurgo: quem avisa** — o sistema não avisa o cliente da exclusão. Se o dono quiser um terceiro e-mail de lembrete aos 80 dias, o fluxo cobre, mas não está desenhado.
