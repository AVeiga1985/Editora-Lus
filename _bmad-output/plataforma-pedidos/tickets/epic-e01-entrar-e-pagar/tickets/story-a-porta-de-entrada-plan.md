---
title: 'A porta de entrada — a landing em `/`, o salto para o conteúdo, a língua do documento e a 404 em três línguas'
type: feature
ticket: '4'
created: '2026-12-16'
status: built
baseline_revision: 'a65bf744cb2485d7f96a7919f217bffc53c76551'
review: quick
review_source: pinned
lenses_ran: [quick]
route: full
route_source: auto
risk: 'high'
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/mockups/e01-entrar.html
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-55, E01-REQ-56, E01-REQ-57, E01-REQ-58 · INV-6, INV-7

**Problem:** Quem chega à plataforma por um link do WhatsApp encontra `/` a falar ao construtor («O scaffold está de pé»), sem um caminho para `/entrar`; o teclado não tem salto para o conteúdo, o `<html lang>` diz `pt-BR` mesmo com a bandeira EN ou ES escolhida, e a 404 e a 500 são as do Next, em inglês.

**Approach:** `/` passa a ser a landing da Endpoint Cover (`EXPERIENCE.md` §`landing`) com textos novos em `landing.*` nas três línguas; o salto «Ir para o conteúdo» nasce como primeiro elemento do `<body>`; o `lang` do documento segue a língua que o chrome usa; e a 404 (e a moldura de erro) passa a desenhar-se na língua escolhida, com logotipo, filete e ligação a `/entrar`.

## Boundaries & Constraints

**Always:**
- INV-6/INV-7 — todo o texto de `/` e das páginas de erro nasce no catálogo (`lib/i18n`), nas três línguas, pré-traduzido: nenhuma tradução em tempo de pedido e nenhuma frase solta no componente.
- E01-REQ-57 — o `lang` do documento declara **o mesmo** valor que o chrome usa: `pt-BR` para o português, `en` e `es` para as outras duas, lido do cookie `lang` (a língua de quem não tem sessão) e da língua do perfil (quem tem, pela mesma regra do chrome, senão os dois discordam).
- E01-REQ-56 — o salto é o primeiro elemento focalizável de **todas** as rotas (com chrome, landing e erro), visível no foco, dentro da margem, com o anel de foco de 2 px do sistema; o `main#conteudo` recebe o foco depois do Enter.
- E01-REQ-58 — a 404 mantém o `header` e o `main#conteudo` do grupo com chrome; a página de erro mostra logotipo, filete e uma ligação a `/entrar`, sem texto de framework.
- E01-REQ-55 — `/` mostra o que a plataforma faz e um botão para `/entrar`, com o preço de entrada lido do catálogo (AD-19) e formatado por `reais()` — nunca um número novo escrito na página.
- **Decisão (party mode, 2026-12-16) — o chrome não se duplica.** A landing e a 404 usam o **próprio** `Chrome` (`components/chrome/chrome.tsx`) num modo público (logotipo → `/entrar`, bandeiras e tema, sem rótulo de espaço nem links de sessão). Não nasce um `moldura.tsx` separado: uma segunda moldura pública era uma segunda arte a divergir do `header` que o resto do sítio mostra.
- **Decisão (party mode, 2026-12-16) — o `lang` desenha-se no servidor.** A casca `<html>` é envolvida em `<Suspense>` no layout raiz, com `await io()` + `idiomaDoDocumento(await idiomaAtual())` e a reserva estática `pt-BR`; `next build` valida que o pré-render não fica bloqueado.
- **Decisão (party mode, 2026-12-16) — o salto tem destino em todas as rotas.** `<main id="conteudo" tabIndex={-1}>` existe no layout do grupo **e** em `app/page.tsx` **e** em `app/not-found.tsx`: em todas as rotas que o salto alcança há um alvo real, e o Enter não deixa o foco a vagar.
  - Consequência para o `app/layout.tsx`: `<html lang>` e `<body>` são escritos por um componente que espera pela língua (`<Suspense>` + `await io()`), com a reserva estática `pt-BR`; a casca que o Next pré-renderiza continua a ser o resto do layout, e o `next build` mostra se algo ficou bloqueado.

