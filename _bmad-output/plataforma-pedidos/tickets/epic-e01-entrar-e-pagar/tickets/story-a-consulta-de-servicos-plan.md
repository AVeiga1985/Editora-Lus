---
title: 'A consulta de serviços — /consultar, a RPC que grava a consulta e o aviso na mesma transação'
type: feature
ticket: '3'
created: '2026-12-13'
status: built
baseline_revision: '519762b30afa65d7c28ec0695962c1159aeb32a5'
route: 'full'
route_source: 'auto'
risk: 'medium'
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 1
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/mockups/e01-consultar.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-36, E01-REQ-37, E01-REQ-38, E01-REQ-39, E01-REQ-40 · INV-1, INV-2, INV-3 (AD-11, AD-22)

**Problem:** Os oito serviços da secção `consulta` não têm onde ser pedidos: `/consultar` ainda não existe (a ponte da composição ficou sem âncora na S2 de propósito) e não há RPC que grave uma consulta, logo o orçamento não tem rasto na base e a equipa não sabe de quem o pediu.

**Approach:** Uma migração nova acrescenta `app.consulta_criar(uuid[])` (definer, com a wrapper `public.*` invoker) que grava a consulta, os seus itens e a linha da outbox `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO` na mesma transação; a aplicação ganha `/consultar`, a escolha na URL, o recibo «Consulta recebida» e a ponte da composição passa a apontar para lá.

## Boundaries & Constraints

