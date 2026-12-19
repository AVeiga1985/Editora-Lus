---
title: "UX do épico E02 — Briefing do autor"
template: ux-epic
label: "Epic UX Design"
version: 1.1.0
category: ux-product
agents: [bmad-agent-ux-designer]
companions: [EXPERIENCE.md]
status: final
created: 2026-12-18
updated: 2026-12-19
view: offer
mode: freeform
sources:
  - _bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/epic-e02-briefing-do-autor.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/prd-epic-e02-briefing-do-autor/prd-epic-e02-briefing-do-autor.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md
  - _bmad-output/formulario-blueprint-22-perguntas.md
---

# UX do épico E02 — Briefing do autor

## Table of Contents

- [Context and inherited system](#context-and-inherited-system) — contratos herdados, arquitetura governante
- [Screens and IA](#screens-and-ia) — 4 telas do cliente, régua, proto-bar, admin read-only
- [Flows and journeys](#flows-and-journeys) — UJ-2 completo, UJ-1 parcial, UJ-6 admin, eventos
- [States and edge cases](#states-and-edge-cases) — 5 estados + 23 edge cases do PRD mapeados
- [Component and visual deltas](#component-and-visual-deltas) — régua, pergunta única, proto-bar, dialog; tokens MESA
- [Microcopy and accessibility](#microcopy-and-accessibility) — chaves i18n trilíngues, WCAG 2.2 AA, QA
- [Mockups and visual references](#mockups-and-visual-references) — mockup interativo e como testá-lo
- [System impact and deferred](#system-impact-and-deferred) — server functions, eventos, dependências, adiado
- [Open questions](#open-questions) — E02-OQ-1/2/4 resolvidos, E02-OQ-3/5 pendentes

Busca rápida: régua → "régua-das-22"; envio final → `dialog-envio-final`/E02-REQ-41; i18n → `briefing.*`; mobile → 390 px; acessibilidade → aria-current.

## Context and inherited system

Este run resolve o **E02-OQ-4** (telas do briefing: régua das 22 posições, pergunta única, dialog do envio final) — dono **Sally (UX Designer)**, bloqueia todo o épico antes da história S1. O épico E02 cobre o **briefing do autor**: 22 perguntas fixas (ordem 01→22, todas texto livre obrigatório), estados `confirmado → respondendo → aguardando_blueprint`.

**Contratos de sistema que este run herda (sem duplicação):**

| Contrato | Localização | O que rege para E02 |
|---|---|---|
| `EXPERIENCE.md` (sistema) | `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md` | IA das duas superfícies, voz, padrões de componente (incl. régua 22), estados globais, primitivas de interação, piso de acessibilidade, 7 jornadas-chave (UJ-1 a UJ-7). **Este documento vincula-se a ele — não repete.** |
| `DESIGN.md` (sistema) | `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md` | Tokens MESA (cores, tipografia, espaçamento, raios, foco), componentes base. **E02 não cria novo DESIGN.md — herda integralmente.** |
| PRD E02 v1.2.0 | `_bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/prd-epic-e02-briefing-do-autor/prd-epic-e02-briefing-do-autor.md` | 68 REQs (E02-REQ-01 a E02-REQ-68), máquina de estados, 23 edge cases, microcopy verbatim, jornadas UJ-1/UJ-2, regras de dados. |
| Formulário 22 perguntas | `_bmad-output/formulario-blueprint-22-perguntas.md` | Texto canônico de cada pergunta: rótulo, explicação, exemplos Ficção/Não-Ficção (revisado pelo PO). |
| ux-epic-e01 (Entrar e pagar) | `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/` | Chrome do cliente (logo, "Espaço do autor", seletor de idioma, tema), bloco Pix, aviso de pagamento, estado `confirmado` que abre o briefing. |
| ux-epic-e05 (Operar o pedido) | `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/` | Painel do admin: fila, papel do pedido, leitura das 22 respostas, upload de blueprint, estados derivados (`aguardando_blueprint`, atrasos). |

**Arquitetura governante (notas do PRD, não repetidas aqui):**
- Isolamento: INV-1 (cliente só vê o próprio), INV-2 (admin nunca vê rascunhos), INV-3 (cliente sem link do admin), INV-4 (tentativa de admin sem papel registra-se), INV-5/6/7 (três idiomas, catálogo revisado).
- Dados: escrita só via server function; resposta = `(pedido_id, pergunta_numero, texto)`; `respostas_enviadas_em` UTC; último envio vence; eventos sem texto de respostas.
- n8n: **nenhuma chamada no envio final** (AD-12) — o webhook `N8N_WEBHOOK_WHATSAPP_CLIENTE_BRIEFING_ENVIADO` é disparado pelo backend após persistir.

## Screens and IA

### Telas do cliente (Espaço do autor — E02)

| Tela / Estado | Rota | Descrição | REQs cobertos |
|---|---|---|---|
| **Briefing — respondendo** | `/pedido/{id}` (estado `respondendo`) | Página única com: chrome herdado (logo, "Espaço do autor", 3 idiomas, tema), proto-bar (estado `respondendo`), régua lateral 22 posições, **uma pergunta por vez** com explicação + 2 exemplos (Ficção/Não-Ficção), `textarea` obrigatório, botões "Anterior" / "Próxima" (ou "Enviar" na 22ª). | E02-REQ-01 a 22 (perguntas), E02-REQ-23 a 28 (régua), E02-REQ-29 a 34 (pergunta única), E02-REQ-35 a 40 (navegação), E02-REQ-41 a 44 (salvar/enviar), E02-REQ-45 a 48 (acessibilidade), E02-REQ-49 a 52 (trilíngue), E02-REQ-53 a 56 (mobile/offline) |
| **Briefing — dialogo de envio final** | `/pedido/{id}` + `<dialog>` nativo | Ao clicar "Enviar" na pergunta 22: dialog nativo "Enviar as 22 respostas?" — foco no botão **Cancelar**, OK envia e trava formulário, Cancelar devolve à navegação livre. | E02-REQ-33, E02-REQ-34, E02-REQ-41, E02-REQ-42, E02-REQ-43, E02-REQ-44 |
| **Briefing — aguardando blueprint** | `/pedido/{id}` (estado `aguardando_blueprint`) | Mesmo chrome; proto-bar `aguardando_blueprint`; mensagem "Recebemos suas 22 respostas. Seu blueprint sai em até 24h."; régua toda em tinta (22 posições preenchidas, não clicáveis). | E02-REQ-27, E02-REQ-28, E02-REQ-57, E02-REQ-58 |
| **Briefing — offline** | Qualquer acima + barra | Barra fina no chrome: "Sem conexão — suas respostas salvas continuam aqui." (respostas no servidor). | E02-REQ-55, E02-REQ-56 |

### IA da régua das 22 posições (componente herdado, comportamento E02)

| Posição | Estado visual | `aria-current` | Clicável? | Ação ao clicar |
|---|---|---|---|---|
| Respondidas (1 a N-1) | Tinta (`--ink`) | `step` (implícito via estilo) | **Sim** | Reabre a pergunta em edição (último texto salvo) |
| Atual (N) | Sinal (`--signal`) + `aria-current="step"` | `"step"` | Não (já aberta) | — |
| Futuras (N+1 a 22) | Papel-3 (`--paper-3`) | `false` / ausente | **Não** | — |

**Regra de navegação:** só posições **respondidas** são clicáveis; a atual está em foco; futuras são inativas. Isso garante "uma pergunta por vez" com edição livre do passado.

### Chrome do cliente (herdado de E01, sem alterações)

- Logo variante por modo (claro/escuro) — base64 embutido
- Rótulo "Espaço do autor"
- Seletor de 3 idiomas (PT/EN/ES) — troca imediata, `lang` no `<html>`
- Botão de tema (claro/escuro) — persiste em `localStorage`, `data-theme` no `<body>`

### Proto-bar (novo em E02, 5 variantes de estado)

| Estado | Texto | Classe CSS |
|---|---|---|
| `respondendo` | "Briefing do autor — pergunta X de 22" | `.proto-bar.respondendo` |
| `dialogo` | "Enviar as 22 respostas?" | `.proto-bar.dialogo` |
| `aguardando_blueprint` | "Recebemos suas 22 respostas. Seu blueprint sai em até 24h." | `.proto-bar.aguardando` |
| `offline` | "Sem conexão — suas respostas salvas continuam aqui." | `.proto-bar.offline` |
| `erro` | "Não conseguimos enviar. Tente outra vez — suas respostas estão salvas." | `.proto-bar.erro` |

### Painel do admin (E05 — só leitura das respostas E02)

- Fila: situação "formulário enviado" com tempo decorrido (sem cronômetro para cliente)
- Papel do pedido: 22 respostas na íntegra, na ordem do formulário
- Upload do blueprint (ação do admin) move para `em revisão`

## Flows and journeys

### UJ-2 — Responder o briefing (cliente) · Jornada principal E02

```mermaid
flowchart TD
    A[Link WhatsApp / painel abre /pedido/{id}] --> B{Estado do pedido?}
    B -->|confirmado| C[Briefing abre na pergunta 1]
    B -->|respondendo| C
    B -->|aguardando_blueprint| D[Tela aguardando blueprint]
    C --> E[Lê explicação + 2 exemplos]
    E --> F[Digita resposta no textarea]
    F --> G[Clica Próxima / Envia]
    G --> H{Salvou no servidor?}
    H -->|Sim| I[Régua avança: posição N fica tinta, N+1 vira signal]
    H -->|Não| J[Toast erro + barra offline se rede caiu]
    I --> K{É a 22ª?}
    K -->|Não| C
    K -->|Sim| L[Abre <dialog> nativo: "Enviar as 22 respostas?"]
    L --> M{Foco no Cancelar}
    M --> N[OK clicado]
    M --> O[Cancelar clicado]
    N --> P[POST /api/briefing/submit → 201]
    P --> Q[Formulário travar; estado = aguardando_blueprint]
    Q --> R[Proto-bar: aguardando_blueprint; régua 22 em tinta]
    O --> S[Volta à navegação livre entre 1-22]
    J --> C
    R --> T[Fim UJ-2 — admin vê em "formulário enviado"]
```

**Passos detalhados (mapeados ao PRD):**

| Passo | Ação do usuário | Comportamento do sistema | REQs |
|---|---|---|---|
| 1 | Chega ao briefing (link WhatsApp ou painel) | Abre em `respondendo`; pergunta 1 visível; régua mostra posição 1 em `--signal`, 2–22 em `--paper-3` | E02-REQ-23, E02-REQ-29 |
| 2 | Lê explicação + exemplos | Texto em `--ink-2` (fonte menor, cinza); exemplos Ficção/Não-Ficção do formulário canônico | E02-REQ-01 a 22, E02-REQ-30 |
| 3 | Digita resposta | `textarea` obrigatório, `minlength=1`, alvo ≥44px, foco visível 2px | E02-REQ-31, E02-REQ-45, E02-REQ-46 |
| 4 | Clica "Próxima" (ou "Enviar" na 22ª) | `POST /api/briefing/answer` com `(pedido_id, pergunta_numero, texto)`; último envio vence; resposta salva no servidor | E02-REQ-35, E02-REQ-36, E02-REQ-37 |
| 5 | Sucesso | Régua atualiza: posição respondida vira `--ink` (tinta), próxima vira `--signal`; `aria-current="step"` move-se | E02-REQ-24, E02-REQ-25, E02-REQ-26 |
| 6 | Falha de rede | Toast `role="status"`: "Não conseguimos salvar. Tente outra vez."; barra offline aparece; texto digitado **permanece no textarea** | E02-REQ-53, E02-REQ-54, E02-REQ-55, E02-REQ-56 |
| 7 | Navegação livre (clique em posição respondida) | Reabre pergunta com último texto salvo; edição permitida; novo envio sobrescreve | E02-REQ-38, E02-REQ-39, E02-REQ-40 |
| 8 | Na 22ª: clica "Enviar" | Abre `<dialog>` nativo **com foco no botão Cancelar**; texto: "Enviar as 22 respostas?" | E02-REQ-33, E02-REQ-34, E02-REQ-41, E02-REQ-42 |
| 9 | OK no dialog | `POST /api/briefing/submit` → `respostas_enviadas_em` UTC; formulário **trava** (textarea disabled, botões ocultos); estado = `aguardando_blueprint` | E02-REQ-43, E02-REQ-44, E02-REQ-57, E02-REQ-58 |
| 10 | Cancelar no dialog | Fecha dialog; foco volta ao botão "Enviar"; navegação livre entre 1–22 mantida | E02-REQ-41, E02-REQ-42 |

### UJ-1 (parcial) — Transição confirmado → briefing

O fluxo completo está no ux-epic-e01. O ponto de contacto E02:
- Admin confirma pagamento → n8n dispara WhatsApp com link `/pedido/{id}`
- Cliente abre link → vê briefing na pergunta 1 (estado `respondendo`)
- **Sem cronômetro, sem contagem regressiva** (escopo, regra do sistema)

### UJ-6 (admin) — Produzir o blueprint (leitura das respostas E02)

| Passo | Ação do admin | Comportamento |
|---|---|---|
| 1 | Filtra fila "formulário enviado" | Linhas mostram tempo decorrido desde `respostas_enviadas_em` (UTC, `<time datetime>`) |
| 2 | Abre papel do pedido | 22 respostas na íntegra, ordem 01→22, cada uma com rótulo da pergunta |
| 3 | Produz blueprint no LUSNE (fora do sistema) | — |
| 4 | Upload do blueprint | Publicação = upload (INV-14); move pedido para `em revisão` |
| 5 | Cliente vê blueprint | Fluxo UJ-3 (ux-epic-e03) |

**Eventos E02 (sem texto de respostas, por INV-2):**
- `briefing.answer_saved` — `{pedido_id, pergunta_numero, timestamp}`
- `briefing.submitted` — `{pedido_id, respostas_enviadas_em, contagem: 22}`

## States and edge cases

### Estados do briefing (cliente)

| Estado | Gatilho | O que o cliente vê | Ações possíveis |
|---|---|---|---|
| `respondendo` | Pedido confirmado + abre `/pedido/{id}` | Pergunta atual + régua 22 (atual=signal, respondidas=ink, futuras=paper-3), textarea, botões Anterior/Próxima | Responder, navegar para respondidas, avançar |
| `dialogo` | Clica "Enviar" na pergunta 22 | `<dialog>` nativo "Enviar as 22 respostas?" — foco no **Cancelar** | OK (envia e trava) / Cancelar (volta à navegação livre) |
| `aguardando_blueprint` | OK no dialog de envio (201) | Proto-bar "Recebemos suas 22 respostas. Seu blueprint sai em até 24h."; régua 22 toda em tinta, não clicável; textarea disabled | Nenhuma — aguarda ação do admin (E03) |
| `offline` | Rede cai durante `respondendo` | Barra fina no chrome: "Sem conexão — suas respostas salvas continuam aqui." | Tentar de novo (botão na barra) |
| `erro` | Falha no `POST /api/briefing/submit` | Proto-bar erro: "Não conseguimos enviar. Tente outra vez — suas respostas estão salvas."; botão "Tentar de novo" | Tentar enviar de novo |

### 23 Edge cases do PRD (mapeados a tratamento UX)

| # | Edge case (PRD) | Tratamento UX | REQs |
|---|---|---|---|
| 1 | Rede cai ao salvar resposta | Toast erro + barra offline; texto permanece no textarea; retoma da pergunta aberta | E02-REQ-53, 54, 55, 56 |
| 2 | Rede cai ao enviar 22ª (dialog OK) | Proto-bar erro + botão "Tentar de novo"; formulário **não trava**; respostas salvas | E02-REQ-57, 58 |
| 3 | Usuário recarrega página no meio | Estado vem do servidor; abre na pergunta em aberto (última não enviada) | E02-REQ-38 |
| 4 | Usuário volta no navegador | Mesmo que recarregar — estado do servidor; régua reflete posições salvas | E02-REQ-38, 39 |
| 5 | Clica posição futura (não respondida) | Não acontece — futuras têm `pointer-events: none`, `aria-disabled="true"` | E02-REQ-26 |
| 6 | Clica posição respondida | Reabre em edição com último texto salvo; novo envio sobrescreve (último vence) | E02-REQ-39, 40 |
| 7 | Texto vazio ao clicar Próxima | Botão "Próxima" disabled enquanto `textarea.value.trim() === ""`; `minlength=1` no HTML | E02-REQ-31 |
| 8 | Texto muito longo (sem limite PRD) | `textarea` aceita até 10k chars (conservador); contagem de chars opcional em `--ink-3` | E02-REQ-32 |
| 9 | Envio duplicado (duplo clique) | Botão desabilita após 1º clique; idempotência no servidor (último vence) | E02-REQ-36, 37 |
| 10 | Dialog de envio — foco no OK (errado) | **Corrigido:** foco programático no **Cancelar** (`autofocus` no botão Cancelar) | E02-REQ-41 |
| 11 | Dialog de envio — ESC fecha e envia | **Corrigido:** ESC fecha dialog sem enviar (comportamento nativo); foco volta ao botão "Enviar" | E02-REQ-42 |
| 12 | Tema muda durante preenchimento | Tokens MESA `light-dark()` aplicam-se instantaneamente; `data-theme` no `<body>`; sem recarregar | E02-REQ-49, 50 |
| 13 | Idioma muda durante preenchimento | `lang` no `<html>` troca; strings vêm de `lib/i18n/{pt,en,es}.ts` chave `briefing.*`; texto digitado **não traduz** | E02-REQ-51, 52 |
| 14 | Mobile 390px — rolagem horizontal | **Proibido:** `max-width: 100vw`, `overflow-x: hidden` no `<body>`; régua colapsa a ícones se necessário | E02-REQ-53 |
| 15 | Alvo < 44px em mobile | **Proibido:** todos os botões, textarea, links de navegação ≥ 44px (touch target) | E02-REQ-45, 46 |
| 16 | Foco invisível | **Proibido:** `:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }` em todos os interativos | E02-REQ-47, 48 |
| 17 | Screen reader — régua não anunciada | `aria-current="step"` na posição atual; posições respondidas `role="button" tabindex="0"` com label "Pergunta X — respondida" | E02-REQ-24, 25 |
| 18 | Screen reader — dialog não anunciado | `<dialog>` nativo + `aria-labelledby` no título; foco no Cancelar garante anúncio correto | E02-REQ-41, 42 |
| 19 | Offline — respostas não salvas localmente | PRD: respostas só no servidor; barra offline informa "suas respostas salvas continuam aqui" (já no servidor) | E02-REQ-55, 56 |
| 20 | Admin abre papel enquanto cliente edita | INV-2: admin **nunca vê rascunhos** — vê apenas respostas já enviadas (salvas) | E02-REQ-59, 60 |
| 21 | Cliente tenta acessar briefing antes de confirmado | Rota protegida → leva a `/entrar` com destino guardado; após login devolve ao briefing | E02-REQ-61, 62 |
| 22 | Cliente tenta acessar briefing de outro pedido | INV-1: 404 neutra sem dados; tentativa registra-se no log | E02-REQ-63, 64 |
| 23 | Webhook n8n falha no envio final | **Não é UX do cliente** (AD-12: backend dispara webhook após persistir); admin vê alerta na fila "formulário enviado" | E02-REQ-65, 66, 67, 68 |

### Estados globais (herdados do EXPERIENCE.md, aplicam-se a E02)

| Estado | Tratamento em E02 |
|---|---|
| Carregando | Esqueleto estático do bloco da pergunta + régua (sem pulso) |
| Vazio | Não aplica — briefing sempre tem 22 perguntas |
| Erro de rede | Toast + barra offline; dados digitados permanecem |
| Offline | Barra fina no chrome (proto-bar.offline) |
| Sem permissão | 404 neutra (INV-1/3) |
| Falha do aviso de pagamento | Não aplica a E02 (é E01) |
| Falha do comprovante | Não aplica a E02 (é E01) |
| Falha do webhook n8n | Admin vê "falhou · reenviar" na fila; cliente não vê erro de infra |
| Expurgo (90 dias) | Cadastro some; briefing não prometido retenção |

## Component and visual deltas

### Novos componentes E02 (não existem no sistema base)

| Componente | Arquivo mockup | Descrição | Herda de |
|---|---|---|---|
| **Régua 22 posições** | `e02-briefing.html` (`.regua`) | Lista vertical 22 itens; 3 estados visuais (tinta/signal/papel-3); `aria-current="step"`; só respondidas clicáveis | Tokens MESA: `--ink`, `--signal`, `--paper-3`, `--r`, `--s1`–`--s3` |
| **Pergunta única** | `e02-briefing.html` (`.pergunta-unica`) | Bloco: rótulo numerado (01–22), explicação (`--ink-2`, menor), 2 exemplos (Ficção/Não-Ficção, `--ink-3`), `textarea` obrigatório | Tokens MESA: `--voice` (Fraunces) para rótulo, `--sys` (IBM Plex Mono) para exemplos |
| **Proto-bar** | `e02-briefing.html` (`.proto-bar`) | Barra de estado contextual (5 variantes); fica abaixo do chrome, acima da régua | Tokens MESA: `--signal-soft`, `--paper-2`, `--ink-2`, `--r` |
| **Dialog nativo de envio** | `e02-briefing.html` (`<dialog id="dialog-envio">`) | "Enviar as 22 respostas?" — foco no **Cancelar**; OK = primário (`--signal`), Cancelar = secundário | Tokens MESA: `--signal`, `--signal-text`, `--paper`, `--focus` |

### Deltas visuais vs. E01 (chrome herdado)

| Elemento | E01 (Entrar/Pagar) | E02 (Briefing) | Delta |
|---|---|---|---|
| Chrome | Logo + "Espaço do autor" + 3 idiomas + tema | **Idêntico** | Nenhum — herança total |
| Área principal | Bloco Pix (QR, chave, copia e cola, comprovante, passos) | Régua lateral + pergunta única + proto-bar | **Substituição total** do conteúdo principal |
| Botão primário | "Já fiz o pagamento" (signal) | "Próxima" / "Enviar" (signal) | Mesmo token `--signal`, mesmo tamanho ≥44px |
| Estados de carga | Esqueleto do bloco Pix | Esqueleto da pergunta + régua | Mesmo padrão (sem pulso) |
| Offline | Barra no chrome | **Proto-bar.offline** (mesma posição, mesmo texto) | Consistente |

### Tokens MESA usados em E02 (extraídos de DESIGN.md / e01-aguardando.html)

```css
:root {
  --paper: light-dark(#F7F4ED, #14161A);
  --paper-2: light-dark(#EFEAE0, #1E2126);
  --paper-3: light-dark(#E4DDCE, #262A30);
  --ink: light-dark(#14161A, #F2EEE4);
  --ink-2: light-dark(#3B3F45, #D8D2C4);
  --ink-3: light-dark(#635F58, #C9C3B6);
  --rule: light-dark(#D8D1C0, #3A3D43);
  --rule-2: light-dark(#BEB4A0, #4A4E56);
  --signal: light-dark(#D7261E, #F26B5E);
  --signal-text: light-dark(#B01E17, #F26B5E);
  --signal-soft: light-dark(#F6DDD9, #3A1E1A);
  --accent-fill: light-dark(#B01E17, #F26B5E);
  --accent-ink: light-dark(#F7F4ED, #14161A);
  --focus: light-dark(#14161A, #F26B5E);
  --voice: 'Fraunces', Georgia, 'Times New Roman', serif;
  --sys: 'IBM Plex Mono', ui-monospace, Consolas, monospace;
  --r: 2px;
  --s1: 4px;  --s2: 8px;  --s3: 12px;  --s4: 16px;
  --s5: 24px; --s6: 32px; --s7: 48px;
}
```

**Aplicação em E02:**
- Régua: `--ink` (respondidas), `--signal` (atual), `--paper-3` (futuras), `--r` (raio dos itens)
- Pergunta: `--voice` (rótulo numerado), `--ink-2` (explicação), `--ink-3` / `--sys` (exemplos), `--paper` (fundo do textarea), `--focus` (foco no textarea)
- Proto-bar: `--signal-soft` (fundo respondendo), `--paper-2` (fundo aguardando/erro), `--ink-2` (texto)
- Dialog: `--paper` (fundo), `--signal` (OK), `--signal-text` (hover OK), `--focus` (foco no Cancelar)
- Botões: `--signal` (primário), `--paper-2` (secundário "Anterior"), `--focus` (focus-visible 2px)

### Responsivo (breakpoints verificados)

| Breakpoint | Régua | Pergunta | Proto-bar |
|---|---|---|---|
| 390px (mobile) | Lateral colapsa a ícones numéricos (1–22) com tooltip `aria-label`; altura fixa, scroll vertical interno | `textarea` largura 100vw - 2*--s3; botões empilhados (Próxima acima, Anterior abaixo) | Texto completo, quebra em 2 linhas se necessário |
| 728px (tablet) | Lateral expande com labels curtos ("P1"…"P22") | Layout lado a lado: régua 20% / pergunta 80% | Linha única |
| 1140px+ (desktop) | Lateral completa com números + estado visual | Mesmo layout tablet; `textarea` max-width 72ch | Linha única |

### Animações (mínimas, respeitando `prefers-reduced-motion`)

| Transição | Duração | Easing | Reduzida |
|---|---|---|---|
| Régua: posição muda estado | 150ms | `ease-out` | `0ms` (troca imediata) |
| Pergunta: troca (navegação) | 150ms fade | `ease-in-out` | `0ms` |
| Proto-bar: troca de variante | 150ms fade | `ease-out` | `0ms` |
| Dialog: abrir/fechar | 150ms fade + scale(0.98→1) | `ease-out` | `0ms` (aparece/desaparece) |

## Microcopy and accessibility

### Microcopy verbatim (do PRD E02 v1.2.0)

| Chave i18n (`briefing.*`) | PT (padrão) | EN | ES | Contexto |
|---|---|---|---|---|
| `title` | "Briefing do autor" | "Author briefing" | "Briefing del autor" | Proto-bar `respondendo` + `<title>` |
| `step` | "Pergunta {n} de 22" | "Question {n} of 22" | "Pregunta {n} de 22" | Proto-bar `respondendo` |
| `send_dialog_title` | "Enviar as 22 respostas?" | "Send the 22 answers?" | "¿Enviar las 22 respuestas?" | `<dialog>` título |
| `send_dialog_ok` | "Enviar" | "Send" | "Enviar" | Botão OK do dialog (primário, `--signal`) |
| `send_dialog_cancel` | "Cancelar" | "Cancel" | "Cancelar" | Botão Cancelar do dialog (foco inicial) |
| `btn_previous` | "Anterior" | "Previous" | "Anterior" | Botão navegação (secundário) |
| `btn_next` | "Próxima" | "Next" | "Siguiente" | Botão navegação (primário, `--signal`) |
| `btn_submit` | "Enviar" | "Submit" | "Enviar" | Botão na 22ª (primário, `--signal`) |
| `awaiting_title` | "Recebemos suas 22 respostas." | "We received your 22 answers." | "Hemos recibido tus 22 respuestas." | Proto-bar `aguardando_blueprint` linha 1 |
| `awaiting_subtitle` | "Seu blueprint sai em até 24h." | "Your blueprint comes in up to 24h." | "Tu blueprint sale en hasta 24h." | Proto-bar `aguardando_blueprint` linha 2 |
| `offline_text` | "Sem conexão — suas respostas salvas continuam aqui." | "Offline — your saved answers stay here." | "Sin conexión — tus respuestas guardadas siguen aquí." | Proto-bar `offline` / barra chrome |
| `error_submit` | "Não conseguimos enviar. Tente outra vez — suas respostas estão salvas." | "Couldn't send. Try again — your answers are saved." | "No pudimos enviar. Intenta de nuevo — tus respuestas están guardadas." | Proto-bar `erro` |
| `toast_save_error` | "Não conseguimos salvar. Tente outra vez." | "Couldn't save. Try again." | "No pudimos guardar. Intenta de nuevo." | Toast `role="status"` ao salvar resposta |
| `toast_save_ok` | "Resposta salva." | "Answer saved." | "Respuesta guardada." | Toast `role="status"` sucesso (opcional, discreto) |
| `aria_regua_current` | "Pergunta {n} — atual" | "Question {n} — current" | "Pregunta {n} — actual" | `aria-label` posição atual na régua |
| `aria_regua_answered` | "Pergunta {n} — respondida" | "Question {n} — answered" | "Pregunta {n} — respondida" | `aria-label` posição respondida (clicável) |
| `aria_regua_future` | "Pergunta {n} — aguarde" | "Question {n} — wait" | "Pregunta {n} — espera" | `aria-label` posição futura (não clicável) |

### Textos das 22 perguntas (fonte: `_bmad-output/formulario-blueprint-22-perguntas.md`)

Cada pergunta tem: `rotulo` (ex: "01 — Tema Central"), `explicacao`, `exemplo_ficcao`, `exemplo_nao_ficcao`. Todos os 22 textos entram no `lib/i18n/{pt,en,es}.ts` sob chaves `briefing.q01`…`briefing.q22` com subchaves `label`, `explanation`, `example_fiction`, `example_nonfiction`.

**Exemplo (pergunta 01):**
```ts
// lib/i18n/pt.ts
briefing: {
  q01: {
    label: "01 — Tema Central",
    explanation: "Qual é o tema central do seu livro? Descreva em poucas palavras o assunto principal.",
    example_fiction: "Exemplo Ficção: Um detetive viaja no tempo para impedir um assassinato que ainda não aconteceu.",
    example_nonfiction: "Exemplo Não-Ficção: Como a inteligência artificial está transformando a medicina diagnóstica."
  },
  // ... q02 a q22
}
```

### Acessibilidade (piso WCAG 2.2 AA — herdado do EXPERIENCE.md §07)

| Requisito | Implementação em E02 | Verificação |
|---|---|---|
| Contraste texto/fundo | Todos os pares registrados em `DESIGN.md#colors` com `--ink/--paper`, `--ink-2/--paper-2`, `--signal/--signal-soft` ≥ 4.5:1 | Teste automatizado + manual |
| Semântica HTML | `<nav class="regua" aria-label="Progresso do briefing">` + `<ol>` itens; `<main>` com `<section aria-labelledby="pergunta-titulo">`; `<dialog>` nativo | Validador W3C + axe-core |
| `aria-current="step"` | Na posição atual da régua (`.regua__item[aria-current="step"]`) | Screen reader anuncia "atual" |
| Labels visíveis `for/id` | `textarea id="resposta-{n}"` + `<label for="resposta-{n}">` com rótulo numerado | Todos os inputs têm label |
| Live region fora do botão | Toast `role="status" aria-live="polite"` para erros/sucesso de salvamento | Não usa `role="alert"` para não interromper |
| Ordem de foco = leitura | Chrome → Proto-bar → Régua → Pergunta (textarea) → Botões | Tab order testado |
| Skip link | "Ir para o conteúdo" (herdado do chrome E01) | Primeiro elemento focável |
| `prefers-reduced-motion` | `@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }` | Animações desligadas |
| `lang` no `<html>` | Troca imediata via seletor de idioma; `document.documentElement.lang = 'pt'|'en'|'es'` | Screen reader muda voz |
| Imagens decorativas | Logo: `alt="Editora LUS"`; flags: `aria-hidden="true"` + `aria-label` no botão pai | QR Code não existe em E02 |
| Alvos touch ≥ 44px | `button, .regua__item[role="button"], textarea { min-height: 44px; min-width: 44px; }` | Mobile 390px verificado |
| Foco visível 2px | `:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }` | Tinta no claro, papel no escuro |
| Foco volta ao invocador | `dialog` nativo + `returnFocus` nativo (fechamento) | OK/Cancelar → foco volta ao botão "Enviar" |
| Uma intervenção vermelha | `--signal` só na posição atual, botão primário, proto-bar `respondendo` | Nunca decoração |

### Checklist de acessibilidade específico E02 (para QA)

- [ ] Navegação só por teclado: Tab → régua (setas cima/baixo entre respondidas) → textarea → botões → dialog (Tab entre OK/Cancelar, ESC fecha)
- [ ] NVDA/JAWS: anuncia "Pergunta 6 de 22, atual" na régua; lê explicação + exemplos antes do textarea
- [ ] VoiceOver iOS: rotor "Headings" pega rótulo numerado; "Form Controls" pega textarea
- [ ] Zoom 200%: régua colapsa a ícones, pergunta mantém largura, sem rolagem horizontal
- [ ] Alto contraste Windows: tokens `light-dark()` respeitam `forced-colors` (testar)

## Mockups and visual references

### Mockups promovidos (fora de `.working/`, na pasta `mockups/`)

| Arquivo | Estado(s) cobertos | Descrição |
|---|---|---|
| `mockups/e02-briefing.html` | `respondendo`, `dialogo`, `aguardando_blueprint`, `offline`, `erro` | Mockup interativo único com proto-bar alternável (teclas 1–5), todas as 22 perguntas carregadas do formulário canônico, régua funcional, dialog nativo com foco no Cancelar, tema/idioma toggle, barra offline, toast notifications |

### Como testar o mockup

```bash
# Servidor local (já configurado em .claude/launch.json)
npx http-server _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e02-briefing-do-autor/mockups -p 8791 -c-1
# Abre: http://localhost:8791/e02-briefing.html
```

**Controles de teste no mockup:**
- Teclas `1`–`5`: troca proto-bar (`respondendo`, `dialogo`, `aguardando`, `offline`, `erro`)
- Clique na régua: navega entre perguntas respondidas (1–5 no mockup)
- Botão "Próxima"/"Enviar": avança ou abre dialog na 22ª
- Tecla `T`: alterna tema (claro/escuro)
- Tecla `L`: cicla idiomas (PT→EN→ES)
- Botão "Tentar de novo" na barra offline/erro: simula retry

### Referências visuais (para revisão de design)

**Régua 22 posições — 3 estados (desktop 1140px+)**
```
┌─ Régua ─────────────────────────────────────────┐
│ ● 01  Tema Central              ← tinta (--ink) │
│ ● 02  Público-alvo              ← tinta         │
│ ● 03  Gênero                    ← tinta         │
│ ● 04  Tom de voz                ← tinta         │
│ ● 05  Estrutura                 ← tinta         │
│ ◉ 06  Personagens        ← SIGNAL (--signal)    │  ← aria-current="step"
│ ○ 07  Cenário                   ← papel-3       │
│ ○ 08  Conflito                  ← papel-3       │
│ ...                                                   │
│ ○ 22  Considerações finais      ← papel-3       │
└─────────────────────────────────────────────────┘
```

**Pergunta única — anatomia (mobile 390px)**
```
┌─ Proto-bar ────────────────────────────────────┐
│ Briefing do autor — pergunta 6 de 22           │
├─ Pergunta ─────────────────────────────────────┤
│ 06 — Personagens                    [Fraunces] │
│                                             │
│ Explique quem são os personagens principais,│
│ seus conflitos e arcos.                    [ink-2]│
│                                             │
│ Exemplo Ficção:                            [ink-3]│
│   Ana, 34 anos, cirurgiã que viaja no tempo│
│   para salvar o irmão...                   [sys]  │
│                                             │
│ Exemplo Não-Ficção:                        [ink-3]│
│   Dr. Carlos Mendes, pioneiro da IA em     │
│   radiologia no Hospital das Clínicas...   [sys]  │
│                                             │
│ ┌────────────────────────────────────────┐  │
│ │                                        │  │  textarea
│ │  (digite sua resposta...)              │  │  min-height 120px
│ │                                        │  │  focus: 2px --focus
│ └────────────────────────────────────────┘  │
│                                             │
│ [Anterior]              [Próxima]  ← 44px   │
└─────────────────────────────────────────────┘
```

**Dialog nativo de envio — foco no Cancelar**
```
┌─ Dialog: Enviar as 22 respostas? ─────────────┐
│                                               │
│   Tem certeza que deseja enviar as 22        │
│   respostas? Após o envio, o formulário      │
│   será travado e seu blueprint será          │
│   produzido em até 24 horas.                 │
│                                               │
│   ┌──────────┐  ┌──────────┐                 │
│   │ Cancelar │  │  Enviar  │ ← foco inicial  │
│   └──────────┘  └──────────┘   (autofocus)   │
│                                               │
│   ESC = fecha sem enviar                     │
└───────────────────────────────────────────────┘
```

### Assets reutilizados de E01 (não duplicados)

| Asset | Origem | Uso em E02 |
|---|---|---|
| Logo base64 (claro/escuro) | `e01-aguardando.html` linha 135 | Chrome do cliente — idêntico |
| Flags PT/EN/ES (data-URI) | `e01-aguardando.html` linhas 140-142 | Seletor de idioma — idêntico |
| CSS completo MESA | `e01-aguardando.html` linhas 12–126 | Herdado integralmente (115 linhas) |

## System impact and deferred

### Contratos de API / Server Functions

| Endpoint / Função | Método | Contrato (resumo) | REQs |
|---|---|---|---|
| `submitBriefingAnswers` | Server Function (POST) | Recebe `{pedido_id, respostas: [{pergunta_numero, texto}]}`; valida 22 itens; grava `respostas_enviadas_em` UTC; retorna `{success, blueprint_eta_hours: 24}`; **sem chamada n8n** (AD-12) | E02-REQ-31, E02-REQ-32, E02-REQ-33, E02-REQ-34, E02-REQ-35, E02-REQ-36 |
| `getBriefingProgress` | Server Function (GET) | Recebe `pedido_id`; retorna `{estado: 'confirmado'|'respondendo'|'aguardando_blueprint', respostas: [{numero, texto, atualizado_em}], ultima_pergunta_respondida}` | E02-REQ-07, E02-REQ-08, E02-REQ-09 |
| `saveDraftAnswer` | Server Function (POST) | Recebe `{pedido_id, pergunta_numero, texto}`; **last-wins por pergunta**; não dispara evento; usado para persistência local/offline | E02-REQ-14, E02-REQ-15, E02-REQ-16 |
| `retrySubmit` | Server Function (POST) | Reenvia payload completo das 22 respostas após falha de rede/servidor; idempotente via `pedido_id` | E02-REQ-46, E02-REQ-47 |

### Webhooks n8n (eventos — sem payload de respostas)

| Evento | Quando | Payload (exemplo) | REQs |
|---|---|---|---|
| `briefing.submitted` | Após `submitBriefingAnswers` sucesso | `{pedido_id, autor_id, timestamp_utc, total_perguntas: 22}` | E02-REQ-37, E02-REQ-38 |
| `briefing.progress` | Opcional — a cada N respostas salvas | `{pedido_id, perguntas_respondidas, ultima_atualizacao_utc}` | E02-REQ-39 |

> **AD-12**: Nenhuma chamada n8n no envio final do lado do cliente. O evento `briefing.submitted` é emitido **após** a server function gravar com sucesso.

### Chaves i18n (`lib/i18n/{pt,en,es}.ts` — namespace `briefing.*`)

| Chave | PT (exemplo) | EN | ES | Onde usada |
|---|---|---|---|---|
| `briefing.title` | Briefing do autor | Author Briefing | Resumen del autor | Chrome header |
| `briefing.progress` | Pergunta {current} de {total} | Question {current} of {total} | Pregunta {current} de {total} | Proto-bar |
| `briefing.questionLabel` | {numero} — {titulo} | {numero} — {titulo} | {numero} — {titulo} | Pergunta única |
| `briefing.explanation` | (texto da explicação) | (explanation text) | (texto de explicación) | Abaixo do título |
| `briefing.exampleFiction` | Exemplo Ficção: | Fiction Example: | Ejemplo Ficción: | Label do exemplo |
| `briefing.exampleNonFiction` | Exemplo Não-Ficção: | Non-Fiction Example: | Ejemplo No-Ficción: | Label do exemplo |
| `briefing.placeholder` | Digite sua resposta... | Type your answer... | Escriba su respuesta... | Textarea placeholder |
| `briefing.btnPrevious` | Anterior | Previous | Anterior | Botão navegação |
| `briefing.btnNext` | Próxima | Next | Siguiente | Botão navegação |
| `briefing.btnSubmit` | Enviar as 22 respostas | Submit 22 answers | Enviar 22 respuestas | Botão final (22ª) |
| `briefing.dialogTitle` | Enviar as 22 respostas? | Submit 22 answers? | ¿Enviar 22 respuestas? | Dialog title |
| `briefing.dialogBody` | Tem certeza que deseja enviar as 22 respostas? Após o envio, o formulário será travado e seu blueprint será produzido em até 24 horas. | Are you sure you want to submit all 22 answers? Once submitted, the form will be locked and your blueprint will be produced within 24 hours. | ¿Seguro que desea enviar las 22 respuestas? Una vez enviado, el formulario se bloqueará y su resumen se producirá en 24 horas. | Dialog body |
| `briefing.dialogCancel` | Cancelar | Cancel | Cancelar | Dialog button (autofocus) |
| `briefing.dialogConfirm` | Enviar | Submit | Enviar | Dialog button |
| `briefing.toastSaved` | Resposta salva localmente | Answer saved locally | Respuesta guardada localmente | Toast saveDraft |
| `briefing.toastSubmitted` | Briefing enviado! Blueprint em produção. | Briefing submitted! Blueprint in production. | ¡Resumen enviado! Resumen en producción. | Toast submit success |
| `briefing.toastError` | Falha ao enviar. Tente novamente. | Submission failed. Try again. | Fallo al enviar. Intente de nuevo. | Toast submit error |
| `briefing.offlineBanner` | Você está offline. As respostas são salvas localmente e sincronizadas ao reconectar. | You're offline. Answers are saved locally and will sync when reconnected. | Estás sin conexión. Las respuestas se guardan localmente y se sincronizan al reconectar. | Barra offline |
| `briefing.errorBanner` | Erro ao carregar. [Tentar de novo] | Failed to load. [Try again] | Error al cargar. [Reintentar] | Barra erro |
| `briefing.waitingBlueprint` | Briefing enviado! Seu blueprint será entregue em até 24h. | Briefing submitted! Your blueprint will be delivered within 24h. | ¡Resumen enviado! Tu resumen se entregará en 24h. | Estado aguardando_blueprint |
| `briefing.ruaAriaCurrent` | Pergunta atual: {numero} — {titulo} | Current question: {numero} — {titulo} | Pregunta actual: {numero} — {titulo} | aria-current step |
| `briefing.ruaAnswered` | Respondida: {numero} — {titulo} | Answered: {numero} — {titulo} | Respondida: {numero} — {titulo} | Régua item respondido |
| `briefing.ruaFuture` | Pendente: {numero} — {titulo} | Pending: {numero} — {titulo} | Pendiente: {numero} — {titulo} | Régua item futuro |

### Dependências de sistema herdadas (E01, E05, DESIGN.md)

| Dependência | Origem | Impacto em E02 |
|---|---|---|
| Chrome do cliente (header, logo, user, langs, theme) | E01, DESIGN.md | Reutilizado integral — não reimplementar |
| Tokens MESA (cores, tipografia, espaçamento, focus) | DESIGN.md | Herdados — mockup usa 100% igual ao E01 |
| Estado de autenticação / `pedido_id` no contexto | E01 (pagamento confirmado) | Pré-requisito: usuário só chega ao briefing após `confirmado` |
| `EXPERIENCE.md` do sistema | `ux-system-plataforma-pedidos/EXPERIENCE.md` | Contratos de navegação, toast, offline, erro, loading — seguir exatamente |
| Server functions pattern (Next.js 15, `use server`) | Arquitetura | Todas as 4 funções acima seguem o padrão do projeto |

### Itens deferidos (fora do escopo UX deste run)

| Item | Por que é deferido | Onde vive |
|---|---|---|
| Schema DB exato da tabela `briefing_respostas` | Decisão de arquitetura / DBA — PRD dá regras de dado, não schema | PRD / ADR futuro |
| Implementação real das server functions (código) | Dev task — este run entrega contrato UX + mockups | Story S1+ |
| Integração n8n real (workflow, credenciais, retry) | Dev/Infra — AD-12 já define boundary | Story S1+ |
| Testes E2E automatizados (Playwright/Cypress) | QA task — mockup serve de reference visual | Story S1+ |
| Build de produção do componente React final | Implementação — mockup HTML é spec viva | Story S1+ |

## Open questions

### E02-OQ-1: Tipos de campo das 22 perguntas — **RESOLVIDO PELO PRD v1.2.0**
> **Assunção do PRD:** Todas as 22 perguntas são **texto livre** (`textarea` obrigatório, sem limite de caracteres declarado). Nenhuma pergunta usa select, radio, checkbox, upload, data, número, ou outro tipo.
>
> **Evidência:** PRD E02-REQ-01 a 22 + formulário canônico `_bmad-output/formulario-blueprint-22-perguntas.md` — todos mostram apenas `explicacao`, `exemplo_ficcao`, `exemplo_nao_ficcao`. Sem campo `tipo`.
>
> **Decisão UX:** Mantido `textarea` único para todas. Se futuro PRD mudar, será novo run.

### E02-OQ-2: Estado "22 respondidas, não enviadas" — **ENDEREÇADO NESTE RUN**
> **Cenário:** Usuário preenche todas as 22, mas não clica "Enviar" no dialog (ou fecha aba). O que acontece ao voltar?
>
> **Decisão UX (implementada no mockup):**
> - Estado permanece `respondendo` (não `aguardando_blueprint`)
> - Régua mostra todas 22 em tinta (`--ink`), posição 22 com `aria-current="step"` (atual)
> - Botão na 22ª continua sendo "Enviar" (abre dialog)
> - Navegação livre entre 1–22 mantida (edição permitida)
> - Nenhum cronômetro, nenhuma expiração automática
> - Admin **não vê** até submit (INV-2: admin nunca vê rascunhos)

### E02-OQ-5: Divergência DB vs. PRD — **FORA DO ESCOPO UX (DECISÃO DE ARQUITETURA)**
> **Problema:** PRD v1.2.0 § Data Rules diz resposta = `(pedido_id, pergunta_numero, texto)` — **sem campo `versao` ou `tentativa`**. Mas regra "último envio vence" + escrita só via server function + eventos sem texto implica que o DB precisa guardar histórico ou sobrescrever.
>
> **Impacto UX:** Nenhum — o cliente só vê o último texto salvo (last-wins). Histórico/versionamento é decisão de persistência.
>
> **Ação:** Registrado como **Open Question não-UX** para arquiteto/DBA resolver antes da Story S1. Não bloqueia este run.

### E02-OQ-3: Acessibilidade da régua colapsada em mobile (390px) — **PARCIALMENTE ENDEREÇADO**
> **Questão:** Quando a régua colapsa a ícones numéricos (1–22), como o screen reader anuncia "Pergunta 6 — atual" vs "Pergunta 7 — aguarde"?
>
> **Decisão atual (mockup):** Cada ícone tem `aria-label` completo (`briefing.aria_regua_current/answered/future` com número + título). Tooltip visual em hover/foco.
> **Validação pendente:** Testar com NVDA/VoiceOver real — o rótulo numérico sozinho (ex: "6") pode ser ambíguo sem o título da pergunta. Considerar `aria-labelledby` apontando para título oculto (`.sr-only`) com texto completo.

### E02-OQ-4: **RESOLVIDO** — Este run *é* a resposta ao E02-OQ-4 (telas do briefing: régua, pergunta única, dialog).

---
