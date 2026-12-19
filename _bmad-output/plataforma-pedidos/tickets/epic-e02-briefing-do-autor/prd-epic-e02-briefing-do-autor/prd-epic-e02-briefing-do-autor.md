---
title: "PRD do épico E02 — Briefing do autor"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: final
created: "2026-12-18"
updated: "2026-12-18"
parent: "plataforma-pedidos"
ticket: _bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/epic-e02-briefing-do-autor.md
okrs: [OKR-1, OKR-3, OKR-4]
invariants: [INV-1, INV-2, INV-3, INV-5, INV-6, INV-7]
sources:
  - _bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/epic-e02-briefing-do-autor.md
  - _bmad-output/formulario-blueprint-22-perguntas.md
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - _bmad-output/plataforma-pedidos/plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/tickets.toml
  - supabase/migrations/20261215000000_fundacao.sql
  - lib/dominio/pedido.ts
---

# PRD do épico E02 — Briefing do autor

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

**Documento pai:** [Plataforma de Pedidos de Blueprint](../../../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#e02-briefing-do-autor). **Iniciativa:** [Plataforma de Pedidos — Editora LUS](../../../plataforma-pedidos.md). **Ticket do épico:** [E02 — Briefing do autor](../epic-e02-briefing-do-autor.md). **Formulário:** [Formulário do blueprint — 22 perguntas](../../../../formulario-blueprint-22-perguntas.md). **Contrato técnico:** [Architecture Spine](../../../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md) (AD-14). **UX do sistema:** [DESIGN.md](../../../ux-system-plataforma-pedidos/DESIGN.md) e [EXPERIENCE.md](../../../ux-system-plataforma-pedidos/EXPERIENCE.md).

**Objetivo, numa frase:** o cliente com pagamento confirmado responde as 22 perguntas do briefing uma a uma, sem pedir ajuda, e o pedido passa a `aguardando_blueprint` com a data que inicia o prazo de 24 h.

| Herdado do pai | Handle | O que obriga neste épico |
| --- | --- | --- |
| CAP-3, CAP-7, CAP-8 | briefing guiado, estado e três idiomas | as 22 perguntas, uma de cada vez, com explicação e exemplo em corpo menor e cinza; o pedido em `respondendo` e depois `aguardando_blueprint`; tudo em pt, en e es |
| OKR-1 → Passable ≥ 85% | blueprint em 24 h | o envio final grava a data que abre a janela de 24 h do blueprint |
| OKR-3 → Passable ≥ 80% | prazos do mês | a data do envio final, em UTC, entra no relatório mensal que mede os prazos |
| OKR-4 → Passable ≥ 70% | formulário concluído sem ajuda | o envio final é o denominador do rácio; o numerador, o cadastro com pagamento confirmado, é de E01 |
| INV-1, INV-2, INV-3 | isolamento | o cliente lê e escreve só as respostas dos próprios pedidos |
| INV-5, INV-6, INV-7 | idioma e tradução | perguntas, explicações e exemplos vivem no catálogo em código, nos três idiomas, sem tradução em pedido |

**Decidido em 2026-12-18 pelo dono do produto:**

- As bandas alvo ficam: OKR-4 ≥ 70%, OKR-1 ≥ 85% e OKR-3 ≥ 80% no primeiro mês de operação real.
- Fora deste épico ficam só os dois non-goals do ticket: o formulário não valida conteúdo nem sugere respostas; o cliente não reabre o formulário depois de enviado — correções passam pelo admin e por E03.
- Os requisitos seguem o contrato do `arch-spine` (estados `confirmado`, `respondendo` e `aguardando_blueprint`; 22 respostas numeradas de 1 a 22, uma por pergunta). A divergência com o código já em `main` fica registada em [Changes to the parent](#changes-to-the-parent) para o `arch-epic` de E02 resolver.
- O texto das 22 perguntas, das explicações e dos exemplos é o de `_bmad-output/formulario-blueprint-22-perguntas.md`; se mudar, muda o catálogo de textos nos três idiomas.

**Fora deste épico:** a confirmação do pagamento que liberta o formulário é de E05; a leitura das respostas no painel é de E05 (E05-REQ-08); o blueprint e a revisão são de E03; o pedido sem criação do livro não tem briefing. O cliente nunca vê contagem de prazo nem cronómetro.

**O que ainda não existe:** o `arch-epic` de E02 e o `ux-epic` de E02 (ver [Open questions](#open-questions)).

## Invariants

Os invariantes são os do pai, citados por handle e ID. Este épico **não acrescenta invariante local**.

| Handle | ID | O que este épico impõe |
| --- | --- | --- |
| Leitura isolada | INV-1 | o cliente lê só as respostas dos próprios pedidos; o briefing de outro cliente responde como pedido inexistente |
| Escrita isolada | INV-2 | gravar resposta e enviar o formulário exigem ser o dono do pedido |
| Sem acesso cruzado | INV-3 | nenhum cliente abre o briefing nem vê respostas de outro cliente |
| Sem tradução em pedido | INV-5 | as 22 perguntas, explicações e exemplos são lidos do catálogo em código; nada é traduzido durante o pedido |
| Interface trilíngue | INV-6 | todo o briefing — perguntas, explicações, exemplos, régua, dialog e erros — fala português, inglês ou espanhol conforme o idioma do cliente |
| Traduções revistas | INV-7 | as chaves `briefing.*` nascem no código, nos três ficheiros, e são revistas |

## Journeys and flows

A protagonista é **Marina Prado**, cliente autora, que chega pelo link do WhatsApp depois da confirmação do pagamento do pedido `#0137`. Cada jornada termina num valor concreto e cita os requisitos que a realizam.

### E02-UJ-1 — Responder as 22 perguntas sem pedir ajuda

*Começa:* Marina abre no telemóvel o link `/pedido/137`, recebido por WhatsApp quando o admin confirmou o pagamento. *Muda:* o briefing sai de fechado para `respondendo` com as respostas gravadas uma a uma, e ela retoma sem abrir o WhatsApp da equipa.

1. O link abre o pedido com a etapa «Briefing» acesa na régua de quatro etapas; a pergunta 1, «Qual é o Idioma?», traz «Português-BR» e «Espanhol» em corpo menor e cinza; a régua lateral tem 22 posições, a 1 em vermelho (E02-REQ-01, E02-REQ-06, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-16, E02-REQ-17, E02-REQ-18, E02-REQ-19, E02-REQ-68).
2. Marina escreve «Português-BR» e carrega em enviar: a resposta grava-se, o pedido fica em `respondendo`, a posição 1 passa a tinta, a 2 a vermelho e a pergunta 2 abre (E02-REQ-24, E02-REQ-25, E02-REQ-27, E02-REQ-29).
3. Depois de responder até à pergunta 5, carrega na posição 2 da régua e reabre «Gênero Principal» com a resposta no campo; muda o texto, regrava, e o briefing volta à pergunta 6 com a posição 2 em tinta e as outras respostas intactas (E02-REQ-20, E02-REQ-26, E02-REQ-35, E02-REQ-36, E02-REQ-37, E02-REQ-38).
4. Fecha o browser antes do almoço; à tarde abre o mesmo link do WhatsApp e o briefing abre na pergunta 6, a primeira sem resposta, com as cinco anteriores feitas; troca a língua para espanhol no chrome e a pergunta 6 aparece em espanhol, com o texto que estava a escrever ainda no campo (E02-REQ-07, E02-REQ-34, E02-REQ-61, E02-REQ-62, E02-REQ-63, E02-REQ-64).
5. **Valor:** Marina chega à pergunta 22 com 21 posições em tinta e a 22 em vermelho, e o campo da última espera o texto; não pediu ajuda e as respostas anteriores ficaram todas gravadas (E02-REQ-18).

```mermaid
flowchart TD
  A[Link do WhatsApp · pedido pago] --> B[Pergunta 1 · régua 1 de 22]
  B -->|enviar resposta| C[Grava · avança · régua avança]
  C -->|clicar posição feita| D[Reabre em edição · regravar substitui]
  D --> C
  C -->|fechar browser| E[Reabre na 1ª pergunta sem resposta]
  E --> C
  C -->|trocar idioma| F[Mesma pergunta · texto mantido]
  F --> C
  C --> G[Pergunta 22]
```

### E02-UJ-2 — Confirmar o envio final e ver o prazo de 24 h começar

*Começa:* Marina está na pergunta 22, a última. *Muda:* o envio final grava-se, o formulário trava, o pedido passa a `aguardando_blueprint` com a data do envio, e a ficha declara o prazo de 24 h.

1. Marina escreve o «Gancho Comercial» e envia: a 22ª resposta grava-se primeiro e o dialog nativo pergunta «Enviar as 22 respostas?», com o foco em «Cancelar» e a explicação de que confirmar envia e trava a edição (E02-REQ-39, E02-REQ-40, E02-REQ-41, E02-REQ-42).
2. Marina carrega em «Cancelar»: o dialog fecha sem enviar, a 22ª resposta fica gravada e as 22 posições reabrem; ela volta à pergunta 4, corrige o título, regrava e volta à 22ª, onde a ação primária «Enviar as 22 respostas» está disponível (E02-REQ-08, E02-REQ-36, E02-REQ-37, E02-REQ-43, E02-REQ-44).
3. Carrega em «Enviar as 22 respostas» e o mesmo dialog pergunta outra vez; carrega em «OK» (E02-REQ-45, E02-REQ-46, E02-REQ-47).
4. **Valor:** o pedido passa a `aguardando_blueprint`, a data do envio fica gravada em UTC e a tela diz «Recebemos suas 22 respostas. Seu blueprint sai em até 24h.»; a ficha declara o prazo sem cronómetro, e o admin vê «22 respostas · produzir o blueprint» na fila «formulário enviado» (E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-48, E02-REQ-49, E02-REQ-50, E02-REQ-65, E02-REQ-66).
5. Dias depois Marina reabre o mesmo link: o briefing abre em leitura, sem campos editáveis e sem nenhuma ação de envio ou de reabertura (E02-REQ-51, E02-REQ-52).

```mermaid
flowchart TD
  A[Pergunta 22 · enviar] --> B[Resposta 22 gravada]
  B --> C{Dialog «Enviar as 22 respostas?»}
  C -->|Cancelar| D[Fica em respondendo · 22 posições reabrem]
  D -->|Enviar as 22 respostas| C
  C -->|OK| E[Data do envio · aguardando_blueprint · trava]
  E --> F[«Recebemos suas 22 respostas. Seu blueprint sai em até 24h.»]
```

**Fluxos alternativos e falhas:**

- **Antes do pagamento confirmado.** Ana abre o link antes de a equipa confirmar o Pix: vê o estado do pagamento e nenhum campo de resposta; o briefing só abre depois de E05 confirmar (E02-REQ-02).
- **Pedido sem criação.** Um pedido só de serviços não mostra o briefing (E02-REQ-03).
- **Sem sessão.** Quem abre o link sem sessão vai a `/entrar` e, depois do login, volta ao mesmo pedido (E02-REQ-04).
- **Outro cliente.** Abrir o briefing de pedido alheio responde como pedido inexistente, sem dados; escrita e envio de outro dono são recusados (E02-REQ-05, E02-REQ-56, E02-REQ-57, E02-REQ-58, E02-REQ-59, E02-REQ-60).
- **Resposta vazia e texto guardado.** Resposta vazia ou só com espaços fica na pergunta com a indicação de obrigatória; o sistema não valida conteúdo nem sugere texto; a resposta só grava quando o cliente a envia (E02-REQ-22, E02-REQ-23, E02-REQ-28).
- **Pergunta sem explicação.** Onde o catálogo não traz explicação, a pergunta mostra só o texto e os exemplos, sem espaço vazio (E02-REQ-15).
- **Falha de rede.** Sem conexão, a barra diz «Sem conexão — suas respostas salvas continuam aqui.» e nenhuma resposta é dada por gravada; se a gravação falhar, ficam a pergunta e o texto no campo, com «Não conseguimos falar com o servidor. Tente outra vez.» e tentar de novo (E02-REQ-30, E02-REQ-31, E02-REQ-32, E02-REQ-33).

## Rules, edge cases and failure modes

| Caso | O que o produto faz | Requisito |
| --- | --- | --- |
| Pedido com pagamento não confirmado | não mostra o briefing nem campos de resposta | E02-REQ-02 |
| Pedido sem criação do livro | não mostra o briefing | E02-REQ-03 |
| Visitante sem sessão abre o link | vai a `/entrar` e volta ao mesmo pedido depois do login | E02-REQ-04 |
| Cliente abre o pedido de outro | responde como pedido inexistente, sem dados | E02-REQ-05 |
| Pedido já em `aguardando_blueprint` | briefing em leitura, sem campos editáveis e sem ação de envio | E02-REQ-09, E02-REQ-10 |
| Resposta vazia ou só com espaços | fica na pergunta atual e indica que a resposta é obrigatória | E02-REQ-22 |
| Texto digitado e browser fechado sem enviar | não é gravado; a resposta só grava ao enviar | E02-REQ-28 |
| Cliente volta a meio | abre a primeira pergunta sem resposta; as anteriores ficam feitas e gravadas | E02-REQ-07, E02-REQ-34 |
| Cliente volta com as 22 respondidas e o envio cancelado | abre a pergunta 22 com a ação «Enviar as 22 respostas» disponível | E02-REQ-08, E02-REQ-44 |
| Cliente clica numa posição futura da régua | nada acontece; a pergunta atual fica | E02-REQ-20 |
| Duas gravações para a mesma pergunta | uma só resposta por pergunta; a última gravação vence | E02-REQ-25, E02-REQ-26 |
| Edita uma pergunta anterior e regrava | substitui só essa resposta e volta à primeira pergunta sem resposta | E02-REQ-36, E02-REQ-37 |
| Falha ao gravar uma resposta | mantém a pergunta atual e o texto; anuncia «Não conseguimos falar com o servidor. Tente outra vez.» com tentar de novo | E02-REQ-30, E02-REQ-31 |
| Sem conexão | barra «Sem conexão — suas respostas salvas continuam aqui.»; nenhuma resposta é dada por gravada; as anteriores continuam visíveis | E02-REQ-32, E02-REQ-33 |
| Cancelar no dialog do envio final | fecha sem enviar; a 22ª resposta fica gravada e as 22 posições reabrem | E02-REQ-40, E02-REQ-43 |
| Envio final com resposta em falta | recusado; o formulário não trava | E02-REQ-46 |
| Falha ao gravar o envio final | formulário aberto, 22 respostas gravadas, erro anunciado com tentar de novo | E02-REQ-54 |
| Envio final confirmado noutra aba | a outra aba mostra o briefing já enviado, sem gravar de novo | E02-REQ-53 |
| Escrita depois do envio final | recusada; a resposta gravada fica intacta | E02-REQ-51 |
| Pergunta fora de 1–22 ou pedido fora de `confirmado` e `respondendo` | escrita recusada | E02-REQ-59, E02-REQ-60 |
| Cliente troca o idioma com o briefing aberto | a mesma pergunta aparece no novo idioma e o texto digitado fica no campo | E02-REQ-64 |
| Pergunta sem explicação no catálogo | mostra a pergunta e os exemplos, sem espaço vazio | E02-REQ-15 |
| Telemóvel a 390 px | régua e pergunta sem rolagem horizontal da página | E02-REQ-21 |

```mermaid
stateDiagram-v2
  [*] --> confirmado
  confirmado --> respondendo : primeira resposta gravada
  respondendo --> respondendo : resposta gravada ou editada
  respondendo --> aguardando_blueprint : envio final confirmado (OK)
  aguardando_blueprint --> aguardando_blueprint : escrita recusada
```

O briefing só aceita escrita entre `confirmado` e `respondendo`; antes do pagamento confirmado e depois do envio final não há escrita (AD-14).

## Requirements

### Abertura e acesso

- **E02-REQ-01 — Briefing abre com pagamento confirmado:** WHEN um cliente autenticado abre um pedido com pagamento confirmado e criação do livro incluída, o sistema shall mostrar o briefing.
- **E02-REQ-02 — Antes da confirmação não abre:** WHILE o pagamento de um pedido não estiver confirmado, o sistema shall não mostrar o briefing nem campos de resposta.
- **E02-REQ-03 — Pedido sem criação sem briefing:** WHERE o pedido não inclui a criação do livro, o sistema shall não mostrar o briefing.
- **E02-REQ-04 — Sem sessão volta depois:** WHEN um visitante sem sessão abre o endereço do briefing, o sistema shall levá-lo a `/entrar` e devolvê-lo ao mesmo pedido depois do login.
- **E02-REQ-05 — Briefing de outro cliente (INV-3):** IF um cliente abrir o endereço do briefing de um pedido alheio, THEN o sistema shall responder como pedido inexistente, sem mostrar dado nenhum.
- **E02-REQ-06 — Abertura na pergunta 1:** WHEN o cliente abre o briefing sem nenhuma resposta gravada, o sistema shall mostrar a pergunta 1.
- **E02-REQ-07 — Retoma na primeira sem resposta:** WHEN o cliente volta ao briefing a meio, o sistema shall abrir a primeira pergunta sem resposta gravada.
- **E02-REQ-08 — Retoma com as 22 respondidas:** WHEN o cliente volta com as 22 respostas gravadas e não enviadas, o sistema shall mostrar a pergunta 22 com o envio final disponível. `[ASSUMPTION: a ação «Enviar as 22 respostas» abre o dialog; ver E02-OQ-2.]`
- **E02-REQ-09 — Briefing enviado em leitura:** WHILE o formulário estiver enviado, o sistema shall mostrar o briefing em leitura, sem campos editáveis e sem ação de envio.
- **E02-REQ-10 — Mensagem depois do envio:** WHILE o formulário estiver enviado, o sistema shall mostrar «Recebemos suas 22 respostas. Seu blueprint sai em até 24h.».
- **E02-REQ-11 — Sem cronómetro:** O sistema shall não mostrar contagem regressiva nem cronómetro de prazo ao cliente.

### A pergunta e a régua

- **E02-REQ-12 — Uma pergunta por vez:** O sistema shall mostrar uma única pergunta no corpo do briefing de cada vez.
- **E02-REQ-13 — Texto do catálogo:** O sistema shall mostrar a pergunta, a explicação e os exemplos com os textos exatos do catálogo de idiomas.
- **E02-REQ-14 — Explicação e exemplo em corpo menor e cinza:** WHEN a pergunta tem explicação ou exemplos, o sistema shall mostrá-los abaixo da pergunta, em corpo menor e cinza.
- **E02-REQ-15 — Pergunta sem explicação:** WHEN a pergunta não tem explicação no catálogo, o sistema shall mostrar só a pergunta e os exemplos, sem espaço vazio.
- **E02-REQ-16 — Campo de resposta com rótulo visível:** O sistema shall mostrar em cada pergunta um campo de resposta em texto com rótulo visível. `[ASSUMPTION: todas as 22 perguntas aceitam resposta em texto livre; ver E02-OQ-1.]`
- **E02-REQ-17 — Régua de 22 posições:** O sistema shall mostrar uma régua lateral com 22 posições, uma por pergunta, durante todo o preenchimento.
- **E02-REQ-18 — Posições da régua:** O sistema shall marcar na régua a atual em vermelho, as respondidas em tinta e as não respondidas em papel-3.
- **E02-REQ-19 — Posição atual anunciada:** O sistema shall marcar a posição da pergunta atual da régua com `aria-current="step"`.
- **E02-REQ-20 — Só posição feita reabre:** O sistema shall permitir clicar apenas nas posições feitas da régua e deixar as futuras sem ação de clique.
- **E02-REQ-21 — Régua em telemóvel:** O sistema shall manter a régua e a pergunta sem rolagem horizontal da página a 390 px de largura.

### Salvar a resposta e falhas

- **E02-REQ-22 — Resposta vazia recusada:** IF o cliente enviar resposta vazia ou só com espaços, THEN o sistema shall manter a pergunta atual e indicar que a resposta é obrigatória.
- **E02-REQ-23 — Sem validação de conteúdo:** O sistema shall não validar o conteúdo das respostas nem sugerir respostas ao cliente.
- **E02-REQ-24 — Salvar ao enviar:** WHEN o cliente envia a resposta de uma pergunta, o sistema shall gravar o texto dessa pergunta no pedido.
- **E02-REQ-25 — Uma resposta por pergunta:** O sistema shall manter no máximo uma resposta gravada por pergunta de cada pedido.
- **E02-REQ-26 — Nova gravação substitui:** WHEN o cliente grava uma resposta nova para a mesma pergunta, o sistema shall substituir o texto anterior. `[ASSUMPTION: com duas abas abertas, a última gravação vence.]`
- **E02-REQ-27 — Avança para a seguinte:** WHEN a resposta é gravada e existe pergunta seguinte, o sistema shall mostrar a pergunta seguinte e marcar a anterior como feita.
- **E02-REQ-28 — Só grava ao enviar:** O sistema shall gravar a resposta apenas quando o cliente a envia, nunca a meio da digitação.
- **E02-REQ-29 — Primeira resposta entra em `respondendo`:** WHEN o cliente grava a primeira resposta de um pedido confirmado, o sistema shall passar o pedido ao estado `respondendo`.
- **E02-REQ-30 — Falha mantém pergunta e texto:** IF a gravação de uma resposta falhar, THEN o sistema shall manter a pergunta atual, o texto digitado e o estado do pedido.
- **E02-REQ-31 — Falha anunciada com nova tentativa:** IF a gravação de uma resposta falhar, THEN o sistema shall anunciar «Não conseguimos falar com o servidor. Tente outra vez.» com tentar de novo.
- **E02-REQ-32 — Sem conexão não dá por gravada:** WHILE o cliente está sem conexão, o sistema shall mostrar «Sem conexão — suas respostas salvas continuam aqui.» e não dar nenhuma resposta por gravada.
- **E02-REQ-33 — Sem conexão mantém as anteriores:** WHILE o cliente está sem conexão, o sistema shall manter visíveis as respostas já gravadas.
- **E02-REQ-34 — Fechar o browser não perde as anteriores:** WHEN o cliente fecha e reabre o browser a meio, o sistema shall mostrar as respostas já gravadas e marcá-las como feitas na régua.

### Voltar e editar

- **E02-REQ-35 — Reabrir pergunta feita:** WHEN o cliente clica numa posição feita da régua, o sistema shall reabrir essa pergunta com o texto da resposta gravada no campo.
- **E02-REQ-36 — Regravar editada substitui só essa:** WHEN o cliente regrava uma resposta reaberta, o sistema shall substituir apenas essa resposta.
- **E02-REQ-37 — Regravar volta à pergunta em aberto:** WHEN o cliente regrava uma resposta reaberta, o sistema shall voltar à primeira pergunta sem resposta. `[ASSUMPTION: com todas as 22 respondidas, volta à pergunta 22 com o envio final disponível.]`
- **E02-REQ-38 — Regravar mantém as outras:** WHEN o cliente regrava uma resposta reaberta, o sistema shall manter intactas as respostas das outras perguntas.

### Confirmação, envio final e trava

- **E02-REQ-39 — Dialog na 22ª resposta:** WHEN o cliente envia a resposta da pergunta 22, o sistema shall abrir o dialog «Enviar as 22 respostas?».
- **E02-REQ-40 — 22ª resposta gravada antes do dialog:** WHEN o cliente envia a resposta da pergunta 22, o sistema shall gravar essa resposta antes de abrir o dialog. `[ASSUMPTION: por isso Cancelar preserva a 22ª resposta.]`
- **E02-REQ-41 — Dialog explica a trava:** O sistema shall informar no dialog que, ao confirmar, as 22 respostas são enviadas e não podem mais ser editadas.
- **E02-REQ-42 — Foco em Cancelar:** WHEN o dialog abre, o sistema shall colocar o foco no botão «Cancelar».
- **E02-REQ-43 — Cancelar devolve a escolha livre:** WHEN o cliente cancela o dialog, o sistema shall fechá-lo sem enviar o formulário e manter todas as posições da régua reabríveis.
- **E02-REQ-44 — Envio final disponível com 22 respondidas:** WHILE as 22 respostas estiverem gravadas e o formulário não estiver enviado, o sistema shall oferecer a ação «Enviar as 22 respostas». `[ASSUMPTION: ver E02-OQ-2.]`
- **E02-REQ-45 — Envio final pede confirmação:** WHEN o cliente carrega em «Enviar as 22 respostas», o sistema shall abrir o dialog «Enviar as 22 respostas?».
- **E02-REQ-46 — Envio final exige 22 respostas:** IF faltar resposta em qualquer pergunta, THEN o sistema shall recusar o envio final e não travar o formulário.
- **E02-REQ-47 — OK envia e trava:** WHEN o cliente confirma no dialog, o sistema shall gravar o envio final e travar o formulário.
- **E02-REQ-48 (OKR-1) — Data do envio final:** WHEN o envio final é gravado, o sistema shall gravar a data do envio que inicia a janela de 24 h do blueprint.
- **E02-REQ-49 — Pedido aguardando blueprint:** WHEN o envio final é gravado, o sistema shall passar o pedido ao estado `aguardando_blueprint`.
- **E02-REQ-50 — Evento registado:** WHEN o envio final é gravado, o sistema shall registar a mudança na trilha de eventos do pedido.
- **E02-REQ-51 — Escrita após envio recusada:** IF o cliente tentar gravar uma resposta depois do envio final, THEN o sistema shall recusar a gravação e manter o texto gravado.
- **E02-REQ-52 — Nenhuma ação de reabrir:** O sistema shall não oferecer ao cliente nenhuma ação que reabra o formulário depois do envio final.
- **E02-REQ-53 — Envio final duplicado:** IF o envio final já tiver sido gravado noutra aba, THEN o sistema shall mostrar o briefing enviado sem gravar de novo.
- **E02-REQ-54 — Falha no envio final:** IF a gravação do envio final falhar, THEN o sistema shall manter o formulário aberto e anunciar o erro com tentar de novo.
- **E02-REQ-55 — Sem WhatsApp no envio final:** O sistema shall não enviar nenhuma mensagem ao n8n quando o envio final é gravado.

### Isolamento e escrita

- **E02-REQ-56 — Leitura isolada (INV-1):** O sistema shall deixar cada cliente ler apenas as respostas dos próprios pedidos.
- **E02-REQ-57 — Escrita isolada (INV-2):** IF um cliente tentar gravar ou enviar respostas de um pedido alheio, THEN o sistema shall recusar a operação e não alterar dados.
- **E02-REQ-58 — Escrita só por função do servidor:** O sistema shall aceitar escrita de resposta apenas por função do servidor que valide dono e estado do pedido.
- **E02-REQ-59 — Escrita só em estado próprio:** IF o pedido estiver fora de `confirmado` e `respondendo` no momento da gravação, THEN o sistema shall recusar a escrita.
- **E02-REQ-60 — Só perguntas 1 a 22:** IF a pergunta indicada estiver fora do intervalo de 1 a 22, THEN o sistema shall recusar a gravação.

### Idioma

- **E02-REQ-61 — Perguntas nos três idiomas (INV-6):** O sistema shall apresentar as 22 perguntas, as explicações e os exemplos em português, inglês e espanhol, conforme o idioma do cliente.
- **E02-REQ-62 — Textos pré-traduzidos no código (INV-7):** O sistema shall ler perguntas, explicações e exemplos do catálogo em código, com chaves idênticas nos três idiomas.
- **E02-REQ-63 — Sem tradução em pedido (INV-5):** O sistema shall não traduzir nenhum texto durante o pedido.
- **E02-REQ-64 — Idioma muda sem perder a resposta:** WHEN o cliente troca o idioma com o briefing aberto, o sistema shall mostrar a mesma pergunta no novo idioma e manter o texto digitado.

### Medição

- **E02-REQ-65 (OKR-4) — Envio final no rácio:** O sistema shall registar o envio final do formulário como o denominador do OKR-4.
- **E02-REQ-66 (OKR-3) — Data do envio em UTC:** O sistema shall gravar a data do envio final em UTC, para o relatório mensal contar os pedidos do mês.
- **E02-REQ-67 — Registo sem texto de resposta:** O sistema shall registar nos eventos e nos logs apenas IDs, datas e códigos de erro, nunca o texto das respostas.
- **E02-REQ-68 — Etapa do briefing na régua:** O sistema shall marcar a etapa «Briefing» como atual na régua de quatro etapas do Espaço do autor.

## Instrumentation

| OKR | Numerador | Denominador | Onde se lê | Quem lê | Requisito |
| --- | --- | --- | --- | --- | --- |
| OKR-1 | pedidos cujo blueprint foi publicado até 24 h após `respostas_enviadas_em` | pedidos cuja janela de 24 h fechou no mês | relatório mensal (E05), com o mês fechado em São Paulo | admin e dono do produto | E02-REQ-48, E02-REQ-49 |
| OKR-3 | pedidos do mês com blueprint e livro dentro dos prazos | pedidos do mês com as duas janelas fechadas | relatório mensal (E05), com o mês fechado em São Paulo | admin e dono do produto | E02-REQ-66, E02-REQ-48 |
| OKR-4 | pedidos com pagamento confirmado (E01) | envio final do formulário (E02) | leitura mensal ainda sem lugar no relatório mensal (E02-OQ-3) | dono do produto | E02-REQ-65, E02-REQ-49 |

Bandas alvo no primeiro mês de operação real: OKR-1 ≥ 85%, OKR-3 ≥ 80% e OKR-4 ≥ 70%.

**O que não se regista:** nome, e-mail, telefone e o texto das respostas. Os eventos guardam IDs, datas e códigos de erro (E02-REQ-67). O envio final não chama o n8n (E02-REQ-55).

## Seams

| Outro lado | O que este épico precisa ou oferece | Dono | Se indisponível |
| --- | --- | --- | --- |
| Sessão, conta e perfil (Supabase Auth / E01) | precisa de sessão autenticada, destino guardado no login e idioma do perfil | E01 | sem sessão, o cliente vai a `/entrar`; o briefing não abre |
| Modelo do pedido e confirmação do pagamento (E01 / E05) | precisa de pedido com `pagamento_confirmado_em`, `inclui_criacao` e estado `confirmado` | E01 (modelo); E05 (confirmação) | o briefing fica fechado enquanto o pagamento não está confirmado |
| Catálogo de textos (E01) | oferece `lib/i18n/{pt,en,es}.ts`; precisa das chaves `briefing.*` nos três idiomas | E01 | uma chave em falta não compila (o catálogo é o contrato) |
| E05 — leitura das respostas | oferece as 22 respostas em ordem no papel do pedido (E05-REQ-08) | E05 | o admin não lê as respostas |
| E05 — fila e atraso | oferece a data do envio final que alimenta «formulário enviado» e «blueprint atrasado» (INV-11) | E05 | a fila mostra a etapa sem a data do envio |
| E05 — relatório mensal | lê `respostas_enviadas_em` para OKR-1 e OKR-3; o OKR-4 ainda não tem lugar no relatório | E05 | OKR-1 e OKR-3 sem numerador; OKR-4 sem lugar (E02-OQ-3) |
| E03 — ciclo do blueprint | oferece as 22 respostas enviadas que iniciam o blueprint | E03 | o pedido fica em `aguardando_blueprint` à espera de produção |
| n8n | nada atravessa: o envio final não chama o n8n (AD-12) | E05 | não se aplica |

```mermaid
sequenceDiagram
  actor M as Marina
  participant B as Briefing
  participant P as Postgres
  participant A as Admin (E05)
  M->>B: envia a resposta 22 e confirma OK
  B->>P: grava envio final
  P-->>B: estado aguardando_blueprint e respostas_enviadas_em
  B-->>M: «Recebemos suas 22 respostas. Seu blueprint sai em até 24h.»
  A->>P: lê a fila «formulário enviado»
  P-->>A: 22 respostas e a data do envio
```

## Product specifics

Este épico não tem modelo nem geração: nenhuma resposta é avaliada, sugerida ou corrigida por máquina.

| Específico deste épico | Regra | Requisito |
| --- | --- | --- |
| Espaço do autor no telemóvel | o cliente chega pelo WhatsApp; o briefing abre no link, sem menu, com a régua de quatro etapas do sistema na etapa «Briefing» | E02-REQ-68, E02-REQ-17, E02-REQ-21 |
| Papel, tinta e uma intervenção vermelha | pergunta na voz Fraunces; número e metadados em IBM Plex Mono; explicação e exemplo em corpo menor e cinza; a posição atual da régua é o vermelho da tela | E02-REQ-13, E02-REQ-14, E02-REQ-18 |
| Voz da editora | encoraja sem vender, estados primeiro, ação sempre um verbo; «Enviar as 22 respostas?», «Recebemos suas 22 respostas. Seu blueprint sai em até 24h.», «Sem conexão — suas respostas salvas continuam aqui.», «Não conseguimos falar com o servidor. Tente outra vez.» | E02-REQ-41, E02-REQ-10, E02-REQ-31, E02-REQ-32 |
| Uma pergunta liberada por vez | nunca um formulário com 22 campos abertos; o corpo tem uma pergunta e o seu campo, e a régua lateral carrega o progresso | E02-REQ-12, E02-REQ-17 |
| Régua das 22 posições | uma posição por pergunta com estado de feita, atual ou futura; o desenho de cada estado fica no `ux-epic` de E02, que ainda não existe (E02-OQ-4) | E02-REQ-17, E02-REQ-18 |
| Só texto obrigatório | o sistema exige texto na resposta e não julga o conteúdo nem sugere texto; o texto da pergunta 10 traz a nota de escopo do dono do produto (narrador não confiável ou alternância de narradores consulta a equipa por WhatsApp) | E02-REQ-22, E02-REQ-23, E02-REQ-13 |
| Trilíngue, mesma forma | perguntas, explicações e exemplos em português, inglês e espanhol pré-traduzidos no catálogo em código; a troca de língua não perde o texto digitado | E02-REQ-61, E02-REQ-62, E02-REQ-64 |
| Sem cronómetro para o cliente | o prazo de 24 h vive na ficha como texto declarado, nunca como contagem regressiva | E02-REQ-11 |
| Acessibilidade | alvos ≥ 44 px nas ações principais, foco visível de 2 px, dialog nativo com foco em «Cancelar» e a posição atual anunciada na régua | E02-REQ-42, E02-REQ-19 |

## Changes to the parent

**Nenhum OKR, invariante, noun, entrada de outro épico ou linha do Contract Index do PRD pai ou da iniciativa muda.** O que há é uma divergência entre o contrato do `arch-spine` e o código já em `main` (E01), que o `arch-epic` de E02 tem de resolver antes de a Sofia fatiar histórias:

| Onde | Contrato (`arch-spine` / `arch-epic` de E05) | O que está em `main` hoje | O que o `arch-epic` de E02 deve resolver |
| --- | --- | --- | --- |
| `app.estado_pedido` | nove estados: `aguardando_pagamento`, `em_analise`, `confirmado`, `cancelado`, `respondendo`, `aguardando_blueprint`, `em_revisao`, `aprovado`, `concluido` (AD-2; secção *Máquina de estados e situação derivada*) | `supabase/migrations/20261215000000_fundacao.sql` cria cinco: `pendente`, `em_analise`, `em_producao`, `concluido`, `cancelado`; `lib/dominio/pedido.ts` espelha estes | migração aditiva que leve o enum e o código ao contrato do spine, ou decisão escrita que o substitua; E02 usa `confirmado`, `respondendo` e `aguardando_blueprint` |
| `app.respostas` | 22 linhas por pedido: `(pedido_id, pergunta_numero, texto)`, escrita só por E02 (AD-14; `arch-epic` de E05, secções *Story seam contracts* e *Data schema and migrations*) | tabela criada como resposta da equipa: `pedido_id` ou `consulta_id`, `autor_id` (admin) e `corpo`; a resposta da equipa a um pedido ou a uma consulta | nova tabela ou redesenho compatível para as 22 respostas numeradas de 1 a 22, antes de S1; a tabela atual não serve ao briefing |
| `app.pedidos.respostas_enviadas_em` | data de marco do envio final, lida por `app.pedidos_operacao` e `relatorio_mensal` e por INV-11 (AD-4, AD-17) | a coluna não existe em nenhuma migração de `main` | criar a coluna em UTC na migração de E02 |

A divergência não muda nenhum requisito deste documento: E02 segue o contrato do spine. As histórias de E05 já refinadas também usam os estados do spine, portanto a resolução toca E01 e E05, não mudando nenhuma promessa do PRD.

## Chunky story slice map

Duas histórias seguem a mesma costura que a jornada pede: a Marina responde e edita, e depois confirma o envio e o formulário trava. As duas dependem do `arch-epic` e do `ux-epic` de E02 (E02-OQ-4, E02-OQ-5) antes de a Sofia as refinar.

| História | Resultado numa frase | Jornadas |
| --- | --- | --- |
| **S1 — Responder o briefing** | a Marina abre o briefing com o pagamento confirmado, responde pergunta a pergunta com explicação e exemplo, volta a uma anterior, corrige, fecha o browser e retoma; as respostas ficam gravadas e ninguém mais as lê nem escreve | E02-UJ-1 |
| **S2 — Enviar as 22 respostas e travar** | na 22ª, a Marina confirma o envio final, o formulário trava, o pedido passa a `aguardando_blueprint` e a data do envio inicia o prazo de 24 h; Cancelar devolve a escolha livre, uma falha mantém o formulário aberto e outra aba vê o briefing já enviado | E02-UJ-2 |

**Cobertura de 100%.** Nenhum requisito, medição ou invariante fica sem história.

| Item | História |
| --- | --- |
| E02-REQ-01 | S1 |
| E02-REQ-02 | S1 |
| E02-REQ-03 | S1 |
| E02-REQ-04 | S1 |
| E02-REQ-05 | S1 |
| E02-REQ-06 | S1 |
| E02-REQ-07 | S1 |
| E02-REQ-08 | S2 |
| E02-REQ-09 | S2 |
| E02-REQ-10 | S2 |
| E02-REQ-11 | S2 |
| E02-REQ-12 | S1 |
| E02-REQ-13 | S1 |
| E02-REQ-14 | S1 |
| E02-REQ-15 | S1 |
| E02-REQ-16 | S1 |
| E02-REQ-17 | S1 |
| E02-REQ-18 | S1 |
| E02-REQ-19 | S1 |
| E02-REQ-20 | S1 |
| E02-REQ-21 | S1 |
| E02-REQ-22 | S1 |
| E02-REQ-23 | S1 |
| E02-REQ-24 | S1 |
| E02-REQ-25 | S1 |
| E02-REQ-26 | S1 |
| E02-REQ-27 | S1 |
| E02-REQ-28 | S1 |
| E02-REQ-29 | S1 |
| E02-REQ-30 | S1 |
| E02-REQ-31 | S1 |
| E02-REQ-32 | S1 |
| E02-REQ-33 | S1 |
| E02-REQ-34 | S1 |
| E02-REQ-35 | S1 |
| E02-REQ-36 | S1 |
| E02-REQ-37 | S1 |
| E02-REQ-38 | S1 |
| E02-REQ-39 | S2 |
| E02-REQ-40 | S2 |
| E02-REQ-41 | S2 |
| E02-REQ-42 | S2 |
| E02-REQ-43 | S2 |
| E02-REQ-44 | S2 |
| E02-REQ-45 | S2 |
| E02-REQ-46 | S2 |
| E02-REQ-47 | S2 |
| E02-REQ-48 (OKR-1) | S2 |
| E02-REQ-49 | S2 |
| E02-REQ-50 | S2 |
| E02-REQ-51 | S2 |
| E02-REQ-52 | S2 |
| E02-REQ-53 | S2 |
| E02-REQ-54 | S2 |
| E02-REQ-55 | S2 |
| E02-REQ-56 | S1 |
| E02-REQ-57 | S1 |
| E02-REQ-58 | S1 |
| E02-REQ-59 | S1 |
| E02-REQ-60 | S1 |
| E02-REQ-61 | S1 |
| E02-REQ-62 | S1 |
| E02-REQ-63 | S1 |
| E02-REQ-64 | S1 |
| E02-REQ-65 (OKR-4) | S2 |
| E02-REQ-66 (OKR-3) | S2 |
| E02-REQ-67 | S2 |
| E02-REQ-68 | S1 |
| INV-1 | S1 |
| INV-2 | S1 |
| INV-3 | S1 |
| INV-5 | S1 |
| INV-6 | S1 |
| INV-7 | S1 |

## Open questions

- **E02-OQ-1 — Tipo de resposta.** Todas as 22 perguntas recebem texto livre, ou alguma (por exemplo «Idioma» e «Gênero Principal») deve ser escolha fechada? Dono: dono do produto, antes de S1. Bloqueia E02-REQ-16; `[ASSUMPTION: todas são texto livre, com validação só de vazio.]`
- **E02-OQ-2 — Voltar a enviar depois de Cancelar.** Quando as 22 respostas estão gravadas e o envio final foi cancelado, qual ação reabre o dialog? Proposta: a ação primária «Enviar as 22 respostas». Dono: dono do produto, antes de S2. Bloqueia E02-REQ-08, E02-REQ-44 e E02-REQ-45.
- **E02-OQ-3 — Onde se lê o OKR-4.** E01 regista o numerador e E02 o denominador, mas o `relatorio_mensal` de E05 mede OKR-1, OKR-2, OKR-3 e OKR-5; falta o OKR-4. Dono: Winston e Sofia, antes de S2. Bloqueia E02-REQ-65.
- **E02-OQ-4 — Telas do briefing.** Não existe `ux-epic` de E02; o desenho da pergunta, da régua e do dialog vive em E01/E05 e no `EXPERIENCE` do sistema. Dono: Sally, antes de S1. Bloqueia todo o épico.
- **E02-OQ-5 — Divergência de estado e `respostas` no código de E01.** O enum de cinco estados e a tabela `app.respostas` de resposta da equipa contradizem o spine (ver [Changes to the parent](#changes-to-the-parent)). Dono: Winston, no `arch-epic` de E02, antes de S1. Bloqueia todo o épico.
- **Para E03 e E05 — correção depois do envio.** O ticket diz que correções passam pelo admin e por E03, mas nem o PRD de E05 nem o de E03 desenham essa via. Dono: Sofia, quando for pedida.
