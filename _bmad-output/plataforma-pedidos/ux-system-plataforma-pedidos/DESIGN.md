---
name: Sistema Editorial LUS — Plataforma de Pedidos
description: "Delta do MESA para as duas superfícies do produto: o Espaço do autor (painel do cliente) e o painel do administrador."
status: final
updated: "2026-12-10"
inherits: "../../../doc/mesa-design-system.html"
colors:
  paper: '#F7F4ED'
  paper-2: '#EFEAE0'
  paper-3: '#E4DDCE'
  ink: '#14161A'
  ink-2: '#3B3F45'
  ink-3: '#635F58'
  rule: '#D8D1C0'
  rule-2: '#BEB4A0'
  signal: '#D7261E'
  signal-text: '#B01E17'
  signal-soft: '#F6DDD9'
  accent-fill: '#B01E17'
  accent-ink: '#F7F4ED'
  night: '#14161A'
  night-2: '#1E2126'
  night-3: '#262A30'
  night-text: '#F2EEE4'
  night-text-2: '#D8D2C4'
  night-text-3: '#C9C3B6'
  night-rule: '#3A3D43'
  night-rule-2: '#4A4E56'
  signal-night: '#F26B5E'
  signal-soft-night: '#3A1E1A'
typography:
  display: { fontFamily: '"Fraunces", Georgia, serif', fontSize: 'clamp(34px, 6.4vw, 52px)', fontWeight: 500, lineHeight: 1.02, letterSpacing: '-0.035em' }
  heading-3: { fontFamily: '"Fraunces", Georgia, serif', fontSize: 'clamp(24px, 4vw, 32px)', fontWeight: 500, lineHeight: 1.1, letterSpacing: '-0.025em' }
  heading-2: { fontFamily: '"Fraunces", Georgia, serif', fontSize: 'clamp(20px, 3vw, 24px)', fontWeight: 500, lineHeight: 1.2, letterSpacing: '-0.02em' }
  body: { fontFamily: '"Fraunces", Georgia, serif', fontSize: '16px', fontWeight: 400, lineHeight: 1.65 }
  body-small: { fontFamily: '"Fraunces", Georgia, serif', fontSize: '13.5px', fontWeight: 400, lineHeight: 1.5 }
  mono-label: { fontFamily: '"IBM Plex Mono", ui-monospace, monospace', fontSize: '10.5px', fontWeight: 500, lineHeight: 1.5, letterSpacing: '0.14em' }
  mono-small: { fontFamily: '"IBM Plex Mono", ui-monospace, monospace', fontSize: '9.5px', fontWeight: 500, lineHeight: 1.5, letterSpacing: '0.08em' }
  mono-display: { fontFamily: '"IBM Plex Mono", ui-monospace, monospace', fontSize: 'clamp(26px, 5vw, 34px)', fontWeight: 500, lineHeight: 1, letterSpacing: '-0.04em' }
  mono-data: { fontFamily: '"IBM Plex Mono", ui-monospace, monospace', fontSize: '13.5px', fontWeight: 500 }
rounded:
  DEFAULT: '2px'
  full: '9999px'
spacing:
  '1': '4px'
  '2': '8px'
  '3': '12px'
  '4': '16px'
  '5': '24px'
  '6': '32px'
  '7': '48px'
  '8': '64px'
  gutter: 'clamp(16px, 4vw, 40px)'
  wrap: '1140px'
