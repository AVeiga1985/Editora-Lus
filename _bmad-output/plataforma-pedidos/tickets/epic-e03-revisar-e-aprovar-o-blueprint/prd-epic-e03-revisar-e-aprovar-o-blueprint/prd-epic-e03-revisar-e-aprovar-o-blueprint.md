---
title: "PRD do épico E03 — Revisar e aprovar o blueprint"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: final
created: "2026-12-19"
updated: "2026-12-19"
view: offer
mode: fast
parent: "plataforma-pedidos"
ticket: _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/epic-e03-revisar-e-aprovar-o-blueprint.md
okrs: [OKR-1, OKR-2, OKR-3]
invariants: [INV-6, INV-7, INV-10, INV-14, INV-15, INV-16, INV-17]
sources:
  - _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/epic-e03-revisar-e-aprovar-o-blueprint.md
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido.md
---

# PRD do épico E03 — Revisar e aprovar o blueprint

## Table of Contents

- [Context](#context)
- [Invariants](#invariants)
- [Journeys and flows](#journeys-and-flows)
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes)
- [Requirements](#requirements)
- [Instrumentation](#instrumentation)
- [Seams](#seams)
- [Changes to the parent](#changes-to-the-parent)
- [Chunky story slice map](#chunky-story-slice-map)
- [Open questions](#open-questions)

## Context

**Documento pai:** [Plataforma de Pedidos de Blueprint](../../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#e03-revisar-e-aprovar-o-blueprint). **Ticket do épico:** [E03 — Revisar e aprovar o blueprint](../epic-e03-revisar-e-aprovar-o-blueprint.md). **Spine técnica:** [Architecture Spine](../../../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md). **UX:** [EXPERIENCE.md](../../../ux-system-plataforma-pedidos/EXPERIENCE.md).

**Objetivo:** Entregar ao admin a leitura das 22 respostas e o upload do blueprint em PDF, e ao cliente autor a leitura, o comentário com até duas revisões e a aprovação que inicia o prazo de 48 horas do livro.

**Capacidades:** `CAP-4` (ciclo do blueprint: publicação, revisão e aprovação), `CAP-7` (painel do cliente) e `CAP-8` (interface trilíngue).

**OKRs alvo (v1):** Banda `Passable` no primeiro mês de operação real, alinhado ao critério de aceite do ticket:
- Prazo do blueprint em 24h (`OKR-1` → `Passable` ≥ 85% dos pedidos)
- Prazo do livro em 48h após aprovação (`OKR-2` → `Passable` ≥ 85% dos pedidos, iniciando o relógio na aprovação)
- Cumprimento mensal de todos os prazos (`OKR-3` → `Passable` ≥ 80% dos pedidos)

**Invariantes vinculantes (PRD pai):**
- Interface trilíngue (`INV-6`) e traduções revistas no código (`INV-7`)
- Integridade do blueprint: teto de duas revisões (`INV-10`)
- Publicação somente por upload do admin (`INV-14`) e sem marcação manual de "publicado" (`INV-15`)
- Upload limitado a 50 MB (`INV-16`) e apenas extensões declaradas (`INV-17`, sendo `.pdf` para blueprint)

**Fora de escopo neste épico:**
- O cliente não edita o blueprint diretamente; apenas lê, comenta ou aprova.
- O sistema não gera o blueprint; a produção continua no LUSNE e entra via upload do admin.
- Sem aviso por WhatsApp/n8n na publicação do blueprint (decisão de 2026-12-09 e `AD-12`; o aviso fica no estado do painel).
- O cliente visualiza apenas a versão mais recente publicada do blueprint, sem histórico de PDFs anteriores.
- A produção e entrega final do livro (PDF/EPUB/DOCX) pertencem a `E04`.

## Invariants

Todas as invariantes vinculantes vêm do [PRD pai](../../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#invariants) e são verificadas em E03 nos seguintes pontos:

- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface de E03 em português, inglês ou espanhol conforme a escolha do utilizador.
- **INV-7 — Traduções revistas:** As traduções da interface de E03 shall ser mantidas no código e revistas.
- **INV-10 — Integridade do blueprint:** IF o pedido já tiver usado as duas revisões do blueprint, THEN o sistema shall impedir novo comentário e aceitar apenas a aprovação.
- **INV-14 — Publicação pelo upload:** O sistema shall registar a publicação do blueprint somente por upload do admin.
- **INV-15 — Publicação sem marcação manual:** O sistema shall não aceitar marcação manual de "publicado" no blueprint.
- **INV-16 — Upload limitado:** O sistema shall recusar ficheiros de blueprint acima de 50 MB.
- **INV-17 — Extensões declaradas:** O sistema shall aceitar apenas a extensão `.pdf` para o blueprint.

## Journeys and flows

### E03-UJ-1 — Ler respostas e publicar o blueprint
*Protagonista:* Luís (admin). *Começa:* Marina enviou as 22 respostas do briefing em E02. *Valor:* o blueprint em PDF fica publicado no painel do cliente e o prazo de 24h (`OKR-1`) fica fechado.

1. Luís abre o pedido na fila "formulário enviado" e lê as 22 respostas enviadas por Marina (`E03-REQ-01`).
2. Luís produz o blueprint no LUSNE fora do sistema e envia o ficheiro `.pdf` (≤ 50 MB) na zona de upload do pedido (`E03-REQ-15`, `E03-REQ-16`, `E03-REQ-17`).
3. O sistema regista `blueprint_publicado_em`, fecha a janela de `OKR-1` e exibe o blueprint para leitura no Espaço do Autor de Marina (`E03-REQ-02`, `E03-REQ-20`).

### E03-UJ-2 — Ler, comentar e pedir revisão do blueprint
*Protagonista:* Marina (cliente autora). *Começa:* o blueprint foi publicado por Luís. *Valor:* Marina pede ajustes pontuais sem sair do painel e sabe exatamente quantas revisões ainda restam.

1. Marina abre o Espaço do Autor, lê o blueprint publicado no visualizador incorporado do painel e vê o contador "Restam 2 revisões" (`E03-REQ-02`, `E03-REQ-04`).
2. Marina seleciona no próprio documento um ou mais trechos que deseja alterar, escreve o comentário em cada marcação e envia todos juntos como a 1ª revisão; o sistema marca o pedido como "em revisão" e atualiza para "Restam 1 revisão" (`E03-REQ-03`, `E03-REQ-05`).
3. Luís vê o pedido na fila "em revisão", abre o blueprint, clica em cada marcação feita por Marina para ler os comentários nas caixas ancoradas, ajusta no LUSNE e faz upload da nova versão `.pdf`; a revisão aberta fecha e o novo PDF substitui o anterior (`E03-REQ-06`, `E03-REQ-07`).
4. Marina lê a nova versão e envia o 2º comentário; após nova publicação de Luís, o campo e a criação de marcações ficam desabilitados com explicação clara e apenas o botão Aprovar permanece ativo (`E03-REQ-08`).

### E03-UJ-3 — Aprovar o blueprint para iniciar o livro
*Protagonista:* Marina (cliente autora). *Começa:* Marina está satisfeita com o blueprint (com 0, 1 ou 2 revisões usadas). *Valor:* Marina aprova com confirmação explícita e inicia o prazo de 48h do livro (`OKR-2`).

1. Marina clica em "Aprovar blueprint" e confirma a ação no dialog nativo do sistema (`E03-REQ-12`, `E03-REQ-13`).
2. O sistema regista `aprovado_em`, exibe o carimbo "aprovado" com a promessa de livro em até 48h e bloqueia novos comentários ou uploads de blueprint (`E03-REQ-14`, `E03-REQ-18`).
3. O pedido entra na fila "criação de livro pendente" no painel do admin com a contagem de `OKR-2` iniciada (`E03-REQ-21`, `E03-REQ-22`).

```mermaid
flowchart LR
  A[22 respostas enviadas - E02] --> B[Admin lê respostas e sobe PDF]
  B --> C[Blueprint publicado]
  C -->|Comentar - até 2x| D[Em revisão]
  D -->|Admin sobe novo PDF| C
  C -->|Aprovar + confirmar| E[Aprovado - inicia 48h do livro]
  C -->|3ª tentativa de comentário| F[Bloqueado - só resta aprovar]
```

## Rules, edge cases and failure modes

| Caso | O que o sistema faz | Requisito |
| --- | --- | --- |
| Tentativa de 3º comentário (`INV-10`) | Desabilita o campo de comentário e recusa envio no servidor com mensagem clara | `E03-REQ-08` |
| Comentário vazio ou só espaços | Recusa envio e mantém o contador de revisões inalterado `[ASSUMPTION: máximo 2000 caracteres]` | `E03-REQ-09` |
| Novo comentário com revisão já aberta | Bloqueia novo envio até o admin publicar a versão corrigida (1 revisão aberta por vez) | `E03-REQ-10` |
| PDF sem camada de texto ou seleção indisponível | Permite enviar comentário geral da revisão sem trecho ancorado como fallback | `E03-REQ-23` |
| Upload de blueprint acima de 50 MB (`INV-16`) | Recusa o ficheiro antes de gravar e mostra o limite de 50 MB | `E03-REQ-15` |
| Upload com extensão diferente de `.pdf` (`INV-17`) | Recusa o ficheiro e informa que o blueprint aceita apenas `.pdf` | `E03-REQ-16` |
| Tentativa de marcar "publicado" sem upload (`INV-14`, `INV-15`) | Não oferece ação manual e recusa qualquer chamada sem ficheiro | `E03-REQ-17` |
| Upload de blueprint após aprovação | Recusa o upload e preserva o blueprint aprovado | `E03-REQ-18` |
| Aprovação sem comentário prévio | Permite aprovar diretamente na 1ª versão publicada | `E03-REQ-13` |
| URL assinada expirada ao abrir PDF | Regera a URL assinada ao clicar em abrir sem perder a página | `E03-REQ-11` |
| Concorrência: cliente aprova durante upload do admin | A aprovação prevalece e o upload tardio é recusado após aprovação | `E03-REQ-18` |

```mermaid
stateDiagram-v2
  [*] --> AguardandoBlueprint: 22 respostas enviadas
  AguardandoBlueprint --> BlueprintPublicado: Upload PDF pelo admin
  BlueprintPublicado --> EmRevisao: Comentário do cliente (1ª ou 2ª vez)
  EmRevisao --> BlueprintPublicado: Novo upload PDF pelo admin
  BlueprintPublicado --> Aprovado: Aprovação confirmada pelo cliente
  Aprovado --> [*]
```

## Requirements

- **E03-REQ-01 — Leitura das respostas:** WHEN o admin abre um pedido com briefing enviado, o sistema shall exibir as 22 respostas do cliente.
- **E03-REQ-02 — Leitura do blueprint:** WHILE o pedido tiver blueprint publicado, o sistema shall exibir o PDF no visualizador incorporado por URL assinada.
- **E03-REQ-03 — Comentários ancorados:** WHEN o cliente marca um ou mais trechos e envia a revisão, o sistema shall registar todos os comentários como uma rodada.
- **E03-REQ-04 — Contador de revisões:** WHILE o blueprint estiver publicado antes da aprovação, o sistema shall exibir quantas revisões restam ao cliente.
- **E03-REQ-05 — Situação em revisão:** WHILE existir comentário de revisão aberto, o sistema shall marcar o pedido como "em revisão" para o admin.
- **E03-REQ-06 — Leitura da marcação:** WHEN o admin ou o cliente clica numa marcação do blueprint, o sistema shall abrir a caixa com o comentário correspondente.
- **E03-REQ-07 — Fechamento da revisão:** WHEN o admin publica nova versão PDF do blueprint, o sistema shall fechar a revisão aberta.
- **E03-REQ-08 — Teto de duas revisões:** IF o pedido tiver usado duas revisões, THEN o sistema shall bloquear novos comentários e permitir apenas aprovação.
- **E03-REQ-09 — Validação do comentário:** IF o comentário estiver vazio ou exceder 2000 caracteres, THEN o sistema shall recusar o envio. `[ASSUMPTION: limite máximo de 2000 caracteres]`
- **E03-REQ-10 — Revisão única aberta:** IF já existir revisão aberta no pedido, THEN o sistema shall impedir novo comentário até nova publicação.
- **E03-REQ-11 — Renovação de link:** IF a URL assinada do PDF expirar, THEN o sistema shall gerar nova URL quando o utilizador abrir o ficheiro.
- **E03-REQ-12 — Confirmação de aprovação:** WHEN o cliente aciona "Aprovar blueprint", o sistema shall exigir confirmação explícita em diálogo antes de aprovar.
- **E03-REQ-13 — Aprovação sem revisão:** WHERE o cliente não enviou comentários, o sistema shall permitir a aprovação direta do blueprint publicado.
- **E03-REQ-14 — Estado aprovado:** WHEN o cliente confirma a aprovação, o sistema shall registar `aprovado_em` e exibir o estado "aprovado".
- **E03-REQ-15 — Limite de tamanho:** IF o ficheiro de blueprint exceder 50 MB, THEN o sistema shall recusar o upload com mensagem clara.
- **E03-REQ-16 — Extensão permitida:** IF a extensão do ficheiro de blueprint não for `.pdf`, THEN o sistema shall recusar o upload.
- **E03-REQ-17 — Publicação por upload:** O sistema shall registar a publicação do blueprint exclusivamente através do upload concluído pelo admin.
- **E03-REQ-18 — Bloqueio após aprovação:** IF o pedido estiver aprovado, THEN o sistema shall recusar novos uploads de blueprint e novos comentários.
- **E03-REQ-19 — Interface trilíngue:** O sistema shall apresentar todos os textos de E03 em português, inglês ou espanhol conforme a escolha do utilizador.
- **E03-REQ-20 (OKR-1) — Registo do prazo do blueprint:** WHEN o admin publica o primeiro blueprint, o sistema shall gravar `blueprint_publicado_em` para cálculo contra `respostas_enviadas_em`.
- **E03-REQ-21 (OKR-2) — Início do prazo do livro:** WHEN o cliente aprova o blueprint, o sistema shall gravar `aprovado_em` para iniciar a janela de 48 horas.
- **E03-REQ-22 (OKR-3) — Dados para cumprimento mensal:** O sistema shall expor `blueprint_publicado_em` e `aprovado_em` na vista operacional para apuramento mensal dos prazos.
- **E03-REQ-23 — Fallback sem seleção:** IF o dispositivo ou PDF impedir seleção de texto, THEN o sistema shall permitir comentário geral da revisão.

## Instrumentation

| OKR | Evento / Campo | Onde é lido | Quem lê | Requisito |
| --- | --- | --- | --- | --- |
| `OKR-1` | `blueprint_publicado_em` vs `respostas_enviadas_em` (≤ 24h) | Relatório mensal e fila admin (E05) | Admin | `E03-REQ-20 (OKR-1)` |
| `OKR-2` | `aprovado_em` (início da janela de 48h do livro) | Fila "criação de livro pendente" e relatório mensal (E05) | Admin | `E03-REQ-21 (OKR-2)` |
| `OKR-3` | `blueprint_publicado_em` e `aprovado_em` no mês | Relatório mensal consolidado (E05) | Admin | `E03-REQ-22 (OKR-3)` |

## Seams

| Lado externo | O que E03 recebe ou entrega | Dono | Se estiver indisponível |
| --- | --- | --- | --- |
| `E02` (Briefing) | Recebe as 22 respostas e `respostas_enviadas_em` | E02 | Pedido não entra na fila de blueprint |
| `E05` (Operação) | Consome `lib/upload/`, bucket `entregas` e vista `pedidos_operacao` | E05 | Upload falha com erro explícito sem alterar estado |
| `E04` (Livro) | Entrega pedido com estado "aprovado" e `aprovado_em` | E03 | E04 não liberta produção/entrega do livro |
| `LUSNE` | Produção externa do PDF do blueprint | Operação | Admin vê pedido na fila/atrasado até concluir upload |

## Changes to the parent

- **PRD pai:** `None` — todas as invariantes (`INV-6`, `INV-7`, `INV-10`, `INV-14` a `INV-17`), OKRs (`OKR-1` a `OKR-3`) e fronteiras mantêm-se intactos.
- **Nota de sincronização em documento irmão:** O Flow 3 de `EXPERIENCE.md` menciona "Aviso de blueprint publicado (WhatsApp + estado no painel)", enquanto a decisão de 2026-12-09 no ticket de E03 e a `AD-12` na `arch-spine` definem aviso apenas no estado do painel (sem WhatsApp/n8n). Recomenda-se alinhar `EXPERIENCE.md` quando o UX de E03 for refinado.

## Chunky story slice map

### Story 3.1 — Publicar e ler o blueprint
*Resultado:* O admin lê as 22 respostas, publica o PDF do blueprint via componente de upload de E05 (com regras de 50 MB, `.pdf` e sem marcação manual) e o cliente lê o blueprint no visualizador incorporado do Espaço do Autor, fechando o registo de `OKR-1`.
*Entregas de jornada:* `E03-UJ-1` (beats 1–3) e `E03-UJ-2` (beat 1).

### Story 3.2 — Revisar no documento e aprovar o blueprint
*Resultado:* O cliente marca um ou mais trechos no blueprint e envia todos juntos como 1 revisão (até 2 rodadas, 1 revisão aberta por vez), o admin clica nas marcações para ler os comentários e sobe nova versão fechando a rodada, a 3ª tentativa é bloqueada (`INV-10`), e o cliente aprova com confirmação registando `aprovado_em` (`OKR-2`, `OKR-3`).
*Entregas de jornada:* `E03-UJ-2` (beats 2–4) e `E03-UJ-3` (beats 1–3).

### 100% REQ Coverage Matrix

| Item | Tipo | Story dona |
| --- | --- | --- |
| `E03-REQ-01` | Requisito | Story 3.1 |
| `E03-REQ-02` | Requisito | Story 3.1 |
| `E03-REQ-03` | Requisito | Story 3.2 |
| `E03-REQ-04` | Requisito | Story 3.1 |
| `E03-REQ-05` | Requisito | Story 3.2 |
| `E03-REQ-06` | Requisito | Story 3.2 |
| `E03-REQ-07` | Requisito | Story 3.2 |
| `E03-REQ-08` | Requisito | Story 3.2 |
| `E03-REQ-09` | Requisito | Story 3.2 |
| `E03-REQ-10` | Requisito | Story 3.2 |
| `E03-REQ-11` | Requisito | Story 3.1 |
| `E03-REQ-12` | Requisito | Story 3.2 |
| `E03-REQ-13` | Requisito | Story 3.2 |
| `E03-REQ-14` | Requisito | Story 3.2 |
| `E03-REQ-15` | Requisito | Story 3.1 |
| `E03-REQ-16` | Requisito | Story 3.1 |
| `E03-REQ-17` | Requisito | Story 3.1 |
| `E03-REQ-18` | Requisito | Story 3.2 |
| `E03-REQ-19` | Requisito | Story 3.1 |
| `E03-REQ-20 (OKR-1)` | Medição OKR | Story 3.1 |
| `E03-REQ-21 (OKR-2)` | Medição OKR | Story 3.2 |
| `E03-REQ-22 (OKR-3)` | Medição OKR | Story 3.2 |
| `E03-REQ-23` | Requisito | Story 3.2 |
| `INV-6` | Invariante | Story 3.1 |
| `INV-7` | Invariante | Story 3.1 |
| `INV-10` | Invariante | Story 3.2 |
| `INV-14` | Invariante | Story 3.1 |
| `INV-15` | Invariante | Story 3.1 |
| `INV-16` | Invariante | Story 3.1 |
| `INV-17` | Invariante | Story 3.1 |

Zero itens descobertos.

## Open questions

- **E03-OQ-1 — Alinhamento do Flow 3 em `EXPERIENCE.md`:** Atualizar `EXPERIENCE.md` para remover a menção de WhatsApp na publicação do blueprint (alinhando com `AD-12` e decisão de 2026-12-09). *Dono:* UX / Produto · *Quando:* No `ux-epic` de E03 · *Bloqueia:* nenhum REQ de E03.
