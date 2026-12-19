---
name: "UX do épico E02 — Briefing do autor"
description: "Contrato de experiência do E02: app do autor em modo reservado com régua lateral das 22 posições (respondidas em tinta e clicáveis, atual em vermelho com aria-current, futuras em papel-3), tela de uma pergunta por vez com textarea livre de até 10 000 caracteres e nada salvo até o envio, proto-bar de prova com 5 variantes, dialog nativo «Enviar as 22 respostas?» com foco em Cancelar, estados rascunho/offline/erro de submissão, tela de revisão das 22 respostas, tela aguardando blueprint, leitura admin read-only, trilíngue pt/en/es via lib/i18n, alvos ≥44px, foco 2px e sem cronómetro para o cliente."
status: final
updated: "2026-12-19"
sources:
  - "../EXPERIENCE.md"
  - "../DESIGN.md"
  - "../../../tickets/epic-e02-briefing-do-autor/prd-epic-e02-briefing-do-autor/prd-epic-e02-briefing-do-autor.md"
  - "../../../formulario-blueprint-22-perguntas.md"
  - "../ux-epic-e01-entrar-e-pagar/EXPERIENCE.md"
  - "../ux-epic-e05-operar-o-pedido/EXPERIENCE.md"
  - "ux-epic-e02-briefing-do-autor.md"
---

Este documento cobre **só o que o E02 acrescenta** ao [sistema](../EXPERIENCE.md): as telas, componentes, estados e regras de interação do briefing do autor. Tudo que não aparece aqui continua valendo como está no sistema e no [E01](../ux-epic-e01-entrar-e-pagar/EXPERIENCE.md). Em conflito entre prova, este documento e o `ux-system`, o par vence.

## Information Architecture

O briefing é uma **superfície reservada do app do autor** — autenticada, sem navegação visível para fora do fluxo, sem indexação (`noindex`), acessível apenas pelo link enviado ao autor confirmado (herdado do E01).

| Superfície | Rota (forma) | Acesso | Refs |
|---|---|---|---|
| **Briefing — responder** | `/briefing/[token]` | Autor confirmado com sessão válida | E02-REQ-01, E02-REQ-10 |
| **Briefing — revisão** | mesma rota, estado interno (régua completa + respostas) | idem, com ≥1 resposta enviada | E02-REQ-14, E02-REQ-15 |
| **Briefing — aguardando** | mesma rota, estado `aguardando_blueprint` | idem, após envio final aceito | E02-REQ-16 |
| **Briefing — leitura admin** | painel admin, vista read-only | Admin da editora | E02-REQ-17 |

A IA do app do autor no E02 é de **corredor único**: uma pergunta por vez, ordem fixa 01→22, sem menu, sem atalhos além da régua. A régua lateral é o único mapa do percurso e só expõe o que já foi alcançado (E02-OQ-4).

- **Pergunta única:** uma única pergunta ocupa a tela, com número (`Q 07/22`), rótulo, explicação e dois exemplos (ficção / não ficção). Não existe scroll de formulário de 22 campos — a página inteira é uma pergunta (E02-OQ-4, E02-REQ-04).
- **Régua:** coluna fixa no desktop (≥1140 px), gaveta colapsável no tablet (728 px), barra horizontal compacta no mobile (390 px). Detalhes em Component Patterns.
- **Sem cronómetro:** o cliente nunca vê prazo, contagem ou pressão temporal (decisão do PRD; diferencia autor de cliente conscientemente).
- **Texto nunca salvo antes do envio:** sair da pergunta sem clicar em enviar descarta o rascunho visível — o único estado persistido é a resposta já submetida (INV-4, E02-REQ-06). A UI comunica isso de forma explícita (ver State Patterns).

## Component Patterns

### `régua-das-22` — régua de progresso do briefing

- Mostra as 22 posições como uma régua vertical numerada (desktop/tablet) ou horizontal compacta (mobile), uma casa por pergunta.
- **Respondidas:** fundo `--ink`, numeral em `--paper`, clicáveis (voltar para revisão daquela resposta). Ao clicar, a resposta submetida volta ao textarea para reedição — salvar de novo a atualiza (E02-REQ-14).
- **Atual:** contorno `--signal` 2px, numeral em `--signal-text`, `aria-current="step"`, foco no rótulo da pergunta ao navegar. Não é um botão — é onde o usuário está (E02-REQ-03, E02-REQ-11).
- **Futuras:** fundo `--paper-3`, numeral em `--ink-3`, `disabled`, não clicáveis — nada revela o texto da pergunta futura (E02-REQ-03).
- Cada casa tem `aria-label` contextual: «Pergunta 7, respondida» / «Pergunta 8, atual» / «Pergunta 9, ainda não alcançada» (chaves `briefing.aria_regua_answered/current/future`).
- Nenhum número muda de posição nunca: a régua é fixa 01→22, mesmo quando o autor reedita respostas antigas.

