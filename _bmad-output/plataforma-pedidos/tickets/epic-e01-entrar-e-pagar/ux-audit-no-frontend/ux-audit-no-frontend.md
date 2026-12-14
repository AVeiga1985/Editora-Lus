---
title: "Auditoria de UX do frontend existente — plataforma de pedidos"
template: ux-audit
label: "UX Audit"
version: 1.0.0
category: ux-audit
description: "Audit existing UI, prototype, or frontend code: hierarchy, anti-slop craft, states, accessibility, and fix plan."
not_for: "Designing a greenfield system from scratch (`ux-system`, `design-direction`); pure backend code readiness (`agent-readiness`); single-commit code review (`bmad-code-review`)."
agents: [bmad-agent-ux-designer]
order: fixed
status: final
created: "2026-12-14"
updated: "2026-12-14"
sources:
  - ../ux-system-plataforma-pedidos/DESIGN.md
  - ../ux-system-plataforma-pedidos/EXPERIENCE.md
  - ../ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - ../tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md
  - ../tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos.md
  - ../../../doc/mesa-design-system.html
  - ../../../app/page.tsx
  - ../../../app/layout.tsx
  - ../../../app/globals.css
  - ../../../app/(chrome)/layout.tsx
  - ../../../app/(chrome)/entrar/page.tsx
  - ../../../app/(chrome)/consultar/page.tsx
  - ../../../app/(chrome)/perfil/page.tsx
  - ../../../app/(chrome)/pedido/[id]/page.tsx
  - ../../../components/
  - ../../../e2e/
---

# Auditoria de UX do frontend existente — plataforma de pedidos

## Table of Contents