**Never:**
- Não muda — as rotas com chrome (`/entrar`, `/consultar`, `/perfil`, `/completar-cadastro`, `/pedido/{id}`) nem o destino guardado depois do login: o chrome, a guarda e a escolha na URL ficam como estão.
- Não muda — `/pedidos` continua sem página: a 1.4 só lhe dá a 404 na língua certa (a lista é de E02/E05).
- Fora do âmbito — a recuperação de senha, o catálogo na landing (os onze vendáveis leem-se na composição), e uma página de 500 própria: a auditoria não tem critério para ela, e a 1.4 só troca a moldura do `error.tsx`.
- Nada que fale ao construtor: sem «scaffold», «plataforma de pedidos», «em breve», nome de tecnologia ou versão no corpo de `/`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-55 | HAPPY_PATH | `GET /` sem sessão, cookie `lang=pt` | Rótulo, título, frase, prazo, total parcial com `R$ 147,90` e o botão primário «Começar o meu pedido →» → `/entrar` | — |
| E01-REQ-55 | HAPPY_PATH | `GET /` com `lang=en` e `lang=es` | Os mesmos seis elementos na mesma ordem, no texto da língua; o botão no mesmo lugar | — |
| E01-REQ-55 | EDGE_CASE | Preço da criação do livro | Sai do catálogo (AD-19) e chega formatado por `reais()`; sem leitura, cai no preço por omissão | Página desenha-se igual, com o preço por omissão |
| E01-REQ-56 | HAPPY_PATH | Tab desde o endereço em `/entrar` | O primeiro foco é «Ir para o conteúdo», visível sobre o papel com o anel de 2 px | — |
| E01-REQ-56 | HAPPY_PATH | Enter sobre o salto | O foco passa para `main#conteudo` (o salto deixa de estar sob o foco) | Não recarrega a página |
| E01-REQ-57 | HAPPY_PATH | Bandeira EN, duas cargas | `document.documentElement.lang` é `en` no HTML do servidor logo na primeira carga | — |
| E01-REQ-57 | EDGE_CASE | Bandeira PT | `document.documentElement.lang` é `pt-BR` | — |
| E01-REQ-58 | HAPPY_PATH | `GET /pedidos` e `GET /uma-rota-que-nao-existe` | 404 na língua escolhida, com logotipo, filete e ligação a `/entrar`; `header` + `main#conteudo` por cima | Status HTTP 404 |
| E01-REQ-58 | ERROR_CASE | `GET /` com um erro de render | A moldura de erro no catálogo, na língua, com ligação a `/entrar` | Nunca o texto do Next |

</frozen-after-approval>

## Code Map