components:
  chrome: { background: '{colors.paper}', border: '1px solid {colors.rule}', min-height: '60px', logo-height: '30px' }
  brand: { height-min: '22px (admin) / 30px (cliente)', background: 'transparente' }
  steps: { marker-height: '2px', done-color: '{colors.ink}', current-color: '{colors.signal-text}' }
  stamp: { border: '2px solid {colors.signal}', color: '{colors.signal-text}', font: '{typography.mono-label}', rotation: '-3deg' }
  status: { dot: '6px / {rounded.full}', border: '1px solid {colors.rule-2}', font: '{typography.mono-small}' }
  folha: { background: '{colors.paper-2}', border: '1px solid {colors.rule}', padding: '{spacing.5}', radius: '{rounded.DEFAULT}' }
  pix: { border: '1px solid {colors.ink}', key-font: '{typography.mono-display}', qr-column: '172px' }
  qr: { background: '#FFFFFF', border: '1px solid {colors.ink}', padding: '7px', radius: '{rounded.DEFAULT}', caption-color: '#4A453E' }
  pix-code: { font: '{typography.mono-small}', clamp: '2 linhas visíveis, texto completo no DOM', color: '{colors.ink-3}' }
  copy-button: { bubble-background: '{colors.ink}', bubble-color: '{colors.paper}', hold: '2.8s' }
  comprovante: { border: '1px dashed {colors.rule-2}', accepted: 'JPG, PNG e PDF', limit: '10 MB', radius: '{rounded.DEFAULT}', padding: '{spacing.4}' }
  comp: { background: '{colors.paper-2}', border: '1px solid {colors.rule}', thumb: '44px x 38px', radius: '{rounded.DEFAULT}' }
  button: { font: '{typography.mono-label}', min-height: '44px', padding: '13px 16px', radius: '{rounded.DEFAULT}', primary-background: '{colors.accent-fill}', primary-color: '{colors.accent-ink}' }
  ficha: { background: '{colors.paper-2}', border: '1px solid {colors.rule}', row-rule: '1px solid {colors.rule}', label-font: '{typography.mono-small}' }
  alert: { border-inline-start: '3px solid {colors.signal}', background: '{colors.paper-2}', font: '{typography.body-small}' }
  dialog: { border: '1px solid {colors.ink}', shadow: '6px 6px 0 {colors.ink}', max-width: '440px', backdrop: '{colors.ink} a 42%' }
  toast: { background: '{colors.ink}', color: '{colors.paper}', font: '{typography.mono-data}', hold: '6s' }
  upload: { border: '1px dashed {colors.rule-2}', radius: '{rounded.DEFAULT}', padding: '{spacing.3}' }
  rail-item: { font: '{typography.mono-label}', active-background: '{colors.paper}', hot-color: '{colors.signal-text}' }
  table: { label-font: '{typography.mono-small}', cell-font: '{typography.mono-data}', hover: '{colors.paper-2}' }
  tag: { font: '{typography.mono-small}', border: '1px solid {colors.ink-3}', radius: '1px', hot: '{colors.signal-text}' }
  field: { background: '{colors.paper}', border: '1px solid {colors.ink}', focus: '2px solid {colors.signal}', font: '{typography.body}' }
  lang-pick: { font: '{typography.mono-label}', min-width: '44px', min-height: '44px', flag: 'SVG decorativo (16×11 px, alt vazio)', active-background: '{colors.ink}', active-color: '{colors.paper}' }
sources:
  - ../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - ../../../doc/mesa-design-system.html
---

# Sistema Editorial LUS — Plataforma de Pedidos · DESIGN.md

Camada visual do `ux-system`. Em conflito com qualquer mock ou prova, este documento e `EXPERIENCE.md` vencem. Aqui moram os tokens e a anatomia das peças compartilhadas; detalhes de tela por epic esperam o `ux-epic`.

## Brand & Style

**O que já está resolvido (herdado do MESA, `doc/mesa-design-system.html` v2.1, aprovado).** Papel `#F7F4ED`, tinta `#14161A`, uma intervenção vermelha `#D7261E` por tela, Fraunces na voz, IBM Plex Mono na máquina, filete de 1px, raio 2px, nenhuma sombra difusa, sem gradiente, sem glow, sem pílula. Este sistema não cria marca nova: é o MESA operando dentro dos painéis.

**O que este delta decide.**

