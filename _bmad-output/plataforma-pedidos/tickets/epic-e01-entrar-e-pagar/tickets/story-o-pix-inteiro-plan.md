---
title: 'O Pix inteiro — o QR do BR Code gravado, a chave em dado e o aviso de cópia por alvo'
type: feature
ticket: '5'
created: '2026-12-16'
status: done
route: full
route_source: auto
risk: 'high'
review: quick
review_source: pinned
lenses_ran: [quick]
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-59, E01-REQ-60, E01-REQ-61 · INV-6 (AD-1, AD-13, AD-18)

**Problem:** O pedido que nasce em `/entrar` chega à ficha com o valor, a chave e o "Escaneie no app do banco" — e **sem QR** (`components/compor/pedido-criado.tsx` não gera nem passa `qrSvg`; `BlocoPix` só desenha o QR quando o recebe). Em `/pedido/{id}` ele existe, mas com o nome acessível errado (`aria-label` = "Escaneie no app do banco", colado por cima do SVG em vez de `role="img"` com o número do pedido), com o SVG dentro de um `div` que promete um fundo que ninguém verifica, e com a chave desenhada em Fraunces 13 px — o `DESIGN.md` manda `{typography.mono-display}` (26–34 px, IBM Plex Mono, com quebra de palavra). O botão de copiar guarda o aviso no próprio rótulo ("Copiado") por 1,6 s, com um único rótulo para dois alvos; o DESIGN fixa um `bubble role="status"` por alvo ("Chave copiada" / "Código copiado") durante 2,8 s.

**Approach:** O servidor passa a desenhar o QR do **mesmo** BR Code que o "Pix copia e cola" mostra, no momento da criação (a resposta de `pedido_criar`) e na leitura de `/entrar` e de `/pedido/{id}`; `BlocoPix` desenha-o sobre papel branco fixo, com `role="img"` e o número do pedido no nome, a chave em `mono-display`, e cada alvo com o seu botão e o seu aviso de 2,8 s num `role="status"` próprio.

## Boundaries & Constraints

**Always:**
- E01-REQ-59 — o QR é desenhado pelo servidor a partir do `pix_codigo` **gravado** (ficha devolvida por `pedido_criar`, ou `lerPedido` + `montarOGravarPix`), nunca de um código que o browser construa; nenhum caminho calcula o valor do Pix a partir do ecrã (REQ-17).
- E01-REQ-60 — o QR fica sobre papel branco **fixo** nos dois temas: `#FFFFFF` literal, nunca `light-dark()`/token de tema, com moldura de 1 px de tinta e 7 px de respiro (DESIGN §`qr`); nome acessível que nomeia o pedido e diz que a chave e o copia e cola são a alternativa (`role="img"` + `aria-label`, não `alt` num wrapper).
- E01-REQ-61 — a chave em `{typography.mono-display}` (`clamp(26px, 5vw, 34px)`, IBM Plex Mono, `-0.04em`), com quebra de palavra em vez de corte, legível a 390 px sem rolagem horizontal; o código copia e cola em `{typography.mono-small}`, cortado a duas linhas visíveis com o texto inteiro no DOM.
- E01-REQ-61 — cada alvo tem o **seu** botão ("Copiar chave" / "Copiar código"), o seu nome acessível ("Copiar a chave Pix" / "Copiar o código Pix completo") e o **seu** aviso num `role="status"` **fora** do botão; o aviso dura **2,8 s**, o botão nunca desabilita durante o aviso, e a falha diz "Falhou · copie manualmente" com o texto do alvo selecionado.
- INV-6 — toda a frase nova (nome do QR, rótulos de copiar, avisos) nasce no catálogo `lib/i18n`, nas três línguas, pré-traduzida; nenhuma frase solta no componente e nenhuma tradução em tempo de pedido.
- **Decisão (party mode, 2026-12-16) — o QR viaja como string SVG, do servidor.** `gerarQrSvg` corre no servidor (em `criarPedido`, na página de `/entrar` e na de `/pedido/{id}`) e a página/Server Action entrega a string ao `BlocoPix`, como já faz `app/(chrome)/pedido/[id]/page.tsx`. Não nasce endpoint, não nasce componente de cliente a desenhar QR e a biblioteca `qrcode` (com `@types/qrcode`) continua só no servidor.
- **Decisão (party mode, 2026-12-16) — um só gerador, sanitizado.** `lib/pix/qr.ts` passa a devolver **dados puros** (`{ viewBox, caminho }`, valores numéricos já validados) e `lib/pix/qr-svg.ts` monta a string SVG final, escapada e sem `<script>`/`on*`; nenhum módulo faz `dangerouslySetInnerHTML` com uma string vinda de fora da base. O `BlocoPix` recebe o QR como **dados** e desenha o `<svg>` ele mesmo.
- **Decisão (party mode, 2026-12-16) — o rodapé do bloco diz para quem se paga.** O DESIGN (§`pix`) pede rodapé "favorecido e banco" e proíbe repetir o valor; hoje o bloco pede `pix_nome` e não pede `pix_banco`, e desenha "R$ … gravados em …". O bloco lê o banco pela leitura (`app.configuracao.pix_banco`), e a linha do rodapé passa a ser o favorecido · o banco — pela porta `public.configuracao_pix`, que hoje devolve só a chave e o nome. A porta é um passo de migração (`create or replace`; `revoke`/`grant` intactos) na migração existente, **porque é idempotente e só cresce um campo no `jsonb`**: um parágrafo procura "a chave e o nome, e nada mais" (`verificar-migracao.mjs`) e outro procura "só a chave e o favorecido" (`rls.test.sql`), e os dois passam a declarar o banco. Nasce `banco` nos três catálogos e `CHAVES_DO_PEDIDO`.