### `pergunta-unica` — corpo da pergunta

- Cabeçalho: `Q 07/22` em `--sys`, rótulo da pergunta em `--voice` (Fraunces), subtítulo com a explicação em `--ink-2`.
- Bloco de exemplos: dois exemplos curtos rotulados «Exemplo — ficção» / «Exemplo — não ficção», em `--paper-2` com borda `--rule`. São inspiração, não máscara — a microcopy diz «não precisa se parecer com o exemplo» (`briefing.example_note`).
- **Textarea:** largura total, altura ~6 linhas, redimensionável vertical, `maxlength` visual de 10 000 caracteres com contador discreto (`briefing.char_count`, «{n} / 10 000»). Texto livre, sem formatação, sem listas — campo simples por decisão (E02-OQ-1: todas as 22 perguntas são de texto livre).
- **Botão enviar resposta:** `--accent-fill`, alvo ≥44px de altura, rótulo «Enviar resposta» (`briefing.submit_answer`). Ao enviar, a resposta é persistida, a régua pinta a casa de tinta e a próxima pergunta entra com foco no rótulo.
- **Nada de autosave:** o texto digitado só existe na memória do navegador até o clique. Se o autor recarrega ou navega, perde o rascunho — o aviso `briefing.unsaved_warning` aparece quando o textarea tem texto não enviado e o autor tenta sair (ver State Patterns, estado `rascunho-não-enviado`).

### `proto-bar` — barra de prova (somente dev/qa)

- Barra fixa inferior, visível apenas com querystring `?proto=1`, com 5 botões que forçam cada estado: `1 · respondendo`, `2 · rascunho não enviado`, `3 · offline`, `4 · erro de submissão`, `5 · aguardando blueprint`.
- Também responde às teclas 1–5, `T` (tema) e `L` (idioma). Não entra em produção e não altera dados reais.

### `dialog-envio-final` — dialog nativo de confirmação

- Ao clicar «Revisar e enviar as 22 respostas» na tela de revisão, abre `<dialog>` nativo: título «Enviar as 22 respostas?», corpo explicando que depois disso o editor começa o blueprint e o texto volta editável só com a editora, botões «Cancelar» e «Enviar tudo».
- **Foco inicial em «Cancelar»** (a ação destrutiva é a menos provável) (E02-REQ-15, P0).
- `Esc` fecha e devolve o foco ao botão que abriu. Backdrop com `::backdrop` escurecido.
- Depois do envio aceito, transição para o estado `aguardando_blueprint` — sem dialog de sucesso extra; a tela de aguardando É a confirmação (E02-REQ-16).

## State Patterns

Estados do briefing como um todo (bicycle do PRD: `confirmado → respondendo → aguardando_blueprint`):

| Estado | O que a tela mostra | Régua | Refs |
|---|---|---|---|
| `respondendo` | pergunta atual + régua parcial | casas respondidas em tinta, atual em signal, futuras em papel-3 | E02-REQ-02..06 |
| `revisão` (22 respondidas, não enviadas) | lista das 22 respostas + botão de envio final | 22 casas em tinta, nenhuma em signal | E02-OQ-2, E02-REQ-14/15 |
| `aguardando_blueprint` | tela de espera, sem editor, sem cronômetro | régua inteira em tinta, desabilitada | E02-REQ-16 |
| `offline` | banner `--signal-soft` topo: texto digitado existe só nesta aba | intacta | E02-REQ-08 |
| `erro de submissão` | banner de erro + botão «Tentar de novo», texto preservado | intacta | E02-REQ-09 |

Estados de borda mapeados (lista completa no doc principal §4):