- **O painel do cliente é um "Espaço do autor"** — decisão do dono do produto. A tela parece página de prova editorial: papel, ficha da obra, régua de 22 perguntas, carimbo do estado. O cliente acompanha um **livro em produção**, não um sistema de pedidos.
- **A marca fica no topo.** O logotipo da editora abre o cabeçalho das duas superfícies, com variante por modo: modo claro usa o traço tinta derivado de `doc/logotipo light.jpeg`; modo escuro usa o traço papel derivado de `doc/logotipo dark.jpeg`. Os JPEG têm fundo branco gravado na rasterização, inusável sobre noite, então os ativos de uso são os derivados com fundo transparente: `doc/logotipo-lus-claro.png` e `doc/logotipo-lus-escuro.png` (ambos 1320×677, mesmos desenhos). A base do logotipo nunca recebe cor de fundo.
- **O admin usa o mesmo corpo, densidade maior.** Papel, tinta e vermelho idênticos; linhas de tabela mais justas, mono por toda célula de dado, contagens tabulares. Painel de administração é mesa de operação do estúdio, não dashboard genérico.
- **Modo escuro é o turno noturno do MESA.** As coordenadas noturnas já aprovadas no MESA (§02) viram tema completo: noite `#14161A`, textos `#F2EEE4`, filete `#3A3D43`, vermelho de tela `#F26B5E`. Temas vivem em `light-dark()` com `color-scheme` declarado no `<meta>` e no `:root`.
- **Trilíngue, mesma forma.** PT/EN/ES pré-traduzidos (INV-5, INV-6): tipografia e layout não mudam por idioma; todo texto vem do catálogo de textos (fundação do E01).

## Colors

Paleta bruta = a do MESA; o único acréscimo são duas fileiras intermediárias noturnas para texto sutil e filetes de controle. Os pares claros/escuros são tokens semânticos resolvidos por `light-dark()`.

| Papel | Claro | Escuro | Uso, e o que não é |
|---|---|---|---|
| `--paper` | `#F7F4ED` | `#14161A` | base da tela |
| `--paper-2` | `#EFEAE0` | `#1E2126` | folhas, fichas, cabeçalho de tabela |
| `--paper-3` | `#E4DDCE` | `#262A30` | régua inativa, hover de trilha |
| `--ink` | `#14161A` | `#F2EEE4` | texto principal, traço forte, estado "feito" |
| `--ink-2` | `#3B3F45` | `#D8D2C4` | corpo secundário |
| `--ink-3` | `#635F58` | `#C9C3B6` | rótulos mono, metadado, chevron |
| `--rule` | `#D8D1C0` | `#3A3D43` | filete 1px de separação |
| `--rule-2` | `#BEB4A0` | `#4A4E56` | filete de controle (botão quieto, borda de chip) |
| `--signal` | `#D7261E` | `#F26B5E` | a intervenção — uma por tela |
| `--signal-text` | `#B01E17` | `#F26B5E` | vermelho como texto/número legível |
| `--signal-soft` | `#F6DDD9` | `#3A1E1A` | seleção de texto, fundo de destaque |
| `--accent-fill` | `#B01E17` | `#F26B5E` | fundo do botão primário |
| `--accent-ink` | `#F7F4ED` | `#14161A` | texto sobre `--accent-fill` |

**Contraste verificado** (nada novo entra sem esta régua): tinta sobre papel 15:1 · `#B01E17` sobre papel 6,3:1 · papel sobre `#B01E17` 6,3:1 · `#F2EEE4` sobre noite 13,9:1 · `#F26B5E` sobre noite 6,1:1 · `--ink-3` sobre `--paper` 5,8:1 (válido para rótulos mono ≥ 10px 500). O `#D7261E` cru nunca fica em texto pequeno; texto vermelho é sempre `--signal-text`.

**A cor significa uma coisa.** {colors.ink} marca progresso ("feito"); {colors.signal} marca intervenção (aviso, atraso, etapa atual, carimbo). Não existe verde de sucesso nem âmbar de espera: "confirmado" é tinta, "aguardando" é texto sutil, "atrasado" é vermelho. Os sete diamantes coloridos do logotipo pertencem à marca — nunca viram paleta de interface.

## Typography