**Never:**
- Não muda — o cartão de composição congelada, o painel do pedido, o aviso de pagamento e o comprovante (histórias 1.2 e 1.6): esta história toca no `BlocoPix` e no caminho que o alimenta.
- Não muda — o total, a chave ou o BR Code vêm do servidor: nenhum componente soma, formata um BR Code ou monta um Pix; o `pix_codigo` continua a ser escrito só por `montarOGravarPix` (porta `public.pedido_pix_gravar`).
- Fora do âmbito — partilhar o QR como imagem, o recibo e o aviso de pagamento (S6), e a regra do REQ-71 (alvo de 44 px no botão quieto de copiar, que vive no E07 e chega a este botão quando aquela história fechar).
- Não muda — nenhum texto passa a vir de fora do catálogo, e a `package.json` não ganha dependência.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Observable Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-59 | HAPPY_PATH | `pedido_criar` responde `ok` com ficha e `pix_codigo` | Resposta com `pix_codigo` e `qrDados`; o `[data-pix-qr] svg` decodifica para o **mesmo** texto do `[data-pix-codigo]` | Sem QR, a tela aponta o copia e cola (nunca um QR inventado) |
| E01-REQ-59 | EDGE_CASE | Pedido criado e recarregado (`/entrar` com pendente) | `[data-pix-qr] svg` existe e decodifica para o código exibido | Montagem falhou → `data-pix-qr` ausente e `[data-pix-qr-ausente]` visível |
| E01-REQ-59 | EDGE_CASE | Ficha cujo BR Code não está gravado (`pix_codigo` nulo) | `pedido_criar`/leitura chama `montarOGravarPix` e só depois desenha o QR | A porta recusa → ficha volta sem código e sem QR |
| E01-REQ-60 | HAPPY_PATH | Tema claro e tema escuro | `getComputedStyle([data-pix-qr]).backgroundColor` = `rgb(255, 255, 255)` nas duas leituras | — |
| E01-REQ-60 | EDGE_CASE | Leitor de ecrã no bloco Pix | O QR tem `role="img"`, `aria-label` com o número do pedido; a chave e o código estão copiáveis ao lado | — |
| E01-REQ-61 | HAPPY_PATH | Chave Pix a 1440, 1180 e 390 px | `fontSize` ≥ 26 px, `fontFamily` IBM Plex Mono; nenhuma rolagem horizontal (`scrollWidth <= clientWidth`) | Sem chave, o bloco diz «sem chave» e não desenha a linha |
| E01-REQ-61 | HAPPY_PATH | Clique em «Copiar chave» e depois em «Copiar código» | Cada `[data-aviso-copia]` vizinho mostra o seu texto e volta ao repouso aos 2,8 s; o botão está ativo e mantém o rótulo enquanto o aviso está aceso | Área de transferência recusada → "Falhou · copie manualmente" e o texto do alvo selecionado |
| E01-REQ-59 | ERROR_CASE | Ficha pendente com `comprovante` e nota | O QR só aparece em pedido `pendente`; pago ou cancelado não há bloco | `BlocoPix` devolve `null`, como hoje |
| E01-REQ-60 | EDGE_CASE | Um chamador falha a desenhar o QR | A página não rebenta (`try/catch` em `lib/pix/qr.ts`): fica sem QR e o bloco mostra a nota | `console.error` do erro, sem `RangeError` a chegar ao render |
| E01-REQ-61 | EDGE_CASE | `/pedido/{id}` num pedido **cancelado** (não há bloco Pix) | O botão de cópia ganha nome acessível próprio e o aviso sai do rótulo, onde também for usado | — |

</frozen-after-approval>

## Code Map

