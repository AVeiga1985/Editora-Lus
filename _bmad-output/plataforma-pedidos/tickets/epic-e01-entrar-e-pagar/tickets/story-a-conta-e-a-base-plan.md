---
title: 'A conta e a base — migração, RLS, admin semeado, catálogo i18n e expurgo'
type: feature
ticket: '1'
created: '2026-12-12'
status: built
baseline_revision: '934b6a763c52e6dace629e9be7f55be0501ed8c0'
route: 'full'
route_source: 'pinned'
risk: 'high'
review: 'quick'
review_source: 'pinned'
lenses_ran: [quick]
review_loop_iteration: 1
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md
---
<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-01..09, E01-REQ-25..35, E01-REQ-43..50 · INV-1..9 · OKR-4
**Problem:** O repositório não tem esquema nem aplicação: nada onde pousar as linhas do cliente, nem noção de quem é o cliente, nem catálogo de textos, nem expurgo.

**Approach:** Uma migração `fundacao` idempotente (AD-18) cria o esquema `app` da spine, as três famílias de política (AD-5), as RPCs de perfil, o expurgo diário (AD-16) e a semente; em código, a conta em `/entrar` (`@supabase/ssr` no servidor), o guarda de destino, `/perfil`, `/completar-cadastro`, o catálogo trilíngue, a negação de `/admin` com registo e os testes. Composição, pedido, Pix e consulta ficam para S2/S3.

## Boundaries & Constraints

**Always:**
- INV-1..3 — o cliente lê e escreve só as suas linhas; escrita só por RPC `security definer set search_path = ''` (AD-6); anónimo lê só `servicos` (AD-5).
- INV-4 — sem papel de admin, `/admin` nega **e** registra em `app.acessos_negados`.
- INV-5..7 — catálogo em código (`lib/i18n`), pt/en/es com as mesmas chaves, sem tradução em tempo de pedido (AD-13).
- INV-8/9 — `app.expurgar_sem_pagamento()` diária apaga o perfil de 90 dias sem pedido pagado, nunca um com pagamento confirmado.
- A service role nunca chega ao browser; ao cliente só a chave anon. No servidor, só `lib/supabase/admin.ts` (`server-only`) usa a service role — para semear o admin a partir de `ADMIN_INITIAL_*` e para registar a negação de `/admin` em `app.acessos_negados` (resposta 3, 2026-12-13).

**Never:**
- S2 (composição, `pedido_*`, Pix, `/pedido/{id}` além da paragem), S3 (`consulta_criar`, `/consultar` além da nota "a combinar"), E05 (`/admin` completo, primeiro acesso, administradores).
- Escrita de cliente direta em tabela (nem `UPDATE profiles`); nada de `insert`/`update` com a chave anon.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-01 | cadastro novo em `/entrar` | cinco dados válidos | conta criada, `conta-ok`, zero linhas em `app.pedidos` | erro do sistema, campos intactos |
| E01-REQ-02 | e-mail já usado | e-mail existente | mantém os dados, "Este e-mail já tem conta. Entre com a senha." e foco na senha | login sem perder o escrito |
| E01-REQ-03 | Google sem credencial | clique | nota "Indisponível por enquanto"; nenhuma janela | aviso curto |
| E01-REQ-04 | "Esqueci minha senha" | clique | painel: recurso indisponível | nunca promete link |
| E01-REQ-05..07 | rota protegida sem sessão | `/pedido/abc` | `/entrar?destino=/pedido/abc` e de volta a `/pedido/abc`; nenhum cookie nasce do endereço | destino externo descartado |
| E01-REQ-08 | `/entrar` com sessão | com/sem pedido pendente | sem pedido: composição; com pedido: `/pedido/{id}` | — |
| E01-REQ-09 | "Sair" | sessão ativa | cookies apagados, entrada | — |
| E01-REQ-25..27 | dois clientes e um admin | `tests/rls.test.sql` | cada um lê só as suas; escrita cruzada recusada; admin lê todas | erros de RLS no teste |
| E01-REQ-28 | cliente abre `/admin` | sessão de cliente | negado e linha em `app.acessos_negados` | sem sessão: `/entrar?destino=/admin` |
| E01-REQ-29 | semente do admin | `ADMIN_INITIAL_*` | `app.admins` ativo e login funcional | reexecutar não duplica |
| E01-REQ-30..32 | bandeiras | troca com/sem sessão | interface muda na mesma rota; com sessão `profiles.idioma` grava; sem pedido de tradução | idioma inválido → `pt` |
| E01-REQ-33/34 | expurgo | perfis de 89 e 90 dias | apaga só o de 90 dias sem pagamento | idempotente |
| E01-REQ-35 | entrar depois do expurgo | e-mail apagado | "Não encontramos um pedido em análise…", conta nova | nunca "conta excluída" |
| E01-REQ-54 | comprovante em pedido pago | `pagamento_confirmado_em` | a política recusa; o anexo original fica | recusa de RLS |
| E01-REQ-43..50 | perfil | `/perfil`, `/completar-cadastro` | RPCs gravam os quatro dados; e-mail em leitura | `{ok, codigo, chave_i18n}` |
</frozen-after-approval>

## Code Map

