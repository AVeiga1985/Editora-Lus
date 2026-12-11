---
title: "Sistema UX — Plataforma de Pedidos (Editora LUS)"
template: ux-system
label: "System UX Design"
version: 1.0.0
category: ux-product
description: "Initiative UX system: DESIGN.md visual tokens and EXPERIENCE.md shared IA, components, and accessibility."
agents: [bmad-agent-ux-designer]
companions: [DESIGN.md, EXPERIENCE.md]
facilitation_order: [design-brief-and-foundation, visual-identity-and-tokens, information-architecture, component-and-state-patterns, interaction-and-accessibility, key-system-flows, artifacts-and-handoffs, open-questions]
guidance: C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/.agents/skills/bmod-method/doc-templates/guidance-method.md
rubric: C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/.agents/skills/bmod-method/doc-templates/rubric-ux.md
status: final
created: "2026-12-08"
updated: "2026-12-08"
view: offer
mode: freeform
sources:
  - ../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - ../../brief-plataforma-blueprint.md
  - ../../formulario-blueprint-22-perguntas.md
  - ../../../doc/mesa-design-system.html
---

# Sistema UX — Plataforma de Pedidos (Editora LUS)

## Table of Contents

- [Design brief and foundation](#design-brief-and-foundation)
- [Visual identity and tokens](#visual-identity-and-tokens)
- [Information architecture](#information-architecture)
- [Component and state patterns](#component-and-state-patterns)
- [Interaction and accessibility](#interaction-and-accessibility)
- [Key system flows](#key-system-flows)
- [Artifacts and handoffs](#artifacts-and-handoffs)
- [Open questions](#open-questions)

## Design brief and foundation

Duas superfícies, dois protagonistas e um único estado de pedido a comunicar: o **Espaço do autor** (painel do cliente autor, mobile-first, chega por WhatsApp) e o **painel do administrador** (desktop, julga o dia). Contratos: [`DESIGN.md`](DESIGN.md) (visual) e [`EXPERIENCE.md`](EXPERIENCE.md) (comportamento) — vencem qualquer mock ou import.

| Decisão | Contrato |
|---|---|
| Sistema herdado | Delta do MESA (`doc/mesa-design-system.html`, v2.1 aprovado): mesma paleta, Fraunces + IBM Plex Mono, filete 1px, raio 2px, nenhuma sombra difusa. Referências ao inexistente `editora-lus-design-system.html` atualizadas no repositório (PRD, `_bmad/config.toml`, este doc). |
| Acesso fechado até confirmação | O cliente só entra no Espaço do autor após confirmação no admin; antes disso: tela Pix + "Aguardando a confirmação do pagamento." |
| Aviso do pagamento | Botão "Já fiz o pagamento" do cliente → aviso gravado na fila do admin **antes** do webhook → alerta no painel → confirmação humana → n8n dispara o WhatsApp com o link de acesso. Chamada de webhook pelo n8n avisa os administradores no ato do clique; se ela falhar, o alerta continua na fila e o admin vê "falhou · reenviar". |
| Pagamento em três vias | QR Code do BR Code + Pix copia e cola + chave digitável/copiada (`18996289263`, lida de `PIX_KEY` com `trim`), todos com valor, favorecido e banco visíveis. Nenhum caminho é obrigatório sozinho; o QR nunca é invertido no tema escuro. |
| Comprovante opcional | Campo de anexo depois do bloco Pix: JPG, PNG ou PDF até 10 MB, anunciado como opcional mas mais rápido; guardado no bucket próprio (`comprovantes`, na lista de `SUPABASE_BUCKET`), aparece nomeado antes de avisar e o admin vê o recibo em cartão com abertura em nova aba. Sem comprovante, o aviso vale igual. |
| Marca no topo, painel de prova | Logotipo por modo (claro/escuro; ativos derivados transparentes `doc/logotipo-lus-claro.png` / `doc/logotipo-lus-escuro.png`) e painel com cara de "espaço do autor": página de prova, papel, ficha da obra. |
| Trilíngue por catálogo | PT/EN/ES pré-traduzidos (INV-5/6); a forma visual não muda por idioma. |
| Skills de construção | `interface-design` (intenção antes de código), `design-principles` (precisão/densidade — aqui na leitura MESA), `modern-web-guidance` (copy button com Invoker Commands, `light-dark()`, `<dialog>` nativo, tabela responsiva por container query). |

**Alcance.** Initiative `plataforma-pedidos`: E01 Entrar e pagar, E02 Briefing do autor, E03 Revisar e aprovar, E04 Receber o livro, E05 Operar o pedido. O alicerce deste sistema cobre os cinco; telas, microcopy de campo e mockups por epic esperam os `ux-epic`.

## Visual identity and tokens

Resumo do contrato visual ([`DESIGN.md`](DESIGN.md)):

- Paleta do MESA com o turno noturno completo: pares claros/escuros em `light-dark()` (`color-scheme` no `<meta>` e no `:root`). Tinta marca "feito", vermelho marca intervenção; **nenhum verde nem âmbar**; os diamantes da marca não viram paleta de interface.
- Contraste verificado par a par (tinta/papel 15:1; vermelho-texto sobre papel 6,3:1; `#F26B5E` sobre noite 6,1:1); nada entra sem régua.
- Tipografia: Fraunces (voz) × IBM Plex Mono (máquina: prazo, valor, chave, estado, `tabular-nums`); sem sans; mínimos de 9px/12px.
- Layout: base 4px simétrica; guta fluida; cliente em split 1.62fr/1fr a partir de 900px; admin em trilha 210px a partir de 860px; tabela vira ficha a 620px **do contêiner** (container query).
- Profundidade por filete e tom; sombra dura de tinta só no hover do primário (3px) e no dialog (6px). Raio 2px universal.

## Information architecture

Detalhe em [`EXPERIENCE.md#information-architecture`](EXPERIENCE.md#information-architecture). Resumo:

- **Cliente:** entrar/criar conta → tela Pix (estado "aguardando pagamento") → Espaço do autor (uma página por pedido organizada por etapa: Pagamento/​Briefing/​Blueprint/​Livro na régua) + lista de pedidos pelo chrome. Sem menu; o idioma vive no chrome.
- **Admin:** fila com filtros por situação (nomes do PRD) → papel do pedido (respostas, comentários, uploads, confirmação) → administradores → perfil.
- Modais empilham **um** nível; sem dialogs sobre dialogs. Breakpoints verificados na prova: 390, 728, 1140+.

## Component and state patterns

Anatomia em [`DESIGN.md#components`](DESIGN.md#components) e comportamento em [`EXPERIENCE.md#component-patterns`](EXPERIENCE.md#component-patterns) / [`EXPERIENCE.md#state-patterns`](EXPERIENCE.md#state-patterns). Peças do alicerce: chrome com logotipo por modo, régua de 4 etapas, carimbo do estado, chip de status, folha (cartão de prova), bloco Pix em três vias (QR, chave, copia e cola) com copiar ao vivo, cartão de comprovante no cliente e no admin, ficha da obra, alerta, dialog com resumo do aviso, toast, zona de upload do blueprint, filtros com contagem quente, tabela responsiva (Cliente · Aviso · Comprovante · WhatsApp · Ação), seletor de idioma no chrome.

Estados do pedido (CAP-7) mapeados um a um: cliente vê estado + ação única; admin vê fila/atrasos derivados pelo sistema (INV-11/12/13). Estados globais cobertos: carregando (esqueleto estático), vazio, erro de rede com retentativa, offline, sem permissão (INV-4), comprovante recusado (E5), falha do aviso (E4), falha do webhook n8n com reenvio (E6, R-5), expurgo silencioso (INV-9). A prova mostra seis estados (E1–E6) na mesma ficha.

## Interaction and accessibility

Em [`EXPERIENCE.md#interaction-primitives`](EXPERIENCE.md#interaction-primitives) e [`EXPERIENCE.md#accessibility-floor`](EXPERIENCE.md#accessibility-floor). Resumo:

- Toque primeiro (≥ 44px nas ações principais), hover é aprimoramento; foco visível de 2px; retorno de foco nativo do dialog.
- Copiar (chave Pix, código copia e cola e link público) com feedback anunciado (`role="status"` fora do botão, Invoker Commands com fallback); ações determinantes pedem confirmação (envio das 22, aprovação, confirmação de pagamento, desativar admin).
- WCAG 2.2 AA herdado do MESA §07 como régua; `prefers-reduced-motion`; `lang` acompanha o seletor.
- Proibido: countdown para o cliente (escopo), modal em cima de modal, skeleton pulsante, som, badge colorido, tooltip essencial.

## Key system flows

Sete fluxos de protagonista em [`EXPERIENCE.md#key-flows`](EXPERIENCE.md#key-flows), cada um citando a jornada do PRD pelo id verbatim, com clímax e caminho de falha:

| Fluxo | Jornada | Clímax |
|---|---|---|
| Comprar e entrar | `UJ-1` | Mesma URL reaberta abre o Espaço do autor pronto, sem pergunta |
| Responder o briefing | `UJ-2` | Régua das 22 fecha; 24h declarado na ficha, não na tela |
| Revisar e aprovar | `UJ-3` | Carimbo "aprovado"; duas revisões esgotadas fecham o comentário (INV-10) |
| Receber o livro | `UJ-4` | EPUB abre no telemóvel; link público aberto sem sessão |
| Operar o dia | `UJ-5` | Fila de avisos zerada antes da reclamação (OKR-5) |
| Produzir o blueprint | `UJ-6` | Upload é publicação; 24h cumpridas (OKR-1) |
| Produzir o livro | `UJ-7` | "concluído" fecha a promessa de 48h (OKR-2/3) |

## Artifacts and handoffs

| Artefato | Onde | Papel |
|---|---|---|
| Prova principal | [`mockups/espaco-do-autor-prova.html`](mockups/espaco-do-autor-prova.html) | Arquivo único: Espaço do autor no estado "em análise", bloco Pix em três vias com QR embutido em data URI, campo de comprovante, aviso de pagamento, estados E1–E6 e painel admin com fila (comprovante + notificação) e confirmação. Fontes por Google Fonts; logotipos vêm de `doc/` |
| Telas capturadas | [`mockups/screens/`](mockups/screens/) | `01` cliente claro e `02` cliente escuro (1280), `03` fila do admin (1280), `04` telemóvel (390) |
| Protótipo editável | [`.working/prototipo.html`](.working/prototipo.html) | Fonte da prova; `node .working/mkproof.cjs .` regera a prova trocando `fonts.css` pelo import online e os logos pelos arquivos de `doc/` |
| Logotipos derivados | `doc/logotipo-lus-claro.png`, `doc/logotipo-lus-escuro.png` | Fundo transparente, 1320×677, extraídos de `logotipo light/dark.jpeg` — os JPEG têm branco gravado e não servem sobre noite |
| Fontes locais | `.working/fonts.css` | Fraunces + IBM Plex Mono em woff2 base64 para leitura offline do protótipo |

Leituras feitas: claro e escuro a 1280px, admin a 1280px, claro a 390px — sem rolagem horizontal. A prova mostra os controles de idioma (PT·EN·ES) e de tema apenas como demonstração de posição e alvo; a troca de catálogo é do E01 e o produto seguirá a preferência do sistema. `DESIGN.md` e `EXPERIENCE.md` vencem em conflito com qualquer prova.

Handoff: `ux-epic` de E01 e E05 herdam este alicerce com tela a tela; Winston constrói as mesas de dados no `arch-spine` (OQ-8), incluindo o catálogo de textos que alimenta o idioma.

## Open questions

Nenhuma questão de **UX** em aberto para fechar este sistema. As observações abaixo ficam com donos já designados, sem bloquear a construção:

- **R-4** (EPUB real no Android — testar no primeiro pedido), **OQ-1** (domínio do link público — produto), **OQ-6** (derivação do filtro "situação" — E05).
- **OQ-3 — fechado no ambiente:** `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO` (aviso do cliente) e `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO` (confirmação do admin) são URLs completas no mesmo host de `N8N_BASE_URL`, com `N8N_HEADER_AUTH` — valor de credencial que **nunca** entra em documento, log, cópia ou prova. O call site usa a variável do webhook quando ela existe e cai em `N8N_BASE_URL` + caminho quando não. **A interface não depende disso:** o cliente vê canal e hora ("WhatsApp dos administradores avisado às 14:32"), o admin vê `enviado` / `falhou · reenviar`. Dono da chamada: E05; do nome do header no n8n: Winston.
- **Onde mora o comprovante — resolvido no ambiente, com ajuste de formato:** `SUPABASE_BUCKET` está gravado como `entregas, comprovantes` — uma variável com dois nomes. O código deve ler a lista (split por vírgula) e escolher `comprovantes` para o comprovante e `entregas` para blueprint e livro; ler o valor cru como nome de bucket falharia. O comprovante é dado financeiro e não se mistura às entregas. O comprovante é dado financeiro e não se mistura às entregas do livro: leitura só pelo admin (a prova usa "abrir em nova aba", sem galeria pública), exclusão junto do cadastro expurgado por INV-9. As linhas do PRD em que o bucket `entregas` cita upload de blueprint e livro ficam como estão — só o comprovante ganhou bucket próprio.
- **Cidade do BR Code:** não existe `PIX_CIDADE` no ambiente; a prova usa `SAO PAULO` no payload de exemplo. Confirmar a cidade do favorecido antes de gerar o código em produção (o nome vem de `PIX_NOME`, a chave de `PIX_KEY` com `trim` — o valor gravado tem espaços em volta).

O toggle de tema desta prova é demonstrativo: o produto seguirá a preferência do sistema; persistência manual é decisão de produto posterior. A chave e o valor da prova (`R$ 147,90`) são de exemplo — o valor real vem de `PRECO_CENTAVOS`.