- `components/compor/pedido-criado.tsx` (62 l.) — `BlocoPix` chamado **sem** `qrSvg` (L54): o buraco do R2. Passa a receber o QR (`qrDados`) e o `banco` por props e a entregá-los ao bloco.
- `components/pedido/ficha.tsx` (202 l.) — `ComposicaoCongelada` (L19-86) e `BlocoPix` (L99-202). O QR está em L184-191: um `div` com `bg-white`, um `aria-label` **sem `role`** (um `div` não é um papel de imagem), e `dangerouslySetInnerHTML` com a string inteira; a chave em L136-138 (`.m-pix__chave`); os dois botões de copiar em L145-150 e L168-173 com o **mesmo** `rotulo`/`rotuloCopiado` (um só aviso para dois alvos); o rodapé em L193-199 ("Escaneie…" + "R$ … gravados em …", duas vezes o valor).
- `components/pedido/botao-de-copia.tsx` (71 l.) — hoje o aviso **é** o rótulo do botão, 1,6 s (L39); sem nome acessível próprio, sem estado de falha. É o objeto da E01-REQ-61.
- `lib/pix/qr.ts` (13 l.) — `gerarQrSvg(codigo)` devolve a string do `qrcode` com tipo `svg`; nenhum módulo fora de `lib/pix` importa o `qrcode`. Passa a devolver dados (`QrDoPix`) e a `lib/pix/qr-svg.ts` (novo) a montar a string final — só para testes e paras quem não tem React à mão.
- `actions/compor.ts` (236 l.) — `criarPedido` (L121-164): `montarOGravarPix(ficha)` (L154) e devolve `ficha`. Ganha o QR desenhado (`qrDados`) na resposta; é o caminho da criação (REQ-59).
- `app/(chrome)/entrar/page.tsx` (328 l.) — `pendente` + `qrSvg` já existem (L150-151) e o `BlocoPix` do pendente já recebe `qrSvg` (L278-284); a composição (`ComposicaoLoader`, L293-305) não recebe nem o QR nem o banco. `Consulta` (L84-97) ganha `qrDados` e `banco`.
- `app/(chrome)/pedido/[id]/page.tsx` (155 l.) — o caminho que já desenha o QR (L55-56) e o passa (L113-119); é o molde a copiar, com o banco por acrescentar.
- `components/compor/composicao.tsx` — `chavePix`/`favorecido` em props (L56-58), passados a `PedidoCriado` (L251-262); ganham `banco` e `qrDados`.
- `components/compor/composicao-loader.tsx` — o fio entre o servidor e a composição (Props L23-36).
- `lib/pedido/leitura.ts` — `PixDaBase` (L146) e `lerPixDaBase()` (L154-164), que já leem `public.configuracao_pix`; ganham `banco`.
- `lib/i18n/{pt,en,es}.ts` — as chaves `pedido.pix.*` (pt L308-320, en L289-301, es L292-304); o `CHAVES_DO_PEDIDO` em `lib/i18n/index.ts` (L358-428). A EXPERIENCE (Passo 7 de Interação Primitivas, L249) já promete «Chave copiada» a 2,8 s e a chave em `mono-display` — a promessa existe no UX e não no código.
- `app/globals.css` — `.m-pix` (L580), `.m-pix__chave` (L595-601, Fraunces 13 px), `.m-pix__codigo` (L603-619), `.m-copy` (L625-640). Faltam `.m-pix__qr` (172 px → 240 px abaixo de 560 px), `.m-pix__chave` em `mono-display`, `.m-pix__rodape` e `.m-copy__aviso`.
- `supabase/migrations/20261217000000_composicao_e_pix.sql` — a porta `public.configuracao_pix` (L860-873, lida por `lerPixDaBase`; hoje devolve só `pix_chave` e `pix_nome`) e `public.pedido_pix_gravar` (L885-974, só grava o BR Code do valor gravado). **Só a porta se edita** (`create or replace`, idempotente); nenhuma tabela, política ou semente muda (AD-18). Os dois testes que descrevem a porta — `scripts/verificar-migracao.mjs` (L105) e `supabase/tests/rls.test.sql` (L1050-1056) — passam a declarar o banco também.
- `components/pedido/ficha.test.tsx` (100 l.) — hoje afirma `[data-pix-qr] svg` a partir de uma string (`qrSvg`); passa a provar o QR dos dados, o nome acessível e a falta do QR.
- `components/compor/composicao.test.tsx` (356 l.) — "pedido criado" (L345-355) passa a afirmar o QR do pedido criado; as respostas falsas de `criar` ganham os campos novos.
- `e2e/composicao.spec.ts` — o molde dos e2e sem sessão (`addCookies` do `lang`, `page.goto`, `locator` por `data-*`). O spec novo nasce ao lado.
- `playwright.config.mts` — três viewports (1440, 1180, 390) e o servidor de desenvolvimento em `127.0.0.1:3100`.

## Tasks & Acceptance