- [Executive scorecard](#executive-scorecard)
- [Audit scope and baseline](#audit-scope-and-baseline)
- [Usability and task clarity](#usability-and-task-clarity)
- [Visual hierarchy and craft](#visual-hierarchy-and-craft)
- [State and edge coverage](#state-and-edge-coverage)
- [Accessibility and keyboard](#accessibility-and-keyboard)
- [Responsive and consistency](#responsive-and-consistency)
- [Remediation backlog](#remediation-backlog)
  - [R1 · A porta de entrada](#r1--a-porta-de-entrada)
  - [R2 · O Pix chega inteiro](#r2--o-pix-chega-inteiro)
  - [R3 · Confirmar antes de avisar o pagamento](#r3--confirmar-antes-de-avisar-o-pagamento)
  - [R4 · Retorno do servidor nunca é silêncio](#r4--retorno-do-servidor-nunca-é-silêncio)
  - [R5 · A consulta até ao fim](#r5--a-consulta-até-ao-fim)
  - [R6 · Alvos e teclado ao tamanho prometido](#r6--alvos-e-teclado-ao-tamanho-prometido)
  - [Sequência sugerida](#sequência-sugerida)
- [Perguntas abertas](#perguntas-abertas)

Scorecard interativo, com filtro por severidade e prompts copiáveis: [`ux-audit-no-frontend-board.html`](ux-audit-no-frontend-board.html).

## Executive scorecard
**Veredicto geral: `Adequate`.** O frontend que existe é a superfície pública do E01 (`/entrar`, `/consultar`) mais três rotas construídas atrás da guarda de sessão (`/perfil`, `/completar-cadastro`, `/pedido/{id}`). A linguagem visual do MESA — papel, tinta, uma intervenção vermelha, Fraunces para a voz, Plex Mono para a máquina — chega à tela intacta, e as 78 verificações e2e nos três viewports passam (desktop 1440, painel 1180, telemóvel 390). O que não existe também não foi escondido: `/` ainda mostra o texto de scaffold e `/pedidos` devolve 404.

O `Adequate` e não `Friction` vem da regra que a auditoria aplica a si própria: uma nota global em `Friction` exige tarefas quebradas, não só polimento em falta. Nenhuma dimensão está `Broken` (fluxo indisponível) e nenhuma tarefa pública está bloqueada — a conta faz-se, o pedido cria-se, a consulta sem sessão conclui-se. As quatro dimensões em `Friction` falham em cobertura e acesso: estados que faltam, alvos pequenos, `lang` errado, um destino que fala com o construtor. O primeiro ponto de entrada da plataforma (`/`) é a exceção e está nomeado como bloqueio.

| Dimensão | Nota | Evidência-chave |
|---|---|---|
| Usabilidade e clareza da tarefa | `Friction` | `/` entrega "O scaffold está de pé" ao visitante (`app/page.tsx:31`) e um écran cuja acção principal começa a 941 px num telemóvel de 844 (`mobile-entrar.png`) |
| Hierarquia visual e ofício | `Strong` | Duas famílias com papéis distintos, um único acento por écran, filetes de 1 px em vez de cartões (`globals.css:96-110`, `desktop-entrar.png`); a nota desceria a `Adequate` só pelo QR ausente (R2) |
| Estados e casos-limite | `Friction` | Dos 17 estados nomeados no EXPERIENCE do E01, 6 têm componente e 1 é parcial; faltam os da consulta (`enviando`, `recebida`, `erro_envio`, `com_aberta`), `servico_indisponivel`, o toast de sucesso e todos os `offline` |
| Acessibilidade e teclado | `Friction` | Sem skip link (`app/(chrome)/layout.tsx:31-35`); `<html lang="pt-BR">` fixo (`app/layout.tsx:35`); alvos de 14–39 px no chrome, no catálogo e no comprovante; sem toast, o sucesso do aviso não é anunciado |
| Responsivo e consistência | `Friction` | Coluna 720 vs 672 px em `/consultar`; `.m-dialog` e `.m-toast` referidos nas specs e não escritos; "Copiado" a 1,6 s no código e 2,8 s no DESIGN |
| **Geral** | **`Adequate`** | Fundação visual sólida, cobertura de estados e de acessibilidade ainda no esqueleto |

**Os três bloqueios de maior impacto**

1. **A página inicial fala com o construtor, não com o autor.** `/` é a única rota pública sem chrome e sem caminho para `/entrar` (`app/page.tsx:30-36`). Quem chega por um link do WhatsApp não tem o que fazer ali.
2. **O Pix chega sem o QR.** `ficha.tsx:184-191` só desenha o bloco `data-pix-qr` quando recebe `qrSvg`, e `components/compor/pedido-criado.tsx` não o gera nem o passa. O EXPERIENCE promete "Escaneie no app do banco" e o DESIGN manda o QR sempre sobre branco.
3. **"Já fiz o pagamento" não pede confirmação.** `components/pedido/painel.tsx` dispara o aviso no clique. O `DESIGN.md:179` manda o dialog de aviso repetir valor, pedido e comprovante antes dos botões.

**Primeira fatia a construir:** **R1 — a porta de entrada** (backlog): `/` deixa de falar de scaffold, ganha um caminho para `/entrar`, o skip link, o `lang` lido do cookie e as páginas de erro em português.

## Audit scope and baseline

**Superfícies renderizadas** — servidor de desenvolvimento (`npm run dev`, porta 3000) aberto com Chromium em 1440×900 e em 390×844, claro e escuro do sistema.

| Rota | Estado real | Chrome | Primeiro elemento focalizável |
|---|---|---|---|
| `/` | texto de scaffold, sem chrome, sem link para `/entrar` (`app/page.tsx`) | não | nenhum |
| `/entrar` | completa: conta, catálogo, ponte para a consulta, estado "sem sessão" | sim | "Trocar o tema" |
| `/consultar` | completa: oito linhas, barra fixa, estado "sem sessão" | sim | "Trocar o tema" |
| `/perfil` | atrás da guarda (redireciona para `/entrar?destino=/perfil`) | sim | "Trocar o tema" |
| `/completar-cadastro` | atrás da guarda (redireciona) | sim | "Trocar o tema" |
| `/pedido/{id}` | atrás da guarda; reserva estática "Pedido …" enquanto lê | sim | "Trocar o tema" |
| `/pedidos` | **404** — a IA do EXPERIENCE a lista; a rota não existe | — | — |
| `/entrar/recuperar`, `/entrar/redefinir` | não existem; a recuperação é um painel em `/entrar` que diz "ainda não está ligada" | — | — |
| `/admin` | atrás da guarda; a página é só "O painel chega no próximo épico." | sim | "Trocar o tema" |

**Componentes lidos linha a linha:** `components/chrome/{chrome,alternador-de-tema,seletor-de-idioma,sair,tema}.tsx`, `components/entrada/{formulario,complemento}.tsx`, `components/compor/{composicao,pedido-criado}.tsx`, `components/consulta/{consulta,consulta-loader}.tsx`, `components/pedido/{ficha,painel,painel-loader,campo-comprovante,botao-de-copia,acoes}.tsx`, `components/perfil/formulario.tsx`, `lib/ui/{campo,campo-whatsapp}.tsx`, `lib/pedido/pix.ts` (58 linhas, só a montagem do BR Code — não é tocado por nenhuma fatia), `app/globals.css` (806 linhas).

**Contratos de referência:** [`DESIGN.md`](../ux-system-plataforma-pedidos/DESIGN.md) e [`EXPERIENCE.md`](../ux-system-plataforma-pedidos/EXPERIENCE.md) do sistema; [`ux-epic-e01-entrar-e-pagar/EXPERIENCE.md`](../ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md) (a spec viva das superfícies); [E01](../tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md) e [story A](../tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos.md); `doc/mesa-design-system.html`.

**Evidência de execução:** suíte e2e completa contra o servidor de pé — **78 passaram** (`e2e/{composicao,consultar,conta,entrada,idioma,landing}.spec.ts`, 3 viewports; 78 é o total da suíte, não 78 por viewport). Nenhuma especificação tira captura de tela nem mede alvos, por isso a prova visual foi recolhida nesta auditoria e fica em `.scratch/uxaudit/` (não versionado; reproduz-se com `npm run dev` e um script Playwright): `desktop-entrar.png`, `mobile-entrar.png`, `desktop-consultar.png`, `desktop-landing.png`, `landing-dark.png`, `consultar-light-scroll.png`, `consultar-dark-scroll.png`, `consultar-focus-servico.png`, e os textos extraídos em `.scratch/uxaudit/txt/`. As medidas (`941 px`, `342×44`, `39 px`, …) vêm de `getBoundingClientRect` e `getComputedStyle` nessa sessão; a auditoria não tem script de medição guardado, e o primeiro sítio onde isso muda é o `e2e/alvos.spec.ts` de R6.

**Tarefas do autor avaliadas**

| Tarefa | Onde termina | Resultado desta auditoria |
|---|---|---|
| Chegar pelo link do WhatsApp e perceber o que é isto | `/` | falha — texto de scaffold |
| Criar conta e ver o preço do que vai comprar | `/entrar` (sem sessão) | completa, com o formulário a competir com o catálogo |
| Pedir orçamento de um serviço sem preço | `/consultar` | completa sem sessão; **incompleta com sessão** (estados `enviando`/`recebida` sem componente) |
| Pagar por Pix | `/entrar` ou `/pedido/{id}` | incompleta — sem QR no primeiro caminho |
| Avisar que pagou e anexar comprovante | `/pedido/{id}` | existe, sem confirmação e sem anúncio de sucesso |
| Recuperar a senha | `/entrar` | falha — o painel diz que a recuperação "ainda não está ligada" e a saída exige sessão |

**Baseline declarado:** auditoria de conformidade com `DESIGN.md` + `EXPERIENCE.md` **e** de usabilidade real; conformidade WCAG 2.2 AA tratada como piso verificado, não como certificação formal (não houve auditoria com tecnologia assistiva real nem medição de contraste por amostragem de todos os pares). As prioridades `Critical`/`High`/`Medium` e o texto a criar em R1 são decisões de produto e de design, não desta auditoria: estão em [Perguntas abertas](#perguntas-abertas), com quem decide cada uma.

## Usability and task clarity

### Nota: `Friction`

**O ponto de entrada não é uma entrada.** A única rota que o visitante encontra sem link é `/`, e ela diz: "O scaffold está de pé. A entrada, o pedido e o painel chegam com o E01, depois da história «A conta e a base»." (`app/page.tsx:30-33`). Não há chrome, nem link para `/entrar`, nem preço, nem prazo — a página tem exactamente zero elementos focalizáveis (medido). Para o autor que chega da landing de marketing ou de um link do WhatsApp, o site público está em branco.

**O formulário e o catálogo disputam a mesma coluna.** Em `/entrar`, a composição aparece inteira abaixo do formulário, com as caixas desabilitadas e o preço da criação do livro substituído por "—" (`desktop-entrar.png`). Quem só quer ver preços lê onze linhas de serviço e dois botões de conta antes de chegar ao fim; o preço que interessa ("Criação do livro · R$ 147,90") só aparece depois de a conta existir. O EXPERIENCE justifica a ordem ("um pedido sem dono não pode existir"), mas a página não oferece um resumo que responda à pergunta que trouxe a pessoa ali.

**No telemóvel, a acção principal está abaixo da dobra.** O botão "Criar conta" começa a 941 px num viewport de 844 px (`mobile-entrar.png`): cinco campos, sem barra de acção nem âncora. O catálogo, na mesma página, faz 2 500 px de rolagem adicional (medido: `Criar conta` a 941 px, ponte da consulta a 3 089 px).

**Navegação sem menu pressupõe memória.** Não há `nav`; a lista de pedidos seria alcançada pelo nome no chrome, mas `/pedidos` não existe e o nome sem sessão não aparece. Quem criou uma conta, fechou a aba e volta a `/entrar` tem de lembrar que o endereço do pedido está no WhatsApp. O EXPERIENCE promete "Você tem um pedido em análise" na entrada, e esse estado não está construído.

**Microtexto: o positivo em geral, com três furos.**

| Onde | Texto | Problema | Evidência |
|---|---|---|---|
| `/entrar`, catálogo sem sessão | preço da base "—" | a linha mais importante da página aparece vazia | `composicao.tsx` (`apenasCatalogo`), `desktop-entrar.png` |
| `/entrar`, composição | "Escolha a criação do livro, os serviços, ou os dois. Sem serviços também vale." e, mais abaixo, "Entre na sua conta para ver o total e criar o pedido." | duas vozes: a primeira pede uma escolha que ainda não pode ser feita | `desktop-entrar.txt` em `.scratch/uxaudit/txt/` |
| `/entrar`, recuperação | "A recuperação de senha por e-mail ainda não está ligada." | é honesto, mas a saída "fale com a equipe pela página do pedido" exige sessão — um beco | `app/(chrome)/entrar/page.tsx` |

**O que está claro.** O botão "Fazer consulta" conta no próprio rótulo; o "Voltar ao pedido" fica acima do título em `/consultar`; o WhatsApp explica porque é obrigatório antes do erro ("É para este número que enviamos o link do seu pedido."); o Google declara a ausência em vez de sumir. A voz do EXPERIENCE — frase curta, sem jargão de estado — está a ser seguida em todas as superfícies construídas.

## Visual hierarchy and craft

### Nota: `Strong`

**Uma voz, uma máquina.** `Fraunces` nos títulos e no corpo, `IBM Plex Mono` em maiúsculas de 10.5 px com `0.14em` de entrelinha para rótulos (`globals.css:96-104`). Nenhum terceiro ofício, nenhum gradiente, nenhum cartão arredondado: as secções separam-se com `<hr class="border-t border-rule">` de 1 px e a coluna é única, centrada a 720 px. `desktop-entrar.png` mostra a disciplina: o título domina, os rótulos desaparecem, o vermelho só aparece onde se age.

**Uma intervenção vermelha por écran.** A cor de acento entra no botão primário, na caixa marcada e no foco (`:focus-visible`, `globals.css:107-110`). As bandeiras de idioma são SVG ilustrado dentro de 26 px, e o texto sai em mono ("pt"); nada de emoji nem de ícone genérico.

**Alinhamento editorial.** O e-mail em foco mostra o filete vermelho de 2 px que sobra da borda e o anel exterior de foco; os preços ficam em `tabular-nums` alinhados à direita (`globals.css:468-477`); o total parcial tem o seu próprio par de filetes e o selo "calculado no servidor" em mono. Nada flutua, nada brilha, nada compete: é o MESA em estado puro.

**Configuração de tema coerente.** O `landing-dark.png` mostra o mesmo desenho em papel invertido: tinta `#14161A` como fundo, logotipo claro, o mesmo ritmo de filetes. O tema é guardado em `localStorage` e lido por um `<script>` inline antes da pintura (`app/layout.tsx`, `SCRIPT_DO_TEMA`), sem piscar.

**Três defeitos de ofício, todos de execução e não de direcção**

| Defeito | Onde | Porque pesa | Fatia |
|---|---|---|---|
| O bloco Pix desenha o título, o valor, a chave, "a copiar" e "Escaneie no app do banco" — e **nenhum QR** quando o pedido nasce em `/entrar` | `components/pedido/ficha.tsx:184-191`; `components/compor/pedido-criado.tsx` não gera nem passa `qrSvg` | a promessa visual central do pagamento falha no caminho mais usado | R2 |
| O dialog de cancelar usa classes Tailwind (`backdrop:bg-black/40`, `rounded`) e **não** o `.m-dialog` do DESIGN (sombra dura 6 px, backdrop tinta a 42 %, 440 px) | `components/pedido/painel.tsx:239-242`; a classe `m-dialog` não existe em `globals.css` | o único overlay do produto é o único objeto fora do sistema | R3 |
| O logotipo do chrome é `<Image>` com `width={1320} height={677}`; o navegador avisa em consola que a proporção não bate com a CSS | `components/chrome/chrome.tsx`; aviso real: "Image with src /logo-lus-claro.png is rendered with a different aspect ratio than its intrinsic dimensions" | sintoma de um ficheiro de logo com proporção inconsistente; o monograma fica achatado ou sobrado no chrome | R6 |

**Tinta em toda a escala.** O `--ink-3` em descrições de 13 px (`globals.css:462-466`) mantém a leitura em fundo claro, e nenhum texto da amostra usa uma cor fora da escala de tinta. Os pares declarados no EXPERIENCE (tinta/papel 15:1, vermelho de texto 6,28:1) não foram re-medidos aqui; a auditoria não os apresenta como medidos.

## State and edge coverage

### Nota: `Friction`

Legenda: ✅ construído e verificado · 🟡 parcial · ❌ descrito no `EXPERIENCE.md` e ausente no código · — não se aplica.

| Superfície | Carregando | Vazio | Erro de campo | Erro de sistema / rede | Offline | Sem permissão |
|---|---|---|---|---|---|---|
| `/` | — | — | — | — | — | ❌ substituída por texto de scaffold |
| `/entrar` — conta | ✅ `aria-busy` e rótulo "Criando conta…" no botão; aviso de sistema em `role="alert"` com foco (`components/entrada/formulario.tsx:213-253`) | — | ✅ `aria-invalid` + `aria-describedby` + foco no primeiro erro (`lib/ui/campo.tsx`) | 🟡 texto genérico e sem toast; ✅ `role="alert"` no aviso de sistema | ❌ nenhuma barra "Sem conexão" | — |
| `/entrar` — composição | 🟡 "calculando" no total; serviços desabilitados antes da conta | ✅ `pedido_vazio` desabilita e explica | — | ✅ `simulacao_falhou` com "Recalcular" (`composicao.tsx:553-568`), `total_divergente` com as duas saídas (`composicao.tsx:267-295`), erro de sistema em `role="alert"`; sem toast global | ❌ | — |
| `/consultar` — escolhendo | ✅ lista pintada pelo servidor | 🟡 contagem "0 serviços escolhidos" com o motivo ligado por `aria-describedby` (`consulta.tsx:359-378`); a nota "Ver os oito serviços" é um alvo de 270×14 px | — | ❌ `erro_envio` não implementado | ❌ | 🟡 `consulta.sem_sessao` no corpo, mas a barra oferece um botão desabilitado em vez de "Entrar" |
| `/consultar` — enviando | ❌ o rótulo não muda para "A registar…" | — | — | — | — | — |
| `/consultar` — recebida | — | — | — | — | — | ❌ `consulta-recebida` sem componente; com sessão a página continua a mostrar a lista |
| `/pedido/{id}` — pendente | 🟡 reserva "Pedido …" sem esqueleto de ficha | — | — | 🟡 "Não conseguimos registrar seu aviso agora…" existe na página; falta o toast de sucesso e o `role="alert"` no erro do aviso | ❌ | 🟡 `notFound()` para pedido alheio (boa regra), mas a página 404 é a do Next, em inglês |
| `/pedido/{id}` — aviso enviado | — | — | — | ❌ sem toast; a confirmação é uma linha na página, sem região viva | — | — |
| `/perfil` | 🟡 reserva estática | — | ✅ | 🟡 "Sem alterações para guardar." no lugar; sem toast de "Suas alterações foram guardadas." | ❌ | ✅ guarda de conta |
| `/completar-cadastro` | 🟡 | — | ✅ | 🟡 | ❌ | ✅ guarda de conta |
| `/admin` | — | — | — | — | — | 🟡 a rota existe atrás da guarda e mostra "O painel chega no próximo épico."; não há `roles` que distingam admin de cliente |

**O que a matriz diz — a conta, aberta.** O EXPERIENCE do E01 nomeia 17 estados: 10 da composição (`ux-epic-e01-entrar-e-pagar/EXPERIENCE.md:197-206`) e 7 da consulta (`:147-153`). A auditoria classificou cada um contra o código: **6 têm componente** (`compondo`, `simulando`, `so_servicos`, `pedido_vazio`, `pedido_criado` — este sem QR — e `cancelado`, todos `EXPERIENCE.md:197-206`), **1 tem componente parcial** (`total_divergente`, `:204`, que existe como passo em `composicao.tsx:267-295`), e **10 não têm componente**: `servico_indisponivel`, `escolhendo` e `sem_sessao` com os seus equivalentes construídos nas duas superfícies públicas, mais `enviando`, `recebida`, `erro_envio` e `com_aberta` na consulta. Os estados `offline` de todas as superfícies não existem. Não são lacunas de desenho — estão descritos no EXPERIENCE — são trabalho por fazer, e o que custa mais tempo ao autor é a consulta que não fecha o ciclo com sessão e o aviso de pagamento sem toast.

**Estados de foco e de cadeia.** O `EXPERIENCE.md` do E01 promete "primeiro campo errado recebe foco" e "título do destino depois do login"; o primeiro existe (`campo.tsx`), o segundo não está implementado — depois de entrar, a pessoa aterra no topo da página, não no título. O anúncio por `role="status"` do "Pedido criado" existe (`composicao.tsx:192`) e o de "Pedido divergente" também (`:195`); falta o do aviso de pagamento e do comprovante, que só mudam texto no lugar.

**Texto de reserva em inglês.** A 404 é a do Next ("This page could not be found."), a 500 idem: em três línguas de produto, o único écran de erro fala inglês de framework. Não existe `not-found.tsx` nem `error.tsx` em `app/`; R1 cria-os na raiz e, para as rotas com chrome, dentro do grupo, para herdar o `header` e o `main#conteudo`.

## Accessibility and keyboard

### Nota: `Friction`

Verificado em Chromium 1440×900 e 390×844; piso declarado = WCAG 2.2 AA.

| Verificação | Resultado | Evidência |
|---|---|---|
| Pontos de referência (`header`/`main`/`footer`) | ✅ 1 de cada nas rotas com chrome; `main#conteudo` | medido em `/entrar` e `/consultar` |
| Skip link "Ir para o conteúdo" | ❌ ausente em todas as rotas | `app/(chrome)/layout.tsx:31-35` |
| Ordem de tabulação | ✅ chrome → formulário → catálogo → ponte, ordem do documento | caminhada de 16 tabs em `/entrar` |
| Foco visível | ✅ anel de 2 px em vermelho, sem excepção | `globals.css:107-110`; `consultar-focus-servico.png` mostra o anel a envolver a linha |
| Alvos ≥ 44 px | 🟡 principais ✅ (`Criar conta` 342×44, `Fazer consulta` 350×44, linha de serviço 342×81) · `m-button--quiet` **39 px** (chrome) · bandeiras **43×26** · "Já tenho conta"/"Esqueci minha senha" **109×16 / 148×16** · "Ver os oito serviços" **270×14** | medição real, viewport 390 |
| Alvo do comprovante | ❌ o rótulo "Escolher arquivo" é um `.m-button--quiet` de **36 px** | `globals.css:170-175`, `components/pedido/campo-comprovante.tsx:223-230` |
| `lang` do documento | ❌ `<html lang="pt-BR">` fixo; o `<div lang="en">` interno corrige palavras, não o documento | `app/layout.tsx:35` |
| Rótulos de formulário | ✅ `<label for>` via `useId`, `aria-describedby`, `aria-invalid` | `lib/ui/campo.tsx` |
| Texto alternativo | 🟡 o chrome repete `<Image>` claro e escuro com `data-tema`; o único visível leva `alt="Editora LUS"` e o outro `alt=""` dentro de `Link aria-label="Editora LUS"` — anuncia uma vez, correcto; na página inicial as **duas** imagens levam `alt="Editora LUS"` e nenhuma ligação, pelo que quem não vê lê o mesmo nome duas vezes | `components/chrome/chrome.tsx`, `app/page.tsx:11-26` |
| Anúncios vivos | 🟡 a consulta anuncia a contagem (`role="status"` na barra) e o formulário de entrada já usa um `role="status"` para "Criando conta…" e um `role="alert"` para o aviso; sem toast, o "Aviso registrado" e o "Comprovante enviado" só existem como texto no lugar | `components/consulta/consulta.tsx:359-369`, `components/entrada/formulario.tsx:213-253`, `components/pedido/painel.tsx` |
| `role="alert"` no erro | ✅ o formulário de entrada põe o aviso de sistema em `role="alert" tabIndex={-1}` e move o foco para ele (`components/entrada/formulario.tsx:253`); falta o mesmo nos avisos de pagamento e de comprovante | `components/entrada/formulario.tsx`, `components/pedido/painel.tsx` |
| Diálogos | 🟡 `<dialog>` nativo (foco preso e Esc funcionam), mas sem `aria-modal` explícita e sem o desenho do DESIGN | `components/pedido/painel.tsx:239-266` |
| Movimento | ✅ `prefers-reduced-motion` zera transições (`globals.css:798-804`) | — |
| Movimento no tema | ✅ leitura em `localStorage` antes da pintura, sem flash | `app/layout.tsx` |

**Contraste — dívida de medição.** Os pares declarados (tinta/papel 15:1, vermelho de texto 6,28:1) não foram re-medidos aqui. O que se mediu foi o **estado desabilitado**: o "Fazer consulta" bloqueado fica a `opacity: 0.55` sobre `--accent-fill`, isto é, `rgb(176,30,23)` composto sobre o papel `rgb(247,244,237)` antes do texto branco. Visível e legível como desabilitado, mas a combinação pede uma medição formal antes de se prometer AA. A WCAG isenta controles desabilitados, mas o `DESIGN.md` não declara a regra.

**A ordem do foco começa no chrome.** Em todas as rotas com chrome, o primeiro destino do Tab é "Trocar o tema", porque o logotipo e as bandeiras ficam só 1–7 px acima; sem skip link, chegar ao formulário custa seis paragens. O primeiro elemento focalizável da página é um controle de aparência — o inverso do que o EXPERIENCE pede ("Ir para o conteúdo" primeiro).

## Responsive and consistency

### Nota: `Friction`

**Onde o desenho aguenta.** Zero rolagem horizontal em `/`, `/entrar` e `/consultar`, nos dois viewports (medido: `scrollWidth == innerWidth`). Uma coluna única, sem grelhas que quebram; o texto a 16 px nos campos evita o zoom automático do iOS; a barra da consulta empilha contagem e botão em 390 px (`globals.css:721-739`) e usa `env(safe-area-inset-bottom)`.

**Onde o desenho desalinha.**

| Deriva | Medida | Porquê importa | Fatia |
|---|---|---|---|
| Largura da coluna | `/entrar`, `/perfil`, `/pedido` a **720 px**; `/consultar` a **672 px** — a página usa `max-w-[720px]` e o corpo herda 24 px de `px-5`, com a barra a reservar `calc(50vw - 340px)` | assumindo as duas colunas centradas, título e lista saltam 24 px para cada lado entre uma rota e a outra — o tipo de mudança que o MESA (uma coluna, um ritmo) não prevê | R6 |
| Marca | `editora` em versaletes com entrelinha laxa acima de um monograma com cinco losangos coloridos | o "LUS" com cinco acentos de cor quebra a regra "um acento por écran" no próprio logotipo — pode ser intenção da marca; registado como decisão, não como defeito | — |
| Altura de botão | `.m-button` promete "alvo ≥ 44 px" no comentário do CSS (`globals.css:121-126`) e `--quiet` desce a 36 px | a regra está no comentário e violada três linhas abaixo | R6 |
| Tokens sem componente | `.m-dialog` (referida em `painel.tsx:242`, não existe no CSS), `.m-toast` (prometido no `EXPERIENCE.md`, não existe), durações em literais (`120ms`, `90ms` em `globals.css`) em vez de tokens | o sistema está a ser copiado por classes ad hoc em vez de vivido | R3, R4 |
| Nome do comportamento de cópia | o botão "Copiar" troca para "Copiado" durante **1,6 s** (`components/pedido/botao-de-copia.tsx:39`) e o `DESIGN.md` fala de **2,8 s** | a divergência está entre o DESIGN e o par código + EXPERIENCE do E01, que dizem ambos 1,6 s; alguém tem de decidir qual vence e o outro documento acompanha | Pergunta aberta |
| Pix | `.m-pix__chave` a **13 px** (`globals.css`), e o `DESIGN.md` manda `mono-display` para a chave | a chave é o dado que a pessoa vai copiar; o tamanho dele importa | R2 |
| Recuperação de senha | `/entrar/recuperar` e `/entrar/redefinir` não existem; o painel em `/entrar` diz "ainda não está ligada" | a IA do EXPERIENCE do E01 lista as duas rotas e nenhuma foi construída — a maior lacuna de rota entre spec e código; é decisão de produto, não desta auditoria | Pergunta aberta |

**Consistência de voz: alta.** O catálogo de textos é único e pré-traduzido (`lib/i18n`), e as superfícies construídas usam-no em vez de strings soltas; os três idiomas partilham a estrutura. O único texto fora do catálogo está onde não devia: `/`, `/admin`, a 404 e o `title` construtor que aparece em consola.

## Remediation backlog

Seis fatias, em ordem de impacto. Cada uma cabe numa story e tem um critério de verificação que qualquer pessoa pode correr. R1 e R2 são independentes entre si; a ordem das restantes é a ordem de leitura e de impacto proposta — se Sofia ou Amelia preferirem outra, o critério de cada fatia não muda.

### R1 · A porta de entrada `Critical`

- **Superfícies/ficheiros:** `app/page.tsx`, `app/(chrome)/layout.tsx`, `app/layout.tsx`, `app/not-found.tsx` (novo), `app/error.tsx` (novo), `app/(chrome)/not-found.tsx` (novo), `lib/i18n/{pt,en,es}` (chaves novas em cada um).
- **Correcção:**
  - (a) `/` deixa de dizer "O scaffold está de pé" e passa a dizer, no vocabulário do `EXPERIENCE.md` Voice and Tone, o que a plataforma faz, o preço de entrada (`R$ 147,90`, o mesmo que o total parcial mostra com a conta aberta) e um botão primário "Começar o pedido →" para `/entrar`. O texto nasce em `lib/i18n` como chaves novas (`landing.*`), nas três línguas do catálogo, e não como string solta na página.
  - (b) Skip link como primeiro elemento do corpo em `app/(chrome)/layout.tsx`: `<a href="#conteudo" class="m-pular">Ir para o conteúdo</a>`. A `.m-pular` não existe em `globals.css` — cria-se: fora do écran por `position: absolute; left: -9999px` em repouso, e dentro da margem com `:focus`/`:focus-visible` visível, sobre papel, com o anel de foco de 2 px do sistema. O destino `main#conteudo` já existe.
  - (c) `<html lang>` passa a ler o cookie `lang` (`<html lang={idioma === "pt" ? "pt-BR" : idioma}>`), o mesmo cookie que o chrome já grava.
  - (d) `not-found` e `error` em português (e nas outras duas línguas pelo cookie): a raiz `/` está fora do grupo `(chrome)`, por isso `app/not-found.tsx` replica o logotipo e o filete em vez de importar o `Chrome`; `app/(chrome)/not-found.tsx` herda o `header` do grupo para os 404 das rotas protegidas. Todos com um link para `/entrar`.
- **Verificação:** em `http://127.0.0.1:3000/`, o número de `a, button, input, select, textarea, [tabindex]` visíveis com largura e altura > 0 é maior que zero; o texto "scaffold" não aparece no `body`; a tabular a partir do topo de `/entrar` foca primeiro "Ir para o conteúdo"; `document.documentElement.lang` = `en` após escolher a bandeira EN; `/pedidos` mostra a 404 em português com o logotipo.

### R2 · O Pix chega inteiro `Critical`

- **Superfícies/ficheiros:** `components/compor/pedido-criado.tsx`, `components/pedido/ficha.tsx:160-200`, `app/globals.css` (`.m-pix__qr`, `.m-pix__chave`).
- **Correcção:** o pedido criado em `/entrar` recebe o `qrSvg` gerado no servidor e passa-o a `BlocoPix`, com o mesmo padrão de `/pedido/{id}` (`app/(chrome)/pedido/[id]/page.tsx:55-56`: `montarOGravarPix(ficha)` devolve o `pix_codigo` e `gerarQrSvg` desenha o SVG). O `pix.ts` já monta e grava o BR Code — o que falta é a ponta de exibição, não a biblioteca. O QR fica sobre papel fixo `#FFFFFF` com `viewBox` quadrado (nunca `light-dark()`), `role="img"` com o `aria-label` "Código Pix do pedido {numero}"; a chave sobe para `mono-display` do DESIGN.
- **Verificação:** num pedido criado em `/entrar`, `document.querySelector('[data-pix-qr] svg')` existe; `getComputedStyle(document.querySelector('[data-pix-qr]')).backgroundColor` = `rgb(255, 255, 255)` nos dois temas; um teste e2e lê as âncoras do SVG e confirma o mesmo código do "Pix copia e cola"; `npm run lint` limpo.

### R3 · Confirmar antes de avisar o pagamento `High`

- **Superfícies/ficheiros:** `components/pedido/painel.tsx` (botão "Já fiz o pagamento" e o dialog de cancelar), novo `components/pedido/confirmar-aviso.tsx`, `app/globals.css` (`.m-dialog`).
- **Correcção:** o clique em "Já fiz o pagamento" abre um `<dialog>` que repete, em pares rótulo/valor, o número do pedido, o valor gravado e se há comprovante anexado. O foco vai para "Cancelar", à esquerda (o `DESIGN.md:180`, §dialog, manda o foco em Cancelar quando a acção principal é determinante); Esc fecha e devolve o foco ao botão de origem; "Enviar o aviso" é o único caminho para a acção. O `.m-dialog` nasce do DESIGN (borda de tinta, `box-shadow: 6px 6px 0 var(--ink)`, backdrop tinta a 42 %, `max-width: 440px`) e substitui as classes Tailwind do dialog de cancelar, que passa a usá-la também.
- **Verificação:** clicar "Já fiz o pagamento" não faz pedido de rede (aba Network vazia até confirmar); o dialog mostra o valor e o número; Esc devolve o foco ao botão; `getComputedStyle(document.querySelector('dialog')).maxWidth` ≤ `440px` e `boxShadow` contém `6px 6px 0`.

### R4 · Retorno do servidor nunca é silêncio `High`

- **Superfícies/ficheiros:** `components/pedido/painel.tsx`, `components/pedido/campo-comprovante.tsx`, novo `components/chrome/toast.tsx`, `app/globals.css` (`.m-toast`).
- **Correcção:** um toast `role="status"` que vive 6 s com "Aviso registrado. A equipe vai conferir o pagamento." e "Comprovante enviado.", dispensável por Esc e por botão, sem animação com `prefers-reduced-motion`; o erro do aviso e do comprovante passam a `role="alert"`; o rótulo "Escolher arquivo" sobe a `.m-button` de 44 px. A mesma região serve o "Suas alterações foram guardadas." de `/perfil`. O que **não** entra nesta fatia, porque já existe: `simulacao_falhou` (`composicao.tsx:553-568`), `total_divergente` (`:267-295`) e o `role="alert"` da composição (`:565`).
- **Verificação:** depois do aviso, existe um `[role="status"]` com o texto esperado, que desaparece aos 6 s; com `prefers-reduced-motion: reduce` não há transição; a altura medida do rótulo do comprovante é ≥ 44 px.

### R5 · A consulta até ao fim `High`

- **Superfícies/ficheiros:** `components/consulta/consulta.tsx` (estados `enviando`, `erro_envio`, `recebida`, `com_aberta`), novo `components/consulta/consulta-recebida.tsx`, `app/(chrome)/consultar/page.tsx`.
- **Correcção:** `enviando` troca o rótulo para "A registar…" e bloqueia as caixas (o `fieldset[disabled]` já existe); `erro_envio` mostra "Não foi possível registar a consulta. Sua escolha continua aqui; tente outra vez." sem perder a selecção; `recebida` substitui a lista pelo recibo (`selo` "Consulta recebida", data, os serviços em etiquetas, "Valor: a combinar", "Prazo: a combinar", a nota "Pedido: não é um pedido · sem Pix" e as suas duas saídas: ver o pedido existente, se houver, e pedir outra consulta) com foco no título do recibo; `com_aberta` mostra a nota "Sua consulta de {data} está com a equipe. Pode pedir outra." e selecção vazia. Sem sessão, a barra troca o botão desabilitado por "Entrar", que leva a `/entrar?destino=/consultar&servicos=…` com os ids preservados.
- **Verificação:** e2e com sessão percorre C0→C4 do Storyboard C (`ux-epic-e01-entrar-e-pagar/EXPERIENCE.md`, Storyboard da consulta: ida e volta entre `/consultar` e `/entrar`) e confirma que `document.querySelector('[data-recibo]')` aparece e recebe foco; um teste de erro de rede mantém as caixas marcadas; sem sessão, clicar na barra navega para `/entrar?destino=/consultar` com os ids na URL.

### R6 · Alvos e teclado ao tamanho prometido `Medium`

- **Superfícies/ficheiros:** `app/globals.css` (`.m-button--quiet`, `.m-lang__botao`, `.m-consulta__corpo`, linhas de acção em `/entrar`), `components/chrome/*.tsx`, `components/entrada/formulario.tsx`, `components/compor/composicao.tsx`, novo `e2e/alvos.spec.ts`.
- **Correcção:** `.m-button--quiet` sobe a 44 px; as bandeiras ganham alvo de 44×44 com espaçamento (26 px é só o desenho visível); "Já tenho conta", "Esqueci minha senha" e a ponte "Ver os oito serviços" ganham `min-height: 44px` e `padding-block` — a ponte deixa de ser `.m-field__hint` e passa a linha de acção; o corpo de `/consultar` alinha a coluna a 720 px como as outras rotas; o `<Image>` do logotipo deixa de disparar o aviso de proporção (CSS `width: auto` / `height: auto`); e o catálogo sem sessão troca as caixas `disabled` por `aria-disabled` com `aria-describedby` a explicar "Entre para escolher", mantendo as linhas alcançáveis por teclado.
- **Verificação:** `e2e/alvos.spec.ts` mede `getBoundingClientRect` de cada `a, button, input` visível a 390×844 e falha abaixo de 44×44 (excepto as bandeiras, cuja caixa visível é declarada); a consola de `/entrar` não tem o aviso de proporção do `next/image`; `/consultar` e `/entrar` têm o mesmo `offsetLeft` para o título a 1440 px; tabular em `/entrar` alcança cada linha do catálogo numa ordem previsível.

### Sequência sugerida

```mermaid
flowchart LR
  R1[R1 · porta de entrada] --> R2[R2 · Pix completo]
  R2 --> R3[R3 · confirmar aviso]
  R1 --> R6[R6 · alvos e teclado]
  R3 --> R4[R4 · retornos do servidor]
  R5[R5 · consulta até ao fim]
```

R1 e R5 não dependem uma da outra; R2 e R6 também não, mas ambos tocam `globals.css` e ficam mais baratos em sequência. R3 cria o `.m-dialog` e R4 o `.m-toast`, desenhados do mesmo vocabulário do DESIGN (borda de tinta, sombra dura, um acento); R4 não depende de R3 no código, só no desenho que o design system já fixa. R5 não depende de nenhuma.

## Perguntas abertas

| Questão | Porque decide trabalho | Quem decide |
|---|---|---|
| Qual é o texto final de `/`? | R1 fixa o preço (`R$ 147,90`) e a estrutura, não a frase; a voz vive no EXPERIENCE Voice and Tone e tem de existir nas três línguas do catálogo | Editora / produto (John) |
| A recuperação de senha entra no E01? | Faltam `/entrar/recuperar` e `/entrar/redefinir`; não têm fatia própria nesta auditoria porque são escopo de produto | Produto (John / Sofia) |
| "Copiado" dura 1,6 s ou 2,8 s? | DESIGN e EXPERIENCE contradizem-se; alguém tem de escolher e o outro documento acompanha | Design (Sally) |
| A WCAG AA é critério de aceite ou piso declarado? | Se for critério, a medição de contraste e o teste com leitor de ecrã entram no backlog, e R6 sobe de `Medium` | Produto (John) |
| As capturas de `.scratch/uxaudit/` passam a ser versionadas? | Deixam de existir na próxima limpeza e quem revê a auditoria perde a prova visual | Equipa |
| `/pedidos` e `/admin` entram no próximo épico? | A IA do EXPERIENCE lista `/pedidos`; esta auditoria não a cria | Produto |
| A ordem R1–R6 é a que se constrói? | A auditoria propõe a ordem por impacto; R1 e R2 são `Critical` e independentes entre si | Produto (Sofia) |