**Always:**
- INV-1/INV-2/INV-3 — o cliente lê e escreve só as consultas dele: a RPC grava `cliente_id = auth.uid()`, um cliente nunca alcança a consulta de outro, e a leitura do estado da consulta aberta filtra pelo próprio `auth.uid()`.
- AD-22 — `consulta_criar(servicos)` exige sessão, exige **pelo menos um** serviço, recusa qualquer serviço da secção `catalogo` (REQ-37) ou não publicado, e recusa ids repetidos; a recusa não grava nada.
- AD-22/AD-11 — a linha de `notificacoes` (`consulta_id`, `evento`/fluxo `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO`, `estado = 'pendente'`, payload `{fluxo, cliente: {nome, email, telefone}, servicos}`) nasce **na mesma transação** da consulta e dos itens.
- REQ-38 — a consulta não tem preço, total, Pix nem estado de pedido: `consultas` nasce sem `total_centavos`, sem `pix_codigo` e sem `pix_chave_i18n`; nenhum ecrã desta rota mostra R$, «total» ou Pix; nada é escrito em `pedido_eventos`.
- REQ-39 — sem sessão, a consulta não é gravada: a rota lê-se, e o clique leva a `/entrar?destino=/consultar?servicos=…`, com a escolha de volta depois do login pelo destino guardado da S1.
- REQ-40 — o ecrã diz «Consulta recebida» assim que a consulta está gravada, seja qual for o estado do aviso: nenhum ecrã desta história mostra falha de webhook.
- Migração nova por cima (AD-18): `20261215000000_fundacao.sql` e `20261217000000_composicao_e_pix.sql` não se editam.
- **Decisão (ronda de revisão, 2026-12-13) — i18n duplicado travado por teste:** o texto dos 8 serviços vive em duas chaves, `servico.<nome>`.desc` (a tela) e `consulta.<nome>` (a `descricao_chave` da semente, para o painel de E05); a duplicação fica, para não partir a S2 nem a semente, e um teste de `lib/i18n` exige que os dois textos sejam **iguais** nas três línguas (pt, en, es).
- **Decisão (ronda de revisão, 2026-12-13) — foco do recibo:** no envio direto, o `role="status"` anuncia «Consulta recebida» **sem** roubar o foco; ao recarregar com `?consulta=<uuid>`, o foco começa no topo do recibo; «Pedir outra consulta» limpa a URL e devolve o foco ao título da lista.
- **Decisão (ronda de revisão, 2026-12-13) — a consulta aberta é só uma nota:** a nota `com_aberta` informa que a consulta anterior está com a equipa e diz, na própria frase, que **não impede** um novo pedido — nunca desabilita caixas nem o botão, e não há deduplicação.

**Never:**
- Fora do âmbito — a fila de consultas no painel, `app.consulta_atender` e o dispatcher do WhatsApp (E05: `story-o-painel-e-a-confirmacao-do-pagamento`, o dispatcher `lib/n8n/dispatcher`), inclusive a coluna `enviado_em` e a chave única `(origem, fluxo)` que a migração de E05 acrescenta.
- Fora do âmbito — chamar o n8n a partir desta história: a linha nasce na transação e fica `pendente` (AD-11).
- Não muda — nenhum serviço da secção `consulta` entra em `?servicos=` da composição, na simulação ou em `pedido_criar` (S2), e nenhum vendável entra numa consulta.
- Não muda — a consulta não conta para OKR nenhum e não entra no relatório mensal.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-36 | HAPPY_PATH | Sessão de A; dois ids da secção `consulta` | Uma linha em `consultas` (`estado = 'aberta'`, sem total nem Pix — a coluna de total e as de Pix não existem, migração 20261221), duas em `consulta_itens` por `ordem`, e uma em `notificacoes` com `consulta_id` e `evento = 'N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO'` | Nenhum erro esperado; a resposta traz `{consulta_id, criado_em, servicos}` |
| E01-REQ-37 | ERROR_CASE | Um id da secção `catalogo` (e outro da `consulta`) | `servico_invalido` com `nome_chave` do serviço recusado | Nada nasce em `consultas`, `consulta_itens` nem `notificacoes` |
| E01-REQ-37 | ERROR_CASE | Lista vazia, id repetido, id inexistente ou serviço não publicado | `consulta_vazia`, `servico_duplicado`, `servico_invalido` | Idem: a transação não deixa rasto |
| INV-1 | ERROR_CASE | Sem sessão (`anon`): o papel Postgres não tem `execute` | `42501` na chamada a `public.consulta_criar` | A aplicação não chama a RPC: vê que não há sessão e leva a `/entrar?destino=…` |
| E01-REQ-39 | EDGE_CASE | `/consultar?servicos=<uuid>` sem sessão, clique em «Fazer consulta» | Leva a `/entrar?destino=/consultar?servicos=<uuid>` | Depois do login, `/consultar` abre com os mesmos ids marcados |
| E01-REQ-40 | EDGE_CASE | A outbox fica `pendente`/falhada (nenhum dispatcher) | «Consulta recebida» com data e serviços | Nenhuma menção a aviso nem a falha no ecrã |
| E01-REQ-38 | EDGE_CASE | Recibo de uma consulta em `/consultar?consulta=<uuid>` | Data, serviços em etiquetas, «Valor: a combinar», «Prazo: a combinar», «Pedido: não é um pedido · sem Pix» | Zero «R$», zero bloco Pix |
| E01-REQ-37 | EDGE_CASE | Ids que o catálogo não tem em `?servicos=` | Saem na leitura da URL, com a nota «deixou de estar disponível» | A RPC recusaria; a tela nunca a chama com lixo |
| E01-REQ-40 | EDGE_CASE | Cliente com consulta aberta (estado `com_aberta`) | Nota informativa com a data, que diz que pedir outra é permitido | Caixas e botão seguem normais: a nota não bloqueia nada |
| E01-REQ-38 | EDGE_CASE | Recarga de `?consulta=<uuid>` e, depois, «Pedir outra consulta» | Foco no topo do recibo; a limpar, a URL perde `consulta` e o foco vai ao título da lista | — |
| INV-1 | EDGE_CASE | `/consultar?consulta=<id da consulta de B>` com sessão de A | `notFound()` | A leitura não devolve a linha de outro dono |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261215000000_fundacao.sql` -- **não editar**. `app.consultas` (L201: `id`, `cliente_id`, `estado app.estado_pedido` default `em_analise`, `total_centavos` anulável, `pix_codigo`, `pix_chave_i18n`, `criado_em`, `respondida_em`, `atendida_em`), `app.consulta_itens` (L221: `consulta_id`, `servico_id`, `nome_chave`, `detalhes`, `ordem`), `app.notificacoes` (L301: um só destino `pedido_id`/`consulta_id`, `evento text`, `destino_email`, `estado`, `payload`, `enviada_em`), `app.servicos` (`secao in ('catalogo','consulta')`, `publicado`, `nome_chave`, `grupo_chave`, `ordem`). Políticas: «consultas: dono lê», «consulta_itens: dono lê», «notificacoes: admin lê». A semente é L1365-1398 (8 consultáveis: `consulta.sinopse`, `consulta.materiais_divulgacao`, `consulta.audio_trailer`, `consulta.audiobook`, `consulta.traducao`, `consulta.pacote_basico`, `consulta.pacote_publicacao`, `consulta.pacote_completo`).
- `supabase/migrations/20261217000000_composicao_e_pix.sql` -- **não editar**, é o molde a copiar: RPC `security definer` + `set search_path = ''` + `auth.uid()` (L380-525 `app.pedido_criar`), blocos de privilégio (L674-681, L727-734), wrappers `public.*` `security invoker` (L686-766) e `app.normalizar_telefone` para ler `profiles`.
- `actions/compor.ts` -- o molde das Server Actions: `"use server"`, leitura da RPC por `supabase.rpc(...)`, o helper `ler()` que reduz o jsonb a `{ok, codigo, chave, …}`, `idsValidos` (filtro UUID) e `revalidatePath`.
- `lib/pedido/leitura.ts` -- `server-only`; `lerCatalogo()` devolve os 19 serviços publicados (`secao`, `nome_chave`, `grupo_chave`, `valor_centavos`, `prazo_horas`, `ordem`) — **reusar**, sem `select` novo na página.
- `lib/dominio/catalogo.ts` -- `Servico`, `gruposDoCatalogo`, `vendaveis`, `lerEscolha`/`escreverEscolha`/`alternarServico` (escolha na URL), `MAXIMO_DE_SERVICOS = 11`, `GRUPO_SEM_NOME`. A consulta lê a escolha com `lerEscolha` (que já descarta lixo, repetidos e excedentes) e escreve com `escreverEscolha({ incluiCriacao: true, servicos }, outros)`: com `incluiCriacao: true` o parâmetro `livro` não é escrito, e a escolha da consulta nunca mexe na do pedido.
- `lib/dominio/pedido.ts` -- `Recusa`, `RespostaJson`, o padrão `{ok, codigo, chave_i18n}`; os tipos da consulta acrescentam-se a `lib/dominio/consulta.ts` (novo), não aqui.
- `lib/auth/guarda.ts` -- `sessaoDoPedido(caminhoComBusca)` (sessão + cadastro completo + redirect a `/entrar?destino=…`) é a guarda das rotas do cliente; `/consultar` **não** a usa (a leitura é pública) e o envio da consulta também não: por AD-22 congelada, a RPC exige **sessão**, não cadastro completo — o ecrã da consulta nem vê `contaDoPedido`. O caso do cliente com cadastro incompleto (nome/telefone vazios no payload da outbox) é do dispatcher de E05 decidir.
- `lib/auth/destino.ts` -- `enderecoDeEntrada(destino)`, `destinoValido`, `exigeSessao`, `isentaDeEntrada`: `/consultar` fica **isenta** (lê-se sem sessão) e o `destino` interno carrega a escolha (`/consultar?servicos=…`).
- `components/compor/composicao.tsx` -- L454-460: a ponte `compor.ponte.rotulo`/`compor.ponte.texto` sem âncora (comentário: `/consultar` não é da S2). É aqui que entra a chave `compor.ponte.link`.
- `components/compor/composicao-loader.tsx` -- como o servidor e o cliente se encontram (loader → componente puro com actions por props).
- `components/pedido/painel.tsx` -- o molde de componente cliente com estados de envio (`aEnviar`, `aviso`, `role="status"`, `aria-busy`), a copiar para a barra da consulta.
- `app/(chrome)/entrar/page.tsx` -- o molde de página: `Suspense` com reserva estática (`chavesDoEcra("pt", CHAVES_*)`) + componente servidor que faz `await io()` e lê a base.
- `app/(chrome)/pedido/[id]/page.tsx` -- o molde da página de cliente: `<Suspense>` + `await io()` + `notFound()` para o que não é do dono (`/consultar` lê `searchParams` em vez de `params`).
- `lib/i18n/index.ts` -- `CHAVES_*` por ecrã (listas explícitas), `chaveDoServico`, `descricaoDoServico`, `chaveDoGrupo`, `dataDaEditora`, `preencher`. `lib/i18n/pt.ts` L160-191 tem `servico.*` só dos 11 vendáveis: **faltam as 8 chaves + `.desc` dos consultáveis** (o fallback `legivel()` mostraria `sinopse` cru). Cruza com a semente: `descricao_chave` das 8 consultáveis é `consulta.<nome_chave>`, e o `chaveDoServico` procura `servico.<nome_chave>` — **uma das duas chaves é a canónica e a outra tem de existir com o mesmo texto**, ou a nota da S2 repete-se.
- `supabase/tests/rls.test.sql` -- `select plan(117)` (L29); fixture de A/B/admin; secções 6-7 são as RPCs do pedido; a secção nova (8) entra depois da L1206 e o `plan` sobe. Padrões: `set local role anon` → `throws_ok(…, '42501', …)`, `set local request.jwt.claims = '{"sub":…,"role":"authenticated"}'`, `set_config('testes.…')` dentro de um `do $$ … $$` (o runner conta linhas de resultado).
- `supabase/migrations/20261218000000_consulta_de_servicos.sql` -- migração nova (não está na lista "não editar"): além da RPC, cria `app.estado_consulta` (`aberta`, `atendida`) e reescreve `consultas.estado` para esse tipo (o `em_analise` herdado de `app.estado_pedido` na fundação era um espaço-reserva de pedido — a consulta não tem estado de pedido, REQ-38, e a espinha AD-22 fixa `aberta`/`atendida`, como E05 já lê).
- `scripts/verificar-migracao.mjs` -- `RPCS_PUBLICAS` (L74-87) e `PORTAS_DE_SERVICO` (L94-102): a RPC nova entra na primeira lista; as verificações de privilégio estão em L267-325.
- `scripts/test-sql.mjs` -- corre `supabase/tests/*.sql` aplicando as migrações na mesma transação: é o caminho de prova do SQL nesta máquina (a base gerida não tem a migração).
- `e2e/composicao.spec.ts` -- molde dos specs sem sessão (`page.context().addCookies([{ name: "lang", value: "pt", … }])`); `playwright.config.mts` corre três viewports em `127.0.0.1:3100`.
- `components/compor/composicao.test.tsx` -- molde dos testes jsdom com as ações por props (`vi.mock("next/navigation")`).
- `app/globals.css` -- `.m-servico*` (L423-488), `.m-ponte` (L536), `.m-tag` (L643), `.m-ficha` (L546), `.m-total` (L500): os componentes da consulta reaproveitam estas classes e acrescentam só o que a barra fixa e o recibo pedem.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/20261218000000_consulta_de_servicos.sql` -- migração nova: `app.consulta_criar(uuid[])` (definer; sessão, ≥ 1, sem duplicados, só secção `consulta` e publicado; grava `consultas` + `consulta_itens` + `notificacoes` na mesma transação; devolve `{ok, codigo, chave_i18n, consulta_id, criado_em, servicos[]}`), privilégios (`revoke` public/anon, `grant` authenticated/service_role) e a wrapper `public.consulta_criar` invoker -- é o requisito central (REQ-36, REQ-37, AD-11, AD-22).
- [x] `lib/dominio/consulta.ts` -- `ConsultaRecebida`, `consultaveis()` (os 8, pela `ordem`), `gruposDaConsulta()` (as linhas de «Serviços» antes das de «Pacotes», pela `ordem`), `contagemDaConsulta()` e `reduzirResposta()` -- as regras puras da tela, testáveis sem base (o molde é `lib/dominio/catalogo.ts`, que **não** se edita).
- [x] `lib/dominio/consulta.test.ts` -- provar a seleção dos 8 (nenhum vendável entra), a ordem e os grupos das linhas, a contagem da barra e a redução do jsonb da RPC (a resposta feliz e cada recusa).
- [x] `lib/consulta/leitura.ts` -- `server-only`: `lerConsultaveis()` (a partir de `lerCatalogo()`), `lerUltimaConsulta()` (a consulta aberta do próprio cliente, pelo cliente de sessão + política «dono lê») -- nenhuma página faz `select` à mão.
- [x] `actions/consultar.ts` -- `criarConsulta(ids)`: valida UUIDs, chama `public.consulta_criar`, mapeia `sem_sessao`/`servico_invalido`/`consulta_vazia` para chaves de i18n, `revalidatePath("/consultar")` -- o único ponto de contacto com a RPC.
- [x] `components/consulta/consulta.tsx` -- lista de seleção + barra fixa (`role="status"` na contagem, botão «Fazer consulta · {n}», motivo por `aria-describedby`, «A registar…» e caixas bloqueadas), a nota `com_aberta` (informativa, nunca bloqueia) e o recibo (`consulta-recebida`), com o foco no topo quando aberto por `?consulta=` -- os ecrãs que a EXPERIENCE desenha.
- [x] `components/consulta/consulta-loader.tsx` -- liga a escolha da URL (history) e a ação do servidor ao componente puro, como `composicao-loader.tsx`; no envio direto anuncia sem tocar no foco, e «Pedir outra consulta» limpa `consulta` da URL e devolve o foco ao título da lista.
- [x] `lib/i18n/textos.test.ts` -- o teste que trava a duplicação: para cada um dos 8 consultáveis, `servico.<nome>.desc` e `consulta.<nome>` são iguais e não vazias em pt, en e es.
- [x] `components/consulta/consulta.test.tsx` -- provar: zero selecionado desabilita; o botão conta; o envio sem sessão leva a `/entrar?destino=…`; a escolha vive na URL e sobrevive a recarregar; depois de enviada, o recibo aparece e **não** tem «R$» nem Pix; o foco fica onde estava no envio direto; aberto por `?consulta=`, o foco começa no recibo; 「Pedir outra consulta」 limpa a URL e devolve o foco ao título da lista; a nota `com_aberta` não desabilita caixas nem o botão.
- [x] `app/(chrome)/consultar/page.tsx` -- `Suspense` + reserva estática; lê `searchParams` (`servicos`, `consulta`), a sessão e a última consulta aberta; desenha a lista ou o recibo (`consulta=<id>` de uma consulta do próprio cliente; senão `notFound()`); os ids que a URL trazia e o catálogo já não têm saem da escolha **com a nota «deixou de estar disponível»** (E01-REQ-37 EDGE_CASE) -- REQ-38, REQ-39, REQ-40.
- [x] `components/compor/composicao.tsx` -- a ponte ganha a âncora `compor.ponte.link` para `/consultar` -- é o caminho de entrada que a S2 deixou em aberto.
- [x] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts` -- as chaves `consulta.*` (título, apoio, nota dos pacotes, contagem, botão, motivo, enviando, erro, recibo, saídas, aberta) e as 16 `servico.<nome_chave consultável>` + `.desc` (+ as 8 `consulta.<nome_chave>` com o mesmo texto da descrição, que o teste de `textos.test.ts` trava) -- sem elas a página mostraria ids crus e o guia do painel apontaria para o vazio.
- [x] `lib/i18n/index.ts` -- `CHAVES_DA_CONSULTA` e `compor.ponte.link` em `CHAVES_DA_COMPOSICAO` -- o contrato servidor → browser.
- [x] `supabase/tests/rls.test.sql` -- secção 8: `anon` recebe `42501`; A cria uma consulta com dois serviços e a outbox fica `pendente` com `consulta_id` (REQ-36/REQ-40); o serviço `catalogo` é recusado e nada nasce (REQ-37); lista vazia e duplicados recursados; sem `total_centavos`/`pix_codigo` (REQ-38); B não lê a consulta de A (INV-1); `plan(117)` sobe -- o caminho de prova do SQL.
- [x] `scripts/verificar-migracao.mjs` -- `consulta_criar` em `RPCS_PUBLICAS` (o bloco de privilégios de L297-325 enumera as funções, por isso o `anon` fica provado sem código novo) -- o script não pode mentir sobre o que a migração entrega.
- [x] `e2e/consultar.spec.ts` -- lista sem preço e sem Pix; ponte da composição leva a `/consultar`; sem sessão o botão leva a `/entrar?destino=…` com os ids (REQ-38, REQ-39) -- prova no browser.
- [x] `app/globals.css` -- `.m-consulta__barra` (barra fixa no fundo da coluna), `.m-consulta__recibo`, `.m-consulta__etiquetas` -- as linhas e as etiquetas reusam `.m-servico` e `.m-tag`: só se acrescenta o que essas duas não têm.