**Execution:**
- [x] `lib/pix/qr.ts` — `gerarQrDados(codigo)` desenha o QR do BR Code e devolve **dados** (`QrDoPix`: `modulos` 0/1 + `tamanho`) a partir do `qrcode` (`create`, não a string); `svgDoQr` monta a string final; nem a matriz nem a string saem do servidor sem validação -- E01-REQ-59.
- [x] `lib/pix/qr-svg.ts` (NOVO) — `svgDoQr(dados)`: `<svg viewBox>` quadrado, `<path fill="#FFFFFF">` de fundo e `<path fill="#000000">` de módulos, `shape-rendering="crispEdges"`, construído só com números já validados (`Number.isInteger`, limites) — nenhum texto vindo de fora entra no HTML -- E01-REQ-59, E01-REQ-60.
- [x] `components/pedido/qr-do-pix.tsx` (NOVO) — o `<svg>` React desenhado a partir dos dados, dentro de `.m-pix__qr` (fundo `#FFFFFF` fixo, moldura de tinta, 7 px de respiro), com `role="img"` e `aria-label` do catálogo que nomeia o pedido e aponta a chave e o copia e cola como alternativa; sem QR, a nota `pedido.pix.qr.indisponivel` -- E01-REQ-59, E01-REQ-60, INV-6.
- [x] `components/pedido/botao-de-copia.tsx` — reescrito para a primitiva do DESIGN: volta ao rótulo original aos **2,8 s**, nome acessível próprio (`ariaLabel`), aviso num `role="status"` **fora** do botão (`data-aviso-copia`), `aria-describedby` a ligar botão e aviso, texto de falha próprio ("Falhou · copie manualmente") com o alvo selecionado, botão nunca desabilitado; `command`/`commandfor` continua a ser o caminho nativo e o `onClick` o fallback; os dois usos (`/perfil`? não: só o Pix) mantêm o aviso onde já existia -- E01-REQ-61.
- [x] `components/pedido/ficha.tsx` — `BlocoPix` recebe o QR como dados (`qrDados`) e o `banco`, a chave ganha o alvo do botão com nome acessível e rótulos **distintos** por alvo ("Copiar chave" / "Copiar código"), o QR entra **antes** da chave e do código, o rodapé passa a ser favorecido · banco, e sai o "R$ … gravados em …" que repete o valor -- E01-REQ-59, E01-REQ-60, E01-REQ-61.
- [x] `app/globals.css` — `.m-pix__qr` (coluna 172 px, 240 px centrada abaixo de 560 px, fundo `#FFFFFF` fixo, moldura 1 px tinta, raio 2 px, 7 px de respiro, legenda mono), `.m-pix__chave` em `var(--font-sys)` com `clamp(26px, 5vw, 34px)`, `letter-spacing: -0.04em`, `overflow-wrap: anywhere`, `.m-pix__codigo` a duas linhas visíveis com o texto inteiro no DOM, `.m-pix__rodape` e `.m-copy__aviso` (bolha com filete de tinta, fundo tinta, texto papel, mono 11 px) -- E01-REQ-60, E01-REQ-61.
- [x] `supabase/migrations/20261219000000_configuracao_pix_banco.sql` (nova) — `create or replace public.configuracao_pix()` para devolver também `pix_banco`, sem tocar na migração já aplicada `20261217000000_composicao_e_pix.sql` (que fica como estava, só chave e nome); `scripts/verificar-migracao.mjs` e `supabase/tests/rls.test.sql` passam a declarar os três campos. `lib/pedido/leitura.ts` — `PixDaBase` e `lerPixDaBase()` trazem `banco` -- o rodapé do DESIGN, E01-REQ-60.
- [x] `actions/compor.ts` — `criarPedido` desenha o QR **depois** do `montarOGravarPix` e devolve `qrDados` na resposta `ok`; se a montagem do código falhar, a resposta continua a ser `ok` com a ficha e sem QR -- E01-REQ-59.
- [x] `app/(chrome)/entrar/page.tsx`, `app/(chrome)/pedido/[id]/page.tsx` — desenham o QR com `gerarQrDados` a partir do `pix_codigo` da ficha e o `banco` de `lerPixDaBase`, dentro de um `try/catch` (um leitor óptico não derruba a página), e passam-no ao `BlocoPix`; o caminho da composição recebe `qrDados` e `banco` por `ComposicaoLoader` -- E01-REQ-59.
- [x] `components/compor/{pedido-criado,composicao,composicao-loader}.tsx` — a composição entrega ao `PedidoCriado` o QR do pedido que acabou de nascer (da resposta de `criarPedido`) e o banco; nenhuma prop nova é opcional por omissão silenciosa -- E01-REQ-59.
- [x] `lib/i18n/{pt,en,es}.ts` + `lib/i18n/index.ts` — as chaves: `pedido.pix.copiar.chave` ("Copiar chave"), `pedido.pix.copiar.codigo` ("Copiar código"), `pedido.pix.copiado.chave`/`pedido.pix.copiar.chave.aviso` ("Chave copiada"/"Copiar a chave Pix"), `pedido.pix.copiado.codigo`/`pedido.pix.copiar.codigo.aviso`, `pedido.pix.copiar.falhou`, `pedido.pix.qr.rotulo` ("Código Pix do pedido {numero}"), `pedido.pix.qr.indisponivel`, `pedido.pix.banco`, no catálogo e em `CHAVES_DO_PEDIDO` (as chaves de rótulo antigas `pedido.pix.copiar`/`pedido.pix.copiado` saem se ninguém as ler) -- INV-6.
- [x] `components/pedido/ficha.test.tsx` — o QR dos dados (mesmo `pix_codigo`), o nome acessível com o número do pedido, a falta de QR com a nota, os dois avisos independentes com o seu temporizador, o `commandfor`/rótulo e a chave com a classe de `mono-display` (o token do CSS, não um `font-size` por componente) -- as linhas da tabela que o componente pode provar.
- [x] `components/compor/composicao.test.tsx` — "pedido criado" afirma o `[data-pix-qr] svg` que **não** existe hoje (o caso que a auditoria chamou Critical), e as respostas falsas de `criar` ganham `qrDados`/`banco` -- E01-REQ-59.
- [x] `e2e/pix.spec.ts` (NOVO) — sem base: prova que **não** há Pix antes do pedido (a auditoria) e que o `/entrar` não regride; o caso autenticado (decodificar o SVG, o fundo nos dois temas, a fonte da chave a 390 px, os 2,8 s) fica escrito e documentado como dependente de base migrada (`test.fixme` com o motivo), como `composicao.spec.ts` já faz para o que exige sessão.

