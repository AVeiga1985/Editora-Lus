---
title: "Epic PRD — E06: Falar com suporte"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
description: "One capability's requirements, with or without a parent PRD: journeys, EARS requirements, rules, measures."
not_for: "Work with several capabilities, which needs its outcomes and epic map first (`prd`); a hobby project, or an idea to try before committing (`prototype-plan`); a single story, which is a story ticket from Sofia (`bmad-agent-po`); a regulated or contracted baseline (`srs`)."
agents: [bmad-agent-pm]
facilitation_order: [context, invariants, journeys-and-flows, rules-edge-cases-and-failure-modes, requirements, instrumentation, seams, product-specifics, changes-to-the-parent, chunky-story-slice-map, open-questions]
guidance: C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/.agents/skills/bmod-method/doc-templates/guidance-method.md
rubric: C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/.agents/skills/bmod-method/doc-templates/rubric-planning.md
lint: uv run "{project-root}/_bmad/method/scripts/spec_lint.py" "{doc}"
status: final
created: 2026-12-13
updated: 2026-12-13
view: offer
mode: freeform
---

# Epic PRD — E06: Falar com suporte

## Table of Contents

- [Context](#context)
- [Invariants](#invariants)
- [Journeys and flows](#journeys-and-flows)
- [Requirements](#requirements)
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes)
- [Instrumentation](#instrumentation)
- [Seams](#seams)
- [Product specifics](#product-specifics)
- [Changes to the parent](#changes-to-the-parent)
- [Chunky story slice map](#chunky-story-slice-map)
- [Open questions](#open-questions)

## Context

**Documento pai:** [Plataforma de Pedidos de Blueprint](../../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md). **Desenho técnico:** [arch-spine](../../../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md) — o `arch-epic` de E06 ainda não existe e nasce depois deste documento. **UX:** nenhum `ux-epic` de E06 ainda; as duas telas estão por desenhar (ver [Open questions](#open-questions)).

**Objetivo, numa frase:** o cliente fala com a editora por conversa dentro da sua conta, e o admin responde no mesmo painel onde opera os pedidos, sem WhatsApp e sem conta à mão.

O épico nasceu de uma decisão do dono do produto a 2026-12-13: a reclamação deixa de depender só do WhatsApp. A conversa vive **na conta**, não no pedido, e pode referenciar um pedido sem pertencer a ele — dúvidas de pagamento nascem antes de qualquer pedido existir.

| Herdado do pai | Handle | O que obriga neste épico |
| --- | --- | --- |
| CAP-7 | estado como fonte única | a conversa nunca muda o estado de um pedido referenciado |
| CAP-8 | interface trilíngue | toda a superfície nova fala as três línguas a partir de `lib/i18n` |
| INV-1 → leitura isolada | isolamento | o cliente lê só as conversas da conta dele |
| INV-2, INV-4 → escrita isolada e autoridade | autoridade | os dois lados escrevem por RPC; o admin é confirmado em cada chamada |
| INV-3 → sem acesso cruzado | isolamento | nenhuma conversa abre fora da conta a que pertence |
| INV-6, INV-7 → trilíngue | três idiomas | as chaves `suporte.*` nascem no código, nos três ficheiros, e são revistas |
| INV-9 → expurgo sem pagamento | expurgo | a conversa de cadastro expurgado segue o cadastro; a referência ao pedido some, a conversa não |

**OKR:** OKR-5 → Passable ≥ 80%. A reclamação feita na plataforma entra no denominador do OKR-5 como segunda fonte, ao lado da anotação manual do WhatsApp de E05; cada fonte fica identificada pela sua etiqueta (E06-OQ-4).

**Decidido em 2026-12-13, pelo dono do produto:**

- O suporte vive **na conta**, com opção de referenciar um pedido (E06-OQ-1).
- É uma **conversa**, com mensagens de ambos os lados, não um bilhete único (E06-OQ-2).
- Os avisos ficam **só dentro da plataforma**: o admin vê a conversa nova no painel e o cliente vê a resposta no dele; nada sai por WhatsApp nem por e-mail (E06-OQ-3).
- As duas fontes de reclamação — o painel e o WhatsApp anotado à mão — **mantêm-se separadas**, com etiqueta a identificar a do painel (E06-OQ-4). **Ampliada em 2026-12-13:** as duas contam no OKR-5; a plataforma é a segunda fonte (E06-REQ-27).

**Fora deste épico:** anexos nas mensagens; aviso por WhatsApp ou e-mail; mudança de estado de pedido por conversa; histórico de conversas de cadastro expurgado; chat em tempo real — a conversa é assíncrona, lida quando cada lado entra.

## Invariants

Os invariantes são os do pai, citados por handle e ID. Este épico **não acrescenta invariante local**.

| Handle | ID | O que este épico impõe |
| --- | --- | --- |
| Leitura isolada | INV-1 | a leitura do cliente passa por vista com `security_invoker`; ele lê só a conta dele |
| Escrita isolada | INV-2 | os dois lados escrevem só por RPC; nenhuma tela faz `update` direto |
| Sem acesso cruzado | INV-3 | um pedido a conversa de outra conta é recusa registada, nunca uma leitura |
| Autoridade do admin | INV-4 | cada RPC do admin reconfirma `app.e_admin()`; tentativa negada grava `acessos_negados` |
| Interface trilíngue | INV-6 | toda a string de suporte lê de `lib/i18n/{pt,en,es}` |
| Traduções revistas | INV-7 | as chaves `suporte.*` nascem no código, nos três ficheiros, e são revistas |
| Expurgo sem pagamento | INV-9 | a conversa de um cadastro expurgado é apagada com ele; a referência a pedido some antes |

## Journeys and flows

### E06-UJ-1 — Marta pergunta antes de pagar

Marta, cliente nova, criou a conta, olhou o catálogo e ainda não criou pedido. Abre o painel do cliente e vê a aba **«Falar com Suporte»** (E06-REQ-01). Dentro, a lista está vazia: «Sem conversas. Quando escrever para a editora, a conversa aparece aqui.» (E06-REQ-02). Toca em **Nova conversa**, escolhe o tipo **«Dúvida»**, deixa a referência de pedido em branco — nem tem um — e escreve: «Posso pagar só o blueprint?» (E06-REQ-03, E06-REQ-04, E06-REQ-06). Envia; a mensagem fica gravada com o nome e a hora, dentro da plataforma (E06-REQ-08).

Do outro lado, o admin abre o painel e vê **«Suporte»** no grupo «Fora do pedido», com o número **1** ao lado (E06-REQ-11, E06-REQ-12). Abre, lê a dúvida de Marta com o nome, a hora e a etiqueta de tipo (E06-REQ-13, E06-REQ-14). Nada saiu por WhatsApp; a pergunta não passou pelo número pessoal de ninguém (E06-REQ-23).

*Fluxo alternativo:* um cliente com pedidos escolhe um na hora de criar, e o número do pedido aparece junto à conversa nos dois painéis (E06-REQ-06, E06-REQ-07).

### E06-UJ-2 — A resposta volta ao painel

O admin responde dentro da conversa (E06-REQ-15). Para Marta, a conversa fica com o selo de resposta nova (E06-REQ-09). No dia seguinte ela entra, vê o selo, abre e lê; o sistema marca as mensagens do admin como lidas (E06-REQ-10). Ela responde de volta e a conversa continua, sempre assíncrona, cada lado lendo quando entra.

Dias depois de resolvido, o admin encerra a conversa: ela fica «encerrada», com todas as mensagens guardadas (E06-REQ-16). Duas semanas depois, Marta volta e responde à mesma; a conversa reabre e volta a contar como nova para o admin (E06-REQ-17).

### E06-UJ-3 — A reclamação que não se perde

Um cliente com pedido atrasado abre o suporte e escolhe o tipo **«Reclamação»**, referenciando o pedido **12** (E06-REQ-04, E06-REQ-06). A etiqueta **«Reclamação»** aparece para ele e para o admin, na lista e dentro da conversa (E06-REQ-05, E06-REQ-07). O admin responde pela plataforma (E06-REQ-15) e nada muda no pedido 12: o estado continua o mesmo (E06-REQ-24).

No relatório mensal de E05, o OKR-5 passa a ler as duas fontes: a anotação manual do WhatsApp e a reclamação etiquetada da plataforma, cada uma com a sua etiqueta (E06-REQ-27). E se o pedido 12 for expurgado um dia, a conversa fica na conta, sem a referência (E06-REQ-25).

```mermaid
flowchart LR
  C[Cliente no painel] -->|cria e responde| T[Conversa na conta]
  T -->|selo de resposta nova| C
  A[Admin no painel] -->|lê, responde, encerra| T
  T -->|contagem de novas| A
  T -.->|referência opcional| P[Pedido, sem mudar de estado]
```

## Requirements

### A aba do cliente e a conversa

- **E06-REQ-01 — A aba do cliente:** WHEN o cliente entra na conta, o sistema shall mostrar a aba «Falar com Suporte» na navegação do painel do cliente.
- **E06-REQ-02 — A lista do cliente:** WHEN o cliente abre a aba, o sistema shall listar as conversas dele com assunto, tipo, estado e a última mensagem.
- **E06-REQ-03 — Nova conversa:** WHEN o cliente inicia uma conversa, o sistema shall pedir o assunto, o tipo e a primeira mensagem.
- **E06-REQ-04 — Os três tipos:** o cliente shall escolher o tipo da conversa entre «Ajuda», «Dúvida» e «Reclamação».
- **E06-REQ-05 — A etiqueta da reclamação:** IF o cliente escolhe «Reclamação», THEN o sistema shall mostrar a etiqueta «Reclamação» ao cliente e ao admin.
- **E06-REQ-06 — A referência ao pedido:** WHEN o cliente cria a conversa, o sistema shall oferecer referenciar um pedido dele, sem obrigação.
- **E06-REQ-07 — O número do pedido:** IF a conversa referencia um pedido, THEN o sistema shall mostrar o número do pedido junto à conversa nos dois painéis.
- **E06-REQ-08 — A mensagem do cliente:** WHEN o cliente envia uma mensagem, o sistema shall gravá-la com o autor e a hora, sem sair da plataforma.
- **E06-REQ-09 — A resposta não lida:** IF o admin responde, THEN o sistema shall marcar a conversa com resposta nova para o cliente até ele abrir.
- **E06-REQ-10 — Abrir marca lida:** WHEN o cliente abre a conversa com resposta nova, o sistema shall marcar as mensagens do admin como lidas.

### A caixa de entrada do admin

- **E06-REQ-11 — A entrada na trilha:** WHEN o admin entra no painel, o sistema shall mostrar «Suporte» no grupo «Fora do pedido» da trilha lateral.
- **E06-REQ-12 — A contagem de novas:** o sistema shall mostrar ao admin o número de conversas com mensagem nova do cliente.
- **E06-REQ-13 — A lista do admin:** WHEN o admin abre «Suporte», o sistema shall listar as conversas com cliente, assunto, tipo, referência e última mensagem.
- **E06-REQ-14 — A conversa aberta:** WHEN o admin abre uma conversa, o sistema shall mostrar todas as mensagens em ordem, com autor e hora.
- **E06-REQ-15 — A resposta do admin:** WHEN o admin responde, o sistema shall gravar a resposta com o nome dele e marcar a conversa para o cliente.
- **E06-REQ-16 — Encerrar:** WHEN o admin encerra uma conversa, o sistema shall marcá-la «encerrada» sem excluir nenhuma mensagem.
- **E06-REQ-17 — Reabrir:** IF o cliente responde a uma conversa encerrada, THEN o sistema shall reabri-la e contá-la de novo na contagem de novas.

### Quem lê e quem escreve

- **E06-REQ-18 — Leitura isolada:** o sistema shall mostrar ao cliente só as conversas criadas pela conta dele.
- **E06-REQ-19 — A tentativa cruzada:** IF alguém pede uma conversa de outra conta, THEN o sistema shall negar e registar a tentativa.
- **E06-REQ-20 — A escrita do cliente:** o sistema shall aceitar mensagens do cliente só por RPC que confirma a sessão e a propriedade.
- **E06-REQ-21 — A escrita do admin:** o sistema shall aceitar a resposta do admin só por RPC de admin que confirma o papel.
- **E06-REQ-22 — A tentativa sem autoridade:** IF uma chamada de escrita falha na autoridade, THEN o sistema shall registar a tentativa em `acessos_negados`.

### Fronteiras

- **E06-REQ-27 (OKR-5) — A segunda fonte do OKR-5:** IF uma conversa de reclamação referencia um pedido atrasado, THEN o sistema shall contá-la no OKR-5 do mês da reclamação.
- **E06-REQ-28 — Reclamação sem pedido:** IF a reclamação não referencia pedido, THEN o sistema shall mantê-la fora da medição do OKR-5.
- **E06-REQ-23 — Nada sai da plataforma:** o sistema shall avisar uma mensagem de suporte só dentro da plataforma, sem WhatsApp nem e-mail.
- **E06-REQ-24 — O pedido não muda:** nenhuma mensagem de suporte shall alterar o estado do pedido referenciado.
- **E06-REQ-25 — A referência expurgada:** IF o pedido referenciado é expurgado, THEN o sistema shall manter a conversa e limpar a referência.
- **E06-REQ-26 — Trilíngue:** a superfície de suporte shall ler todas as strings de `lib/i18n` nos três idiomas.

## Rules, edge cases and failure modes

| Caso | O que o produto faz |
| --- | --- |
| Cliente sem nenhum pedido | O campo de referência mostra «sem pedido para referenciar»; a conversa nasce sem referência, nunca é travada por isso |
| Cadastro novo, sem pagamento | A conversa vive na conta e segue a conta no expurgo de 90 dias (INV-9, AD-16); nada de suporte depende de pedido pago |
| Dois admins na mesma conversa | Ambos respondem; cada mensagem guarda o autor; a segunda resposta é uma mensagem nova, não uma substituição |
| Admin desativado | A RPC nega e regista em `acessos_negados` (INV-4); a conversa fica à espera de um admin ativo |
| Mensagem vazia ou em branco | A RPC recusa com o erro no campo; nada é gravado |
| Cliente responde a conversa encerrada | A conversa reabre e volta à contagem (E06-REQ-17) |
| Admin lê enquanto o cliente escreve | A contagem de novas recalcula ao gravar; nenhuma mensagem se perde nem se sobrepõe |
| Pedido referenciado expurgado | A conversa fica na conta, a referência é limpa (E06-REQ-25); a etiqueta e o histórico continuam |
| Reclamação sem pedido referenciado | Entra no suporte e é respondida como qualquer conversa; fica fora da conta do OKR-5 (E06-REQ-28) |
| Cadastro expurgado | As conversas são apagadas com o cadastro, pela mesma função agendada (AD-16) |

## Instrumentation

**OKR-5 → Passable ≥ 80%.** O denominador do OKR-5 passa a ler as duas fontes: a reclamação anotada à mão por WhatsApp no relatório de E05 e a reclamação etiquetada do suporte da plataforma. A reclamação da plataforma conta no mês da sua mensagem, fechado em São Paulo, e só entra quando referencia o pedido atrasado (E06-REQ-27, E06-REQ-28). Onde se lê: no relatório mensal de E05, que passa a somar as duas fontes — mudança do relatório, para o Winston desenhar no `arch` de E05.

| Fonte do OKR-5 | Onde nasce | Etiqueta |
| --- | --- | --- |
| WhatsApp, anotada à mão | a anotação no relatório (E05-REQ-76, E05-REQ-78) | a linha do relatório, com o autor |
| Suporte da plataforma | a conversa do tipo «Reclamação» (E06-REQ-05) | a etiqueta «Reclamação», nos dois painéis |

O que se lê da plataforma, além do OKR-5:

| Leitura | Onde | Quem |
| --- | --- | --- |
| Conversas com mensagem nova do cliente | a contagem ao lado de «Suporte» na trilha (E06-REQ-12) | admin |
| Estado e última mensagem de cada conversa | a lista de cada lado | admin e cliente |

## Seams

| Outro lado | O que este épico precisa ou oferece | Dono | Se indisponível |
| --- | --- | --- | --- |
| E01 — sessão do cliente | a conta, o painel do cliente e as RPCs de fundação | E01 | o suporte não abre; nada é escrito |
| E01 — pedidos da conta | a lista de que vem a referência opcional | E01 | a referência nasce vazia; a conversa não depende dela |
| E01 — expurgo (AD-16) | apaga conversas do cadastro expurgado | E01 | nenhuma conversa sobrevive a cadastro apagado |
| E05 — trilha do admin | o grupo «Fora do pedido», onde entra «Suporte» | E05 | a entrada não aparece; as RPCs continuam a funcionar |
| E05 — relatório mensal | lê a reclamação da plataforma como segunda fonte do OKR-5 (E06-REQ-27) | E05 (leitura), E06 (fonte) | o OKR-5 volta a contar só o WhatsApp |
| Supabase Auth | a sessão dos dois lados | E01 | nenhum dos dois painéis abre |
| `lib/i18n` | as chaves `suporte.*` nos três idiomas | E01 (fundação) | a tela não tem texto |
| n8n | **nada** — decisão E06-OQ-3: nenhum fluxo de suporte sai da plataforma | — | nada sai |

## Product specifics

### O tom das duas superfícies

O suporte herda o tom de **Consultas** no painel do admin (ux-epic de E05): conversa não é venda nem etapa de pedido, e a lista não se parece com a fila. A etiqueta **«Reclamação»** é uma pílula de tipo, em mono, como a etiqueta CONSULTA das consultas; não introduz cor nova fora do sistema de design. Os três tipos usam as palavras do dono do produto: **Ajuda**, **Dúvida** e **Reclamação**.

### Estados da conversa, nos dois lados

A conversa tem três estados que qualquer dos dois lados lê: **aberta**, com mensagens novas de um lado, e **encerrada**. O selo de resposta nova é por lado: o que o admin lê não muda o que o cliente vê, e cada lado marca lida ao abrir.

## Changes to the parent

Este épico é **novo** no pai e nenhuma linha existente muda. As entradas a criar, para a Sofia aplicar ao sincronizar:

| Onde | Entrada nova |
| --- | --- |
| Capabilities Matrix | **CAP-10 — Suporte em plataforma: conversas do cliente com resposta do admin** · Owning Epics: E06 · OKRs Moved: nenhum |
| Epic map | nó **E06 [E06 Falar com suporte]** a partir de E01, em paralelo com E05: `E01 --> E06` |
| Epic map — secção E06 | uma linha de apresentação e o «**Necessita:** E01 (conta, painel do cliente e modelo de pedido)» |
| `Deferred decisions` | nenhuma decisão nova do pai; as OQ deste épico vivem aqui |

O OKR-5 do pai já media «primeira mensagem do cliente»; com a segunda fonte, essa medida fica fiel ao pai sem mudar uma linha dele. O que muda é o documento irmão: o relatório de E05 soma as duas fontes, com os requisitos E05-REQ-77 e a instrumentação de E05 já corrigidos pelo PM a 2026-12-13, e trabalho novo do Winston no `arch` de E05.

O `tickets.toml` também não conhece o E06: a Sofia cria a pasta do épico, o ticket e as dependências ao adotar este documento.

## Chunky story slice map

Duas histórias, na ordem em que se constroem; a segunda depende da primeira porque as RPCs e a tabela nascem na S1.

| História | Resultado numa frase | Jornadas |
| --- | --- | --- |
| S1 — A conversa do cliente | a aba existe, a conversa nasce com tipo e referência opcional, as mensagens vão e voltam, e a reclamação fica etiquetada e isolada | E06-UJ-1 (cliente), E06-UJ-2 (cliente), E06-UJ-3 |
| S2 — A caixa de entrada do admin | o admin vê a contagem, lê, responde, encerra e reabre, com a mesma trilha e as mesmas regras de autoridade | E06-UJ-1 (admin), E06-UJ-2 (admin) |

**Cobertura de 100%.** Cada requisito e cada invariante citado pertence a uma história. A leitura da segunda fonte do OKR-5 vive no relatório de E05 (S3 de E05); o que a S1 entrega é a fonte — a conversa de reclamação, referenciada e etiquetada (E06-REQ-27).

| Item | História |
| --- | --- |
| E06-REQ-01 | S1 |
| E06-REQ-02 | S1 |
| E06-REQ-03 | S1 |
| E06-REQ-04 | S1 |
| E06-REQ-05 | S1 |
| E06-REQ-06 | S1 |
| E06-REQ-07 | S1 |
| E06-REQ-08 | S1 |
| E06-REQ-09 | S1 |
| E06-REQ-10 | S1 |
| E06-REQ-18 | S1 |
| E06-REQ-19 | S1 |
| E06-REQ-20 | S1 |
| E06-REQ-23 | S1 |
| E06-REQ-24 | S1 |
| E06-REQ-25 | S1 |
| E06-REQ-26 | S1 |
| E06-REQ-27 (OKR-5) | S1 |
| E06-REQ-28 | S1 |
| E06-REQ-11 | S2 |
| E06-REQ-12 | S2 |
| E06-REQ-13 | S2 |
| E06-REQ-14 | S2 |
| E06-REQ-15 | S2 |
| E06-REQ-16 | S2 |
| E06-REQ-17 | S2 |
| E06-REQ-21 | S2 |
| E06-REQ-22 | S2 |
| INV-1 | S1 |
| INV-2 | S1 |
| INV-3 | S1 |
| INV-4 | S2 |
| INV-6 | S1 |
| INV-7 | S1 |
| INV-9 | S1 |

## Open questions

**Fechadas em 2026-12-13 pelo dono do produto:**

- **E06-OQ-1 — Na conta, não no pedido.** A conversa vive na conta, com opção de referenciar um pedido; dúvidas de pagamento nascem antes de existir pedido (E06-REQ-06).
- **E06-OQ-2 — Conversa, não bilhete.** Os dois lados trocam mensagens; «tirar dúvidas» raramente fecha numa troca (E06-REQ-03, E06-REQ-08, E06-REQ-15).
- **E06-OQ-3 — Aviso só dentro da plataforma.** O admin vê a conversa nova no painel e o cliente vê a resposta no dele; nada sai por WhatsApp nem por e-mail (E06-REQ-23).
- **E06-OQ-4 — Duas fontes separadas.** A reclamação do painel fica com a etiqueta «Reclamação», distinta da anotação manual de E05 (E06-REQ-05). **Ampliada em 2026-12-13:** as duas fontes contam no OKR-5, cada uma com a sua etiqueta (E06-REQ-27).
- **E06-OQ-5 — Encerramento e reabertura.** Fechado em 2026-12-13: o admin encerra a conversa resolvida, e o cliente reabre ao responder de volta (E06-REQ-16, E06-REQ-17).
- **E06-OQ-6 — Quem responde.** Fechado em 2026-12-13: qualquer admin ativo responde, como na anotação da reclamação de E05 (E05-REQ-78, E06-REQ-21).

**Em aberto:**
- **E06-OQ-7 — Lugar no mapa e no quadro.** O E06 precisa de entrada no epic map, no `tickets.toml` e de ticket próprio. A recomendação é depois de E01, em paralelo com E05. Dono: Sofia, com o dono do produto. Quando: ao adotar este documento. Bloqueia: o fatiamento em histórias.
- **E06-OQ-8 — As duas telas.** O `ux-epic` de E06 não existe: a Sally desenha a aba do cliente e a caixa de entrada do admin, no sistema do `DESIGN.md` e dentro do *Accessibility Floor*. Dono: Sally. Quando: antes da S1. Bloqueia: S1, S2.
