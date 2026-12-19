---
name: E03 — Revisar e aprovar o blueprint · EXPERIENCE.md
description: "Contrato de UX, telas, fluxos, estados, microcopy e mockups do épico E03 (Espaço do Autor e Papel do pedido no Admin)."
status: final
updated: "2026-12-19"
sources:
  - ../DESIGN.md
  - ../EXPERIENCE.md
  - ../../tickets/epic-e03-revisar-e-aprovar-o-blueprint/epic-e03-revisar-e-aprovar-o-blueprint.md
  - ../../tickets/epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint.md
---

# E03 — Revisar e aprovar o blueprint · EXPERIENCE.md

Contrato de experiência do épico E03, herdando integralmente os tokens visuais de [DESIGN.md](../DESIGN.md) e as primitivas de [EXPERIENCE.md pai](../EXPERIENCE.md). Em caso de conflito, `DESIGN.md` e `EXPERIENCE.md` vencem qualquer mockup ou prova visual.

## Table of Contents

- [Screens and IA](#screens-and-ia)
- [Key Flows](#key-flows)
- [State Patterns](#state-patterns)
- [Component Patterns](#component-patterns)
- [Microcopy and Accessibility](#microcopy-and-accessibility)

## Screens and IA

| Surface | Reached from | Purpose | Covers REQ |
| --- | --- | --- | --- |
| Espaço do Autor — etapa Blueprint (`/pedido/{id}`) | Régua de etapas / link do painel após `blueprint_publicado_em` | Ler o PDF publicado, ver contador de revisões, acumular marcações ou comentário geral, enviar revisão ou aprovar | `E03-REQ-02`, `E03-REQ-03`, `E03-REQ-04`, `E03-REQ-08`, `E03-REQ-09`, `E03-REQ-10`, `E03-REQ-11`, `E03-REQ-13`, `E03-REQ-14`, `E03-REQ-19`, `E03-REQ-23` |
| Caixa ancorada de marcação/comentário | Clique em trecho selecionado/marcado no visualizador PDF | Ler comentário específico da marcação; no rascunho permite editar ou remover antes do envio; após envio fica somente leitura | `E03-REQ-03`, `E03-REQ-06`, `E03-REQ-09` |
| Diálogo nativo de confirmação de aprovação (`<dialog>`) | Botão "Aprovar blueprint" no Espaço do Autor | Confirmar aprovação irreversível, gravar `aprovado_em` e iniciar janela de 48h do livro | `E03-REQ-12`, `E03-REQ-13`, `E03-REQ-14`, `E03-REQ-18` |
| Papel do pedido no Admin — Respostas e Upload (`/admin/pedido/{id}`) | Fila do Admin ("formulário enviado" / "em revisão") | Ler as 22 respostas, clicar nas marcações do PDF para ler comentários, publicar nova versão `.pdf` (≤ 50 MB) | `E03-REQ-01`, `E03-REQ-05`, `E03-REQ-06`, `E03-REQ-07`, `E03-REQ-15`, `E03-REQ-16`, `E03-REQ-17`, `E03-REQ-18`, `E03-REQ-19` |

**Requisitos não-UI (instrumentação e telemetria):**
- `E03-REQ-20 (OKR-1)` (registo de `blueprint_publicado_em` contra `respostas_enviadas_em`), `E03-REQ-21 (OKR-2)` (registo de `aprovado_em` para janela de 48h) e `E03-REQ-22 (OKR-3)` (exposição na vista operacional `pedidos_operacao`) são tratados no backend e consumidos nos relatórios de `E05`.

**Provas visuais interativas:**
- Cliente: [Espaço do Autor — Blueprint](mockups/espaco-autor-blueprint.html)
- Admin: [Papel do pedido — Respostas e Blueprint](mockups/admin-papel-pedido-blueprint.html)

## Key Flows

### E03-UJ-1 — Ler respostas e publicar o blueprint (Luís, admin)

1. Luís abre o pedido na fila "formulário enviado" e lê as 22 respostas enviadas na íntegra (`E03-REQ-01`, leitura das respostas).
2. Luís produz o PDF no LUSNE fora do sistema e arrasta ou seleciona o ficheiro `.pdf` (≤ 50 MB) na zona de upload do papel do pedido (`E03-REQ-15`, limite de 50 MB; `E03-REQ-16`, extensão `.pdf`; `E03-REQ-17`, publicação exclusiva por upload).
3. **Clímax:** o sistema grava `blueprint_publicado_em`, fecha a janela de `OKR-1` e libera o visualizador incorporado no Espaço do Autor de Marina (`E03-REQ-02`, leitura do blueprint).
4. *Falha:* ficheiro > 50 MB ou extensão diferente de `.pdf` → recusa imediata com mensagem clara em `role="alert"` sem alterar o estado do pedido (`E03-REQ-15`, `E03-REQ-16`).

### E03-UJ-2 — Ler, marcar trechos, editar rascunho e pedir revisão (Marina, cliente)

1. Marina abre o Espaço do Autor, lê o blueprint no visualizador incorporado (com renovação automática de URL assinada se expirar, `E03-REQ-11`) e vê o contador "Restam 2 revisões" (`E03-REQ-04`, contador de revisões).
2. Marina seleciona um trecho no PDF; surge a barra contextual **"Comentar trecho"**. Ela escreve o comentário e adiciona ao rascunho (`E03-REQ-03`, comentários ancorados). Se o PDF ou dispositivo impedir seleção, usa o botão discreto **"Comentário geral"** (`E03-REQ-23`, fallback sem seleção).
3. Marina clica numa marcação já adicionada ao rascunho para abrir a caixa ancorada específica, onde pode **editar** o texto ou **remover** a marcação antes de enviar (`E03-REQ-06`, leitura da marcação).
4. Marina toca em **"Enviar revisão"**; todos os itens do rascunho seguem juntos como a 1ª rodada (`E03-REQ-03`). O pedido passa para "em revisão" (`E03-REQ-05`), o contador atualiza para "Restam 1 revisão", e o botão **"Aprovar blueprint"** fica **bloqueado** até chegar a nova versão (`E03-REQ-10`, revisão única aberta).
5. Luís vê o pedido em "em revisão", abre o papel do pedido, clica em cada marcação no PDF para ler o comentário ancorado (`E03-REQ-06`) e sobe a nova versão `.pdf`; a revisão aberta fecha (`E03-REQ-07`) e o novo PDF substitui o anterior.
6. **Clímax:** se Marina usar a 2ª revisão e Luís publicar a correção, o campo de comentário e a criação de marcações ficam desabilitados com explicação clara (`INV-10`, `E03-REQ-08`), restando apenas **"Aprovar blueprint"**.
7. *Falha:* comentário vazio ou > 2000 caracteres → recusa envio mantendo o rascunho e o contador intactos (`E03-REQ-09`).

### E03-UJ-3 — Aprovar o blueprint para iniciar o livro (Marina, cliente)

1. Com o blueprint publicado e nenhuma revisão aberta (0, 1 ou 2 revisões usadas — `E03-REQ-13`, aprovação sem revisão), Marina toca em **"Aprovar blueprint"**.
2. O sistema abre o `<dialog>` nativo de confirmação (`E03-REQ-12`, confirmação de aprovação).
3. **Clímax:** Marina confirma; o sistema grava `aprovado_em`, exibe o carimbo **"aprovado"** com a promessa de livro em até 48h (`E03-REQ-14`) e bloqueia novos comentários e novos uploads de blueprint (`E03-REQ-18`).
4. *Falha:* se Luís tentar subir um novo PDF após a aprovação, o servidor recusa o upload e preserva o blueprint aprovado (`E03-REQ-18`).

## State Patterns

| Superfície / Estado | O que o utilizador vê e pode fazer | Requisito |
| --- | --- | --- |
| Cold load | Esqueleto estático (sem pulso) da folha do visualizador e da ficha | — |
| Vazio (aguardando blueprint) | Mensagem "Recebemos suas 22 respostas. Seu blueprint sai em até 24h." sem visualizador | — |
| Publicado (2 ou 1 revisões restantes) | Visualizador PDF ativo; seleção de trecho + "Comentário geral"; rascunho editável; "Aprovar blueprint" ativo | `E03-REQ-02`, `E03-REQ-04`, `E03-REQ-13` |
| Em revisão (revisão aberta) | Visualizador PDF e marcações enviadas em modo somente leitura; criação de novas marcações e botão **"Aprovar blueprint"** **bloqueados** até novo upload do admin | `E03-REQ-05`, `E03-REQ-10` |
| Publicado (0 revisões restantes / `INV-10`) | Visualizador PDF ativo; criação de marcações e envio de comentário desabilitados com aviso claro; apenas **"Aprovar blueprint"** ativo | `E03-REQ-08` |
| Aprovado | Carimbo "aprovado"; promessa de livro em até 48h; comentários e uploads de blueprint bloqueados | `E03-REQ-14`, `E03-REQ-18` |
| Erro de validação do comentário | Mensagem em `role="alert"` ("Escreva um comentário antes de enviar" / limite de 2000 caracteres); rascunho preservado | `E03-REQ-09` |
| Erro de upload (admin) | Mensagem em `role="alert"` para ficheiro > 50 MB ou extensão diferente de `.pdf`; estado anterior preservado | `E03-REQ-15`, `E03-REQ-16` |
| URL assinada expirada | Renovação silenciosa da URL ao abrir/navegar no PDF sem perder a página atual | `E03-REQ-11` |
| Fallback sem seleção de texto | Botão discreto "Comentário geral" sempre acessível para enviar revisão sem trecho ancorado | `E03-REQ-23` |
| Offline | Barra fina no chrome ("Sem conexão — suas marcações não enviadas continuam aqui.") | — |
| Sem permissão | Página neutra sem dados; cliente não vê rotas/ações de admin | — |

**Keyframes — Ciclo de marcação e revisão no Espaço do Autor:**
- `K0 Default`: PDF publicado visível, contador "Restam 2 revisões", botão "Aprovar blueprint" ativo.
- `K1 Rascunho`: Marina seleciona trecho → barra contextual "Comentar trecho" → adiciona à lista de rascunho; clicar na marcação abre popover com **Editar** / **Remover**.
- `K2 Em revisão`: Marina toca "Enviar revisão" → estado muda para "em revisão", contador vai a "Restam 1 revisão", marcações ficam somente leitura e **"Aprovar blueprint"** fica bloqueado até novo PDF.

## Component Patterns

- **Visualizador PDF + Camada de Marcações:** exibe a versão mais recente publicada por URL assinada. Trechos marcados usam `{colors.signal-soft}` com filete `{colors.signal}` (1px). Clicar numa marcação abre a caixa ancorada com o texto do comentário: no estado de rascunho, exibe ações **Editar** e **Remover**; após enviada a rodada (ou na vista do admin), exibe apenas o texto e o autor/data em modo leitura.
- **Gaveta / Lista de Rascunho + Fallback:** agrupa todas as marcações pendentes e comentários gerais da rodada atual antes do envio único ("Enviar revisão"). Mantém o botão discreto **"Comentário geral"** visível mesmo quando a seleção de texto funciona, garantindo o fallback (`E03-REQ-23`).
- **Botão "Aprovar blueprint" e `<dialog>` nativo:** fica ativo quando o blueprint está publicado e não há revisão aberta. Durante "em revisão", permanece desabilitado com nota explicativa ("Aguardando a versão corrigida para liberar a aprovação"). Ao clicar, abre `<dialog>` nativo com foco inicial no botão de cancelar/fechar (nunca no destrutivo/irreversível).
- **Zona de Upload do Admin:** aceita exclusivamente `.pdf` até 50 MB (`INV-16`, `INV-17`). Não possui botão manual de "marcar publicado" (`INV-14`, `INV-15`). Fica bloqueada após `aprovado_em` (`E03-REQ-18`).

## Microcopy and Accessibility

Todas as strings seguem a voz editorial LUS e devem existir no catálogo trilíngue PT/EN/ES (`INV-6`, `INV-7`, `E03-REQ-19`).

| Faça | Não faça |
| --- | --- |
| "Restam 2 revisões." | "Você tem 2/2 créditos de revisão disponíveis." |
| "Aguardando a nova versão do blueprint. A aprovação será liberada assim que a equipe publicar a correção." | "Botão bloqueado: status IN_REVIEW." |
| "As 2 revisões foram usadas. Agora você pode aprovar o blueprint para iniciarmos o livro." | "Limite de revisões excedido (INV-10)." |
| "Este ficheiro passa de 50 MB. Envie um PDF de até 50 MB." | "Erro 413: Payload Too Large." |
| "O blueprint aceita apenas ficheiros .pdf." | "Formato inválido." |

- **Acessibilidade (WCAG 2.2 AA):** alvos principais ≥ 44px; foco visível de 2px; marcações navegáveis por teclado (`Tab` / `Enter` para abrir a caixa ancorada); erros de upload e validação anunciados em `role="alert"`; mudanças de estado e contagem de rascunho anunciadas em `role="status"`; `<dialog>` nativo para confirmação de aprovação.