**Acceptance Criteria:**
- E01-REQ-59: WHEN o pedido criado em `/entrar` mostrar o bloco Pix, the system shall mostrar o QR desenhado a partir do BR Code gravado no pedido.
- E01-REQ-59: WHEN o QR e o «Pix copia e cola» estiverem no ecrã, the system shall tê-los gerados do mesmo `pix_codigo`.
- E01-REQ-60: WHILE o tema for claro ou escuro, the system shall mostrar o QR sobre `#FFFFFF` fixo.
- E01-REQ-60: WHEN um leitor de ecrã alcançar o QR, the system shall anunciá-lo com o número do pedido e a alternativa de copiar o código.
- E01-REQ-61: WHEN a chave Pix for exibida, the system shall desenhá-la em `mono-display`, quebrando a palavra em vez de a cortar.
- E01-REQ-61: WHEN o visitante copiar a chave ou o código, the system shall mostrar o aviso do seu alvo por 2,8 s, num `role="status"` que não é o rótulo do botão.

## Implementation Notes

## Plan Change Log

- **2026-12-16 (party mode sobre o plano):** (1) `supabase/migrations/20261217000000_composicao_e_pix.sql` **entra** no escopo, só na porta `public.configuracao_pix` (`create or replace`, `revoke`/`grant` intactos), porque o rodapé «favorecido · banco» do DESIGN não tem de onde ler o banco — a porta devolvia só a chave e o nome; os dois testes que a descrevem passam a declarar o campo novo. A decisão anterior ("nenhuma migração nesta história") estava errada. (2) `qrDados` é **matriz de módulos** (`0/1` + tamanho), não uma string de caminho SVG: o formato é o que `qrcode` devolve e o que um `<path>` React desenha sem passar por HTML serializado. (3) `qrSvg` sai do `BlocoPix` (o componente desenha o `<svg>` React); `svgDoQr` fica para os testes e para quem não tem React à mão. (4) O QR passa a ser desenhado com `try/catch` nos chamadores: um leitor óptico que falhe não pode derrubar a página que mostra o copia e cola.

## Review Triage Log

Lente corrida: `quick` (`lenses_ran: [quick]`, 2026-12-16), sobre o mesmo `5ea2d20` da linha de base. Cada achado foi confirmado no código antes de ser classificado.