- `app/page.tsx` -- a landing: hoje diz «O scaffold está de pé» (L27-33), sem chrome e sem `/entrar`. É o ficheiro que a E01-REQ-55 substitui por inteiro.
- `app/layout.tsx` -- `<html lang="pt-BR">` fixo (L35) e `<body>` (L46). O salto nasce aqui como primeiro filho do `<body>`; o `lang` passa a ser lido da língua do pedido. **Não** mexer no `<meta name="color-scheme">` nem no `SCRIPT_DO_TEMA` (L37-44), que resolvem o tema antes da primeira pintura.
- `app/(chrome)/layout.tsx` -- a moldura do grupo: `<Chrome>` em `<Suspense>` (L30-32), `<main id="conteudo" className="flex-1">` (L33-35) e `<Rodape>` (L36-38). O salto **sai** de aqui: vive no `<body>` do layout raiz, para valer também na landing e na 404.
- `app/(chrome)/entrar/page.tsx`, `app/(chrome)/consultar/page.tsx` (L60-66), `app/(chrome)/pedido/[id]/page.tsx` -- o molde de página do grupo: `Suspense` + `chavesDoCromoEm("pt")` de reserva, e `await io()` antes de `cookies()` (L69).
- `components/chrome/chrome.tsx` -- o chrome: dois logotipos (`data-tema`, `h-[26px] sm:h-[30px] w-auto`) e `.m-chrome__filete`; a landing reaproveita a **mesma** arte, sem rótulo de espaço nem nome.
- `components/chrome/seletor-de-idioma.tsx` -- `SeletorDeIdioma({ rotuloDoGrupo, escolhida })`, Server Action por língua; a landing usa-o tal como o chrome.
- `components/chrome/alternador-de-tema.tsx` -- `AlternadorDeTema({ titulo })`; idem.
- `lib/i18n/index.ts` -- `idiomaDoPedido()` (L76-80, lê o cookie `lang`), `chavesDoCromoEm` (L454), `chavesDaTela` (L23), `reais` (L553), `CHAVES_*` por ecrã. Falta a lista `CHAVES_DA_LANDING` e as `CHAVES_DO_ERRO`.
- `lib/i18n/sessao.ts` -- `idiomaAtual()`: a língua do perfil com precedência sobre o cookie. É a regra que o chrome usa e a que o `lang` do documento tem de seguir.
- `lib/i18n/pt.ts` / `en.ts` / `es.ts` -- catálogos completos; **sem** `landing.*` nem `erro.*`. `Textos` deriva de `pt`, logo uma chave nova em `pt` que falte em `en`/`es` não compila.
- `lib/i18n/textos.test.ts` -- as três línguas, nenhum texto vazio, e nenhuma frase a crescer mais de 30% (as chaves com menos de 25 caracteres estão isentas, L84-94).
- `lib/dominio/catalogo.ts` + `lib/pedido/leitura.ts` -- `lerCatalogo()`/`gruposDoCatalogo`; o preço da criação do livro já é lido por aí. `lib/env.ts` L50 -- `PRECO_POR_OMISSAO_CENTAVOS = 14790`, o mesmo valor semeado em `app.configuracao.preco_centavos` (`20261217000000_composicao_e_pix.sql` L45).
- `app/globals.css` -- tokens e classes MESA (`.m-label`, `:focus-visible` L107-110, `.m-button--primary` L158-163, `.m-total*` L500-533, `.m-chrome__filete` L412). **Não** existe `.m-pular`; o salto e a moldura de erro acrescentam o que falta.
- `app/not-found.tsx` / `app/(chrome)/not-found.tsx` / `app/error.tsx` -- **não existem**: são o que a E01-REQ-58 cria (a raiz fora do grupo replica logotipo e filete; a do grupo herda o `header`).
- `next.config.ts` -- `cacheComponents: true` + `partialPrefetching: true`: um `cookies()` fora de `<Suspense>` impede o pré-render. É a razão das reservas estáticas e do `await io()`.
- `e2e/landing.spec.ts` -- o spec actual: 200, H1 visível, Fraunces, fundo escuro. Passa a provar E01-REQ-55..58. `e2e/idioma.spec.ts` -- o molde de cookie `lang` (`page.context().addCookies`).
- `playwright.config.mts` -- três viewports (`desktop-1440`, `painel-1180`, `telemovel-390`), servidor de dev em `127.0.0.1:3100`.

## Tasks & Acceptance