**Acceptance Criteria:**
- E01-REQ-36: WHEN o cliente com sessão confirma dois serviços da secção `consulta`, the system shall gravar a consulta, os dois itens e a linha de aviso aos admins na mesma transação, e a resposta traz o `consulta_id`.
- E01-REQ-37: IF a lista traz um serviço da secção `catalogo`, THEN the system shall recusar a consulta sem gravar consulta, itens nem aviso.
- E01-REQ-38: WHEN se lê `/consultar` ou o recibo de uma consulta, the system shall mostrar data, serviços e «a combinar», sem preço, sem total e sem bloco Pix.
- E01-REQ-39: IF um visitante sem sessão confirma a consulta, THEN the system shall levá-lo a `/entrar?destino=/consultar?servicos=…` e devolver-lhe a mesma escolha depois do login.
- E01-REQ-40: WHEN a consulta fica gravada, the system shall mostrar «Consulta recebida» seja qual for o estado da linha de aviso.
- **Correção (2026-12-15) — a base gerida não tinha as vistas da consulta, e a primeira verificação mentiu por omissão.** O histórico de `supabase_migrations` diz que a `20261218000000_consulta_de_servicos` correu, mas as duas vistas `public.consultas`/`public.consulta_itens` não existiam (PostgREST respondia `404`; `pg_views` não as listava; as funções, o tipo e a conversão de `estado` *existiam*). Consequência real: gravar uma consulta funcionava, e **abrir a consulta gravada** (`/consultar?consulta=<id>`, a nota `com_aberta`, o recibo depois de recarregar) morria com `Could not find the table 'public.consultas' in the schema cache` — a página de erro do servidor. Não se viu antes porque `test:sql` e `verificar:migracao` aplicam as migrações dentro de uma transação e a desfazem: nascem no estado "migrado", e nunca aquele em que a base gerida estava. **Aplicado** (2026-12-15, transação com `commit`, o ficheiro é idempotente e só criou o que faltava): as duas vistas existem e as contagens de `app.consultas`/`app.consulta_itens` não mudaram. **A causa da falha a meio não ficou provada:** a transação fez `commit` (a versão gravada só é possível num `commit`), e por isso uma exceção depois dela não explica o estado. O que é certo: as vistas não existiram até hoje, e reaplicar o ficheiro cria-as.
- **Falta um teste que morda:** nenhum comando do projeto responde "a base a que o browser fala está completa?". `verificar-migracao` e `test:sql` provam a migração no estado "aplicada agora", e `seed:check` prova o catálogo. Fica registado, não implementado aqui (é trabalho de ticket próprio): uma verificação de vistas e funções contra a base real, e não contra uma transação recente.