1. **A migração da 1.5 escreve DDL e o plano achava que não.** `create or replace function public.configuracao_pix()` (L860-873) é a única fonte do banco, e `PixDaBase` (L146) é só `{chave, nome}`. Verificado. — **high**, rota **patch** da decisão do frozen (o Code Map e a decisão do rodapé passam a incluir a porta e os dois testes).
2. **O QR é o mesmo `pix_codigo` que o copia e cola?** Sim: `montarOGravarPix` (`lib/pedido/pix.ts`) devolve a ficha com o código que a porta aceitou, e `/pedido/{id}` já desenha dessa ficha (L55-56). O plano mantém `gerarQrDados(ficha.pix_codigo)` em todos os chamadores. Verificado — **false** (não havia defeito, só a falta de um chamador).
3. **Os dois botões de copiar têm o mesmo rótulo e o mesmo aviso.** Verificado (`ficha.tsx` L145-150 e L168-173, `rotulo={t("pedido.pix.copiar")}`). — **medium**, rota **patch**: rótulos e avisos próprios por alvo (`pedido.pix.copiar.chave` / `pedido.pix.copiar.codigo`, `…copiado…`).
4. **O QR não tem `role="img"` e o `aria-label` está num `div`.** Verificado (`ficha.tsx` L184-189). — **medium**, rota **patch**: `role="img"` na `<figure>`/`<svg>` com o nome do catálogo, e a legenda «Escaneie…» ligada por `aria-describedby`.
5. **A chave está em Fraunces 13 px e o token `mono-display` não existe em nenhum ficheiro.** Verificado (`.m-pix__chave`, `globals.css` L595-601; `grep mono-display` = 0 em `components/` e `app/`). — **high**, rota **patch** (é a E01-REQ-61): `.m-pix__chave` passa a `var(--font-sys)` `clamp(26px, 5vw, 34px)`.
6. **O aviso de cópia dura 1,6 s e é o rótulo do botão.** Verificado (`botao-de-copia.tsx` L39 `1600`), contra o DESIGN (§`copy-button`, 2,8 s) e a EXPERIENCE (Passo 7, L249: «Chave copiada» a 2,8 s, `role="status"` **fora** do botão). — **high**, rota **patch** (é a E01-REQ-61).
7. **O QR vem do `qrcode` como string e entra por `dangerouslySetInnerHTML`.** Verificado (`ficha.tsx` L189, `lib/pix/qr.ts` L8-13). O conteúdo é gerado do BR Code da base, não de uma entrada do utilizador, mas o tipo é `string` e o React desenha o SVG melhor do que um serializador de texto. — **medium**, rota **patch** (`QrDoPix` em dados; `svgDoQr` só para testes e ferramentas).
8. **Um QR que falhe derruba a página.** Verificado: `gerarQrSvg` lança (`RangeError`) e `app/(chrome)/entrar/page.tsx` L151 e `pedido/[id]/page.tsx` L56 não o apanham. — **medium**, rota **patch** (`try/catch` nos chamadores, `console.error`, ficha sem QR).
9. **O rodapé repete o valor.** Verificado (`ficha.tsx` L193-199, «R$ … gravados em …», L74-79 já mostra o total). Não é desta história e o DESIGN só diz «o valor não se repete no rodapé». — **low**, rota **patch** (fácil: favorecido · banco no rodapé, o que a decisão já mandava).
10. **`PedidoCriado` monta `BlocoPix` sem `qrSvg` mas com o título `role="status"` e `autoFocus`.** Verificado. O foco e o anúncio são da 1.2 e passam na suíte; o que é desta história é o `qrSvg` que falta. — **false** (é o achado 2, já coberto).

**Agrupamento:** uma raiz, «o bloco Pix ficou a meio caminho entre o DESIGN e a 1.2» — (3), (4), (5), (6), (7), (8), (9). Todas são `patch`; nenhuma pede loopback (nada no frozen contradiz o código, ao contrário do que a primeira versão deste plano dizia). **Aplicação:** a linha de base, o Code Map, a matriz e as tarefas foram corrigidos acima; o código é a construção.

## Design Notes

- **O QR é dado do servidor, como o BR Code.** A matriz do `qrcode` nunca sai do servidor; o componente desenha `<svg>` a partir de números validados. Um só gerador (`lib/pix/qr.ts`, `QrDoPix`) e um só serializador (`lib/pix/qr-svg.ts`, para os testes e ferramentas) para os três chamadores (`criarPedido`, `/entrar` com pendente, `/pedido/{id}`): um segundo desenho do QR seria uma segunda verdade sobre o mesmo BR Code.
- **A resposta da criação já leva o QR.** Desenhar o QR dentro de `criarPedido` (servidor) mantém a regra "uma resposta pinta tudo" (EXPERIENCE §Estados da composição): o `PedidoCriado` recebe ficha **e** QR no mesmo render, sem um segundo pedido de rede só para o desenho.
- **O aviso é do alvo, não do botão.** A bolha `role="status"` vive ao lado do botão, com `aria-describedby` a ligá-la — o botão mantém o rótulo «Copiar chave»/«Copiar código» enquanto o aviso está aceso, e as duas cópias não se misturam. O temporizador é de cada botão (um `useRef` por alvo), para os dois avisos não se matarem um ao outro.
- **Branco fixo por leitor óptico.** `#FFFFFF` literal, não `--paper`: no tema escuro o papel é quase-preto e um leitor de QR perde o contraste (DESIGN §Do's and Don'ts). O teste mede as duas leituras para a regra não regredir num token futuro.
- **O rodapé diz para quem se paga.** O valor já está no topo em `mono-display`; o rodapé repete-o hoje por lapso. Favorecido · banco é a informação que só o rodapé pode dar — e é a única razão para a porta `configuracao_pix` crescer um campo.

## Verification

**Commands:**
- `npm run lint` — esperado: sem erros nem avisos.
- `npm run typecheck` — esperado: `tsc --noEmit` limpo (as chaves novas obrigam os três catálogos a compilar).
- `npm test` — esperado: verde, com `lib/pix/qr.test.ts` e `components/pedido/ficha.test.tsx` a provarem o QR, a acessibilidade e o aviso, e `composicao.test.tsx` a provar o QR do pedido criado.
- `npm run e2e` — esperado: verde nos três viewports; `e2e/pix.spec.ts` com o bloco sem sessão (`estilos computados do bloco Pix`) a correr e só o fluxo autenticado em `test.fixme`.