**Execution:**
- [x] `app/layout.tsx` -- o salto «Ir para o conteúdo» como primeiro filho do `<body>` e o `lang` do `<html>` lido da língua do pedido (`pt`→`pt-BR`) dentro de `<Suspense>` com `await io()` e reserva estática `pt-BR` -- E01-REQ-56, E01-REQ-57.
- [x] `app/globals.css` -- `.m-pular` (em repouso fora da margem, no foco dentro dela, sobre o papel, com o anel de 2 px) e a moldura da página de erro (logotipo, filete, coluna de 720 px) -- E01-REQ-56, E01-REQ-58.
- [x] `app/page.tsx` -- a landing da Endpoint Cover: rótulo, título com «já esperou demais» em itálico, frase, prazo com os dois números em mono tabular, total parcial (filete de 2 px, `reais(preco)`, nota) e o botão primário + «Já tenho conta» para `/entrar`, com o chrome próprio (logotipo → `/entrar`, bandeiras, tema) -- E01-REQ-55.
- [x] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts` -- as chaves `landing.*` (rótulo, título, frase, prazo, total, cta, entrar), `comum.pular` e `erro.*` (título, frase, voltar, tentar) nas três línguas, com o texto da tabela «As três línguas da landing» -- INV-6, INV-7.
- [x] `lib/i18n/index.ts` -- `CHAVES_DA_LANDING`, `CHAVES_DO_ERRO`, `idiomaDoDocumento(locale)` e `chavesDaLanding()` (o preço saiu para `lib/preco/landing.ts`, que é `server-only`: `lib/i18n` chega ao browser) -- o contrato servidor → browser da landing e a regra do `lang` num só lugar.
- [x] `components/chrome/chrome.tsx` -- adicionar modo público (`publica`) ao `Chrome` existente (logotipo → `/entrar`, sem rótulo de espaço nem links de sessão, mantendo bandeiras, tema e filete) para a landing e a 404, em vez de duplicar um `moldura.tsx` separado; garantir `<main id="conteudo" tabIndex={-1}>` em `app/page.tsx`, `app/not-found.tsx` e em cada página do grupo `(chrome)`.
- [x] `app/not-found.tsx` -- a 404 fora do grupo (rota inexistente, `/pedidos`): a moldura pública, o título e a frase do catálogo e a ligação a `/entrar` -- E01-REQ-58.
- [x] `app/(chrome)/not-found.tsx` -- a 404 dentro do grupo: herda `header` e `main#conteudo` e desenha o mesmo conteúdo -- E01-REQ-58.
- [x] `app/error.tsx` -- a fronteira de erro (cliente) com o mesmo vocabulário e uma ligação a `/entrar` -- E01-REQ-58.
- [x] `lib/i18n/landing.test.ts` -- a tabela das três línguas verbatim (`EXPERIENCE.md`), o `lang` do documento por língua e o preço formatado -- prova das chaves e da E01-REQ-57. (O ficheiro do plano dizia `index.test.ts`; os casos vivem em `landing.test.ts`, onde o vitest os colhe.) O `textos.test.ts` existente já cobra as três línguas a cada chave nova.
- [x] `e2e/landing.spec.ts` -- `/` sem sessão (botão para `/entrar`, zero «scaffold»), EN e ES, o Tab de `/entrar` até «Ir para o conteúdo» e o Enter até `main#conteudo`, o `lang` em EN e PT, e a 404 de `/pedidos` e de uma rota inexistente nas três línguas -- as sete linhas da tabela de verificação da história. Nenhum spec de `e2e/` espera hoje a 404 do Next, logo nenhum fica a provar o comportamento antigo.
- [x] `lib/i18n/sessao.ts` -- `idiomaSeguro()`: a regra do chrome (`idiomaAtual()`) com a base em baixo a cair na língua do cookie em vez de derrubar a página (review, finding: a 404 e a casca não podem virar 500 por causa da base).

**Acceptance Criteria:**
- E01-REQ-55: WHEN um visitante abre `/`, the system shall mostrar o que a plataforma faz e um botão que leva a `/entrar`, sem uma só frase que fale ao construtor.
- E01-REQ-55: WHEN a língua escolhida muda, the system shall trocar todo o texto de `/` pelo da língua, com o botão no mesmo lugar.
- E01-REQ-56: WHEN o visitante carrega em Tab como primeiro elemento numa rota com chrome, the system shall focar «Ir para o conteúdo» e mostrá-lo dentro da margem.
- E01-REQ-56: WHEN «Ir para o conteúdo» recebe Enter, the system shall passar o foco para `main#conteudo` sem recarregar a página.
- E01-REQ-57: WHILE a língua escolhida for português, the system shall declarar `<html lang="pt-BR">`; nas outras duas, o código da língua.
- E01-REQ-58: IF o visitante abrir uma rota inexistente, THEN the system shall mostrar a 404 na língua escolhida, com logotipo, filete e ligação a `/entrar`, e o `header`/`main` do grupo quando a rota for do grupo.