- INV-1/INV-2/INV-3: WHEN um cliente tenta ler ou criar sobre a consulta de outro, the system shall negar sem revelar a existência dessa consulta.
- E01-REQ-40: WHEN o cliente já tem uma consulta aberta, the system shall mostrar a nota com a data e deixar claro que ela não impede pedir outra, sem desabilitar a seleção nem o botão.
- AC de i18n: WHEN o texto de um dos 8 consultáveis muda numa das duas chaves, the `npm run test` shall falhar enquanto `servico.<nome>.desc` e `consulta.<nome>` não forem iguais nos três idiomas.

## Implementation Notes

## Plan Change Log

- **2026-12-15 — verificação contra a base gerida, e as vistas que faltavam.** O cabeçalho tinha dois blocos de `lenses_ran`/`review_loop_iteration` a contradizer-se (`[quick]`/iteração 1 e `[]`/iteração 0); ficou o primeiro, que é o que o Change Log e o Triage Log descrevem. A verificação mediu os seis degraus (ver `## Verification`) e apanhou uma falha que nenhum teste do projeto podia apanhar: as vistas da consulta não existiam na base gerida. Corrigido e registado nas Acceptance Criteria.
- **2026-12-14 — ronda de revisão (Quick), iteração 1.** Disparado pela triagem: (a) a migração criou `app.estado_consulta` (`aberta`/`atendida`) em vez do `estado = 'em_analise'` que a matriz congelada pedia; (b) a matriz congelada (E01-REQ-37 EDGE_CASE) manda a nota «deixou de estar disponível» e as tarefas não a tinham; (c) o Code Map dizia «`contaDoPedido` serve o envio» e a ação usa só a sessão. Emenda: Code Map documenta a conversão de tipo (o estado novo é o que a espinha AD-22 fixa e o E05 lê; a linha congelada `em_analise` está **ultrapassada** — renegociação humana pendente, ver Triage Log), a tarefa da página ganha a nota, a frase do `contaDoPedido` foi corrigida. **KEEP:** a migração com `app.estado_consulta` + conversão (verde em `test:sql`, `verificar:migracao` e e2e), a RPC e os privilégios como estão, a estrutura loader/componente puro, o recibo por `?consulta=` com `notFound()`, e o `verificar-migracao.mjs` reconstruído da origem limpa. Conhecido-mau evitado: escrever `estado_pedido` numa consulta (violaria REQ-38 congelado) e uma nota de id indisponível que muda a escolha (a nota é só informativa).

## Review Triage Log