**Manual checks (se nenhum comando cobrir):**
- Num pedido criado em `/entrar` contra a base gerida, o QR lê-se num app de banco (o teste decodifica o SVG; a leitura óptica real não é automatizável aqui) e o fundo continua branco com o tema escuro escolhido.
- A 390 px, a chave quebra em duas ou mais linhas e a página não ganha rolagem horizontal.

**Resultado (2026-12-16):**
- `npm run check` verde: lint e `tsc` limpos, 228/228 em 28 ficheiros.
- `npm run test:sql` verde: 144/144, com a cadeia de seis migrações aplicada por ordem (a `20261219000000_configuracao_pix_banco` é a última) e `public.configuracao_pix` a devolver chave, favorecido e banco.
- `npm run e2e` verde: 111 passaram, 12 `test.fixme` (o fluxo autenticado, por decisão 2), nenhuma falha, nos três viewports. Os dois testes da 1.4 que falhavam (`main` de `/consultar` e largura do filete da 404) foram corrigidos fora desta história, no commit `dcf5239`.
- A prova manual do QR num leitor óptico real continua pendente: fica registada aqui, como as da 1.2 e da 1.3.

## Code Review

### 2026-12-16
> **Code review complete.** 2 `decision-needed`, 12 `patch`, 0 `defer`, 3 rejected.

- [x] [Review][Decision] Migração já aplicada editada no lugar em vez de nova migração com timestamp — Editar `public.configuracao_pix()` em `20261217000000_composicao_e_pix.sql` faz runners que rastreiam nomes aplicados em `schema_migrations` pularem a mudança em bases existentes, deixando `pix_banco` ausente. Options: (1) Criar nova migração com timestamp novo contendo `create or replace function public.configuracao_pix()` e reverter a edição no arquivo antigo. (2) Manter a edição em `20261217000000_composicao_e_pix.sql` e reaplicar manualmente em bases já migradas. Recommended: (1) — evita drift silencioso em ambientes geridos. **Resolvido a 2026-12-16: opção (1).** A edição no ficheiro antigo foi revertida e a porta vive em `supabase/migrations/20261219000000_configuracao_pix_banco.sql`. O timestamp é `20261219000000` e não `20261218000000` porque esse já é de `20261218000000_consulta_de_servicos.sql`: duas migrações com a mesma versão fazem o runner registar uma e ignorar a outra — o mesmo drift que esta decisão fecha.
- [x] [Review][Decision] Testes E2E autenticados de E01-REQ-59..61 marcados como `test.fixme` — As verificações de estilo computado (fundo `#FFFFFF` nos temas claro/escuro, quebra da chave a 390 px, feedback de 2,8 s e equivalência QR↔BR Code) em `e2e/pix.spec.ts` não rodam no `npm run e2e`. Options: (1) Adicionar fixture autenticada ou harness local de teste para executar as asserções de estilo computado no `npm run e2e`. (2) Manter os testes autenticados como `test.fixme` (padrão de `e2e/composicao.spec.ts`), corrigindo os locators quebrados (F8) e mantendo a verificação manual documentada. Recommended: (1) se o CI deve validar tema escuro e 390 px automaticamente; (2) se `e2e/` não deve criar rotas/fixtures de teste. **Resolvido a 2026-12-16: caminho intermédio.** O bloco `estilos computados do bloco Pix (CSS real)` corre sem sessão em `npm run e2e` e guarda no CI o fundo `#FFFFFF` nos dois temas, a chave em `mono-display` a 390 px sem rolagem e as duas linhas do código; só o fluxo autenticado completo (QR↔BR Code num pedido real e o aviso de 2,8 s a partir do clique) continua em `test.fixme`, com a prova manual registada em Verification. Não nasce fixture que crie conta ou pedido na base gerida.
- [x] [Review][Patch] `.m-pix__legenda` fora de `.m-pix__qr` duplica mensagem de QR indisponível e quebra contraste no tema escuro [components/pedido/ficha.tsx:225]
- [x] [Review][Patch] `aria-describedby` está em `<figure>` em vez de `<svg role="img">` e texto acessível do QR omite alternativa de copiar código (E01-REQ-60) [components/pedido/ficha.tsx:158]
- [x] [Review][Patch] `.m-pix__codigo` com `max-height: 3em` corta para menos de uma linha sob `border-box` [app/globals.css:663]
- [x] [Review][Patch] Região viva `role="status"` montada condicionalmente em `BotaoDeCopia` [components/pedido/botao-de-copia.tsx:104]
- [x] [Review][Patch] Construtor de `<path>` SVG duplicado com margens padrão divergentes entre `QrDoPixSvg` e `svgDoQr` [components/pedido/qr-do-pix.tsx:15]
- [x] [Review][Patch] Nomes acessíveis dos botões de cópia divergentes em `e2e/pix.spec.ts` [e2e/pix.spec.ts:1]
- [x] [Review][Patch] `actions/compor.test.ts` não verifica `qrDados` nem fallback de erro em `criarPedido`, e `lib/pix/qr.test.ts` não testa entrada inválida/vazia [actions/compor.test.ts:69]
- [x] [Review][Patch] Geometria do `<path>` renderizado por `QrDoPixSvg` não é verificada em `components/pedido/ficha.test.tsx` [components/pedido/ficha.test.tsx:1]
- [x] [Review][Patch] JSDoc desatualizado de `command`/`commandfor` em `BotaoDeCopia` [components/pedido/botao-de-copia.tsx:15]
- [x] [Review][Patch] `#` solto no `aria-label` do QR quando `ficha.numero` é nulo/indefinido [components/pedido/ficha.tsx:132]
- [x] [Review][Patch] `clipboard.writeText` pendente pode agendar `setTimeout` após desmontagem de `BotaoDeCopia` [components/pedido/botao-de-copia.tsx:62]
- [x] [Review][Patch] `pix_banco` contendo apenas espaços em branco renderiza rótulo `Banco:` vazio [lib/pedido/leitura.ts:162]

