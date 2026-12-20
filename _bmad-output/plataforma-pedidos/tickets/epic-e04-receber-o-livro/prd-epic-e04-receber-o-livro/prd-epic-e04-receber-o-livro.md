---
title: "E04 — Receber o livro"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: final
created: "2026-12-20"
updated: "2026-12-20"
sources:
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/epic-e04-receber-o-livro.md
  - _bmad-output/plataforma-pedidos/plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/.memlog.md
---

# E04 — Receber o livro

## Table of Contents

- [Context](#context)
- [Invariants](#invariants)
- [Journeys and flows](#journeys-and-flows)
- [Requirements](#requirements)
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes)
- [Instrumentation](#instrumentation)
- [Seams](#seams)
- [Changes to the parent](#changes-to-the-parent)
- [Chunky story slice map](#chunky-story-slice-map)
- [Open questions](#open-questions)

## Context

Este épico entrega ao cliente a leitura e o download do livro personalizado (em PDF, EPUB e DOCX) e um link público permanente para partilha, fechando o ciclo do pedido iniciado em [plataforma-pedidos.md](../../plataforma-pedidos.md).

- **Capacidades próprias:** `CAP-5` (Entrega do livro: visualização, download e link público), `CAP-7` (Estado do pedido como fonte única de progresso) e `CAP-8` (Interface trilíngue pré-traduzida) de [Capabilities](../../plataforma-pedidos.md#capabilities).
- **OKRs e bandas-alvo:**
  - `OKR-2` (Livro publicado nas 48h após a aprovação do blueprint) → **Passable (≥ 85%)**.
  - `OKR-3` (Pedidos com todos os prazos cumpridos no mês) → **Passable (≥ 80%)**.
- **Invariantes vinculativas herdadas:**
  - Interface trilíngue (`INV-6`) e Traduções revistas (`INV-7`) em [Invariants](../../plataforma-pedidos.md#invariants).
  - Publicação pelo upload (`INV-14`), Publicação sem marcação manual (`INV-15`), Upload limitado (`INV-16`) e Extensões declaradas (`INV-17`) em [Invariants](../../plataforma-pedidos.md#invariants).
- **Fora de escopo (v1):**
  - Edição do livro publicado no painel (corrigir exige novo upload pelo admin).
  - Revogação do link público permanente na v1.
  - Notificação por WhatsApp quando o livro é publicado (o aviso fica apenas no estado do painel).
  - Geração automática do livro (produzido externamente pelo LUSNE).

## Invariants

As invariantes vinculativas são herdadas do documento pai (`INV-6`, `INV-7`, `INV-14`, `INV-15`, `INV-16`, `INV-17`). Este épico não adiciona invariantes locais novas.

## Journeys and flows

```mermaid
flowchart LR
  A[Admin faz upload de PDF/EPUB/DOCX via E05] --> B[Sistema publica livro e gera link_token]
  B --> C[Cliente vê livro publicado no painel]
  C --> D{Ação do cliente}
  D -->|Ler no painel| E[Abre leitor PDF ou EPUB]
  D -->|Descarregar| F[Download PDF, EPUB ou DOCX]
  D -->|Partilhar| G[Copia link público permanente]
  E --> H[Pedido passa a concluído]
  G --> I[Visitante abre link sem sessão]
```

### E04-UJ-1 — Admin publica o livro após aprovação do blueprint
**Protagonista:** Administrador da Editora LUS. **Ponto de partida:** Pedido no estado `blueprint_aprovado` no painel de operação (E05).
1. O administrador seleciona os ficheiros do livro produzidos pelo LUSNE (PDF, EPUB e DOCX) e envia-os pelo componente de upload de E05. (`E04-REQ-01`)
2. O sistema valida o tamanho (≤ 50 MB) e as extensões declaradas, regista a data de publicação e gera o identificador do link público permanente, sem permitir marcação manual de "publicado". (`E04-REQ-01`, `E04-REQ-02`, `E04-REQ-08`, `E04-REQ-09`)
3. **Resolução:** O estado do pedido passa a `livro_publicado` no painel do admin e no painel do cliente, com indicador de entregue ainda não aberto até à primeira leitura. (`E04-REQ-02`, `E04-REQ-16`)

### E04-UJ-2 — Cliente lê e descarrega o livro no painel
**Protagonista:** Autor (cliente com sessão iniciada). **Ponto de partida:** Painel do cliente no idioma escolhido (PT, EN ou ES).
1. O autor abre o painel e vê o estado `livro_publicado` com o indicador de livro entregue ainda não aberto, sem necessidade de contacto externo. (`E04-REQ-03`, `E04-REQ-07`, `E04-REQ-16`)
2. O autor abre o livro diretamente no painel em formato PDF ou EPUB. (`E04-REQ-03`)
3. **Momento de valor:** Na primeira abertura/leitura do livro no painel pelo autor, o sistema regista a conclusão e o pedido passa a `concluido`. (`E04-REQ-04`)
4. **Resolução:** O autor descarrega o livro nos formatos disponíveis (PDF, EPUB e DOCX) quando desejar. (`E04-REQ-05`)

### E04-UJ-3 — Visitante acede ao livro pelo link público permanente
**Protagonista:** Leitor convidado (sem conta). **Ponto de partida:** Link público partilhado pelo autor.
1. O autor copia o link público permanente no seu painel (`/l/[token]` no domínio da plataforma) e partilha-o fora da plataforma. (`E04-REQ-06`)
2. O visitante abre o link no navegador sem iniciar sessão. (`E04-REQ-06`)
3. **Resolução:** O sistema serve o livro publicado sem expor dados privados do pedido ou do autor. (`E04-REQ-06`, `E04-REQ-11`)

### E04-UJ-4 — Admin corrige o livro publicado via novo upload
**Protagonista:** Administrador da Editora LUS. **Ponto de partida:** Pedido já publicado (`livro_publicado` ou `concluido`).
1. O administrador envia um novo ficheiro de livro pelo mesmo fluxo de upload. (`E04-REQ-01`)
2. **Resolução:** O sistema substitui a entrega ativa e mantém o mesmo link público permanente (`/l/[token]`) a apontar para a versão mais recente. (`E04-REQ-10`)

## Requirements

- **E04-REQ-01 — Publicação por upload:** WHEN o administrador concluir o upload de um ficheiro de livro válido, the sistema shall publicar o livro e registar a data de publicação.
- **E04-REQ-02 — Sem marcação manual:** The sistema shall impedir qualquer marcação manual de "livro publicado" fora do fluxo de upload.
- **E04-REQ-03 — Leitura no painel:** WHILE o livro estiver publicado, the sistema shall permitir ao autor ler o livro no painel em formato PDF ou EPUB.
- **E04-REQ-04 — Conclusão do pedido:** WHEN o autor abrir o livro no painel pela primeira vez, the sistema shall alterar o estado do pedido para `concluido`.
- **E04-REQ-05 — Download nos três formatos:** WHILE o livro estiver publicado, the sistema shall permitir ao autor descarregar o livro nos formatos PDF, EPUB e DOCX disponíveis.
- **E04-REQ-06 — Link público permanente:** WHILE o livro estiver publicado, the sistema shall disponibilizar um link público permanente (`/l/[token]`) que abre o livro sem exigir sessão.
- **E04-REQ-07 — Interface trilíngue:** The sistema shall apresentar todos os textos da entrega e leitura do livro em português, inglês ou espanhol conforme a escolha do utilizador.
- **E04-REQ-08 — Limite de tamanho:** IF o ficheiro de livro enviado exceder 50 MB, THEN the sistema shall recusar o upload e informar o administrador.
- **E04-REQ-09 — Extensões declaradas:** IF o ficheiro de livro enviado tiver extensão diferente de PDF, EPUB ou DOCX, THEN the sistema shall recusar o upload e informar o administrador.
- **E04-REQ-10 — Atualização por novo upload:** WHEN o admin enviar novo livro para pedido já publicado, the sistema shall servir a versão recente no mesmo link.
- **E04-REQ-11 — Link de livro não publicado:** IF um visitante aceder a um link público de livro não publicado, THEN the sistema shall responder não encontrado sem expor dados.
- **E04-REQ-12 — Formato ausente:** IF um formato (PDF, EPUB ou DOCX) não tiver sido carregado, THEN the sistema shall ocultar apenas a opção desse formato. `[ASSUMPTION: formatos são carregados e validados individualmente]`
- **E04-REQ-13 — Indisponibilidade de armazenamento:** IF o armazenamento falhar ao servir o livro ou download, THEN the sistema shall mostrar erro temporário no idioma do utilizador.
- **E04-REQ-14 (OKR-2) — Medição de prazo 48h:** WHEN o livro for publicado, the sistema shall registar o intervalo desde a aprovação para leitura de OKR-2.
- **E04-REQ-15 (OKR-3) — Medição de cumprimento mensal:** The sistema shall registar o cumprimento do prazo de 48h do livro em cada pedido para compor a leitura mensal de OKR-3.
- **E04-REQ-16 — Livro entregue não aberto:** WHILE o livro estiver publicado e o autor ainda não o tiver aberto, the sistema shall mostrar o indicador "entregue, não aberto" no pedido.

## Rules, edge cases and failure modes

| Caso | Comportamento do produto |
| --- | --- |
| Ficheiro acima de 50 MB | Upload recusado com mensagem clara ao admin (`E04-REQ-08`, `INV-16`). |
| Extensão fora de PDF/EPUB/DOCX | Upload recusado com mensagem clara ao admin (`E04-REQ-09`, `INV-17`). |
| Formato específico ainda não carregado | Painel mostra apenas os formatos já carregados (`E04-REQ-12`). |
| Novo upload após publicação | Substitui o ficheiro ativo; o link público permanente continua o mesmo (`E04-REQ-10`). |
| Acesso ao link público antes da publicação | Resposta 404 sem vazar metadados do pedido (`E04-REQ-11`). |
| Falha temporária no storage | Mensagem de erro amigável no idioma ativo, permitindo nova tentativa (`E04-REQ-13`). |
| Livro publicado mas nunca aberto | Mostra indicador "entregue, não aberto" no pedido, distinto de pedido sem livro (`E04-REQ-16`). |
| EPUB não abre em leitor Android | Risco conhecido (`E04-OQ-2`); o autor pode sempre recorrer ao PDF no painel ou por download. |

## Instrumentation

- **OKR-2 (Livro publicado nas 48h após aprovação — Passable ≥ 85%):** medido pela diferença entre a data de aprovação do blueprint e a data do primeiro upload do livro (`E04-REQ-14`), lido mensalmente pelo administrador/produto.
- **OKR-3 (Pedidos com todos os prazos cumpridos no mês — Passable ≥ 80%):** combina o cumprimento do prazo de 24h do blueprint (E02/E03) com o cumprimento do prazo de 48h do livro (`E04-REQ-15`), lido mensalmente.

## Seams

| Lado externo | O que E04 precisa ou oferece | Dono | Se estiver indisponível |
| --- | --- | --- | --- |
| E05 (Operação do pedido) | Recebe o ficheiro carregado pelo componente único de upload | E05 | Sem upload, o livro não pode ser publicado. |
| E03 (Aprovação do blueprint) | Recebe o pedido no estado `blueprint_aprovado` com data de aprovação | E03 | E04 não inicia publicação nem calcula prazo de 48h. |
| Storage (`entregas`) | Armazena e serve PDF, EPUB e DOCX por URL assinada | `arch-spine` | Erro temporário apresentado ao utilizador (`E04-REQ-13`). |
| LUSNE (externo) | Produz os ficheiros finais PDF, EPUB e DOCX | Operação | Atraso no upload refletido automaticamente no cálculo de OKR-2. |

## Changes to the parent

- **OQ-1 resolvido:** o link público permanente do livro usa `/l/[token]` no domínio próprio da plataforma, com token aleatório não adivinhável e mantido em caso de re-upload (alinhado com `AD-10` do `arch-spine`). Nota no documento pai ([plataforma-pedidos.md](../../plataforma-pedidos.md)) pode ser sincronizada pela Sofia.

## Chunky story slice map

- **S1 — Publicar o livro e gerar link permanente:** O admin envia PDF/EPUB/DOCX pelo upload de E05, o livro é publicado com data registada e link público permanente gerado (`E04-UJ-1`, `E04-UJ-4`).
- **S2 — Ler, concluir e descarregar no painel:** O autor vê o livro publicado no seu idioma, lê PDF/EPUB no painel (concluindo o pedido) e descarrega PDF/EPUB/DOCX (`E04-UJ-2`).
- **S3 — Aceder ao livro pelo link público permanente:** Qualquer visitante abre o link permanente sem sessão e lê/acede ao livro publicado (`E04-UJ-3`).

### 100% REQ Coverage Matrix

| Item | História dona |
| --- | --- |
| `E04-REQ-01`, `E04-REQ-02`, `E04-REQ-08`, `E04-REQ-09`, `E04-REQ-10`, `E04-REQ-14 (OKR-2)`, `E04-REQ-15 (OKR-3)` | S1 |
| `E04-REQ-03`, `E04-REQ-04`, `E04-REQ-05`, `E04-REQ-07`, `E04-REQ-12`, `E04-REQ-13`, `E04-REQ-16` | S2 |
| `E04-REQ-06`, `E04-REQ-11` | S3 |
| `INV-6`, `INV-7` | S2 |
| `INV-14`, `INV-15`, `INV-16`, `INV-17` | S1 |

## Open questions

- **E04-OQ-2 — Compatibilidade de EPUB em leitores Android:** verificar com um ficheiro real do LUSNE no primeiro pedido se o EPUB abre corretamente em leitores Android. **Dono:** Operação / E04. **Bloqueia:** `E04-REQ-03`, `E04-REQ-05`.