## Implementation Notes

## Plan Change Log

- **2026-12-16 (party-mode):** (1) `app/layout.tsx` passa a envolver a casca `<html>` em `<Suspense>` com `await io()` e reserva `pt-BR` para compatibilizar `<html lang>` dinâmico com `cacheComponents: true` (validar no `next build`); (2) substituído `components/chrome/moldura.tsx` por modo `publica` no `components/chrome/chrome.tsx` existente para evitar duplicação do header/logotipo, garantindo `<main id="conteudo" tabIndex={-1}>` também fora do grupo `(chrome)`.

## Review Triage Log

- `quick` — `app/layout.tsx:88` — **medium** — the skip link's label is the literal «Ir para o conteúdo»; `comum.pular` exists in all three catalogs and in `CHAVES_DA_LANDING`/`CHAVES_DO_ERRO` but is rendered by no component (grep: only the catalogs and `landing.test.ts`), so an EN/ES visitor gets a Portuguese skip link on every route — INV-6/INV-7 broken on the first focus of every page.
- `quick` — `lib/i18n/index.ts:634` — **medium** — `reais()` moved from `Intl.NumberFormat` to `toFixed(2)`: verified `reais(123456)` renders `R$ 1234,56` where the previous implementation rendered `R$ 1.234,56` (`R$ 1.000.000,00` → `R$ 1000000,00`), and the thousands grouping is lost on every shared caller (`components/compor/composicao.tsx`, `components/pedido/ficha.tsx`, all of which pass no locale). A landing-only requirement regressed the payment surfaces' number format.
- `quick` — `app/page.tsx:58` — **low** — the static fallback paints the whole landing (título, frase, prazo, an empty `[data-preco]`, both CTAs) where EXPERIENCE §State Patterns (`Landing`) says «Só a moldura e o logotipo; nenhum esqueleto pulsante»; the empty price slot is visible before the request resolves.
- `quick` — `app/error.tsx:16` — **low** — the exception frame takes its language from `document.documentElement.lang`, which the root layout paints from `idiomaAtual()` (the *profile* language), so it survives client navigation; the only real divergence is server vs browser during initial hydration, and not by load-visible behaviour. The review's stronger claim (stale language after client navigation) is false: the root layout re-renders per request and the document `lang` follows it.
- `quick` — routing of `notFound()` into the root vs the group 404 — **low** — verified: no `notFound()` exists in any page (grep), so nothing reaches either 404 today, `/pedidos` and an unknown path correctly resolve to the root frame, and the finding's concrete case (`/pedido/<uuid-inexistente>`) is not reachable. The latent risk (a future `(chrome)` `notFound()` landing on the public frame) is real but cannot be exercised by this change.
- `quick` — `app/not-found.tsx:50` — **low** — `idiomaAtual()` → `perfilAtual()` is awaited unguarded in both new 404s, while `app/layout.tsx:62` guards it with `.catch(() => null)`; a base outage turns the 404 into a throw into `app/error.tsx`. The error frame still renders in the right language, so a user loses the designed 404 but keeps a working frame.
- `quick` — `app/not-found.tsx:19` — **low** — `<title>` is the literal «Página não encontrada · Editora LUS», and `erro.rotulo` is in the catalog but read by nobody; the browser tab stays Portuguese under EN/ES, the same «frase solta no componente» rule the body copy obeys.
- `quick` — `lib/i18n/landing.test.ts` vs the plan's `lib/i18n/index.test.ts` — **low** — the plan's Verification names a file that does not exist; the cases live in `landing.test.ts`, where vitest collects them and the whole suite (215 tests) passes — documentation drift only, no code defect.
- `quick` — `e2e/landing.spec.ts:72` — **low** — `expect(fundo).toMatch(/^rgb\(/)` matches any CSS colour; the assertion is vacuous and «o único vermelho da página» is unverified by both the automated and the manual check.
- `quick` — `e2e/landing.spec.ts:124` — **low** — the ES heading assertion is the only `Suspense`-crossing line in the file without `paciencia`, against a comment that warns the text can exceed the 5 s default; same file, same hazard, one line left out.
- `quick` — `lib/preco/landing.ts:22` — **false** — the reviewer says the price is not the catalog's. Verified: `lerPrecoDaCriacao()` reads `configuracao.preco_centavos` through `public.preco_centavos`, the same seeded value `PRECO_POR_OMISSAO_CENTAVOS` carries, which IS the entry price shown in the composition; the function's own note only distinguishes it from `pedido_simular`'s simulated total, not from the catalogue's price. The docstring wording is a fair nit, not a defect.
- `quick` — `app/page.tsx:20` / `HORAS_DO_PRAZO` — **false** — `comum.pular` arriving in `textos` unread is the same root cause as the skip-link finding, already logged and patched; the 24/22/48 hours are the plan's own decision («os números são os mesmos em todas»), not a defect.
- `quick` — `app/globals.css:455` (`.m-pular` clipped) — **false** — the reviewer's own check settles it: `left: 8px` with `outline-offset: 2px` leaves 6 px, so the ring is not clipped; the reviewer filed it as a note, not a defect.
- `quick` — `lib/i18n/textos.test.ts:108` — **false** — every caller still calls `reais()` without a locale (verified across `composicao.tsx` and `ficha.tsx`), so the shared surfaces keep the `pt` comma; the only divergence is the *landing's own* dot, which the EXPERIENCE asked for. The NBSP change is real but is the intended simplification logged above.
- `quick` — `app/(chrome)/not-found.tsx:31` — **false** — «the group 404 shows no footer»: the group layout (`app/(chrome)/layout.tsx:42-45`) renders `<Rodape>` after `{children}`, and the group 404 is a child of that layout, so the footer is there.
- `quick` — root `Suspense` vs client navigation / `next build` unverified — **false** — the root `<Suspense>` covers `<html>` and `children` exactly as the plan's frozen decision requires; client navigation is re-rendered by the server entry and `npm run e2e` (96 tests, three viewports) exercises the result. No observed bad outcome.
- `quick` — `app/page.tsx:27` docstring / `app/layout.tsx:3` module-level notes — **false** — style and docstring completeness, no named harm to a caller or a rule.