#### Rejected
- `R9` (`low`, `blind-hunter`): `try/catch` repetido em 3 chamadores de `gerarQrDados` — rejeitado: duplicação menor sem impacto funcional; extrair wrapper adiciona indireção desnecessária.
- `R22` (`false`, `intent-alignment`): rótulo do botão de cópia não muda, usando bolha `role="status"` externa — rejeitado: comportamento explicitamente definido no plano congelado (L37).
- `R23` (`false`, `intent-alignment`): `pix_banco` no rodapé e regra de worktrees em `AGENTS.md` — rejeitado: `pix_banco`/rodapé foram aprovados no plano congelado (L41) e `AGENTS.md` pertence a commit de documentação separado (`09f7e30`).

### 2026-12-16 (revisão pós-patches)
> **Code review complete.** 0 `decision-needed`, 6 `patch`, 0 `defer`, 6 rejected.

- [x] [Review][Patch] Região viva `role="status"` em `BotaoDeCopia` não era verificada como montada antes do primeiro clique [components/pedido/ficha.test.tsx:112]
- [x] [Review][Patch] Nome acessível do QR em `BlocoPix` quando `ficha.numero` é `null` não tinha teste [components/pedido/ficha.test.tsx:97]
- [x] [Review][Patch] Normalização de `pix_banco` só com espaços em `lerPixDaBase()` não tinha teste unitário [lib/pedido/leitura.test.ts:1]
- [x] [Review][Patch] Sanitização inconsistente de espaços em `lerPixDaBase()`: `pix_chave` e `pix_nome` não faziam `.trim()` [lib/pedido/leitura.ts:160]
- [x] [Review][Patch] Margem padrão ainda divergia entre `QrDoPixSvg` (`MARGEM = 2`) e `svgDoQr` (`MARGEM_DO_QR = 0`) [lib/pix/qr-svg.ts:18]
- [x] [Review][Patch] Cobertura menor nos novos testes de `criarPedido` e `qr.test.ts` [actions/compor.test.ts:104]

#### Rejected
- `R1` (`false`, `blind-hunter`): alegou ausência de regras em `app/globals.css` — refutado: `max-height: calc(3em + 22px)` e `.m-copy__aviso:empty { display: none; }` já existem no ficheiro.
- `R3` (`false`, `blind-hunter`): alegou `ficha.numero === ""` — refutado: `ficha.numero` é `number | null`.
- `R5`/`R11` (`low`/`false`, `blind-hunter`+`intent-alignment`): HTML sintético em `e2e/pix.spec.ts` — rejeitado: caminho intermédio aprovado na Decisão 2.
- `R7` (`low`, `blind-hunter`): menção residual a `command`/`commandfor` no plano — rejeitado: cosmético em plano `done`.
- `R12` (`false`, `intent-alignment`): E2E autenticados em `test.fixme` — rejeitado: Decisão 2 do plano.
- `R13`/`R14` (`false`, `intent-alignment`): bolha `role="status"` fora do botão e migração `pix_banco` — rejeitados: definidos no plano congelado (L37, L41) e Decisão 1.

#### Decis�o sobre a margem do QR (2026-12-17)

O �ltimo patch trouxe `MARGEM_DO_QR` de 0 para 2 e fez o `QrDoPixSvg` usar a constante em vez da sua `MARGEM` local. Aceite: a constante passa a ser a �nica verdade sobre a quiet zone, e o default de `svgDoQr` deixa de ser 0 � um QR encostado � moldura de tinta perde a folga que o leitor �ptico exige, e o DESIGN �`qr` s� d� os 7 px de `padding` do cart�o, n�o os do c�digo. Ficou fechado com um teste pr�prio (`qr.test.ts`, �sem margem pedida, os dois desenhos usam a mesma quiet zone�) para o default n�o voltar a divergir em sil�ncio. Verificado a 2026-12-17 com `npm run check` (233/233) e `npm run e2e` (114 passados, 0 falhas).