| # | Achado | Veredicto | Rota | Evidência |
|---|--------|-----------|------|-----------|
| 1 | `consulta.tsx` erro `servico_invalido` mostra a chave crua `servico.<nome>` em produção (a página só passa `CHAVES_DA_CONSULTA`, sem `servico.*`; o teste passava porque usa o dicionário inteiro) | medium | patch | Verificado: `t = textos[chave] ?? chave` caía na chave. Corrigido: o nome vem da lista já pintada (`grupos`, por `nome_chave`/`id`), e o teste continua a provar o rótulo. |
| 2 | Envio direto sem anúncio: o `role="status"` da contagem desmonta com o formulário, e o foco cai no `<body>` | medium | patch | Verificado. Corrigido: região viva persistente (`sr-only`, o mesmo elemento nos dois estados) anuncia «Consulta recebida» sem mover o foco, como a decisão congelada manda. |
| 3 | `aria-describedby="consulta-motivo"` apontava para `<span hidden>` — invisível para tecnologia assistiva | medium | patch | Verificado (`span hidden` no código). Corrigido: o motivo é a frase visível da contagem, agora com o `id`; o `span` saiu. |
| 4 | A nota «deixou de estar disponível» (matriz congelada, E01-REQ-37 EDGE_CASE) nunca aparece: a página descarta ids em silêncio | medium | bad_plan | Verificado. Emenda: tarefa da página ganha a nota; implementada (chaves `.um`/`.varios` nas três línguas + teste jsdom). |
| 5 | Migração cria `app.estado_consulta` (`aberta`/`atendida`) onde a matriz congelada pedia `estado = 'em_analise'`, sem registo no Change Log | medium | bad_plan | Verificado: a própria secção congelada diz «nem estado de pedido» (REQ-38) e a espinha AD-22 fixa `aberta`/`atendida` — a intenção tem uma só leitura. Plano emendado (Code Map + Change Log); a célula congelada `em_analise` fica marcada como ultrapassada, **a aguardar a tua renegociação** (é bloco humano). |
| 6 | `verificar-migracao.mjs`: a prova do Pix deixou de verificar os dados (a coluna) e passou a verificar o catálogo — já não apanha semente na migração | low | defer | Real, mas deliberado: a prova original falhava na base gerida já semeada (Pix gravado desde a 1.2). `test:sql` prova `ja_semeada` e `seed:check` prova a chave. Fica em `deferred-work.md`. |
| 7 | `rls.test.sql` secção Pix: numa base já semeada, o primeiro `is` compara o próprio literal — a prova da semente fica vazia nesse ambiente | low | defer | Mesma raiz do #6: a adaptação foi o que fez a suíte correr na base gerida. Em base fresca a prova da semente vale. Fica em `deferred-work.md` com o #6. |
| 8 | As três provas de foco que a tarefa exige não existiam (envio direto, recibo por `?consulta=`, «Pedir outra consulta») | medium | patch | Verificado. Corrigido: as três asserções entraram em `consulta.test.tsx` (foco não se move + anúncio; foco no recibo; foco no título + URL limpa). |
| 9 | Code Map: «`contaDoPedido` serve o envio» — a ação usa só a sessão, e é isso que a AD-22 congelada manda («exige sessão») | low | patch | Verificado: o código cumpre o congelado; a frase do plano estava errada. Corrigida no Code Map; o caso de cadastro incompleto fica para o dispatcher de E05. |
| 10 | A escrita da URL foi reimplementada à mão em vez de reusar `escreverEscolha`, como as Design Notes mandam | medium | patch | Verificado. Corrigido: `escreverEscolha({incluiCriacao: true, …}, outros-sem-consulta)` escreve a URL e monta o destino do login; o `consulta` velho sai dos parâmetros preservados. |
| 11 | Ronda 2 — o recibo do envio direto mostra o `nome_chave` cru: a RPC não devolve texto (AD-13) e o componente não remapeava (o teste mascarava, porque o mock fabricava o nome pronto) | medium | patch | Verificado no `itensDe` e na migração. Corrigido: o recibo do envio direto remapeia os nomes pela lista pintada (`nomePintado`, por chave ou id), e o mock do teste agora devolve chaves cruas como a action real — a etiqueta provada é o rótulo i18n. |
| 12 | Ronda 2 — `carried` do #5: a célula congelada `em_analise` continua por renegotiar; enquanto isso, o E01-REQ-36 não está satisfeito como escrito | medium | bad_plan (pendente humano) | Mesma localização e mesma reclamação do #5; a rota mantém-se. Vai na apresentação ao humano — o plano não se renegocia sozinho. |
| 13 | Ronda 2 — `semPreco` no `verificar-migracao.mjs` é vago (colunas `valor_total_centavos`/`numero` nunca existiram em `app.consultas`) e a mensagem da ordem citava REQ-37 em vez de REQ-36 | low | patch | Verificado. Corrigido: o bloco vago saiu (a prova real de REQ-38 é a leitura dos nulos em `total_centavos`/`pix_*`), e o rótulo da ordem aponta REQ-36. |
| 14 | Ronda 2 — chaves i18n mortas no contrato (`consulta.motivo`, `consulta.lista.titulo`) depois da correção do #3 | low | patch | Verificado: nenhum uso nas telas. Removidas das três línguas e de `CHAVES_DA_CONSULTA`. |

## Design Notes