Duas famílias do MESA, nenhum sans. Fraunces é a voz (títulos, perguntas, corpo, itálico do autor); IBM Plex Mono é a máquina (prazo, valor, chave Pix, estado, contagem, metadado). Itálico Fraunces apenas na voz do autor e realce tipográfico; texto longo nunca em caixa alta nem todo em mono.

| Papel | Token | Especificação |
|---|---|---|
| Título do pedido | `{typography.display}` | `clamp(34px, 6.4vw, 52px) / 1.02 · 500 · −3,5%` |
| Título de seção | `{typography.heading-3}` | `clamp(24px, 4vw, 32px) / 1.1 · 500 · −2,5%` |
| Título de folha | `{typography.heading-2}` | `clamp(20px, 3vw, 24px) / 1.2 · 500 · −2%` |
| Corpo | `{typography.body}` | `16px / 1.65 · 400` · máx. 52ch |
| Corpo de ficha | `{typography.body-small}` | `13.5px / 1.5 · 400` |
| Rótulo mono | `{typography.mono-label}` | `10.5px / 1.5 · 500 · +14%` · caixa alta |
| Meta mono | `{typography.mono-small}` | `9–9.5px / 1.5 · 500 · +8–12%` · caixa alta |
| Número em pé | `{typography.mono-display}` | `clamp(26px, 5vw, 34px) / 1 · 500 · −4%` |
| Dado tabular | `{typography.mono-data}` | mono 13.5px · `tabular-nums` obrigatório em coluna/célula |

Fontes por `@import` do Google Fonts (mesma origem do MESA) ou pelos woff2 locais em `.working/fonts.css` durante desenvolvimento; `font-display: swap`. Mínimos: 9px em rótulo mono, 12px em corpo de leitura.

## Layout & Spacing

- Base 4px: {spacing.1} micro, {spacing.2} interno de componente, {spacing.3} entre peças irmãs, {spacing.4} entre cartões e seções internas, {spacing.5} cartão folha, {spacing.6} entre seções, {spacing.7}/{spacing.8} separações maiores. Padding simétrico (TLBR) salvo quando o conteúdo impõe exceção declarada.
- Guta de página {spacing.gutter}; conteúdo do cliente centralizado em {spacing.wrap} no máximo.
- Cliente: coluna principal 1.62fr + ficha 1fr a partir de 900px; abaixo, a ficha empilha depois do conteúdo. Régua de etapas fica 4 colunas igualmente distribuídas em qualquer largura.
- Admin: trilha de filtros 210px + conteúdo a partir de 860px; abaixo, a trilha vira faixa horizontal. Tabela vira ficha de prova a 620px **do contêiner da tabela** (container query, `container-type: inline-size`), não do viewport: o mesmo bloco funciona em modal ou widget.
- Sem rolagem horizontal de página em nenhuma largura verificada (390, 728).

## Elevation & Depth

- Profundidade por filete e tom, nunca por sombra difusa. Escala: base → folha (`--paper-2`) → controle (campo um tom mais fundo que o entorno) — passos quase imperceptíveis; o stack é o que cria a leitura.
- Sombra dura deslocada de tinta em exatamente dois lugares: hover do botão primário (`3px 3px 0`) e a caixa do dialog modal (`6px 6px 0`). Herança do MESA: sinal de execução, não de flutuação.
- No escuro, o filete carrega a definição; borda de 10–15% de contraste basta — não clarear "para aparecer". Sem animação de `scrollbar-color` (flicker WebKit).

## Shapes

Raio {rounded.DEFAULT} universal. Única exceção: o ponto de status circular ({rounded.full} em dot de 6px). Upload usa filete tracejado 1px com raio 2px. Nada em raio ≥ 8px; nenhuma pílula.

## Components

Anatomia em tokens; comportamento prazo a prazo em `EXPERIENCE.md#component-patterns`.