- `supabase/config.toml` — confirmações e Google desligados, schemas `public`+`app`. `supabase/migrations/` — só buckets, sem semente nem testes.
- Refs: construtor `lib/supabase/client.ts` memoizado; `lib/i18n/config.ts` (`LOCALES`); `lib/env.ts` (zod).
- `app/layout.tsx` (`lang="pt-BR"`), `app/globals.css` (tokens MESA, `.m-label`; faltam campo, botões, focus ring, `[data-theme]`), `app/page.tsx` (landing reservada).
- `proxy.ts` (esqueleto com `matcher`), `playwright.config.mts` (3 viewports, porta 3100), `vitest.config.mts` (`app/**`, `lib/**`), `package.json` (sem runner SQL).

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/20261215000000_fundacao.sql` — esquema `app`, enums, 15 tabelas, vista `pedido_itens_prazo`, helper `app.e_admin`, RPCs de perfil, políticas dono/admin/serviço, `pg_cron` e expurgos.
- [x] `supabase/seed.sql` — **a semente vive na migração** (o schema `app` é exposto à API, mas a semente é SQL de fundação e não um seed de ambiente; um `seed.sql` da CLI correria fora da transação da migração e duplicaria a semente em cada `db reset`). O admin é `scripts/seed-admin.mjs`; a verificação do catálogo é `scripts/verificar-migracao.mjs`. `supabase/tests/rls.test.sql` (pgTAP: dois clientes e um admin, REQ-54) — **executado, 52/52 verdes**.
- [x] `lib/env.ts`, `lib/supabase/{server,admin}.ts`, `lib/auth/{sessao,destino,guarda,cadastro,painel}.ts`, `lib/dominio/telefone.ts` — sessão, DAL, guarda de destino, a regra do cadastro incompleto (REQ-44), a porta do painel (REQ-28) e a regra `+55` (`lib/auth/perfil.ts` ficou em `actions/perfil.ts`/`lib/auth/validacao.ts`).
- [x] `lib/i18n/*`, `lib/ui/{campo,campo-whatsapp}.tsx`, `app/globals.css` — catálogo trilíngue, campos do design system (com `data-error`), botões, foco, `:user-invalid`, `m-field__trancado`, `m-alert--ok`.
- [x] `app/(chrome)/layout.tsx`, `components/chrome/*`, `actions/idioma.ts` — chrome, bandeiras e tema; grava `profiles.idioma` com sessão.
- [x] `app/(chrome)/entrar/page.tsx`, `components/entrada/formulario.tsx` — a entrada, com o aviso da negação de `/admin` (`?negado=1`).
- [x] `app/completar-cadastro/page.tsx`, `components/entrada/complemento.tsx`, `actions/completar-cadastro.ts` — REQ-44/45: três campos, e-mail em leitura, «Continuar»; grava pela RPC `public.perfil_completar`.
- [x] `app/(chrome)/perfil/page.tsx`, `components/perfil/formulario.tsx`, `actions/perfil.ts` — REQ-48..50: quatro campos editáveis, e-mail em leitura, «Guardar alterações» só com alterações, aviso de 4 s; grava pela RPC `public.perfil_atualizar` (nunca na tabela).
- [x] `app/admin/page.tsx`, `lib/auth/painel.ts`, `lib/supabase/admin.ts` — REQ-28: sem papel de admin, nega e escreve `app.acessos_negados` com a service role; a tela é o placeholder do E05.
- [x] Testes de unidade (`npm run check`, 48 verdes): `telefone.test.ts`, `destino.test.ts`, `cadastro.test.ts` (a regra REQ-44), `textos.test.ts`, `config.test.ts`, `env.test.ts` e `components/entrada/formulario.test.tsx` — o `form-entry` do plano, em RTL/jsdom: validação, foco no primeiro inválido, e-mail usado, `aria-invalid`/`data-error`/`aria-describedby` só enquanto inválido.
- [x] Testes e2e (`npm run e2e`, 48 verdes em 3 viewports): `entrada.spec.ts`, `idioma.spec.ts`, `landing.spec.ts`, `conta.spec.ts` — as três rotas guardadas sem sessão, o aviso da negação, e a entrada.
- [x] `app/page.tsx` — a landing reservada ficou como estava (a ponte é do E01, fora desta história); `proxy.ts` — renova a sessão (sem redirect, ver Change Log); `app/pedido/[id]/page.tsx` — não existe (S2).
- [x] `npm run test:sql` (`supabase/tests/rls.test.sql`) — **executado contra o projeto gerido, 52/52 verdes**, com as migrações aplicadas na mesma transação e desfeitas no fim; `npm run verificar:migracao` também verde.

**Acceptance Criteria:**
- REQ-01..04: cadastro cria a conta, o e-mail repetido pede a senha com foco, Google e "esqueci a senha" indisponíveis. *(construído e provado em RTL; criar conta a sério precisa da base — não corrido aqui)*
- REQ-05..09: destino guardado e devolvido, nunca sessão a partir do endereço, `/entrar` retoma, "Sair" encerra. *(destino e guarda provados em e2e sem sessão; a retoma e o "Sair" com sessão precisam da base)*
- REQ-25..35, REQ-54: isolamento provado em SQL, admin semeado e negado com registo, três línguas em código, expurgo silencioso aos 90 dias. *(provado contra o projeto gerido: `rls.test.sql` 52/52 e `verificar:migracao` verde; `npm run seed` precisa do service role do ambiente e não foi corrido aqui)*
- REQ-43..REQ-50: perfil editável com o e-mail em leitura, guardado por RPC. *(construído; a gravação por `perfil_completar`/`perfil_atualizar` provada como `authenticated` no pgTAP)*
- REQ-28: sem papel de admin, `/admin` nega e escreve `app.acessos_negados`. *(construído; a negação sem sessão provada em e2e; a RLS de `app.acessos_negados` provada no pgTAP — o admin lê, o cliente vê zero — e a escrita fica só no service role)*

## Implementation Notes

- **Descobriu-se a 2026-12-13 que o `proxy.ts` não pode ser a guarda.** Com `cacheComponents`, o Next.js resolve a rota em cache *antes* de correr o proxy; um redirect do proxy para um caminho que ainda não tem página responde **404** em vez de redirecionar (reproduzido com `/admin/primeiro-acesso`, que está em `exigeSessao`/`isentaDeEntrada` mas não tem página). Quando a página existe, o redirect funciona. Por isso o proxy ficou só com a renovação da sessão (`getClaims()` grava os cookies novos) e a guarda foi para `lib/auth/guarda.ts`, um `await` da primeira linha de cada página protegida.
- **A língua de uma visita não cabe numa casca estática.** Uma casca pré-renderizada uma vez só pode ter uma língua; o `<Suspense fallback>` de cada `<Suspense>` conta — uma casca que lê `cookies()` dentro de um fallback quebra o pré-render (`blocking-prerender-dynamic`). A solução: a coluna da entrada (título, apoio, formulário, rodapé) é **uma** secção em `<Suspense>`, e `chavesDoCromo()` devolve o português quando não há cookies (a passagem de pré-render). Assim o título e o botão mudam de língua juntos, nunca um sem o outro.
- **`server-only` numa árvore importada por um componente cliente rebenta o deploy.** `lib/i18n/sessao.ts` é `server-only`; como `lib/i18n/index.ts` importava o tipo `Locale` desse ficheiro, o `actions/idioma.ts` arrastava um `server-only` para o browser e os três botões de língua davam 500 em produção. Corrigido a importar só o que é puro: `actions/idioma.ts` → `lib/i18n`; `idiomaAtual` (com Supabase) continua em `lib/i18n/sessao.ts`.
- **`getTextos` memoizado por língua.** Enquanto a recuperação por requisição não estiver ligada, devolver **a mesma função** para cada língua é o que mantém a casca cacheável e estável entre pedidos.
- **`aria-pressed` saiu do seletor de bandeiras.** O chrome é a moldura pré-renderizada; pintar a bandeira acesa exigia saber a língua na casca. O nome acessível (`Português — Brasil`) e o `title` ficam.
- **Não existia `tests/` de RTL**: passou a existir. `@testing-library/react` + `user-event` + `jest-dom` + `jsdom` entraram como devDependencies (`npm install --legacy-peer-deps`), o `vitest.config.mts` ganhou o alias `@/` e `vitest.setup.ts`, e o HTTP do ambiente é o do ficheiro (`// @vitest-environment jsdom`) — o Vitest 5 já não tem `environmentMatchGlobs`. O `form-entry.test.tsx` do plano chama-se `components/entrada/formulario.test.tsx`.
- **`Campo` ganhou `data-error`.** O plano pede `aria-invalid` + `data-error` + `aria-describedby` **só enquanto inválido**; o campo só tinha os dois primeiros. `data-error` leva o nome do campo, e os três desaparecem no mesmo render quando o servidor aceita.
- **O erro "e-mail já tem conta" muda o modo e troca o resultado derivado.** A primeira versão focava no primeiro `useEffect` sobre o `resultado` derivado; ao mudar para o modo "entrar", o `resultado` passava a nulo e o foco nunca chegava à senha. Passou a haver um efeito por ação (criar e entrar), e a frase do e-mail usado sobrevive à resposta seguinte, porque é ela que explica o modo.
- **O `shell` do perfil não escreve estado em efeito** (regra `react-hooks/set-state-in-effect`, que o lint trata como erro): a linha de base de "gravado" e o aviso nascem no render que recebe a resposta da RPC; só o relógio dos 4 s é de um efeito.
- **`perfil_completar` e `perfil_atualizar` já existiam; faltava `public.e_admin()`.** A guarda do painel precisa perguntar "é admin?" pela API, que só expõe `public`; a migração ganhou a wrapper `public.e_admin()` (booleano, `security invoker`, sem leitura de dados).
- **A migração sofreu um acidente de codificação e foi reparada.** Uma escrita pelo PowerShell duplo-codificou os acentos (`ã` → `Ã£`); o ficheiro foi descodificado linha a linha e voltou ao UTF-8 correto (verificado: 0 sequências duplicadas, 16 blocos `as $`/`as $` intactos, cabeçalho com `Superfície`/`não` certos).
- **`supabase/seed.sql` não existe**: a semente do catálogo é SQL de fundação e vive na migração; o schema `app` está exposto à API (localmente por `config.toml`, no projeto gerido por *Settings → API → Exposed schemas*), mas isso não muda onde a semente corre. O admin é `npm run seed` (`scripts/seed-admin.mjs`).
- **`/completar-cadastro` foi para a raiz, não para o grupo `(chrome)`.** O UX é explícito: o complemento não tem saída para o resto do produto, nem chrome com as bandeiras e o tema que levam a `/perfil`. A raiz dá-lhe uma coluna só, com o mesmo MAX-720 e o mesmo filete. O comentário do Code Map ("`/admin`, `/pedido/[id]` e `/completar-cadastro` na raiz") estava certo.
- **A regra do cadastro incompleto vive num sítio só, puro.** `lib/auth/cadastro.ts` (`exigeComplemento`) é chamada pela guarda do servidor (`sessaoDoPedido`, `guardaDeConta`) e é o que `destino.test.ts`/`cadastro.test.ts` provam; não há cópia no cliente para divergir. `/perfil` usa `guardaDeConta` (sessão **e** cadastro completo), `/completar-cadastro` usa `contaDoPedido` (só sessão), `/admin` usa `guardaDoPainel`.
- **A negação do painel não pode depender da auditoria.** Se a escrita em `app.acessos_negados` falhar (sem service role no ambiente, REST em baixo), o erro é registado no servidor e a negação acontece na mesma — o contrário deixaria passar quem não é admin.
- **Sem sessão, as três rotas guardadas saem da entrada pelo stream.** Com `<Suspense>`, o `redirect()` da guarda chega como `NEXT_REDIRECT…307` dentro do HTML; `curl` mostra 200 no primeiro pedido, o browser segue e acaba em `/entrar?destino=…`. Os testes e2e esperam pelo endereço completo, não por `/entrar` sozinho.
- **`/completar-cadastro` não é um destino de retorno.** `lib/auth/destino.ts` já o tinha em `PROIBIDOS`: quem é levado à entrada a partir do complemento volta a `/entrar` sem `?destino` — depois de entrar, a guarda mete-o outra vez no complemento, se ainda faltar algo.

## Plan Change Log

- **2026-12-12 (Party Mode):**
  - Verificação do expurgo (REQ-33/34): validar a lógica de `app.expurgar_sem_pagamento()` (89 vs. 90 dias, com/sem pagamento) via SQL dentro da transação com rollback de `scripts/verificar-migracao.mjs`; `pg_cron` (`cron.schedule` idempotente) validado apenas por presença na migração.
  - UX de "Esqueci minha senha" (REQ-04): ajustar o tom do painel para orientar o cliente (falar com a equipe se houver pedido em andamento, ou criar nova conta se fizer tempo), mantendo a regra de nunca prometer envio de link.
- **2026-12-13 (respostas do dono do produto às perguntas abertas do plano):**
  - Pergunta 3 — **sim**: a service role pode ser usada no servidor para semear o admin (`ADMIN_INITIAL_*`) e para escrever `app.acessos_negados` na negação de `/admin`. Continua proibida no browser: só `lib/supabase/admin.ts` (`server-only`) importa a chave, e a regra fica escrita em `AGENTS.md`/migração.
  - Pergunta 4 — **fica pela história 1.1 (onze vendáveis) e o `arch-epic` de E01 fica marcado como desatualizado.** O `arch-epic` (linhas 108, 145, 159), o `ux-epic` de E01 (secção do catálogo), o `ux-epic` de E05 (catálogo) e o mockup `e05-catalogo.html` passam a dizer 11 vendáveis, com nota de correção a 2026-12-13; a contagem canónica é a `Assumption` S1-AS-1 da história.
  - O guia (`doc/servicos_complementares_legendary_book.pdf`) foi relido para confirmar a semente: "2 opções de conceito visual" (uma linha de R$ 97,00) e "Pacote com 3 plataformas: R$ 247,00" (uma linha, não três). Os nomes, descrições, valores e prazos do guia ficam transcritos em `_bmad-output/plataforma-pedidos/catalogo-legendary-book.md`, para a semente não os inventar.
- **2026-12-13 (execução — sem credencial de base neste ambiente):**
  - **A guarda saiu do `proxy.ts`.** Com `cacheComponents`, o Next.js resolve a rota em cache antes de correr o proxy; um redirect do proxy para um caminho sem página responde 404 (reproduzido com `/admin/primeiro-acesso`). O proxy fica com a renovação da sessão (`getClaims()`), e a guarda passa a `lib/auth/guarda.ts`, chamada pela primeira linha de cada página protegida.
  - **A semente vive na migração, não em `supabase/seed.sql`.** As tabelas estão em `app`, que não é exposta à API; a CLI não alcança o schema de fora. O admin continua `npm run seed` (`scripts/seed-admin.mjs`).
  - **`lib/auth/perfil.ts` do plano do Code Map** não existe como ficheiro: a leitura é `lib/auth/sessao.ts` (`perfilAtual`) e a escrita/validação `actions/entrada.ts` + `lib/auth/validacao.ts`.
  - **`form-entry.test.tsx` ficou para a segunda passagem** (não havia RTL no projeto); foi escrito lá, com as dependências.
  - **`/perfil`, `/completar-cadastro` e `/admin/*` ficaram para a segunda passagem** (as RPCs e as políticas já existiam); foram construídos lá, com e2e.
  - **A língua deixa de chegar por `?lang=`**: o seletor grava o cookie `lang` e `revalidatePath("/", "layout")` pinta a página na língua nova.
  - **Verificação (degrau a degrau)**: (a) SQL estático — `scripts/verificar-migracao.mjs` **existe e não foi executado aqui** (sem Postgres, Docker ou credencial); (b) `npm run check` — **verde** (lint, `tsc --noEmit`, 39 testes) e `npm run e2e` — **verde** (33 testes nos três viewports, sem base de dados: `/entrar`, a montra e o chrome); (c) os itens dependentes da base — **não corridos aqui**. `npm run test:sql` e `npm run verificar:migracao` **falham com código 2** (correto: nunca passam em silêncio).
- **2026-12-13 (execução — segunda passagem, os três ecrãs que faltavam):**
  - **`/completar-cadastro` construído** (REQ-44/45): três campos obrigatórios, e-mail Google em leitura com cadeado, «Só mais três dados» e «Continuar»; grava só pela RPC `public.perfil_completar`; a página redirecciona quem já tem o perfil completo.
  - **`/perfil` construído** (REQ-48..50): nome, sobrenome, WhatsApp e língua editáveis, e-mail em leitura com «O e-mail da conta não muda aqui.», «Guardar alterações» desabilitado até haver alteração e «Sem alterações para guardar.» por baixo, aviso «Suas alterações foram guardadas.» durante 4 s; grava só pela RPC `public.perfil_atualizar`. A guarda é `guardaDeConta`, que **não deixa** abrir `/perfil` com o cadastro incompleto — a primeira versão usava `contaDoPedido` e deixava.
  - **`/admin` construído** (REQ-28): sem linha ativa em `app.admins`, nega e escreve `app.acessos_negados` com a service role; a tela é o placeholder do E05. A migração ganhou `public.e_admin()`.
  - **`form-entry.test.tsx` escrito**, como `components/entrada/formulario.test.tsx`, em RTL/jsdom (5 testes): campos obrigatórios, máscara do WhatsApp com «Faltam dígitos…» ao sair, `aria-invalid`/`data-error`/`aria-describedby` ligados e desligados com a resposta, foco no primeiro inválido, e e-mail usado → modo «Entrar» com foco na senha. Dependências novas de desenvolvimento: `@testing-library/{react,user-event,dom,jest-dom}` e `jsdom`.
  - **e2e novo**: `e2e/conta.spec.ts` (5 testes × 3 viewports) — as três rotas guardadas sem sessão, o destino guardado (ou a ausência dele, no complemento), e o aviso da negação na entrada. `e2e/entrada.spec.ts` deixou de esperar 404 em `/perfil` (a página existe) e passou a provar a guarda.
  - **Verificação (degrau a degrau)**: (a) SQL estático — revisão da migração e das RPCs, feito; `verificar:migracao` **existe e não foi executado aqui**; (b) `npm run check` — **verde** (lint limpo, `tsc --noEmit` limpo, **48 testes**), `npm run build` — **verde** (`/` e `/_not-found` estáticos; `/entrar`, `/perfil`, `/completar-cadastro`, `/admin` em Partial Prerender), `npm run e2e` — **verde** (**48 testes**, 3 viewports); (c) os itens dependentes da base — **não corridos aqui**, e `npm run test:sql` falha com código 2.

- **2026-12-13 (terceira passagem — os achados da revisão, um a um):**
  - **Migração:** os sete `as $`/`$;` passaram a `$$`; as wrappers `app.perfil_completar`/`app.perfil_atualizar` deram `execute` a `authenticated` (era `42501` na escrita de perfil e de língua); `app.expurgar_sem_pagamento()` usa `<= 90 dias` como a REQ-33; nasceu a política `comprovantes: dono anexa antes do pagamento` (REQ-54), que compara `storage.objects.name` com `app.arquivos.nome_storage` e recusa o comprovante de um pedido com `pagamento_confirmado_em`; `app.arquivos` ganhou `nome_storage` (igualdade, não prefixo); `public.conta_expurgada(email)` lê o rasto da REQ-35 sem service role; o cabeçalho diz a verdade sobre a superfície (`app` exposto localmente e no gerido; `public` é a conveniência).
  - **REQ-35:** `criarConta` pergunta ao rasto antes do `signUp` e devolve `entrar.erro.expurgado` (com o aviso em foco) em vez de deixar a conta nascer sem pedido.
  - **Destino (REQ-05..08):** a resposta segue o destino com `router.replace`, e `/entrar` com sessão mostra «Continuar» para `consulta.destino`; a dependência do efeito é o destino, não o objeto da resposta (uma revalidação já não navega duas vezes).
  - **`/admin` negado:** `enderecoDeEntrada("/admin")` + `negado=1`, sem o ramo morto `if (!conta) throw`.
  - **`Sair`:** `sair.tsx` chama a Server Action (nunca `env()` no browser) e `lib/supabase/client.ts` desapareceu; o complemento ganhou a sua saída.
  - **REQ-04:** o painel «Esqueci minha senha» existe (região com `aria-expanded`/`aria-controls`, foco, Escape, «Fechar»), sem prometer link.
  - **Restantes:** `aria-pressed`/`data-idioma` nas bandeiras; `setState` fora do render no perfil (com a resposta tratada durante o render e o relógio de 4 s no efeito); `sr-only` → `visually-hidden`; `aria-describedby` do botão só quando desabilitado; `guarda.ts` lê a sessão uma vez e falha alto num perfil ilegível; comentário de `telefone.ts` e `proxy.ts` corrigidos; ramo inalcançável de `entrada.ts` apagado; `CHAVES_DO_FORMULARIO` completa.
  - **Verificação desta passagem:** `npm run check` **verde** (lint limpo, `tsc` limpo, **51 testes** — 3 novos no formulário: destino, painel e expurgo); `npm run build` **verde**; `npm run e2e` **verde** (**48 testes**). `npm run test:sql` continua **não corrido** (código 2, sem base).
- **2026-12-13 (quarta passagem — a primeira corrida contra um Postgres a sério):**
  - O dono colou o `SUPABASE_DB_URL` no `.env.local`. O host `db.<ref>.supabase.co` **não resolve** nesta rede (é IPv6-only); a ligação passou pelo *session pooler* `aws-0-sa-east-1.pooler.supabase.com:5432` com o utilizador `postgres.<ref>`. Não há credenciais em nenhum ficheiro do repositório.
  - **Sete defeitos que só a base revelou, todos corrigidos:**
    1. **`app.e_admin()` era criada antes de `app.admins`.** Uma função `language sql` valida o corpo na criação, por isso a migração morria em `relation "app.admins" does not exist`. Os helpers passaram para depois das tabelas (secção 4).
    2. **O bloco do `pg_cron` derrubava a migração num projeto sem a extensão** — exatamente o caso que queria tolerar: o plpgsql compila o corpo todo e `cron.job` não existia. Passou a `execute` dinâmico guardado por `to_regclass('cron.job')`; com a extensão ligada, agenda os dois jobs.
    3. **`app.acessos_negados` não tinha `select` para `authenticated`**, mas o `/admin` (E05) tem de ler a fila: a leitura dava `42501` para o próprio admin. Ganhou `grant select` — a única política continua a ser `app.e_admin()`, por isso o cliente vê zero linhas.
    4. **`scripts/verificar-migracao.mjs` consultava `cron.job` mesmo sem `pg_cron`**, e uma consulta falhada abortava a transação, escondendo os defeitos seguintes com "current transaction is aborted". As duas consultas ao `cron` ficaram dentro do ramo da extensão, e as tentativas que devem falhar (`42501` do anon, do rasto) correm em `savepoint`.
    5. **O caso «90 dias exatos» nunca era exercido:** a data era calculada em JS antes da chamada e ficava uns milissegundos acima de `now() - interval '90 days'`. Passou a `now() - make_interval(days => $2)`, avaliado no SQL.
    6. **`rls.test.sql` tinha o `plan(51)` errado (são 52) e expectativas desalinhadas do fixture:** o cliente A tem dois pedidos (o `…a3` nasceu para a prova da REQ-54) e o admin vê três, não dois; `select id::text from public.pedidos` devolvia duas linhas e levantava erro em vez de falhar uma asserção. As contagens foram reescritas contra o fixture documentado, e a leitura de `app.acessos_negados` passou de `throws_ok` a `is(…, 0)` — há GRANT, o que a fecha é a política.
    7. **`scripts/test-sql.mjs` não conseguia ler o TAP:** o driver devolve uma lista de resultados por comando e as linhas vêm como `{"is":"ok 1 - …"}`/`{"plan":"1..52"}`/`{"finish":"# …"}`, não como colunas `ok`/`description`. O runner passou a interpretar o TAP, a contar o plano e a falhar quando o plano não bate com o número de verificações. Passou também a aplicar as migrações na mesma transação (com `--sem-migracoes` para uma base já migrada), que é o que permite correr a suíte contra o projeto gerido sem o migrar.
  - **`pg_cron` foi ligada no projeto** (`create extension pg_cron`, 1.6.4) porque a verificação exige a purga agendada; os jobs só existirão depois do `db push` do dono. O `pgtap` (1.3.3) também ficou instalado no projeto — é o que `npm run test:sql` usa.
  - **Verificação desta passagem:** `npm run verificar:migracao` **verde** (15 tabelas, vista, 29 políticas, `pg_cron` ligado, 2 jobs, 11+8 serviços, 5 RPCs públicas, 12 casos de telefone, expurgos e idempotência) e `npm run test:sql` **verde** (52/52); `npm run check` **verde** (lint, `tsc`, **51 testes**), `npm run build` **verde**, `npm run e2e` **verde** (**48 testes**). Nenhum destes comandos deixou rasto na base: tudo correu em transações desfeitas.

- **2026-12-13 (quinta passagem — a revisão de código independente):**
  - **Sessão e estado.** `criarConta`, `entrarNaConta`, `sairDaConta` e `sairDoComplemento` passaram a revalidar a raiz (`revalidatePath("/", "layout")`) depois de mexerem nos cookies: com `cacheComponents` a árvore em cache não sabia que a sessão mudou. Se a RPC do perfil falhar depois do `signUp`, a ação desfaz a sessão em vez de deixar meia conta aberta. `sair.tsx` espera pela ação e reativa o botão quando ela rebenta (antes o clique ficava preso em «A sair…»).
  - **Língua.** `gravarIdioma` passou a ler a resposta `{ok}` da RPC — antes só olhava para o erro de rede — e, quando a gravação falha, repõe o cookie anterior em vez de o apagar (apagar deixava a página na língua errada).
  - **Entrada.** `destinoValido` recusa também `/api` e `/api?…` (antes só `/api/…`); `?negado` é lido da mesma forma quando vem uma lista ou um valor único.
  - **Migração.** `app.servico_criar` valida os três textos obrigatórios, o valor (positivo, obrigatório no catálogo) e o prazo; `app.normalizar_telefone` faz `btrim` à entrada e exige DDD `[1-9]{2}` (antes aceitava `0`); `app.conta_expurgada` compara o e-mail sem espaços; a política de comprovantes passa a reconhecer o pedido pelo segundo segmento do caminho, e não só por uma linha de `app.arquivos` (o anexo antes do registo era recusado); a `check` do telefone documenta só o telemóvel, que é o que já exigia.
  - **Servidor.** `registarAcessoNegado` usa o cliente Supabase com `schema("app")` em vez de um `fetch` à mão, dentro de `try/catch`.
  - **Ecrã.** `.m-field__input:user-invalid` passou de `border-width: 2px` a `box-shadow` (o erro já não empurra o layout); os dois logos usam `data-tema`, que é o que o CSS governa; `min-w-0` nos fieldsets e no formulário; o telefone do complemento e do perfil mostra a mensagem de campo curto; `dataDaEditora`/`horaDaEditora` devolvem `""` para datas inválidas em vez de «Invalid Date»; `entrar.erro.telefone.vazio` entrou na lista de chaves do formulário.
  - **Scripts de base.** O TLS passou a ser decidido pelo anfitrião (local sem TLS, gerido com `no-verify`). A expressão como veio da revisão usava `connectionString`, que não existe naquele âmbito — os dois comandos rebentavam com `connectionString is not defined`; corrigido para `databaseUrl`. Também apaguei um `revalidatePath` duplicado em `criarConta`.
  - **Testes novos** (seis ficheiros: `actions/entrada.test.ts`, `actions/idioma.test.ts`, `lib/auth/painel.test.ts`, `lib/auth/validacao.test.ts`, `lib/supabase/admin.test.ts`, `components/perfil/formulario.test.tsx`): **51 → 68**.
  - **Verificação desta passagem:** `npm run check` **verde** (lint, `tsc`, **68 testes**), `npm run build` **verde**, `npm run e2e` **verde** (**48 testes**), `npm run verificar:migracao` **verde** e `npm run test:sql` **verde** (52/52) — os dois últimos contra o projeto gerido, em transações desfeitas.

- **2026-12-13 (sexta passagem — publicado no projeto gerido, e a superfície que a base desmentiu):**
  - **`db push` feito pelo dono do produto**, pela *session pooler* (`supabase db push --db-url`), com as duas migrações aplicadas: `20261214000000_buckets` e `20261215000000_fundacao`. O historico ficou em `supabase_migrations.schema_migrations` (2 linhas).
  - **O que a base desmentiu: o schema `app` não está exposto no PostgREST do projeto gerido.** `npm run seed` criou a conta (GoTrue) mas falhou a seguir com `Invalid schema: app`; o mesmo aconteceria à nota de auditoria da negação de `/admin` (`registarAcessoNegado`), que falhava em silêncio. O README afirmava que `app` se expunha em *Settings → API → Exposed schemas*; a decisão revista foi **não expor**: `app` tem 15 tabelas (mais a vista `pedido_itens_prazo`) e 29 políticas e não precisa de porta.
  - **Migração nova `20261216000000_portas_de_servico.sql`**: três funções `public.*` `security definer` com `execute` reservado à service role — `acesso_negado_registar(...)`, `admin_estado(uuid)` e `admin_semear(uuid)`. `registarAcessoNegado` passou a chamá-la por `rpc`; `scripts/seed-admin.mjs` conta o catálogo pela vista `public.servicos` e lê/escreve o admin por essas portas. `supabase/config.toml` passou a `schemas = ["public"]` e o `README` diz a verdade sobre a superfície.
  - **Provas contra a base a sério:** service role escreve em `app.acessos_negados` pela porta, `anon` recebe `42501`, `admin_estado` devolve `true` para o admin semeado, `app.admins` tem 1 linha e `npm run seed` é idempotente (segunda corrida diz «já existe e está ativa»).
  - **Dois ajustes de fixture que a conta semeada obrigou** (a base deixou de estar vazia): `verificar-migracao.mjs` conta os perfis só das duas contas do teste e `rls.test.sql` conta os três perfis do fixture por `user_id` — a asserção continua a provar que o admin vê o perfil do cliente B, sem depender de quantas contas reais existam.
  - **Verificação desta passagem:** `npm run check` **verde** (69 testes), `npm run build` **verde**, `npm run verificar:migracao` **verde**, `npm run test:sql` **verde** (**54/54** — dois asserts novos para as portas de serviço).

- **2026-12-13 (sétima passagem — a sessão real num browser, contra o projeto gerido):**
  - **O segredo versionado não existe.** Um varrimento de todos os 63 commits e de cada blob (`git rev-list --all` + `git show` ficheiro a ficheiro) à procura das chaves do `.env.local` (`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_ANON_KEY`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_JWT_SECRET`) devolveu **zero** ocorrências. Não houve — nem é precisa — reescrita de histórico.
  - **Chaves novas, chaves velhas.** Nesta data o código lia `SUPABASE_ANON_KEY` (browser/servidor) e `SUPABASE_SERVICE_ROLE_KEY` (só `lib/supabase/admin.ts`), embora o `.env.local` já tivesse `SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SECRET_KEY`. Durante a passagem o dono trocou o código para as chaves novas (`lib/env.ts`, `lib/supabase/admin.ts` — `lerServiceRole()` passou a `lerChaveSecreta()` —, `server.ts`, `proxy.ts`, `scripts/seed-admin.mjs`, `components/chrome/sair.tsx`, `.env.example`); esta passagem verificou a troca (`npm run check` verde, prova 15/15 e 48/48 e2e a correr por cima dela) mas não a escreveu.
  - **`npm run dev` na porta 3000 contra o projeto gerido** (o `.env.local` é a fonte de tudo) e um percurso conduzido por CDP numa janela de Chrome com `--remote-debugging-port=9222`: **15/15 passos verdes** — cadastro novo («Conta criada», perfil nascido completo, WhatsApp em `+5511987654321`, zero pedidos), `/admin` negado com `?negado=1` **e** a linha nova em `app.acessos_negados` (`caminho = /admin`), bandeira sem sessão (pt→en), `profiles.idioma` gravado **com** sessão (REQ-32), `/perfil` com «Guardar alterações» desligado até haver alteração, aviso «Suas alterações foram guardadas.», nome novo na base, e-mail em leitura (`#perfil-email`, nenhum `input[name=email]`), «Sair» com zero cookies de sessão, senha errada com a frase própria, e-mail repetido a pedir a senha com o foco no campo, e `ADMIN_INITIAL_*` a chegar ao painel em esqueleto (REQ-29).
  - **`/completar-cadastro` (REQ-44/45) não foi exercitado num browser.** Não há credencial Google (REQ-03), por isso uma conta incompleta só nasce pela Admin API (`email_confirm: false` põe `cadastro_completo = false`). A regra continua provada em unit (`cadastro.test.ts`) e a RPC em pgTAP.
  - **A conta de teste e o seu rasto foram apagados** (`auth.admin.deleteUser` + `delete from app.acessos_negados` das linhas `prova-e2e-%@elus-teste.local`); a base ficou como estava: 1 conta (`admin@gmail.com`), 1 perfil, 0 pedidos, `app.admins` = 1, 0 linhas de auditoria.
  - **Achado, com origem provada e corrigido — `Date.now()` durante o pré-render.** O `next dev` abortava o pré-render de `/entrar`, `/perfil` e `/admin` com `blocking-prerender-current-time` (Next.js 16.3+ «Instant Navigations»). **Nenhum ficheiro do repositório chama `Date.now()` ou `new Date()` sem argumento**: é o `@supabase/auth-js`, por dentro de `sessaoAtual()`/`perfilAtual()` e das guardas, a ler o relógio do JWT (`expires_at * 1000 - Date.now()`), em código que o `<Suspense>` do grupo `(chrome)` deixava correr durante o pré-render. **Correção:** `await io()` (`next/cache`) na primeira linha de cada componente assíncrono que lê o pedido — as duas secções de `app/(chrome)/layout.tsx`, `app/(chrome)/entrar/page.tsx`, `app/(chrome)/perfil/page.tsx`, `app/admin/page.tsx` e `app/completar-cadastro/page.tsx`. É a receita do guia (`[dynamic] … calling await io() before this read inside a parent <Suspense>`): o documento pré-renderizado deixou de carregar o resultado da sessão do visitante. **Verificado:** os quatro ecrãs abrem com **zero** erros de consola, a prova de browser voltou **15/15** em duas rondas e `npm run check` ficou verde (69 testes).
  - **Não se acrescentou nenhum spec à suite.** Um teste e2e que cria contas no projeto gerido para correr em cada `npm run e2e` (3 viewports, CI) contradiria o que o `conta.spec.ts` diz: «o que só se prova com uma base a sério … está no relatório da história como **não corrido aqui**». A suite continua sem base.
  - **Os 48 testes e2e também correram contra o projeto gerido** (2026-12-13, `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000` e um config sem `webServer`, porque o Next.js 16.5 recusa uma segunda instância de `next dev` no mesmo diretório), incluindo limite de pedidos da GoTrue e os `Suspense` obrigatórios: **48/48 verdes**. A base ficou intacta — o e2e não escreve.
  - **Correções ao que este documento dizia de si mesmo:** o §Matrix Test Audit tinha envelhecido — `rls.test.sql` são **54/54** (os 52 eram anteriores aos dois asserts das portas de serviço) e o REQ-29 constava como «não corrido». Ficou corrigido nos dois pontos.

## Matrix Test Audit
**Resultado: passou.** O bloco congelado tem 16 linhas de matriz; todas têm um teste que correu e passou neste ambiente — as que não tocam na base nos degraus (b), as que tocam no degrau (c), contra o projeto gerido (migração + pgTAP dentro de transações com `rollback`) e, desde 2026-12-13, o percurso de browser da história (REQ-01, 02, 05, 08, 09, 28, 29, 30..32, 48..50) contra o projeto gerido.

- E01-REQ-01/02 (conta criada, e-mail usado): RTL (`formulario.test.tsx`) para a mensagem e o foco; o trigger `on_auth_user_created` e o backfill provados em `verificar:migracao` (duas contas de teste, duas linhas em `app.profiles`, nome copiado do metadata); **browser** (2026-12-13): conta criada, perfil completo na base e o e-mail repetido a pedir a senha com o foco no campo.
- E01-REQ-03 (`/entrar` monta o formulário, Google desabilitado): RTL + e2e.
- E01-REQ-04 (painel «Esqueci minha senha»): RTL (abre, foca, fecha com Escape).
- E01-REQ-05..07 (destino guardado, externo descartado, guarda das três rotas): unit (`destino.test.ts`) + e2e (`conta.spec.ts`).
- E01-REQ-08 (`/entrar` com sessão retoma): unit + e2e.
- E01-REQ-09 (Sair): `sair.tsx` chama a action; e2e sem sessão prova que o botão não aparece; **browser** (2026-12-13, a única verificação que ainda não corria em nenhum degrau): o clique com sessão ativa devolve a entrada com **zero** cookies `auth-token` e a página da entrada a renderizar.
- E01-REQ-25..27 (isolamento A/B/admin): `rls.test.sql` (54/54, inclui o fixture A/B/admin e as escritas cruzadas com `42501` — a contagem antiga de 52 era a anterior aos dois asserts das portas de serviço).
- E01-REQ-28 (`/admin`): e2e da negação sem sessão + pgTAP da RLS de `app.acessos_negados` (admin lê a fila, cliente vê zero); **browser** (2026-12-13): um não-admin abriu `/admin`, foi negado e o servidor escreveu a linha (`caminho = /admin`) pela porta de serviço.
- E01-REQ-29 (`npm run seed`): **corrido em 2026-12-13** contra o projeto gerido (idempotente; segunda corrida diz «já existe e está ativa») e o admin de `ADMIN_INITIAL_*` entrou e abriu o painel em esqueleto num browser.
- E01-REQ-30..32 (língua e cookie): unit (`textos.test.ts`) + e2e (`idioma.spec.ts`); **browser** (2026-12-13): a bandeira trocou a entrada para `Your order starts here` e, com sessão, gravou `profiles.idioma = 'en'` (REQ-32).
- E01-REQ-33/34 (expurgo de 90 dias): `verificar:migracao` — 89 fica, 90 e 91 sem pagamento saem, 91 com pagamento fica.
- E01-REQ-35 (rasto do expurgo): `verificar:migracao` — os dois e-mails apagados em `app.contas_expurgadas`; e `public.conta_expurgada` é o que `criarConta` consulta.
- E01-REQ-43..50 (perfil/complemento): RTL da guarda e dos campos + pgTAP das RPCs como `authenticated` (grava, normaliza E.164, recusa nome vazio e telefone inválido, nunca toca no e-mail); **browser** (2026-12-13): `/perfil` com «Guardar alterações» desligado até haver alteração, o aviso de gravação e o nome novo na base. `/completar-cadastro` sem credencial Google continua provado só por unit + pgTAP.
- E01-REQ-54 (comprovante de pedido pago): pgTAP — `insert` em `storage.objects` do pedido pendente passa, o do pedido pago é recusado (`42501`) e o `delete` não tem política.

O que continua por provar é só o que não é teste automatizável aqui: a recuperação de senha (OQ-2, não existe provedor de e-mail), o botão Google (REQ-03, desabilitado de propósito) e o deploy contínuo — os passos do dono estão em `supabase/README.md`. O `npm run seed` correu em 2026-12-13 (idempotente) e um percurso de browser completo contra o projeto gerido à mesma data (Change Log, sétima passagem).

## Review Triage Log

Lente corrida: `quick` (`lenses_ran: [quick]`), 2026-12-13. Cada achado recebeu um veredicto; os que continuam para triagem vão para o grupo e rota indicados.

- **`as $` / `$;` em sete corpos (migração, linhas 412/568/579/678/692/784/1154)** — verificado na linha 412 (`security definer … as $` + `$;` na 423): `$` sozinho não abre string entre dólares, portanto o ficheiro não compila e `db push` falha antes de qualquer `create table`. — **high**, rota **patch** (correção direta: `$$`).
- **Wrappers `public.*` com `security invoker` sobre `app.*` sem `execute` para `authenticated`** — verificado (552–555 revogam `authenticated`; 561–586 chamam com `security invoker`): a escrita de perfil, do complemento e da língua falham com `42501`. — **high**, rota **patch** (dar `execute` na função interna a `authenticated`, que já é a de guarda; ou o wrapper passa a `security definer` com validação própria).
- **REQ-35 sem leitura de `app.contas_expurgadas`** — verificado: `entrar.erro.expurgado` só existe no catálogo de textos, nenhuma action consulta o rasto. — **high** (é requisito da história), rota **patch** (ler o rasto no `criarConta`/`entrarNaConta` e devolver a chave).
- **REQ-54 sem política nem teste em `storage.objects`/`comprovantes`** — verificado: nenhuma política de storage existe na migração e `rls.test.sql` não menciona comprovantes. — **high**, rota **patch** (política de recusa por `pagamento_confirmado_em`, mais assert no teste).
- **Expurgo com `< 90 days` deixa sobreviver o perfil de exatamente 90 dias** — verificado (1162) contra a REQ-33 e a matriz ("apaga só o de 90 dias"). — **medium**, rota **patch** (`<=` e o script de verificação a exigir o desaparecimento).
- **Destino guardado nunca é seguido; `/entrar` com sessão é um beco** — verificado: `criarConta`/`entrarNaConta` devolvem `destino`, `formulario.tsx` só usa `resultado.ok`; a página com sessão ignora `consulta.destino`. — **high**, rota **patch** (redirecionar para o destino na resposta e na página com sessão).
- **`/admin` negado a quem já tem sessão perde o destino (`/entrar?negado=1` sem `?destino`)** — verificado (`lib/auth/painel.ts:51`). — **medium**, rota **patch** (`enderecoDeEntrada("/admin")`).
- **`sair.tsx` chama `env()` num módulo cliente com chaves não `NEXT_PUBLIC_`** — verificado (`lib/env.ts` valida `SUPABASE_URL`/`SUPABASE_ANON_KEY`; `sair.tsx` é `"use client"`): o clique rebenta antes do `signOut`. — **high**, rota **patch** (o `Sair` chama a Server Action `sairDaConta`, já escrita e sem uso).
- **`/completar-cadastro` sem saída** — verificado: `sairDoComplemento` existe e nenhum componente o importa; a página está fora do chrome. — **medium**, rota **patch** (renderizar o botão).
- **REQ-04: "Esqueci minha senha" só des-esconde um `<p>`; o painel não existe e o texto manda ao WhatsApp sem contacto** — verificado. — **medium**, rota **patch** (painel com o destino desenhado e contacto real ou sem promessa de WhatsApp).
- **Botão Google `disabled`** — verificado, mas é o que a REQ-03 da história pede ("desabilitar o botão Google"); o desacordo é entre a EXPERIENCE e a história, não um defeito do código. — **false** para o código; fica registado como conflito de fontes a resolver em `bmad-correct-course`.
- **Seletor de bandeiras sem estado (sem `aria-pressed`, CSS órfão)** — verificado. — **low**, rota **patch** (uma classe/atributo, sem guardar estado novo).
- **`setState` durante o render em `components/perfil/formulario.tsx:77`** — verificado. — **high**, rota **patch** (mover para o resultado da ação, como no resto do formulário).
- **`sr-only` usado sem existir em `globals.css`** — verificado (só há `.visually-hidden`). — **medium**, rota **patch** (`.visually-hidden`).
- **`rls.test.sql` com asserts impossíveis (`total_centavos`, revisão sobre pedido pendente, `23514`, RPCs com `42501`) e ficheiro duplo-codificado** — verificado (coluna inexistente, `plan(49)`, zero menções a comprovantes). — **high**, rota **patch** (corrigir as colunas, o estado do pedido, o código de erro esperado e recodificar o ficheiro).
- **`verificar-migracao.mjs` aceita `n === 0` jobs, valida como owner e enshrines os 90 dias; lista 15 tabelas** — verificado. — **medium**, rota **patch** (exigir `pg_cron` presente, correr como `authenticated`, seguir a REQ-33). **Correção ao achado:** a migração cria **15** tabelas (`create table` contadas no ficheiro), não 16 — a lista do script já estava certa e não foi alterada.
- **`config.toml` expõe `app` mas README/plano dizem que não** — verificado (`schemas = ["public", "app"]`). — **medium**, rota **patch** (decidir a superfície: expor `app` **só** no local e dizer isso no README, ou documentar que o `app` precisa de ser exposto no projeto gerido).
- **`seed-admin.mjs` repõe `senha_trocada_em = null`** — verificado (`upsert`). — **medium**, rota **patch** (não tocar na coluna no upsert).
- **Guarda morta em `lib/auth/painel.ts:25`** — verificado. — **low**, rota **patch** (apagar duas linhas).
- **`guarda.ts` lê a sessão duas vezes e trata "perfil ilegível" como "sem sessão"** — verificado. — **medium**, rota **patch** (uma leitura de sessão e um erro explícito).
- **Comentário de `lib/dominio/telefone.ts` promete uma prova que não existe** — verificado. — **low**, rota **patch** (corrigir o comentário).
- **`proxy.ts` com `void destinoValido` e caminho `guarda.tsx` inexistente** — verificado. — **low**, rota **patch**.
- **Ramo inalcançável em `actions/entrada.ts:89`** — verificado. — **low**, rota **patch**.
- **Chaves que chegam ao ecrã fora de `CHAVES_DO_FORMULARIO`** — verificado (`entrar.erro.email.nao.confirmado`, `entrar.erro.expurgado`). — **medium**, rota **patch** (acrescentar à lista, que é o contrato).
- **`aria-describedby` do botão de perfil com dois significados** — verificado. — **low**, rota **patch** (dois alvos separados / só quando desabilitado).

## Code Review

### 2026-12-17 — preparação para fecho

> **Review triage complete.** 24 achados triados na lente `quick`; 0 `decision-needed`, 0 `patch` em aberto, 0 `defer`, 1 falso positivo registado (botão Google `disabled`, que é o que a REQ-03 pede).

Os achados `high`/`medium` do `## Review Triage Log` foram corrigidos nas passagens de 2026-12-13 e estão visíveis no código atual:

- [x] Migração: os sete `as $`/`$;` passaram a `$$` (17 blocos `as $$`, zero `as $`); zero erros de compilação.
- [x] RPCs `perfil_completar`/`perfil_atualizar` com `execute` para `authenticated`; escrita de perfil e de língua deixou de dar `42501`.
- [x] REQ-35: `public.conta_expurgada` existe, está concedida a `anon`/`authenticated` e é consultada por `criarConta`.
- [x] REQ-54: política `comprovantes: dono anexa antes do pagamento` em `storage.objects`.
- [x] Expurgo `<= 90 dias`; destino seguido após login; `/admin` negado com `?destino`; `Sair` por Server Action; painel REQ-04; foco/aria e `setState` do perfil.
- [x] `rls.test.sql` e `verificar-migracao.mjs` alinhados com o fixture e com a REQ-33.

**Evidência de aceitação:** `npm run check` verde (259 testes na `main` atual), `npm run e2e` 120 passed/30 skipped, `npm run test:sql` 54/54 e `npm run verificar:migracao` verdes (2026-12-13) e percurso de browser 15/15 contra o projeto gerido.

**Residual, fora do código:** Google OAuth (REQ-03, desligado de propósito), recuperação de senha (OQ-2, sem provedor de e-mail) e o percurso de `/completar-cadastro` com uma conta Google real. Nenhum é defeito desta história; ficam registados para o aceite do dono.

## Code Review

### 2026-12-17

> **Code review complete and applied.** 4 `decision-needed` decididos, 32 `patch` aplicados (`66d27b5`), 11 `defer`, 1 rejected. Verificação: `npm run check`, `verificar:migracao`, `test:sql` (156) e `verificar:review` verdes.

Lentes: `blind-hunter`, `edge-case-hunter`, `verification-gap`, `intent-alignment`; diff `934b6a7..b253e32` (74 ficheiros), dividido em duas fatias (base de dados/scripts e aplicação) por exceder 3 000 linhas.

- [x] [Review][Decision] Oráculo de enumeração conta_expurgada — anon pode testar qualquer e-mail; decidir se fica anon ou exige sessão [fundacao.sql:1158-1173]. Opções no ficheiro de triagem; recomendado indicado lá. **[Decisão]** Decidido: só a service role executa (a entrada pergunta no servidor); o anon deixa de ter oráculo.
- [x] [Review][Decision] TLS não verificado — CA fixa ou verify-full podem partir a ligação atual [scripts/test-sql.mjs:471-479, scripts/_env.mjs]. Opções no ficheiro de triagem; recomendado indicado lá. **[Decisão]** Decidido: CA fixa — a raiz da Supabase é a única aceita (`supabase/ca-supabase-2021.pem`), com o nome do anfitrião verificado; `PGSSLROOTCERT` sobrepõe-se.
- [x] [Review][Decision] Alvos abaixo de 44 px — subir alvos esbarra no alvo de 44 px de E07 [app/globals.css]. Opções no ficheiro de triagem; recomendado indicado lá. **[Decisão]** Decidido: fica para E07, que é dono do alvo de 44 px.
- [x] [Review][Decision] Modo «entrar» sem escape — voltar a «criar» ou bloquear o e-mail já usado [components/entrada/formulario.tsx:69-72]. Opções no ficheiro de triagem; recomendado indicado lá. **[Decisão]** Decidido: o botão de troca volta a «Criar conta» (e a negação do painel abre já em «entrar»).
- [x] [Review][Patch] Cliente autopublica revisões [supabase/migrations/20261215000000_fundacao.sql:2147-2158]
- [x] [Review][Patch] Expurgo apaga o administrador [fundacao.sql:2309-2335]
- [x] [Review][Patch] Chaves do complemento em falta [lib/i18n/index.ts:132-155]
- [x] [Review][Patch] Rasto do expurgo regista eliminações alheias [fundacao.sql:1510-1528]
- [x] [Review][Patch] E-mail do perfil diverge de auth.users [fundacao.sql:1477-1504]
- [x] [Review][Patch] test-sql sem transação no modo --sem-migracoes [scripts/test-sql.mjs:290-363]
- [x] [Review][Patch] Seed reativa admin desativado [scripts/seed-admin.mjs:111-193]
- [x] [Review][Patch] Contagens globais no pgTAP [supabase/tests/rls.test.sql]
- [x] [Review][Patch] verificar-migracao assume base vazia [scripts/verificar-migracao.mjs:774-805]
- [x] [Review][Patch] Verificação sub-valida a segurança [verificar-migracao.mjs:543-736]
- [x] [Review][Patch] README contradiz o esquema [supabase/README.md]
- [x] [Review][Patch] Sucesso do complemento não navega [actions/completar-cadastro.ts:55]
- [x] [Review][Patch] Erro de campo com alerta genérico [components/entrada/complemento.tsx:55-56] [components/perfil/formulario.tsx:118-119]
- [x] [Review][Patch] Conta criada na rota do expurgo com sessão aberta [actions/entrada.ts:70-95]
- [x] [Review][Patch] Língua do perfil sem sincronizar cookie [components/perfil/formulario.tsx:164-186]
- [x] [Review][Patch] getClaims colapsa erro em anónimo [lib/auth/sessao.ts:28-36]
- [x] [Review][Patch] «Continuar» leva de volta a /admin [lib/auth/painel.ts:56-57]
- [x] [Review][Patch] lang do documento fixo [app/layout.tsx:12]
- [x] [Review][Patch] Sem skip link no chrome [app/(chrome)/layout.tsx:33]
- [x] [Review][Patch] DDD e +55 divergentes entre JS e SQL [lib/dominio/telefone.ts:17-26] [fundacao.sql:1857-1873]
- [x] [Review][Patch] «Faltam dígitos» não limpa ao corrigir [lib/ui/campo-whatsapp.tsx:51-56]
- [x] [Review][Patch] Lacunas de verificação da conta e da base [actions/entrada.test.ts] [components/entrada/formulario.test.tsx:192] [rls.test.sql]
- [x] [Review][Patch] FKs de autor impedem apagar admin [fundacao.sql:1324] [1414]
- [x] [Review][Patch] pedido_eventos sem evento de consulta [fundacao.sql:1409-1419]
- [x] [Review][Patch] Políticas sem GRANT [fundacao.sql:1989-1999]
- [x] [Review][Patch] Runner deixa pgtap instalado [scripts/test-sql.mjs:247-257]
- [x] [Review][Patch] SUPABASE_DB_URL fora do .env.example [.env.example]
- [x] [Review][Patch] profiles.expurgado_em morto [fundacao.sql:1173-1177]
- [x] [Review][Patch] signOut com erro ignorado [actions/entrada.ts:129-135]
- [x] [Review][Patch] Erros de cookies do cliente Supabase [lib/supabase/server.ts:28-35]
- [x] [Review][Patch] «Conta criada» para quem entrou [app/(chrome)/entrar/page.tsx:98] [113]
- [x] [Review][Patch] Bandeira silenciosa em ok:false [components/chrome/seletor-de-idioma.tsx:73-77]
- [x] [Review][Defer] Preço de serviço inconsistente [fundacao.sql:1216-1231] [1755-1786] — deferred: RPCs admin de E05
- [x] [Review][Defer] Fila de acessos negados sem porta [fundacao.sql:1996-1999] — deferred: leitor é E05
- [x] [Review][Defer] Total do pedido sem vínculo aos itens [fundacao.sql:1236-1264] — deferred: RPC de criação é da 1.2
- [x] [Review][Defer] Superfície e âmbito da história face à intenção [e2e/conta.spec.ts] [app/(chrome)/perfil] — deferred: fix exige editar a secção de intenção do plano
- [x] [Review][Defer] Verificação da REQ-29 passou a projeto gerido [supabase/README.md] — deferred: exige editar a intenção do plano
- [x] [Review][Defer] atualizado_em sem trigger [fundacao.sql] — deferred: colunas sem consumidor hoje
- [x] [Review][Defer] Campos text sem limite [fundacao.sql] — deferred: validação na RPC chega para hoje
- [x] [Review][Defer] Dois logos com priority [components/chrome/chrome.tsx:29-46] — deferred: só banda larga
- [x] [Review][Defer] Tema sem estado acessível [components/chrome/alternador-de-tema.tsx:25-31] — deferred: tema é de E07
- [x] [Review][Defer] Metadata sem noindex [app/(chrome)/entrar/page.tsx:11-13] — deferred: metadados de conta são de E07
- [x] [Review][Defer] Tema reposto após revalidação [app/layout.tsx:36-45] — deferred: depende do sistema de tema de E07

#### Rejected

- `false` — «política de comprovantes aceita qualquer objeto sob <uid>/» (R4): o predicado `not exists` exige que o cliente **não** tenha pedido pago e o caminho é ancorado em `foldername(name)[1] = auth.uid()`; o alegado não ocorre.

## Design Notes

- **Chrome.** `/entrar` e `/perfil` num grupo `(chrome)` com layout; `/admin`, `/pedido/[id]` e `/completar-cadastro` na raiz. A língua vem do cookie `lang` (a memória da visita) e, com sessão, do perfil; o seletor grava as duas e repinta a rota.
- **Sessão.** `@supabase/ssr` no servidor; cadastro e login por Server Action que devolve `{ ok, codigo, chave_i18n }`. O `proxy.ts` renova a sessão; a guarda de destino é `lib/auth/guarda.ts`, chamada por cada página protegida (ver Change Log 2026-12-13).
- **Migração única** com as tabelas da spine (Decisão 2026-12-13), RLS e semente do catálogo; S2/S3 só acrescentam as suas RPCs.
- **Perfil por RPC**: `security definer set search_path = ''`, validam no servidor, nunca tocam no e-mail.
- **Esqueci minha senha (REQ-04)**: painel informativo sem beco sem saída — orienta contato com a equipe (caso haja pedido) ou criação de nova conta, sem prometer envio de link de recuperação.

## Verification

**Comandos:** `npm run check` (lint + `tsc --noEmit` + vitest); `npm run build`; `npm run e2e` (`entrada.spec.ts`, `idioma.spec.ts`, `landing.spec.ts`, `conta.spec.ts` nos três viewports); `npm run test:sql` (`supabase/tests/rls.test.sql`, três sessões, REQ-25..27 e REQ-54); `npm run verificar:migracao`.

**Neste ambiente** (2026-12-13, com `SUPABASE_DB_URL` no `.env.local` — projeto gerido, sem Docker):

| Degrau | Comando | Resultado |
|---|---|---|
| (a) SQL a sério | `npm run verificar:migracao` | **verde**: migração aplicada e desfeita; 15 tabelas, vista `security_invoker`, 29 políticas, `pg_cron` + 2 jobs, 11+8 serviços, 5 RPCs públicas, 12 casos de telefone, expurgos 89/90/91, idempotência |
| (b) Código | `npm run check` | **verde**: lint limpo, `tsc --noEmit` limpo, **69 testes** |
| (b) Build | `npm run build` | **verde**: `/` e `/_not-found` estáticos; `/entrar`, `/perfil`, `/completar-cadastro`, `/admin` em Partial Prerender |
| (b) Ecrãs | `npm run e2e` | **verde**: **48 testes** (3 viewports): entrada, chrome, língua, montra, guarda das três rotas e aviso da negação |
| (c) Base a sério | `npm run test:sql` | **verde**: **54/54** asserts pgTAP (isolamento A/B/admin, REQ-54 no `storage.objects`, RPCs como `authenticated`, portas de serviço fechadas ao `anon` e ao `authenticated`) |
| (c) Publicação | `supabase db push` + `npm run seed` | **feito** (2026-12-13) pela *session pooler*: 3 migrações no histórico, 15 tabelas e a vista `pedido_itens_prazo` em `app`, catálogo 11+8, 2 jobs de `pg_cron`, admin semeado (`app.admins` = 1) e `seed` idempotente |
| (c) Sessão real | criar conta, entrar, sair, gravar perfil, `/admin` negado e registado, admin no painel | **verde** (2026-12-13): **15/15 passos** num Chrome real por CDP, `npm run dev` na porta 3000 contra o projeto gerido — conta de teste e rasto apagados no fim |

`supabase db reset` é **impossível aqui** (sem Docker). Os dois comandos de base aplicam as migrações numa transação e desfazem tudo (`verificar:migracao` sempre; `test:sql` à volta da suíte), por isso os dados de teste nunca persistem. O `db push` já foi corrido (2026-12-13), sem credenciais no repositório: a ligação usou a *session pooler* e o `SUPABASE_DB_URL` do `.env.local`.

**Por ecrã — o que os testes aqui provam e o que não provam:**
- `/entrar` — provado sem base: campos, máscara, `autocomplete`, Google desabilitado, destino, chrome, língua, tema. **Provado num browser** (2026-12-13): criar conta, senha errada, e-mail repetido com foco na senha e entrar.
- `/completar-cadastro` — provado sem sessão: a guarda manda à entrada (sem `?destino`); provado por pgTAP que `public.perfil_completar` grava como `authenticated`. **Não provado**: o perfil real de um utilizador Google no browser (sem credencial Google, REQ-03).
- `/perfil` — provado sem sessão: a guarda manda à entrada com `?destino=/perfil`; provado por pgTAP que `public.perfil_atualizar` grava só na linha da sessão e nunca toca no e-mail. **Provado num browser** (2026-12-13): o botão desligado até haver alteração, o aviso de gravação e o nome novo na base.
- `/admin` — provado sem sessão: a guarda manda à entrada com `?destino=/admin`; a entrada mostra o aviso da negação em `?negado=1`; a porta `acesso_negado_registar` foi exercida contra o projeto gerido (service role escreve, `anon` leva `42501`). **Provado num browser** (2026-12-13): o fluxo real de um não-admin escreveu a linha em `app.acessos_negados`, e o admin semeado abriu o painel.

**Páginas que não podem renderizar aqui com dados:** `/pedido/{id}` (S2, não existe). As outras três renderizam e foram exercitadas num browser com sessão a 2026-12-13.

**Manual:** `01b-e01-entrada-form.png` a 1440/390 — coluna de 720 px, um vermelho, erro sob o campo.