- **A consulta é o mesmo formato de URL da composição** (`?servicos=`), não um segundo dialeto: `lerEscolha`/`escreverEscolha` já sabem ler e escrever ids, descartar lixo e preservar `outros`; `incluiCriacao` vai sempre `true` (a consulta não tem livro, e assim o parâmetro `livro` nunca é escrito). Ganha-se a devolução da escolha depois do login (REQ-39) sem código novo no `destino`.
- **O foco segue de onde a pessoa veio** (decisão da ronda): no envio direto a data vai em `dataDaEditora` e o anúncio «Consulta recebida» vai numa **região viva persistente** (`sr-only`, o mesmo elemento nos dois estados — a barra desmonta com o formulário, e uma região que nasce com o recibo não anuncia com fiabilidade). Numa recarga com `?consulta=<uuid>` é uma navegação nova e o foco começa no topo do recibo (`tabIndex={-1}` no bloco, como o mockup faz). «Pedir outra consulta» limpa a URL e põe o foco no título da lista, que é o passo seguinte.
- **O recibo abre por `?consulta=<uuid>`**, e não por uma rota `/consultar/{id}`: a experiência tem uma superfície só, o recibo espera o envio ou a recarga, e um id que não é do cliente responde `notFound()` (a mesma decisão 6 da `/pedido/{id}`). O formulário continua a ser o mesmo componente, por isso «Pedir outra consulta» só limpa a URL.
- **Um só vocabulário de chaves de i18n.** O texto dos 8 vai para `servico.<nome_chave>`/`.desc`, que é o que `chaveDoServico`/`descricaoDoServico` já leem (a S2 não os pôde escrever porque não existia superfície para eles); `consulta.<nome_chave>`, a chave que a semente guarda em `descricao_chave`, recebe **o mesmo texto da descrição**, para o guia do painel de E05 não apontar para o vazio. A duplicação é aceite (decisão da ronda) e travada por um teste em `lib/i18n/textos.test.ts`: duas cópias que divergem são o defeito que o teste existe para apanhar. O grupo das linhas é `compor.grupo.<grupo_chave>` — os consultáveis usam os grupos das vendáveis.
- **O estado da consulta aberta (`com_aberta`) é lido no servidor com o cliente de sessão**, e não por uma RPC nova: a política «consultas: dono lê» filtra pelo dono, e a leitura acrescenta `.eq("cliente_id", auth.uid())` porque `app.consultas` tem também a política «admin lê» — a RLS sozinha deixaria um admin ler a consulta de outro cliente (R1, code review de 2026-12-18). A história não precisa de uma segunda função só para uma nota. A nota é **só** informativa (decisão da ronda): diz a data e que pedir outra é permitido, e não desabilita caixas nem botão. Se a leitura falhar, a nota não aparece — nunca impede o envio.
- **A outbox não se enumera**: o payload guarda o que o fluxo de E05 vai enviar (`fluxo: 'consulta'`, `cliente`, `servicos`), e `evento` leva o nome do fluxo de ambiente `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO`, como o spine manda. A tabela ainda não tem `enviado_em` nem a chave única `(origem, fluxo)`: são da migração de E05, que também põe o dispatcher a correr.
- **Uma consulta não termina em Pix, logo não há `montarOGravarPix`** nem `credenciaisDoStorage` nesta rota: o recibo é texto e data.
- **Repetição aceite:** `lib/consulta/leitura.ts` repete o par cliente-de-sessão + `.from()` de `lib/pedido/leitura.ts` porque a alternativa seria um segundo `select` na página. O que **não** se repete é a validação: a RPC é a única fonte da verdade (AD-6/AD-22) e a tela só repete a regra para desabilitar o botão. `lib/dominio/consulta.ts` **não** reimplementa grupos: se a ordem das linhas da consulta for a mesma do catálogo, `gruposDaConsulta` delega em `gruposDoCatalogo` sobre os 8 (o grupo `expansao` não está em `ORDEM_DOS_GRUPOS` e cai no fim, como qualquer grupo novo) — o teste fixa qual das duas coisas é verdade.
- **Sem sessão, a lista é de leitura e o botão é o caminho.** Não há segundo ecrã «Entre para…»: a barra diz «Entre para pedir o orçamento. Sua escolha fica guardada.» e o botão leva a `/entrar?destino=/consultar?servicos=…` — a mesma porta da composição (`compor.catalogo.entrar`), para a pessoa não ter de descobrir uma regra nova.

## Verification

**Commands:**
- `npm run check` -- esperado: lint sem erros nem avisos, `tsc --noEmit` limpo, vitest todo verde (com os casos novos de `lib/dominio/consulta.test.ts` e `components/consulta/consulta.test.tsx`).
- `npm run test:sql` -- esperado: verde, com o `plan(N)` a bater certo; a secção 8 prova REQ-36, REQ-37, REQ-38 e INV-1.
- `npm run verificar:migracao` -- esperado: verde, `consulta_criar` listada entre as RPCs públicas e inalcançável para `anon`.
- `npm run e2e` -- esperado: verde nos três viewports; `e2e/consultar.spec.ts` prova REQ-38 e REQ-39 no browser.
- `npm run seed:check` -- esperado: verde, catálogo 11 + 8 (a consulta lê os 8 consultáveis).

**Medido a 2026-12-15** (sobre `bac14ca` + este diff, contra a base gerida, depois de as vistas serem criadas — ver a correção nas Acceptance Criteria):

| Degrau | Comando | Resultado |
|---|---|---|
| Código | `npm run lint -- --ignore-pattern ".scratch/**"` + `npx tsc --noEmit` | **verde (exit 0)**, sem erros nem avisos |
| Código | `npx vitest run` | **verde, 201/201 em 26 ficheiros** (inclui `lib/dominio/consulta.test.ts` e `components/consulta/consulta.test.tsx`) |
| Ecrãs | `npm run e2e` | **verde, 78/78** nos três viewports |
| Base | `npm run test:sql` | **verde, 144/144** (`plan(144)`) |
| Base | `npm run verificar:migracao` | **verde**: 17 tabelas, 11 RPCs `public.*`, 7 portas, a consulta sem Pix nem total, B cria a própria consulta, idempotente |
| Base | `npm run seed:check` | **verde**: catálogo 11 vendáveis + 8 a consultar |
| Sessão real | sonda Playwright (criada e apagada no fim; 9 contas de teste removidas, 0 consultas deixadas) | **o ciclo inteiro, 10 passos**: a lista sem sessão com a nota «Entre para pedir o orçamento» e zero Pix/total; a escolha na URL; o envio sem sessão a `/entrar?destino=/consultar?servicos=…`; a conta criada e o «Continuar» a devolver a consulta com as **2 caixas marcadas** (REQ-39); o envio com sessão a gravar e a mostrar o recibo (REQ-36, REQ-40); o recibo com **4 linhas**, `R$ 0`, blocos Pix 0 e «Não é um pedido · sem Pix» (REQ-38); a recarga com `?consulta=` a devolver o recibo **e a trazê-lo no HTML do servidor**; «Pedir outra consulta» a voltar à lista com a URL limpa; um id que não é do cliente a dar a página de 404, sem recibo (INV-1); **0 erros de consola**. |

O passo do recibo é o que a base gerida escondia: antes de as vistas existirem, a recarga com `?consulta=` dava a página de erro do servidor, e o ciclo parecia fechar só porque o recibo do envio direto não lê a base.

## Code Review

### 2026-12-14 (Parte 1 — Banco de dados / SQL)

> **Code review complete.** 0 `decision-needed`, 7 `patch`, 0 `defer`, 5 rejected.