- **Sair com rascunho não enviado:** se o textarea tem texto e o autor clica noutra casa da régua, recarrega ou fecha a aba — o texto se perde. Antes de perder, um `beforeunload`-equivalente leve (banner inline, não dialog nativo de navegador) pergunta «A resposta ainda não foi enviada — sair mesmo assim?» (`briefing.unsaved_warning`). A régua permanece acessível; a escolha é do autor (E02-REQ-06).
- **Resposta vazia:** o botão «Enviar resposta» fica desabilitado com textarea vazio; sem erro dramático, apenas desabilitado (E02-REQ-05).
- **22 respondidas mas não enviadas:** permanece em `respondendo`, régua toda em tinta e a casa 22 com `aria-current`; a tela muda para revisão com o CTA de envio final (E02-OQ-2).
- **Sessão/token expirado:** redireciona para a tela de confirmação do E01 (o autor reconfirma e volta ao ponto onde estava — as respostas já enviadas persistem).
- **Erro de rede no envio final:** o estado `aguardando_blueprint` NÃO é ativado até o servidor confirmar; a tela mostra erro com «Tentar de novo» e o texto das 22 respostas permanece editável (E02-REQ-09).

## Interaction Primitives

- **Navegação pela régua:** clique numa casa respondida → volta àquela pergunta em modo reedição; clique em casa futura → nada (desabilitada); a casa atual não é clicável.
- **Enviar resposta:** clique ou `Ctrl+Enter` no textarea; ao persistir, régua atualiza, foco vai ao rótulo da próxima pergunta, contagem de progresso (se visível) incrementa.
- **Envio final:** único caminho é o CTA da tela de revisão → dialog nativo → foco em Cancelar → Enter em «Enviar tudo» submete.
- **Reedição:** qualquer resposta enviada reabre no textarea; enviar de novo substitui; nada de histórico de versões (o servidor guarda só o último valor — AD-03 do PRD).
- **Idioma:** seletor de idioma herdado do E01 (pt/en/es), troca os textos sem recarregar e sem perder o rascunho em memória (INV-5/6/7).
- **Tema:** claro/escuro via `light-dark()`, herdado do sistema MESA, respeitando `prefers-color-scheme` com override manual persistido.

## Accessibility Floor

| Requisito | Como se cumpre | Refs |
|---|---|---|
| Alvos ≥44px | todas as casas clicáveis da régua, botões de enviar/reenviar e do dialog ≥44px de altura útil, inclusive na régua horizontal mobile (casa ~44×44px com toque generoso) | E02-REQ-11 |
| Foco visível 2px | `--focus` (ink no claro, signal no escuro), `outline: 2px solid`, offset 2px, nunca removido | sistema |
| `aria-current="step"` | na casa atual da régua, anunciado como «atual» pelos leitores de tela | E02-REQ-11 |
| Dialog nativo | `<dialog>` + `showModal()` captura o foco; `aria-labelledby` no título; foco inicial em Cancelar; Esc fecha | E02-REQ-15 |
| Régua anunciável | cada casa com `aria-label` do estado; contêiner da régua com `role="list"` e casas como `role="listitem"`; navegação por setas opcional (Tab continua funcionando) | E02-OQ-3 |
| Anúncio de progresso | região `aria-live="polite"` discreta anuncia «Pergunta 7 enviada» após cada submissão | E02-REQ-06 |
| Contraste | todos os pares tinta/papel do MESA já AA; `--signal-text` sobre papel ≥4.5:1 | sistema |
| Sem armadilha de foco | sair do textarea com Tab alcança botão enviar → régua → próximo; dialog devolve foco ao fechar | sistema |
| `prefers-reduced-motion` | transições de 150ms viram 0ms; sem animação de entrada da régua ou da pergunta | sistema |

Validação pendente (E02-OQ-3): testar NVDA (Windows/Chrome) e VoiceOver (iOS/Safari) na régua mobile 390px antes do S1 — o contrato define a semântica, a prova com leitor real falta.

## Key Flows

**UJ-2 — Autor responde o briefing completo** (fluxo principal):

1. Autor abre o link do e-mail (herdado do E01), confirma identidade, entra no briefing em `respondendo`.
2. Vê `Q 01/22`, lê o rótulo, a explicação e os exemplos; digita a resposta no textarea.
3. Clica «Enviar resposta»; a casa 01 pinta de tinta, a régua anuncia o progresso, `Q 02/22` entra com foco no rótulo.
4. Repete até a 22; a qualquer momento pode clicar numa casa respondida para reeditar.
5. Ao responder a 22, a tela vira revisão: lista das 22 respostas com as próprias palavras, régua toda em tinta.
6. Clica «Revisar e enviar as 22 respostas»; dialog nativo abre com foco em Cancelar.
7. Confirma «Enviar tudo»; servidor persiste as 22 respostas com `respostas_enviadas_em` (UTC), **sem chamar n8n** (AD-12).
8. Tela vira `aguardando_blueprint`: mensagem de espera, régua inteira em tinta, sem cronômetro, sem editor.