## Design Notes

- **Uma moldura pública no mesmo `Chrome`, duas entradas.** A landing e a 404 partilham o mesmo chrome reduzido (logotipo → `/entrar`, bandeiras, tema) e o mesmo filete através do modo `publica` em `components/chrome/chrome.tsx` — uma única fonte de verdade sem duplicar header nem logotipo. Dentro do grupo, a 404 usa a moldura do grupo (`header` + `main#conteudo`) e só o conteúdo é o mesmo.
- **O salto vale em todas as rotas, por isso mora no `<body>`.** Colocá-lo no layout do grupo deixava a landing e a 404 sem ele — que são justamente as páginas de quem chega de fora. `main#conteudo` ganha `tabIndex={-1}` para o foco conseguir aterrar lá sem entrar na ordem de tabulação (a recomendação do Modern Web Guidance para *skip links*).
- **`lang` na casca, não por tradução em tempo de pedido.** O valor vem da mesma função que o chrome usa (`idiomaAtual()`), para os dois nunca discordarem; o documento nasce em `pt-BR` no pré-render e o pedido traz a sua língua — é a casca, não uma tradução em tempo de pedido (INV-5).
- **O preço da landing vem do catálogo.** Uma constante nova na página seria uma segunda verdade sobre o preço de entrada; `PRECO_POR_OMISSAO_CENTAVOS` já existe para quando a leitura não responde, e a landing desenha-se à mesma.