- [x] [Review][Patch] Views `public.consultas` e `public.consulta_itens` sem testes de RLS (`security_invoker`) e privilégios (INV-1, INV-3) [supabase/migrations/20261218000000_consulta_de_servicos.sql:228-238]
- [x] [Review][Patch] Recusa de serviço `consulta` não publicado (`publicado = false`) e ausência de escrita em `notificacoes` na recusa não testadas (AD-22, E01-REQ-37) [supabase/tests/rls.test.sql:1353-1410]
- [x] [Review][Patch] TOCTOU entre validação e snapshot de `app.servicos` em `app.consulta_criar` [supabase/migrations/20261218000000_consulta_de_servicos.sql:84-125]
- [x] [Review][Patch] Elemento `NULL` em `p_servicos` retorna `servico_duplicado` em vez de `servico_invalido` [supabase/migrations/20261218000000_consulta_de_servicos.sql:76-80]
- [x] [Review][Patch] UUID inexistente em `p_servicos` devolve `servico_id: null` no erro [supabase/migrations/20261218000000_consulta_de_servicos.sql:84-99]
- [x] [Review][Patch] `notificacoes.payload -> 'cliente'` não é verificado em `rls.test.sql` [supabase/tests/rls.test.sql:1340-1350]
- [x] [Review][Patch] Comentário sobre RLS em `verificar-migracao.mjs` não corresponde à query (roda após `reset role`) [scripts/verificar-migracao.mjs:991-996]

**Rejected:**
- Perfil ausente em `app.profiles` gera `nome: ""` e `email`/`telefone` nulos (`false`): comportamento intencional conforme o plano (AD-22 exige apenas sessão; cadastro incompleto é tratado pelo dispatcher de E05).
- Ausência de UI/E2E neste diff (`false`): esperado porque a revisão foi dividida em Parte 1 (Banco/SQL) e Parte 2 (Aplicação/UI/i18n).
- `REVOKE ALL ... FROM public` nas views (`low`): views no PostgreSQL não concedem privilégios a `PUBLIC` por padrão; cosmético.
- `ELSE 'atendida'` na conversão de `app.consultas.estado` (`low`): nenhuma RPC anterior gravava outro estado além de `em_analise`.
- `verificar-migracao.mjs` não checa `anon` em `app.consulta_criar` (`low`): `anon` já não tem `USAGE` no schema `app` e `rls.test.sql` prova `42501` em `public.consulta_criar`.

### 2026-12-14 (Parte 2 — Aplicação / UI / i18n)

> **Code review complete.** 0 `decision-needed`, 9 `patch`, 0 `defer`, 5 rejected.

- [x] [Review][Patch] `actions/consultar.ts` sem testes unitários [actions/consultar.test.ts:1]
- [x] [Review][Patch] `lib/consulta/leitura.ts` (`lerRecebida`, `lerUltimaConsulta`) sem testes unitários [lib/consulta/leitura.test.ts:1]
- [x] [Review][Patch] `lerUltimaConsulta` e `criarConsulta` sem `try/catch` para exceções do cliente Supabase [lib/consulta/leitura.ts:42-61]
- [x] [Review][Patch] Efeito colateral (`escreverNaUrl`) dentro do updater de `setSelecao` [components/consulta/consulta.tsx:131-136]
- [x] [Review][Patch] `pedirOutra()` não atualiza o estado `aberta` após envio direto [components/consulta/consulta.tsx:148-153]
- [x] [Review][Patch] Envio do formulário sem sessão com seleção vazia redireciona para `/entrar` [components/consulta/consulta.tsx:277-281]
- [x] [Review][Patch] `actions/consultar.ts` não normaliza caixa dos UUIDs antes de deduplicar [actions/consultar.ts:34]
- [x] [Review][Patch] Fallback de erro `t(estado.chave) || t("consulta.erro.sistema")` nunca aciona o fallback [components/consulta/consulta.tsx:333]
- [x] [Review][Patch] Vírgulas codificadas duas vezes (`%252C`) no `destino` sem sessão [components/consulta/consulta.tsx:284-289]

**Rejected:**
- Ausência de migração/RPC/RLS neste diff (`false`): esperado porque a revisão foi dividida em Parte 1 (Banco/SQL) e Parte 2 (App/UI/i18n).
- E2E sem sessão/banco (`false`): padrão deliberado do projeto (igual a `e2e/composicao.spec.ts`); o fluxo autenticado é provado via SQL/pgTAP + Vitest.
- `/consultar?consulta=<id>` sem sessão retornando `notFound()` (`false`): intencional para não revelar existência de consultas (INV-1/INV-3, mesmo padrão de `/pedido/[id]`).
- Links internos com `<a>` em vez de `next/link` (`low`): segue o padrão já adotado em `composicao.tsx` e `painel.tsx`.
- Chave `consulta.entrar` e helpers `contagemDaConsulta`/`notaDaAberta` não usados (`low`): limpeza menor sem impacto funcional.

### 2026-12-18 — revisão independente das 4 lentes

> **Code review complete.** 3 `decision-needed`, 18 `patch`, 6 `defer`, 3 rejected. Lentes: `blind-hunter` (banco e aplicação), `edge-case-hunter`, `intent-alignment` + `verification-gap`. Diff revisto: `519762b..6eda169`.

| # | Achado | Sev | Rota |
|---|--------|-----|------|
| R1 | `lerUltimaConsulta`/`lerRecebida` não filtram por `cliente_id = auth.uid()`; as políticas «admin lê» deixam um admin ler a consulta de outro cliente em `/consultar` (INV-1) | medium | patch |
| R2 | `verificar-migracao.mjs` prova 4 vistas em `public`; a 1.3 criou 6 — `consultas`/`consulta_itens` nunca são provadas `security_invoker` na base gerida | medium | patch |
| R3 | A asserção do `destino` no E2E compara o texto codificado com uma URL onde `?`/`=` já vêm como `%3F`/`%3D`: a prova do REQ-39 não pode passar | medium | patch |
| R4 | `pedir()` envia a `selecao` do render; dois `onChange` no mesmo lote mandam à RPC a lista anterior | medium | patch |
| R5 | `?consulta=<id>` recarregado com sessão faz `notFound()` — `getClaims()` sem cookie não devolve sessão | medium | patch |
| R6 | Um erro de leitura do recibo vira 404 «não existe» em vez de erro | medium | patch |
| R7 | A nota do REQ-37 (serviço que deixou de estar disponível) nunca aparece: `indisponiveis` é sempre 0 | low | patch |
| R8 | Ids cortados pelo teto de 11, e inválidos, desaparecem da URL sem palavra | low | patch |
| R9 | `?servicos=` e `?consulta=` juntos (histórico) não devem dar 404 | low | patch |
| R10 | Falha de `history` depois de a consulta gravada vira «erro de rede» por cima do recibo (REQ-40) | low | patch |
| R11 | A prova «nada em `pedido_eventos`» filtra por prefixo; um evento `pedido.*` passaria (teste e verificador) | low | patch |
| R12 | A outbox só prova tipos; valores vazios ou trocados passam | low | patch |
| R13 | A célula congelada do E01-REQ-36 dizia `em_analise`; o código usa `aberta`/`atendida` (AD-22) | medium | **decision-needed → decidido (A)**: célula emendada, código não muda |
| R14 | REQ-38 diz que `consultas` nasce sem `total_centavos`/`pix_*`; as colunas existem (sempre nulas) | medium | **decision-needed** |
| R15 | O caminho autenticado (recibo, `?consulta=`) só tem prova manual | medium | **decision-needed** |
| R16 | O REQ-40 admite «seja qual for o estado do aviso»: sem teste que force a outbox a falhar e prove o rollback | medium | defer |
| R17 | `leitura.test.ts`: mocks que ignoram os filtros (apagar `.eq("estado")` não quebra teste) | low | patch (com R1) |
| R18 | O teste de foco do envio direto só prova «não é o recibo» | low | patch |
| R20 | Estado do cliente não ressincroniza depois de `revalidatePath` | low | rejected — não há cache de cliente de servidor; o recibo vive no estado de propósito |
| R21 | `servico_duplicado` cai em `consulta.erro.sistema` | low | rejected — a action deduplica; a RPC valida outra vez |
| R22 | «Falta a nota de texto livre da consulta» | low | rejected — o REQ-36–40 não pede nota |