*Falha (rede cai no meio):* banner offline em `--signal-soft`, texto preservado na tela, botão «Tentar de novo»; nada se perde porque nada foi enviado.
*Falha (servidor rejeita):* banner de erro com «Tentar de novo»; a submissão é retried pelo mesmo botão; o estado `aguardando_blueprint` só ativa com confirmação do servidor (E02-REQ-09).

**UJ-1 — transição a partir do pagamento** (parcial, herdado do E01): a confirmação do autor no E01 libera o link do briefing; a primeira tela de briefing é a pergunta 01 em `respondendo`. O E02 não redesenha o E01 — só recebe.

**UJ-6 — Admin lê o briefing** (leitura): admin abre a vista read-only, vê as 22 respostas submetidas com `respostas_enviadas_em`, sem edição, sem acesso a rascunhos não enviados (que não existem no servidor — INV-4). Exportação e gatilho do blueprint são fluxos do backoffice, fora do escopo UX deste épico.

## Voice and Tone

O briefing é a conversa mais pessoal da plataforma — um editor perguntando, não um formulário auditando. Tom: acolhedor, específico, sem prometer o que o blueprint não entrega.

| Faça | Não faça |
|---|---|
| «Conte com as suas palavras — não precisa se parecer com o exemplo» | «Preencha o campo obrigatório» |
| «Isto ajuda o editor a entender o tom do seu livro» | «Este campo é requerido pelo sistema» |
| «Enviar resposta» (uma resposta por vez) | «Submeter formulário» |
| «Enviar as 22 respostas?» (dialog) | «Confirmar operação irreversível» |
| «Estamos preparando o blueprint do seu livro» (espera) | «Aguarde processamento» / contagem regressiva |

Chaves de microcopy novas do E02 (lista completa com PT/EN/ES no doc principal §6 e §8): `briefing.title`, `briefing.question_of`, `briefing.example_fiction`, `briefing.example_nonfiction`, `briefing.example_note`, `briefing.char_count`, `briefing.submit_answer`, `briefing.unsaved_warning`, `briefing.review_title`, `briefing.submit_all`, `briefing.dialog_title`, `briefing.dialog_body`, `briefing.dialog_cancel`, `briefing.waiting_title`, `briefing.waiting_body`, `briefing.offline_banner`, `briefing.error_banner`, `briefing.retry`, `briefing.aria_regua_answered`, `briefing.aria_regua_current`, `briefing.aria_regua_future`. As 22 perguntas vivem em `lib/i18n/{pt,en,es}.ts` sob `briefing.q01`…`briefing.q22`, cada uma com `label`, `explanation`, `example_fiction`, `example_nonfiction` — conteúdo canônico em [formulario-blueprint-22-perguntas.md](../../../formulario-blueprint-22-perguntas.md).

## Decisões registadas

| Data | Decisão | Porquê | O que muda |
|---|---|---|---|
| 2026-12-19 | **E02-OQ-1 resolvido:** todas as 22 perguntas são textarea livre, sem tipos mistos | PRD v1.2.0 fixou texto livre; um só primitivo simplifica i18n, validação e a11y | Nenhum tipo especial (data, número, seleção) entra no briefing |
| 2026-12-19 | **E02-OQ-2 endereçado:** 22 respondidas não enviadas = `respondendo` com tela de revisão | O envio final é um ato explícito do autor, não um automático | Estado novo interno «revisão» dentro de `respondendo`; casa 22 com `aria-current` |
| 2026-12-19 | **E02-OQ-4 resolvido:** régua 3 estados + pergunta única + dialog nativo, especificados neste par (doc + EXPERIENCE) | Era o bloqueador de todo o épico antes de S1 | S1 pode começar; telas do briefing têm régua |
| 2026-12-19 | Sem cronômetro para o autor | Pressão temporal prejudica respostas reflexivas; o prazo é assunto da editora, não da tela | Nenhuma chave de i18n de prazo, contagem ou urgência no briefing |
| 2026-12-19 | Texto não enviado não persiste (banner de aviso em vez de autosave) | INV-4: o servidor só guarda o que foi submetido; autosave criaria falsa sensação de segurança e divergência com o PRD | Estado «rascunho não enviado» existe só na memória da aba |