- **chrome** — {components.chrome}: fixo no topo (sticky), fundo `--paper`, filete inferior de 1px, logo à esquerda, rótulo de superfície ("Espaço do autor" ou "Pedidos") com filete vertical, à direita quem está autenticado, seletor de idioma (PT·EN·ES, ativo desde E01) e alternador de prova de tema.
- **brand** — {components.brand}: imagem transparente sobre papel/noite, nunca sobre cor; altura mínima 22px no admin e 30px no cliente; nunca ganha fundo, moldura ou cor de contorno.
- **steps** — {components.steps}: régua de 4 etapas (Pagamento, Briefing, Blueprint, Livro) com filete de 2px por etapa: tinta = feito, vermelho = atual, sem cor = por vir; `<ol>` com `aria-current="step"`.
- **stamp** — {components.stamp}: carimbo do estado literal do pedido (mono maiúsculo, borda 2px `--signal`, texto `--signal-text`, rotação −3°). Uma por tela, junto ao título.
- **status** — {components.status}: chip mono com dot 6px; espera: dot `--ink-3`; alerta/em análise: dot e texto `--signal-text`; confirmado: dot `--ink`. Nunca verde.
- **folha** — {components.folha}: cartão de prova, fundo `--paper-2`, filete 1px `--rule`, padding {spacing.5}; variante bloqueada: borda tracejada `--rule-2`, conteúdo em 62% de opacidade, sem blur.
- **pix** — {components.pix}: bloco com borda de tinta, cabeçalho com valor em `{typography.mono-display}` e duas vias lado a lado — QR e chave/código. A chave aparece em `{typography.mono-display}` com quebra de palavra; a coluna do QR tem 172px e vira 240px centralizados abaixo de 560px. Rodapé com favorecido e banco (rótulo mono à esquerda, valor à direita); o valor não se repete no rodapé.
- **qr** — {components.qr}: imagem do BR Code sempre sobre papel branco fixo, nunca invertida no tema escuro (leitor óptico exige contraste claro/escuro); moldura de 1px de tinta, 7px de respiro, legenda mono 8px em `#4A453E`. `alt` descreve valor e favorecido e aponta chave e copia e cola como alternativa — o QR nunca é o único caminho.
- **pix-code** — {components.pix-code}: linha "Pix copia e cola" com o BR Code completo em mono 10,5px, cortado em duas linhas visíveis (`overflow:hidden`), texto inteiro no DOM para cópia e para leitores de tela; botão próprio "Copiar código", nunca o mesmo da chave.
- **copy-button** — {components.copy-button}: botão quieto ao lado do alvo (chave ou código); bubble `role="status"` com filete em tinta e papel no fundo, feedback por alvo ("Chave copiada" / "Código copiado") e falha "Falhou · copie manualmente" com seleção do texto; 2,8s. `command="--copy" commandfor` é o caminho nativo, com `click` como fallback.
- **comprovante** — {components.comprovante}: cartão de papel-2 com rótulo "Comprovante · opcional", zona tracejada que é um `<label for>` do input de arquivo (teclado e clique abrem o seletor) e aceita arrastar; estado anexado troca a zona por linha com marca PIX, nome, peso e "Remover". Tipo/tamanho inválidos viram `role="alert"` em `--signal-text` e limpam o anexo; nada é perguntado de volta.
- **comp** — {components.comp}: no admin, cartão do comprovante recebido — miniatura tipográfica (extensão), nome do arquivo, peso, hora do envio e "abrir em nova aba". Sem comprovante, a linha da tabela diz "sem comprovante" em vez de fingir anexo.
- **button** — {components.button}: mono maiúsculo 10.5px, raio 2px, alvo ≥ 44px. Primário: fundo `{colors.accent-fill}`, texto `{colors.accent-ink}`, hover desloca −1px com sombra dura 3px. Secundário: filete de tinta, hover enche de tinta. Quieto: filete `--rule-2`, altura ≥ 44px. Desabilitado: opacidade 55%, nunca cinza novo.
- **ficha** — {components.ficha}: ficha da obra (pedido no cliente; pedido selecionado no admin): linhas com rótulo mono minúscula à esquerda e valor à direita, filete entre linhas, rodapé de escopo com a nota completa (* inclui a regra do prazo).
- **alert** — {components.alert}: filete esquerdo 3px; intervenção `--signal` só quando exige ação (atraso, falha); neutro usa `--rule-2`.
- **dialog** — {components.dialog}: `<dialog>` nativo; borda de tinta, sombra dura 6px, backdrop tinta a 42%, largura máx. 440px; Cancelar à esquerda com `autofocus` quando a ação principal é determinante. O de aviso de pagamento repete valor, pedido e comprovante em linhas rótulo/valor antes dos botões — quem confirma vê o que vai junto.
- **toast** — {components.toast}: barra fixa no pé, fundo tinta, texto papel, mono 11px, `role="status"`, 6s; nunca vermelha permanente.
- **upload** — {components.upload}: zona tracejada do blueprint no admin (PDF, DOCX, EPUB até 50 MB), distinta do **comprovante** do cliente; erro de tipo/tamanho vira alerta acima da zona e não pergunta nada de volta.
- **rail-item** — {components.rail-item}: filtro do admin em mono 10px com contagem tabular; pendência ganha contagem `--signal-text` 600; ativo: fundo papel + filete; hover `--paper-3`; sem ícones.
- **table** — {components.table}: densidade admin; colunas Cliente · Aviso · Comprovante · WhatsApp · Ação; rótulos de cabeçalho mono 8.5px, dados 13.5px, `copy` tabular; cabeçalho e primeira coluna sticky; hover `--paper-2`; em ficha (a 620px do contêiner) cada célula repete o rótulo em mono via `data-l`.
- **tag** — {components.tag}: mono 8.5px, filete 1px; urgência: borda e texto `--signal-text`; opcional: tracejado `--ink-3`.
- **field** — {components.field}: fundo papel claro superposto, filete de tinta, foco com filete 2px vermelho; rótulo visível sempre; hint mono fora do campo.
- **lang-pick** — {components.lang-pick}: alternador de idioma por bandeira (Brasil/EUA/Espanha) + código mono; bandeira é imagem decorativa (16×11 px, alt vazio) e o rótulo acessível do botão sempre nomeia a língua ("Português — Brasil"); a escolhida ganha fundo cheio de tinta e `aria-pressed`; grupo com nome acessível; botão com alvo ≥ 44×44 px.