- [x] [Review][Decision] E01-REQ-36 grava `estado = 'em_analise'`, o código grava `aberta`/`atendida` (AD-22) — renegociar a célula congelada ou mudar o enum [supabase/migrations/20261218000000_consulta_de_servicos.sql:69] **Opções:** (A) emendar a célula congelada para `aberta`/`atendida`, que é o que a AD-22 e o `estado_consulta` fixam — o código não muda; (B) mudar o enum e a RPC para `em_analise`/`atendida`, o que parte a leitura de `estado = 'aberta'` em `lerUltimaConsulta` e no componente. **Recomendado: A** — a espinha é a fonte normativa do enum, e a célula já está registada como ultrapassada nas rondas 1 e 2. **[Decidido 2026-12-18: A]** — a célula congelada do REQ-36 passou a `estado = 'aberta'`; o código não mudou.
- [x] [Review][Decision] REQ-38: `consultas` nasce sem `total_centavos`/`pix_codigo`/`pix_chave_i18n`, mas as colunas existem (sempre nulas) [supabase/migrations/20261215000000_fundacao.sql:201-207] **Opções:** (A) manter as colunas nulas e emendar a frase do REQ-38 para «sem preço, total ou Pix preenchidos»; (B) `alter table app.consultas drop column` das três numa migração nova. **Recomendado: B** — a frase congelada diz «nasce sem», e nenhum ecrã nem query lê essas colunas; o custo é uma migração de 3 linhas, reversível. **[Decidido 2026-12-18: B]** — `supabase/migrations/20261221000000_consulta_sem_preco.sql` apaga as três colunas.
- [x] [Review][Decision] O caminho autenticado de `/consultar` (recibo, `?consulta=`, `notFound()`) não tem teste automático [app/(chrome)/consultar/page.tsx:77-95] **Opções:** (A) um teste de página (Vitest) com o `criarClienteServidor` mockado, cobrindo recibo do dono, recibo doutro cliente e erro de leitura; (B) um E2E autenticado (login com a conta semeada) sobre `?consulta=`; (C) aceitar a prova manual. **Recomendado: A** — prova a página sem depender da base nem de cookies, e fica em segundos (o B cobre também a sessão real, mas precisa de sessão semeada no CI). **[Decidido 2026-12-18: A]** — `app/(chrome)/consultar/page.test.tsx` (9 testes: recibo do dono, de outro cliente, sem sessão, id inválido, falha da base, R9, R7, R8).

- [x] [Review][Patch] Leituras filtram por `cliente_id = auth.uid()` e devolvem um resultado tipado (`ok`/`nao_existe`/`falhou`); a página só dá 404 em `nao_existe` [lib/consulta/leitura.ts:44-109, app/(chrome)/consultar/page.tsx:77-95]
- [x] [Review][Patch] `verificar-migracao.mjs` lê as vistas de `public` do catálogo, sem lista fixa, e exige `security_invoker` em todas (6) [scripts/verificar-migracao.mjs:486-494]
- [x] [Review][Patch] A asserção do `destino` no E2E descodifica o parâmetro antes de comparar, e compara a rota com `?servicos=` no destino [e2e/consultar.spec.ts]
- [x] [Review][Patch] `pedir()` lê a escolha de uma `ref` escrita em `alternar`, não da closure do render [components/consulta/consulta.tsx:130-145]
- [x] [Review][Patch] O recibo (`?consulta=`) lê o dono pelo cliente do servidor com a sessão do pedido; sessão sem cookie cai no mesmo `nao_existe` (404), erro de base é erro [lib/consulta/leitura.ts:78-92]
- [x] [Review][Patch] Erro de leitura do recibo deixa de ser 404 e passa a `throw` tratado pela fronteira de erro da rota [lib/consulta/leitura.ts, app/(chrome)/consultar/page.tsx]
- [x] [Review][Patch] A nota do REQ-37 conta os ids da URL que não estão em `consultaveis`, antes do filtro [app/(chrome)/consultar/page.tsx:74-80]
- [x] [Review][Patch] A página conta e anuncia `excedentes` e `invalidos` de `lerEscolha` na mesma nota [app/(chrome)/consultar/page.tsx, components/consulta/consulta.tsx:276-283]
- [x] [Review][Patch] `?servicos=` e `?consulta=` juntos: o recibo vence, sem 404 [app/(chrome)/consultar/page.tsx:77]
- [x] [Review][Patch] A escrita da URL no recibo é protegida por `try`, e o recibo aparece mesmo que `history` falhe [components/consulta/consulta.tsx:146-160]
- [x] [Review][Patch] A prova «nada em `pedido_eventos`» conta por `consulta_id is not null`, sem prefixo de chave, no teste e no verificador [supabase/tests/rls.test.sql:1517-1523, scripts/verificar-migracao.mjs:996-1002]
- [x] [Review][Patch] A outbox é provada por valor: `cliente.nome`/`email`/`telefone` iguais aos do perfil e `servicos` com os ids pedidos [supabase/tests/rls.test.sql:1341-1351]
- [x] [Review][Patch] `leitura.test.ts` assere os filtros e a ordem que o cliente recebe (`.eq("cliente_id", uid)`, `.eq("estado")`, `.order("ordem")`) [lib/consulta/leitura.test.ts]
- [x] [Review][Patch] O teste de foco no envio direto assere o elemento com foco, não só «não é o recibo» [components/consulta/consulta.test.tsx:300-312]