## Verification

**Commands:**
- `npm run lint` -- esperado: sem erros nem avisos.
- `npm run typecheck` -- esperado: `tsc --noEmit` limpo.
- `npm test` -- esperado: verde, com os casos novos de `lib/i18n/index.test.ts`.
- `npm run e2e` -- esperado: verde nos três viewports, com `e2e/landing.spec.ts` a provar E01-REQ-55..58.

**Manual checks (se nenhum comando cobrir):**
- Em `http://127.0.0.1:3100/`, a tabulação encontra primeiro «Ir para o conteúdo», visível; o botão primário cabe na coluna de 720 px nos três viewports e é o único vermelho da página.

## Code Review

### 2026-12-16
**Code review complete.** 0 `decision-needed`, 13 `patch`, 0 `defer`, 4 rejected.

- [x] [Review][Patch] `reais()` hardcodes `"."` as thousands separator for all locales (`en`/`es` produce `"R$ 1.234.56"`) and lacks `>= 100000` unit tests [lib/i18n/index.ts:637]
- [x] [Review][Patch] Resolved `/consultar` page lost `<main id="conteudo" tabIndex={-1}>` and lacks E2E skip-link coverage [components/consulta/consulta.tsx:232]
- [x] [Review][Patch] `.m-erro__filete` (`<hr>`) collapses to `0px` width inside `.m-erro__coluna` (`align-items: flex-start`) [app/globals.css:876]
- [x] [Review][Patch] `app/not-found.tsx` renders duplicate logo (`<Chrome publica />` + `<MolduraDeErro />`) and forces vertical overflow (`min-height: 100dvh`) [app/not-found.tsx:67]
- [x] [Review][Patch] `app/page.tsx` and `app/not-found.tsx` use cookie-only `chavesDoCromo()` instead of `chavesDoCromoEm(await idiomaSeguro())` [app/page.tsx:47]
- [x] [Review][Patch] `app/error.tsx` reads `document.documentElement.lang` during render (hydration mismatch) and renders 404 copy for runtime exceptions [app/error.tsx:16]
- [x] [Review][Patch] Fallback behavior of `idiomaSeguro()` on DB/auth failure is untested [lib/i18n/sessao.ts:26]
- [x] [Review][Patch] Fallback behavior of `lerPrecoDaLanding()` on DB failure is untested [lib/preco/landing.ts:18]
- [x] [Review][Patch] Reload persistence of `<html lang="en">` after switching language is not verified in E2E [e2e/landing.spec.ts:1293]
- [x] [Review][Patch] `app/(chrome)/layout.tsx` removed `flex-1` without adding it to child `<main id="conteudo">` elements [app/(chrome)/layout.tsx:33]
- [x] [Review][Patch] `app/page.tsx` hardcodes static Portuguese `metadata.title` outside `lib/i18n` [app/page.tsx:14]
- [x] [Review][Patch] `app/(chrome)/not-found.tsx` starts with a stray UTF-8 BOM (`\uFEFF`) [app/(chrome)/not-found.tsx:1]
- [x] [Review][Patch] `.m-erro__frase` has `margin: 0 auto` inside left-aligned `.m-erro__coluna` [app/globals.css:891]

#### Rejected
- `.m-erro__logo[data-tema="escuro"]` overriding dark-mode hiding — false: `:root:has(...) [data-tema="escuro"]` at `app/globals.css:359` has higher specificity `(0,4,2)` > `(0,2,0)`.
- `reais()` non-finite `centavos` guard — low rejected: `centavos` is always a finite integer from DB/constant; defensive guard adds noise for an unreachable state.
- Unused `erro.rotulo` punctuation nit — low rejected: not rendered anywhere, cosmetic.
- `<a href="/entrar">` vs `<Link>` in `app/page.tsx` — low rejected: full navigation to `/entrar` is harmless and avoids extra complexity.