## Do's and Don'ts

**Do**

- Superfícies são papel; a prova (carimbo, ficha, régua, tabela) é o único ornamento.
- Uma intervenção vermelha por tela, no ponto que exige decisão.
- Prazo, valor e chave sempre em mono com números tabulares — nunca na voz serifada.
- O estado do pedido aparece na mesma dobra do título.
- Todo copy vem do catálogo trilíngue — nada fora dele.
- Foco visível de 2px e alvo mínimo de 44px nas ações principais.
- Três caminhos para pagar: QR, copia e cola e chave digitável — nenhum deles é obrigatório sozinho.

**Don't**

- **×** Contagem regressiva de prazo na tela do cliente (fora do escopo; a régua de 24h é a ficha, não um relógio).
- **×** Verde de sucesso, âmbar de espera, semáforo de cards, badge colorido por prioridade.
- **×** Logotipo sobre fundo colorido; diamantes da marca como cor de interface.
- **×** Sombra difusa, gradiente, glow, pílula, cartão flutuante, tema escuro com acentos multicoloridos.
- **×** Inverter o QR Code no tema escuro, ou tratá-lo como o único caminho de pagamento.
- **×** Exigir comprovante para aceitar o aviso de pagamento: ele acelera a conferência, não decide.
- **×** Segunda família tipográfica, sans geométrica, ou corpo longo em caixa alta.
- **×** Prometer ao cliente confirmação automática de Pix ou reenvio do aviso dentro do sistema.
- **×** Traduzir texto por requisição (INV-5): o catálogo é pré-traduzido no código.
- **×** Desabilitar o botão de copiar durante o feedback; esconder erro atrás de toast apenas.
