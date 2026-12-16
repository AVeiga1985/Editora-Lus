---
title: 'A composição e o Pix — simulação, criação, cancelamento, aviso de pagamento e comprovante'
type: feature
ticket: '2'
created: '2026-12-13'
status: done
baseline_revision: 'b253e3262896023e61a87a77b76c8610410fe25c'
route: 'full'
route_source: 'auto'
risk: 'high'
review: 'quick'
review_source: 'pinned'
lenses_ran: 'quick'
review_loop_iteration: 2
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md

---


<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-10..24, E01-REQ-41, E01-REQ-42, E01-REQ-51..53 · INV-1, INV-2, INV-3, INV-8 · OKR-3, OKR-4 (AD-2, AD-6, AD-19, AD-20)

**Problem:** A base tem o modelo do pedido mas nenhuma RPC de pedido, e o cliente não tem onde compor, criar, pagar por Pix, avisar o pagamento nem cancelar. Sem isto o E01 não fecha o caminho do dinheiro e o E05/E02/E03/E04 não têm pedido onde pousar.

**Approach:** Uma migração nova acrescenta `pedido_simular`, `pedido_criar`, `pedido_cancelar` e o aviso de pagamento (+ as tabelas de configuração que faltam), e a aplicação ganha a composição em `/entrar` (catálogo público, escolha na URL, total do servidor), a ficha do pedido com Pix, o total divergente, o cancelamento, `/pedido/{id}` e o anexo do comprovante direto ao Storage com URL assinada.

## Boundaries & Constraints

**Always:**
- INV-1/INV-2/INV-3 — o cliente lê e escreve só as linhas dos seus pedidos; as RPCs comparam `cliente_id = auth.uid()`; um cliente a cancelar o pedido de outro recebe recusa.
- INV-8 — nada nesta história expurga; o comprovante e o pagamento confirmado nunca são apagados por esta via.
- AD-6/AD-19 — toda a escrita passa por RPC `security definer`; `pedido_criar` relê `PRECO_CENTAVOS` e cada `servico_id` em `servicos` e recusa qualquer valor do browser; depois da criação itens e total são imutáveis.
- AD-2/AD-20 — `estado` só muda dentro da RPC, que escreve uma linha em `pedido_eventos`; `pedido_cancelar` recusa quando `pagamento_confirmado_em` não é nulo.
- O **Pix** é dado, não calculado: a chave, o nome e o banco vivem em `app.configuracao` (semeados do `.env.local` na primeira aplicação), o BR Code com valor é montado no servidor e o browser nunca soma.

**Decidido no party mode (2026-12-13), vinculante para o construtor:**
1. **Fonte da verdade do Pix.** O `.env.local` semeia `app.configuracao` uma vez; a partir daí a base é a fonte canónica. `pedidos.pix_codigo` nasce **nullable** no `INSERT` de `pedido_criar` e é montado e atualizado pelo servidor (`lib/pix/brcode.ts`) logo a seguir ao insert, na mesma operação.
2. **`/entrar` com pedido pendente.** Com sessão e um pedido pendente, a entrada salta a composição e abre direto na ficha do pedido (momento 2), com a opção de cancelar.
3. **Falha do upload do comprovante (REQ-51).** Não bloqueia o aviso — o pedido fica `em_analise` — mas o ecrã mostra um aviso explícito para o cliente reenviar o anexo.
4. **Pacotes (REQ-23).** A migração cria `app.servico_pacote_itens (pacote_id, servico_id)`; a deduplicação dos serviços que um pacote agrupa declara-se na base, não se repete no componente.
5. **`total_divergente` (REQ-18).** Vive apenas no estado da resposta de `pedido_criar`; num reload, `/entrar` mostra o valor gravado.
6. **`verificar-migracao.mjs` e `/pedido/{id}`.** As quatro RPCs novas entram na lista fixa do script; `/pedido/{id}` responde `notFound()` (404) quando o pedido não existe ou não é do cliente.

**Never:**
- Confirmar o pagamento (`pagamento_confirmado_em`), o link de acesso, o painel do admin, a consulta (`/consultar`, `consulta_criar`) — E05 e a história 1.3; a lista `/pedidos` completa.
- Soma, preço ou total calculados no browser; Pix com o valor simulado; `insert`/`update` diretos em `pedidos`/`pedido_itens` com a chave anon.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| REQ-10 | catálogo sem sessão | `/entrar` anónimo | nome, descrição e preço dos 11 vendáveis; nenhum da secção `consulta` | leitura anónima de `servicos` com `publicado` |
| REQ-11 | marcar 3 itens | caixas | `?servicos=` e `?livro=0` mudam; `pedidos`/`pedido_itens` com 0 linhas novas | ids desconhecidos saem com nota |
| REQ-12 | acrescentar e retirar | clique | total `pedido_simular` com selo "calculado no servidor · {hora}" | `simulacao_falhou` mantém o último |
| REQ-13 | desmarcar tudo | base e serviços | R$ 0,00, «Criar pedido» desabilitado com motivo | nenhuma RPC chamada |
| REQ-14 | `servico_id` da consulta | simular/criar | a resposta não o traz e o total não o soma | descartado na leitura da URL |
| REQ-15 | serviço saiu | criar | `servico_indisponivel`, nome do serviço, total recalculado, nenhum pedido | `*_unavailable` com `nome` na resposta |
| REQ-16 | criar com base + 2 serviços | «Criar pedido e ver o Pix» | 1 `pedidos`, 2 `pedido_itens`, total = base relida + itens relidos, `pix_codigo` gravado | RPC falhou → composição volta |
| REQ-17 | ler o bloco Pix | pedido criado | valor = `valor_total_centavos` gravado; a página lê o código da base, nunca o simulado | — |
| REQ-18 | total gravado ≠ ecrã | criar | passo `total_divergente` na resposta de `pedido_criar`, com «Seguir» e «Cancelar»; reload mostra o gravado | foco no título |
| REQ-19 | segundo pedido pendente | criar outra vez, ou abrir `/entrar` com o pendente | o índice parcial recusa a segunda linha e a entrada abre na ficha do pedido existente | `*_pending_order` |
| REQ-20 | aviso | «Já fiz o pagamento» | `em_analise`, 1 linha em `pedido_eventos`, `pagamento_solicitado_em` em UTC | erro → nada muda |
| REQ-21 | cancelar | pedido sem confirmação | `cancelado`, itens e total mantidos | — |
| REQ-22 | cancelar pedido pago | RPC | recusa, pedido inalterado | `*_payment_confirmed` |
| REQ-23 | pacote | 2 serviços + pacote | soma a linha do pacote, não os serviços que ele agrupa (`servico_pacote_itens`) | — |
| REQ-41/42 | datas | criar e avisar | `criado_em` e `pagamento_solicitado_em` em UTC | — |
| REQ-51 | anexar PDF 2 MB | antes do aviso | objeto em `comprovantes/{pedido_id}/comprovante/uuid.pdf`, 1 linha em `arquivos`; o comprovante é relido pelo cliente; o ficheiro não passa pelo servidor | falha de upload não bloqueia o aviso, mas o ecrã pede o reenvio do anexo |
| REQ-52 | aviso sem anexo | «Já fiz o pagamento» sem ficheiro | pedido `em_analise`, nenhum `arquivos.tipo = comprovante`, sem aviso de erro | — |
| REQ-53 | `.docx` / PDF 12 MB | escolher ficheiro | recusa com motivo por escrito, aviso continua disponível | validação antes de pedir URL |

## Code Map
- `lib/env.ts` → `PIX_KEY`, `PIX_NOME`, `PIX_BANCO` e `PRECO_CENTAVOS` (todos opcionais; sem eles `configuracao_semear` responde `dados_invalidos` e a composição fecha). `lib/i18n/pt.ts` já tem `compor.*` e `pedido.*` (incluindo `pedido.pix.*`). `lib/auth/guarda.ts` (`guardaDeConta`, `sessaoDoPedido`), `lib/auth/destino.ts` (`exigeSessao` já tem `/pedido/…`). `app/(chrome)/entrar/page.tsx`, `components/entrada/*` — a composição entra abaixo do `conta-ok`.
- `scripts/seed-admin.mjs` (`npm run seed`) — semeia também `app.configuracao` a partir do `.env.local` (`PIX_KEY`, `PIX_NOME`, `PIX_BANCO`, `PRECO_CENTAVOS`); depois disso a base é a fonte canónica (decisão 1).
- `supabase/migrations/20261215000000_fundacao.sql` (1401 l.) — **não editar**. Enum `app.estado_pedido` = `pendente|em_analise|em_producao|concluido|cancelado`; `app.pedidos` (L151): `cliente_id`, `numero`, `valor_base_centavos`, `valor_total_centavos`, `pix_codigo`, `pix_chave_i18n`, `pagamento_solicitado_em`, `pagamento_confirmado_em`, `cancelado_em`. `app.servicos` (L129): `secao` (`catalogo|consulta`), `nome_chave`, `grupo_chave`, `descricao_chave`, `valor_centavos`, `prazo_horas`, `ordem`, `publicado`. `app.pedido_eventos` (L324): `pedido_id`, `chave_i18n`, `autor_id`. `app.arquivos` (L258): `caminho_storage`, `nome_storage` (casa com `storage.objects.name`), `tipo`, `formato`, `tamanho_bytes`. RPC `app.perfil_*` (L475/L521) é o padrão `security definer set search_path = ''` + wrapper `public.*` invoker; `app.normalizar_telefone` é o padrão de erro `{ok,codigo,chave_i18n}`. Semente L1374 (19 linhas, só com `servicos` vazia).
- `supabase/migrations/20261216000000_portas_de_servico.sql` — padrão de porta só `service_role`; **não** serve para o cliente chamar.
- `supabase/tests/rls.test.sql` (498 l., `plan(54)`, chaves estrangeiras L41–61) — fixture de 3 contas com pedidos inseridos diretamente; novos asserts em secção própria.
- `scripts/seed-admin.mjs` (`npm run seed`) — passa a semear também `app.configuracao` a partir do `.env.local` (`PIX_KEY`, `PIX_NOME`, `PIX_BANCO`, `PRECO_CENTAVOS`); depois disso a base é a fonte canónica (decisão 1).
- `npm run seed` — expected: a base ganha `pix_chave`/`pix_nome`/`pix_banco` e `preco_centavos` em `app.configuracao` a partir do `.env.local`; depois disso a base é a fonte canónica (decisão 1).
- `scripts/seed-admin.mjs` (`npm run seed`) — passa a semear também `app.configuracao` a partir de `.env.local` (`PIX_KEY`, `PIX_NOME`, `PIX_BANCO`, `PRECO_CENTAVOS`); depois disso a base é a fonte canónica (decisão 1).
- `lib/env.ts` → `PIX_KEY`, `PIX_NOME`, `PIX_BANCO` e `PRECO_CENTAVOS` (todos opcionais; sem eles `configuracao_semear` responde `dados_invalidos` e a composição fecha). `lib/i18n/pt.ts` já tem `compor.*` e `pedido.*`. `lib/auth/guarda.ts` (`guardaDeConta`, `sessaoDoPedido`), `lib/auth/destino.ts` (`exigeSessao` já tem `/pedido/…`). `app/(chrome)/entrar/page.tsx` e `components/entrada/*` recebem a composição abaixo do `conta-ok`.
- `scripts/seed-admin.mjs` (`npm run seed`) — semeia também `app.configuracao` a partir do `.env.local` (`PIX_KEY`, `PIX_NOME`, `PIX_BANCO`, `PRECO_CENTAVOS`); depois disso a base é a fonte canónica (decisão 1).
- `lib/supabase/server.ts` (`criarClienteServidor`, `comSessao`), `lib/supabase/admin.ts` (service role, só servidor) — é o único caminho para o Storage e para as leituras de `app.*`.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/<novo>.sql` — esquema do dinheiro: `app.configuracao` (`preco_centavos`, `pix_chave`, `pix_nome`, `pix_banco`), `app.servico_pacote_itens (pacote_id, servico_id)` para a deduplicação declarativa (REQ-23, decisão 4), `pedidos.pix_codigo` nullable e preenchido pelo servidor logo depois (decisão 1), o índice parcial único `(cliente_id) where estado = 'pendente'` (REQ-19), a política de leitura do comprovante em `storage.objects`, e as RPCs + wrappers `public.*`.
- `lib/env.ts` → `PIX_KEY`, `PIX_NOME`, `PIX_BANCO` e `PRECO_CENTAVOS` (todos opcionais; sem elas `configuracao_semear` responde `dados_invalidos` e a composição fecha). `lib/i18n/pt.ts` já tem `compor.*` e `pedido.*` (incluindo `pedido.pix.*`). `lib/auth/guarda.ts` (`guardaDeConta`, `sessaoDoPedido`), `lib/auth/destino.ts` (`exigeSessao` já tem `/pedido/…`). `app/(chrome)/entrar/page.tsx`, `components/entrada/*` — a composição entra abaixo do `conta-ok`.
- `scripts/seed-admin.mjs` (`npm run seed`) — semeia também `app.configuracao` a partir do `.env.local` (`PIX_KEY`, `PIX_NOME`, `PIX_BANCO`, `PRECO_CENTAVOS`); depois disso a base é a fonte canónica (decisão 1).
- [x] `scripts/verificar-migracao.mjs` — as quatro RPCs na lista fixa das públicas (decisão 6, REQ-14..22). `supabase/tests/rls.test.sql` — pgTAP só das regras da base: B cancela o pedido de A (recusa), `pedido_pendente_existente` com o fixture, cancelamento recusado com `pagamento_confirmado_em`, aviso sem comprovante passa a `em_analise` + evento, anónimo não executa nenhuma; subir `plan(N)`.
- [x] `lib/dominio/pedido.ts`, `lib/dominio/catalogo.ts`, `lib/pix/brcode.ts` (NOVO) — `Estado`, `SecaoServico`, `Composicao`, `Pix`; agrupar os vendáveis por `grupo_chave` e ler/validar `?servicos`/`?livro` puro e testável (REQ-11, REQ-14); o BR Code (EMV, CRC16) com o total gravado, montado no servidor (decisão 1).
- [x] `actions/compor.ts` (NOVO) — `simularComposicao`, `criarPedido` (`{ok, composicao | pedido}`, `codigo`), `cancelarPedido`; `actions/pagamento.ts` (NOVO) — URL assinada de upload (validar MIME/tamanho, REQ-51/53), `registarComprovante`, `avisarPagamento`; usam `comSessao` + wrappers, `revalidatePath`.
- [x] `app/(chrome)/entrar/page.tsx`, `components/compor/*` (NOVO) — catálogo na composição, linhas `servico-item`, `total-parcial` com estados, `total-divergente`, `conta-ok`, botão «Criar pedido e ver o Pix»; com um pedido `pendente` a entrada abre **na própria ficha do Momento 2, montada ali** (`ComposicaoCongelada` + `BlocoPix` + o painel com o aviso e o cancelamento), e não num atalho para `/pedido/{id}` (decisão 2, REQ-10..19, REQ-23). A recusa `servico_indisponivel` mostra o `total_centavos` recalculado que a RPC devolve (REQ-15), e «Cancelar este pedido» no passo da divergência cancela de facto (REQ-18).
- [x] `components/pedido/*` (NOVO) — ficha do pedido, Pix, `pix-code`, `copy-button` (`command`/`commandfor` + fallback), campo e reenvio do comprovante, aviso; `app/(chrome)/pedido/[id]/page.tsx` (NOVO) com composição congelada, `notFound()` para pedido inexistente ou de outro dono (decisão 6, REQ-17, REQ-20..22, REQ-41/42, REQ-51..53). Os botões de avisar e cancelar seguem `podeAvisarPagamento`/`podeCancelar` do domínio (AD-2, AD-20) — nunca um estado reescrito no componente; o `BlocoPix` só aparece enquanto o pedido é pagável (`pendente`); o aviso não escreve estado nenhum antes de o servidor validar o comprovante; o BR Code que o servidor não conseguiu gravar não é mostrado.
- [x] `lib/i18n/{pt,en,es}.ts` + `lib/i18n/index.ts` — chaves faltantes (divergência do total, `servico_indisponivel`, aviso, comprovante), e a verificação `textos.test.ts`; `app/globals.css` — `.m-servico`, `.m-total`, `.m-ficha`, `.m-pix`, `.m-pix-code`, `.m-tag`, `.m-copy`, `tabular-nums`.
- [x] Testes sem base — `lib/dominio/catalogo.test.ts` (leitura da URL, REQ-11/14), `lib/pix/brcode.test.ts` (CRC e formato EMV), `components/compor/*.test.tsx` (jsdom, actions simuladas: REQ-12/13/17/18/53), `e2e/composicao.spec.ts` (R$ 147,90 → R$ 341,90, desmarcar → só serviços, vazio desabilita, escolha sobrevive ao recarregar) nos três viewports (REQ-10..19).

**Acceptance Criteria:**
- REQ-10: WHEN um visitante sem sessão abre a entrada, the system shall mostrar nome, descrição e preço de cada um dos 11 serviços vendáveis e nenhum da secção de consulta.
- REQ-11: WHEN o cliente marca ou desmarca um item, the system shall refletir a escolha em `?servicos=`/`?livro=0` sem criar linha em `pedidos` nem em `pedido_itens`.
- REQ-12: WHEN a escolha muda, the system shall mostrar apenas o total devolvido por `pedido_simular`, com o selo "calculado no servidor · {hora}".
- REQ-13: IF a criação do livro e todos os serviços estiverem desmarcados, THEN the system shall mostrar R$ 0,00 e desabilitar «Criar pedido» com o motivo escrito e ligado ao botão.
- REQ-15: IF um serviço escolhido sair do catálogo antes da criação, THEN the system shall nomeá-lo, recalcular o total e não criar pedido.
- REQ-16: WHEN o cliente confirma a composição, the system shall criar um pedido com os preços relidos do catálogo e o total congelado.
- REQ-17: WHEN o pedido é criado, the system shall mostrar no bloco Pix o `valor_total_centavos` gravado, nunca o simulado.
- REQ-18: IF o total gravado diferir do que estava no ecrã, THEN the system shall mostrar o valor gravado com «Seguir com este total» e «Cancelar este pedido».
- REQ-19: IF o cliente já tiver um pedido pendente, THEN the system shall mostrar esse pedido e não criar outro.
- REQ-20: WHEN o cliente confirma o aviso de pagamento, the system shall passar o pedido a `em_analise`, gravar a data em UTC e uma linha em `pedido_eventos`.
- REQ-21: WHEN o cliente cancela um pedido sem pagamento confirmado, the system shall passá-lo a `cancelado` mantendo itens e total.
- REQ-22: IF o pagamento já estiver confirmado, THEN the system shall recusar o cancelamento e manter o pedido inalterado.
- REQ-23: WHEN um pacote é escolhido ao lado de dois serviços, the system shall somar a linha do pacote uma vez e não os serviços que ele agrupa.
- REQ-51: WHEN o cliente confirma o aviso com um comprovante, the system shall enviá-lo ao bucket `comprovantes` por URL assinada, fora do servidor, e registá-lo em `arquivos`.
- REQ-52: IF o cliente confirmar o aviso sem anexo, THEN the system shall registar o aviso e deixar o pedido `em_analise` sem aviso de erro.
- REQ-53: IF o ficheiro não for PDF, JPG ou PNG, ou passar de 10 MB, THEN the system shall recusar o anexo e mostrar o motivo.
</frozen-after-approval>


## Implementation Notes

- **`lib/i18n/index.ts` deixou de importar `next/headers` no topo.** O `cookies()` passou a `await import("next/headers")` dentro de `idiomaDoPedido()`. O plano punha componentes de cliente (a composição) a ler `reais`, `horaDaEditora` e `chaveDoServico` deste módulo; com o import estático o build falhava com *"importing a module that depends on next/headers into a React Client Component"*. O comentário que já lá estava (porque o `server-only` quebrava o `actions/idioma.ts`) foi atualizado, e a função continua a funcionar em componentes de servidor e Server Actions.
- **URL e chave do Supabase descem por props, não por variáveis `NEXT_PUBLIC_*`.** O `.env.local` não tem nenhuma, e inventá-las sairia do que o plano fixa como factos de ambiente. `app/(chrome)/pedido/[id]/page.tsx` lê `env()` no servidor e passa `{ url, chave }` ao painel, que os entrega ao envio do comprovante.
- **O campo do comprovante fica montado depois do aviso, sem pedir licença ao estado do pedido.** Duas tentativas antes da certa: (1) `onAOcupacao` do campo a avisar o painel, e o painel a decidir pelo que o filho lhe dizia; (2) a mesma ideia com um `useState` no painel. Ambas partiam do mesmo erro — a montagem dependia de dois sítios a concordar. A regra passou a viver num só: o painel guarda `avisou` (o aviso desta visita deu `ok`) e mostra o campo enquanto `podeAvisarPagamento(pedido) || avisou`. `jaEnviado={avisou}` faz o rótulo dizer "enviar de novo" já na primeira linha depois do aviso. Sem isto, `avisar` passava o pedido a `em_analise`, o `fieldset` desmontava-se **a meio do envio** e o cliente nunca via "Comprovante enviado." nem "não seguiu" — um defeito real que os testes do painel apanharam, não um ajuste cosmético ao teste.
- **`BotaoDeCopia` decide o suporte a `command` num `useState` preguiçoso**, não num efeito: o `react-hooks/set-state-in-effect` do lint recusava o `setComandoNativo` dentro do `useEffect`.
- **`e2e/entrada.spec.ts` foi corrigido, não só acomodado.** O teste "a entrada não promete Pix antes da conta existir" proibia *qualquer* `R$` na página, o que a REQ-10 (catálogo com preços à vista para quem não tem conta) tornou falso por desenho. Passou a proibir o que continua proibido — o total (ver a nota seguinte), o botão «Criar pedido», o bloco Pix, o "copia e cola" e o botão de aviso.
- **O comprovante nunca subia (defeito apanhado na leitura do diff).** `lib/pedido/upload.ts` chamava `uploadToSignedUrl(signedUrl, token, file)`, mas a API do `@supabase/storage-js` quer o caminho relativo ao bucket — com o URL inteiro montava `comprovantes/https://…/object/upload/sign/comprovantes/…`. Passou a `uploadToSignedUrl(caminho, token, ficheiro, { contentType })`, e o teste do painel afirma agora o caminho e o token que seguem.
- **Sem sessão, `/entrar` não desenha total nenhum.** A primeira versão deixava o `R$ 0,00` de reserva à vista e dizia no teste de browser que era esse o valor de quem não entrou — um zero parado promete um preço que ninguém calculou, e quem não tem conta não pode pagar nada. A composição anónima passou a desenhar o catálogo com os preços de tabela e, no lugar do total, o caminho honesto («Entre na sua conta para ver o total e criar o pedido»). `e2e/entrada.spec.ts` e `e2e/composicao.spec.ts` afirmam a ausência de `[data-total]`.
- **A migração está aplicada na base gerida, ao contrário do que uma versão anterior desta nota dizia.** Medido a 2026-12-15: `npm run verificar-migracao` e `npm run test:sql` (144/144, com o `plan(144)`) falam com a base `cpofgqmkibkhulfmjrlm` e encontram as 17 tabelas, as 11 RPCs e as 7 portas; `npm run seed:check` devolve «Configuração: já semeada — o Pix gravado na base é 189…63.» e o catálogo de 11 vendáveis + 8 a consultar. A conclusão anterior partia de `npx supabase db push` a pedir `supabase link`, que só prova que este checkout não tem sessão de deploy — não que as migrações não subiram.
- **Dependência registada a 2026-12-15: cinco requisitos do congelado só fecham no browser quando a E07-S6 fechar.** O `status: done` desta história é verdadeiro para o que ela entrega — a composição, o total do servidor, a criação com o total congelado e o Pix do valor gravado, provados num browser e pela bateria abaixo — mas **REQ-19, REQ-21, REQ-51, REQ-52 e REQ-53 não ficaram provados num browser** e ficam dependentes de **E07-S6 «A composição depois do cadastro»** (E07-REQ-16 a E07-REQ-18), que é quem destranca o ciclo autenticado depois do cadastro. O que já existe sem browser: REQ-21 na secção de cancelamento do `rls.test.sql`; REQ-51 no contrato de `arquivos_registar` (secções 6–7 do `rls.test.sql`); REQ-52 e REQ-53 em `painel.test.tsx` e `campo-comprovante`. Os cinco voltam a esta história quando a S6 fechar: aí corre-se a sonda outra vez e a prova escreve-se aqui. A S6 está por último na ordem de build do E07 por razão administrativa e não de dependência, e a reordenação do E07 é decisão do dono do produto.
- **O ciclo autenticado correu num browser contra a base gerida (2026-12-15), e uma parte dele não fecha.** Com uma conta nova e o `npm run dev` de pé, a sonda provou, sem recarga: cadastro na própria entrada (`[data-conta-ok]`), catálogo anónimo com os onze vendáveis, total do servidor, criação do pedido (`[data-pedido-criado]` com `147,90` gravados) e o bloco Pix com o valor gravado. Não provou o resto: depois do cadastro, sem recarga, `[data-total]` fica em `compondo` com o selo «calculando» e o React comita o *chunk* da composição antiga, embora tenha recebido `inicial` com 14 790 ¢ — o mesmo documento pedido numa navegação inteira mostra `data-total="confirmado"` e «R$ 147,90». A sonda seguinte, já com o cookie, chegou à ficha do pendente e ao Pix, e o botão que clicou foi o «Já fiz o pagamento» do painel: parou ali. O defeito é do carregamento preguiçoso das páginas e passa por três rotas, por isso saiu desta história como **E07-S6 «A composição depois do cadastro»** (E07-REQ-16 a E07-REQ-18), junto do QR da 1.5; nada nele se tocou aqui.
- **`composicao-loader.tsx` deixa de recarregar a página depois de criar (`onCriado`).** A criação já desenha a ficha e o Pix no lugar da composição, e o pendente que `/entrar` passa a mostrar vem do servidor na visita seguinte (decisão 2); um `router.refresh()` a seguir à criação voltava a montar a composição **sem** a simulação que o servidor acabou de dar — um segundo desenho que esta história não ganha nada em provocar. O `onCriado` continua a existir em `composicao.tsx` e o teste do componente continua a afirmá-lo.
- **`supabase/tests/rls.test.sql` contava linhas que não são do fixture.** Com o ciclo autenticado a deixar um pedido na base gerida, «o admin vê os três pedidos» passou a ver quatro e a suíte ficou vermelha; o mesmo valia para os itens e para as revisões. As três verificações do admin passaram a contar só as linhas do cliente A e do cliente B, como o passo dos perfis já fazia, e o `plan(144)` não mudou.

## Review Triage Log

### Iteração 2 — revisão `quick` (revisor independente sobre o diff `b253e32…`, re-derivação)

Achados, um por linha, com o veredicto que a verificação deu. Ao contrário da iteração 1, **cada um foi confirmado no código antes de ser classificado**: a re-derivação mostrou que duas notas do plano ("o campo do comprovante já fica montado", "a verificação do e2e cobre") eram afirmações por escrever, não factos lidos.

1. **`components/pedido/ficha.tsx` L182 — o total aparece duas vezes.** `preencher(t("pedido.ficha.gravado_em"), { total: reais(...) })` sobre um texto que já traz `R$ {total}` (`lib/i18n/pt.ts` L230, `en.ts` L217, `es.ts` L219) desenha "R$ R$ 341,90 gravados em 17/12 · 09:24", em `/entrar`, em `/pedido/{id}` e no pedido criado. Verificado nas três línguas. **`medium`** — é a linha que diz quanto foi gravado, em três telas.
2. **`components/pedido/ficha.tsx` L130–178 — o bloco Pix não tem QR, e o UX exige três caminhos.** O `DESIGN.md` L170–171 e o `EXPERIENCE.md` L85/L166 pedem QR em coluna de 172px, chave, copia e cola e rodapé com favorecido e banco; o `BlocoPix` mostra a chave, o código e a frase "Escaneie no app do banco" sem imagem nenhuma (`package.json` sem gerador de QR, servidor sem imagem). Verificado. **`high`** — sem QR ficam dois caminhos e a frase promete um terceiro.
3. **`components/pedido/ficha.tsx` L184–187 — o rodapé do bloco Pix repete o total em vez de nomear o banco.** O `DESIGN.md` L170 diz "o valor não se repete no rodapé"; o rodapé desenha "R$ {total} gravados em {data}". Verificado. **`medium`** — diz duas vezes o mesmo número e nunca para que banco se paga.
4. **`supabase/migrations/20261217000000_composicao_e_pix.sql` L914–916 — a porta devolve `ok` e `ja_gravado` sem declarar a diferença.** `actions/compor.ts` L272 aceita ambos; um segundo código diferente do gravado devolve `ja_gravado` e o primeiro fica. Verificado — e o comportamento é o certo (decisão 1, REQ-17). **`low`** — falta o comentário, não a regra.
5. **`components/pedido/ficha.tsx` L183 — nada afirma a linha "gravados em".** Nem `painel.test.tsx` nem `composicao.test.tsx` a mencionam (varrido). Verificado. **`low`** — é o defeito (1) a passar despercebido.
6. **`components/compor/composicao.tsx` L288 — «Cancelar este pedido» não leva o foco ao botão que cancela.** O link vai para `/pedido/{id}#cancelar`, mas `app/(chrome)/pedido/[id]/page.tsx` não lê o fragmento e o painel desenha `id="cancelar"` sem efeito de foco nem de deslocamento. Verificado: o fragmento não tem consumidor. **`medium`** — a pessoa chega à página sem nada destacado.
7. **`components/pedido/painel.tsx` L97 — cancelar confirma-se com `window.confirm`.** O `EXPERIENCE.md` proíbe (L131/L135: dialog nativo, foco no botão destrutivo) e não existe `<dialog>` em `components/`. Verificado. **`medium`** — cancelar é irreversível.
8. **`components/pedido/painel.tsx` L165–177 — «Já fiz o pagamento» grava sem dialog de confirmação.** O `ux-epic-e01-entrar-e-pagar.md` L281 pede "Dialog com valor, número e comprovante; a linha do painel é gravada antes do n8n". Verificado: o botão chama `confirmarAviso()` direto. **`medium`** — o aviso dispara a fila do n8n.
9. **`components/pedido/ficha.tsx` L130–156 — a chave antes do código.** O `DESIGN.md` L170–172 pede "QR e chave/código" lado a lado e não fixa a ordem. **`false`** — o texto citado não diz o que o achado lhe atribui.
10. **`README.md` — a documentação de entrada.** Nem lida nem avaliada: o achado não cita linha nem afirmação. **`maybe-false`**; decidiria-o ler o `README` e ver se promete o que a história não entrega.
11. **`components/pedido/painel.tsx` L150–165 — o botão de aviso fica ativo a meio do envio.** `aEnviar` só é verdadeiro dentro de `confirmarAviso`, chamado pelo campo depois da escolha do ficheiro; durante o envio o botão fica ativo. Verificado. **`medium`** — o cliente vê um botão a prometer o que já está feito.
12. **`components/pedido/campo-comprovante.tsx` L109–122 — o comprovante recusado por pagamento confirmado diz "não seguiu".** `prepararComprovante` devolve `pedido_pagamento_confirmado` com `chave: "pedido.cancelar.recusado"` (`actions/pagamento.ts` L91–97) e o campo mapeia qualquer recusa não-ficheiro a `pedido.comprovante.falhou`. Verificado. **`medium`** — a pessoa reenvia para sempre um ficheiro que a base vai recusar, e vê uma frase sobre cancelamento.
13. **`components/pedido/painel.tsx` — o comportamento muda em teste.** Verificado: é o mesmo componente com uma prop (`jaEnviado={avisou}`), a regra que o plano fixou no KEEP. **`false`** — não há caminho de teste no componente.
14. **`app/globals.css` L580–640 — `.m-pix` sem as duas vias lado a lado.** O `DESIGN.md` L170 pede QR e chave/código a par (QR em 172px); o CSS desenha uma coluna e não tem `.m-qr`. Verificado. **`medium`** — num telemóvel a chave e o código ficam a três ecrãs de distância.
15. **Cartões de crédito, débito e Pix anunciados e não desenhados.** O `EXPERIENCE.md` L54 fala de "três vias de pagamento"; o texto que o achado cita para os cartões não apareceu. Verificado: a história só entrega Pix, e o congelado só traça o Pix. **`medium`** — o que o UX promete não se cumpre.
16. **`supabase/migrations/20261217000000_composicao_e_pix.sql` L1003 — `nome_storage` recebe o nome do ficheiro, não o caminho.** A `fundacao` L254–257 diz que `nome_storage` casa com `storage.objects.name` e a política compara-os por igualdade (L1356); a porta grava `regexp_replace(v_caminho, '^.*/', '')`, ou seja `uuid.pdf`. Verificado — a fixture do `rls.test.sql` L61–65 guarda o caminho inteiro, e nada re-lê a Storage depois de a porta gravar. **`high`** — a linha nunca casa com o objeto, e é essa comparação que impede escritas num pedido já pago.
17. **`actions/pagamento.ts` L159 — `tamanho_bytes` é o que o browser diz.** Vai de `ficha.size` para `arquivos_registar` depois de a porta já ter confirmado o objeto em `storage.objects` (migração L988–995). Verificado. **`medium`** — um metadado errado gravado como facto.
18. **`components/pedido/ficha.tsx` L174–177 — "o Pix é montado na próxima leitura" é falso.** `lerPedido` (`lib/pedido/leitura.ts` L84–89) só lê `pedido_resumo`; nada no caminho de leitura chama `montarOGravarPix`. Verificado. **`medium`** — o cliente fica com valor e chave sem código e sem saber.
19. **`components/pedido/painel.tsx` L51 — o painel guarda a `ficha` do primeiro desenho.** `useState(ficha)` e nada re-sincroniza com a prop depois de `router.refresh()`. Verificado. **`medium`** — um cancelamento na outra aba ou a confirmação da equipa deixa botões que a base já recusa, e sobrevive à recarga.
20. **`components/pedido/painel.tsx` L124–146 — `em_producao` e `concluido` não dizem nada.** Verificado: só a etiqueta. **`low`** — são estados do E05.
21. **`components/compor/composicao.tsx` L451 — a ponte `/consultar` dá 404.** Verificado: não há `app/consultar`, e o `Never` do congelado exclui `/consultar` desta história. **`medium`** — a composição oferece um caminho que não existe.
22. **`supabase/tests/rls.test.sql` L962–983 — o teste "não duas vezes" não isola a unicidade.** Verificado: as duas chamadas são idênticas, e é o caminho repetido que ele prova — cobertura estreita, não afirmação falsa. **`false`**.
23. **`supabase/migrations/20261217000000_composicao_e_pix.sql` L793–801 — `configuracao_semear` diz `ja_semeada` a uma linha pela metade.** Com `pix_chave` preenchida e `pix_nome`/`pix_banco` nulos, o ramo devolve `ja_semeada` antes de olhar ao resto, contra o comentário da própria porta ("já estava completa"); `configuracao_pix` devolve `pix_nome` nulo, `lib/pedido/leitura.ts` L158 faz `nome: ""` e o BR Code nasce sem favorecido. Verificado. **`high`** — a semente diz "está tudo" e `npm run seed` sai com 0.
24. **`supabase/migrations/20261217000000_composicao_e_pix.sql` L630–637 — o aviso a um pedido que não aguarda pagamento.** Verificado: `cancelado` sai antes, no ramo próprio, e `concluido` vai por `pedido_nao_aguarda_pagamento` (`ok: false`); o `ok: true` sem escrita é o de `em_analise`, que já tem a linha do primeiro aviso (AD-2). **`low`** — resta o comentário que promete escrever sempre.
25. **`supabase/tests/rls.test.sql` L29 — `plan(101)`.** Verificado: `npm run test:sql` corre 101 de 101. **`false`**.

### Agrupamento

Quatro raízes.

| Causa raiz | Membros | Veredicto mais alto |
|---|---|---|
| **R1 — o bloco Pix não tem os três caminhos que o UX exige** (QR, chave, copia e cola) e o rodapé mostra o que já está no topo | (2), (14), (3) | `high` |
| **R2 — a porta `arquivos_registar` não respeita o contrato da `fundacao`** (`nome_storage`, tamanho) | (16), (17) | `high` |
| **R3 — respostas de sucesso sem nada dentro** (`ja_semeada` a meio semear, comentário que promete sempre escrever) | (23), (24) | `high` |
| **R4 — a tela diz ao cliente o que já não é verdade** (total duplicado, «o Pix é montado na próxima leitura», sem verificação) | (1), (4), (5), (18) | `medium` |
| **Fora de grupo, `patch`** | (6), (11), (12), (19), (21) | `medium` |
| **Fora de grupo, `defer`** | (7)+(8) um só mecanismo, (10), (15), (20) | `medium` |
| **Rejeitados** | (9), (13), (22), (25) por refutação; (10) por não decidir-se | `false` |

### Routing

- **R1 → `intent_gap` sobre as "três vias de pagamento" do congelado.** O código cumpre o que o congelado traça (chave e copia e cola) e falha o que ele herda sem fixar (QR). A raiz está **dentro** do `<frozen-after-approval>`: re-derivar o código não a resolve, e as três telas do Pix ficam sem o terceiro caminho até o humano dizer se o QR entra nesta história — e, se entra, o servidor tem de o desenhar (nenhum gerador no `package.json`) ou a porta passa a devolver imagem. Fica em `defer` com essa pergunta escrita, porque a alternativa seria reverter código que já cumpre 23 dos 25 achados para decidir uma imagem.
- **R2 → `patch`**: (16) e (17) — a porta passa a gravar `storage.objects.name` e o tamanho que a Storage tem.
- **R3 → `patch`**: (23) exige a linha completa (ou atualiza o que falta) em vez de `ja_semeada`; (24) é um comentário.
- **R4 → `patch`**: (1)+(5), (4), (18).
- **`patch` fora de grupo**: (6), (11), (12), (19), (21).
- **`defer` fora de grupo**: (7)+(8) — um só mecanismo de confirmação de ações determinantes, para o humano decidir; (10), (15), (20).
- **Rejeitados**: (9), (13), (22), (25) por refutação; (10) por não decidir-se.

**Sem loopback:** nenhum achado obriga a re-derivar. As correções são pequenas e sem superfície pública, exceto a R1, que nenhuma emenda fora do congelado resolveria.

### Aplicação da iteração 2 e verificação (2026-12-13)

Cada item do routing, com o que ficou no código e a prova:

- **R2 (16)+(17) → aplicado.** A porta `arquivos_registar` lê agora o objeto em `storage.objects` (`o.name`, `o.metadata ->> 'size'`) e grava isso em `nome_storage`/`tamanho_bytes`; um caminho sem objeto devolve `objeto_ausente` (REQ-51). Prova: `rls.test.sql` — `nome_storage` casa com `storage.objects.name`, o tamanho é o do objeto (não o que o browser disse) e o caminho que não existe não se registra.
- **R3 (23) → aplicado.** `configuracao_semear` completa uma linha pela metade e só responde `ja_semeada` a uma linha **completa**; (24) é o comentário do aviso, corrigido. Prova: as duas verificações novas do semeio (linha pela metade completada, favorecido gravado sem a chave mudar).
- **R4 → aplicado.** (1)+(5): os textos `pedido.ficha.gravado_em` das três línguas já não trazem "R$" (o `reais()` o traz) e o novo `ficha.test.tsx` afirma a linha com **um** "R$" só. (4): o comentário da `pedido_pix_gravar` declara a diferença entre `ok` e `ja_gravado`. (18): a leitura monta o BR Code que a criação não gravou — as páginas chamam `montarOGravarPix` (exportada de `actions/compor.ts`) depois de `lerPedido`; a porta é idempotente (`ja_gravado`) e os comentários do `BlocoPix` dizem agora isto.
- **(6) → aplicado.** O painel lê `location.hash === "#cancelar"` à montagem e leva o foco e a rolagem ao botão que cancela (o fragmento não tinha consumidor — o botão só se desenha depois dos dados). Prova no `painel.test.tsx`.
- **(11) → aplicado.** O `CampoDoComprovante` publica cada mudança de estado por `onEstadoMudou` e o painel desativa o «Já fiz o pagamento» enquanto o comprovante sobe. Prova no `painel.test.tsx` (botão desabilitado a meio do envio, ativo depois).
- **(12) → aplicado.** `prepararComprovante` devolve a razão própria `pedido.comprovante.confirmado` (nova chave nas três línguas) e o campo mostra-a como recusa, em vez do "não seguiu" que pedia reenvio sem fim. Prova no `painel.test.tsx`.
- **(19) → aplicado.** O painel segue a ficha que a página traz: o padrão "adjust state when a prop changes" durante o render (sem efeito com `setState` depois do ecrã pronto). Prova no `painel.test.tsx` (rerender com ficha cancelada tira os botões).
- **(21) → aplicado.** A âncora `/consultar` saiu do bloco da ponte (não há rota nesta história — o `Never` do congelado); o texto explicativo ficou, a chave `compor.ponte.link` saiu das três línguas e do índice.
- **R1 (2)+(14)+(3) e defers (7)+(8), (10), (15), (20) → como ficaram no routing**, à espera da decisão do humano sobre o QR.
- **Dois flocos de teste apanhados a correr a bateria completa, e corrigidos:** `formulario.test.tsx` afirmava o aviso logo depois da chamada contar (o render podia atrasar-se com a suíte em paralelo) e passou a esperar pelo texto; os dois testes e2e do seletor de idioma esperavam a resposta da ação em 5 s sob carga e passaram a 15 s. Nenhum é da história — o de vitest floqueava também com as mudanças destoadas.

**Verificação da iteração 2 (2026-12-13, antes de a migração subir) — substituída pelos números de 2026-12-15 da secção `## Verification`.**


## Design Notes

- **A composição vive em `/entrar`, abaixo da linha `conta-ok`** (UX: três momentos na mesma página). A composição só monta depois de haver sessão e **nenhum pedido `pendente`**; com um pedido pendente, `/entrar` desenha o Momento 2 **ali mesmo** — `ComposicaoCongelada`, `BlocoPix` e o painel com «Já fiz o pagamento» e o cancelamento (decisão 2) — sem um atalho que obrigue a navegar. Sem sessão, os vendáveis aparecem com os preços de tabela e sem total (README: três momentos na mesma página até haver conta). `actions/compor.ts` e `actions/pagamento.ts` são o único ponto de contacto com as RPCs; os componentes são puros e recebem a resposta.

- **Uma migração nova, nunca editar a `fundacao`.** O esquema cresce por cima (AD-18): `app.configuracao` (`preco_centavos`, `pix_chave`, `pix_nome`, `pix_banco`, semeada do `.env.local` com omissão 14790), `app.servico_pacote_itens` (decisão 4), o índice parcial único `(cliente_id) where estado = 'pendente'` (REQ-19) e as quatro RPCs em `app` com wrappers `public.*` invoker. A semente dos serviços e o admin (`npm run seed:check` a 2026-12-13) ficam como estão.
- **`PRECO_CENTAVOS` vai à base na primeira migração** e passa a ser o valor canónico (decisão 1): `pedido_criar` relê `app.configuracao` e nunca o `.env`. Um pedido cancelado mantém itens e total (REQ-21).
- **O Pix é dado, não calculado.** `pedido_criar` insere com `pix_codigo` nulo e o servidor monta o BR Code (EMV, CRC16) para o total gravado, gravando-o logo a seguir na mesma operação; o browser só copia (decisão 1). `pix_chave_i18n` não entra: a chave vem de `app.configuracao` e o código já carrega o valor.
- **`total_divergente` vive no estado da resposta** de `pedido_criar` (decisão 5): um reload mostra o valor gravado, nunca o simulado. O passo (REQ-18) não cria um segundo pedido.
- **Comprovante e aviso.** O ficheiro vai direto ao Storage (`uploadToSignedUrl`) e o servidor regista-o em `arquivos`; uma falha de upload não impede o aviso, mas o ecrã mostra o aviso para reenviar o anexo (decisão 3, REQ-51/52).
- **`/entrar` com pedido pendente desenha o Momento 2 na entrada** (decisão 2), não um atalho; `/pedido/{id}` devolve 404 (`notFound()`) quando o pedido não existe ou não é do cliente (decisão 6).
- **`public.*` invoker por cima de `app.*` definer** é o único caminho porque `app` não está no PostgREST; `auth.uid()` é o do cliente e cada RPC valida o dono.

## Verification

**Dependência do browser (registada a 2026-12-15):** `status: done` para o que esta história entrega, com REQ-19, REQ-21, REQ-51, REQ-52 e REQ-53 provados só fora do browser. A prova no ecrã fica dependente da **E07-S6 «A composição depois do cadastro»**; quando ela fechar, os cinco correm outra vez numa sonda autenticada e o resultado escreve-se aqui.

**Commands** (medido a 2026-12-15 sobre `bac14ca` + o diff desta história, contra a base gerida `cpofgqmkibkhulfmjrlm`, com as cinco migrações aplicadas):

- `npm run lint` + `npx tsc --noEmit` — **verde (exit 0)**, sem erros nem avisos. Medido com `--ignore-pattern ".scratch/**"`: a pasta `.scratch/` está no `.gitignore` e cheia de sondas antigas em `.cjs` que o `require()` faz falhar o lint, sem que nada delas seja do produto. Sem essa exclusão o comando dá 16 erros, todos em `.scratch/*.cjs`.
- vitest — **verde, 201/201 em 26 ficheiros**. Os testes desta história são `catalogo.test.ts`, `pedido.test.ts`, `brcode.test.ts`, `composicao.test.tsx`, `painel.test.tsx`, `ficha.test.tsx`, `acoes` e `campo-comprovante`.
- `npm run build` — **verde**; `/entrar`, `/pedido/[id]`, `/perfil`, `/admin` e `/completar-cadastro` em Partial Prerender.
- `npm run e2e` — **verde, 78/78 nos três viewports** (1440, 1180, 390). `e2e/composicao.spec.ts` cobre REQ-10..13 sem sessão: o catálogo anónimo abre com grupos, linhas e preços, a base vem marcada e desativada, e a escolha na URL tem o caminho de recarga escrito no próprio teste. `e2e/entrada.spec.ts` proíbe ao anónimo o total, o «Criar pedido», a chave Pix e o «copia e cola».
- **O ciclo autenticado num browser (2026-12-15)** — parcial, e é a parte que fica registada em dívida. A sonda Playwright, corrida à mão contra a base gerida e depois apagada (não vive no repositório porque cria conta e pedido), provou sem recarga: o cadastro em `/entrar` (`[data-conta-ok]`), o total do servidor com `data-total="confirmado"`, «R$ 147,90» e o selo «calculado no servidor» (REQ-12 e INV-8), a composição sem vazio com o botão «Criar pedido e ver o Pix» ativo, a criação do pedido (`[data-pedido-criado]`, `[data-total-gravado]` com `147,90`) e o bloco Pix com `[data-pix-valor]` igual ao gravado (REQ-16, REQ-17). Não provou REQ-19, REQ-20, REQ-21, REQ-51, REQ-52 nem REQ-53 no browser, porque depois do cadastro o total fica preso em «compondo» até uma recarga: esse defeito é do carregamento das páginas e vive agora em **E07-S6** (E07-REQ-16 a E07-REQ-18), que é quem destranca estes requisitos. REQ-18 (total divergente) continua por provar à mão. REQ-20, REQ-22, REQ-51, REQ-52 e REQ-53 têm prova unitária (`painel.test.tsx`, `campo-comprovante`) e em `rls.test.sql`.
- `npm run test:sql` — **verde, 144/144** asserts (o `plan(144)` bate certo); aplica a migração numa transação e desfá-la. Corrigidas nesta verificação as três contagens do admin (pedidos, itens e revisões) que somavam linhas fora do fixture e ficavam vermelhas com um pedido real na base; o `plan` não mudou.
- `npm run verificar:migracao` — **verde**: 17 tabelas, 11 RPCs `public.*`, 7 portas, o cliente B não lê nem cancela o pedido do A (decisão 6), e reaplicar a migração e a semente não duplicam.
- `npm run seed:check` — **verde (exit 0)** e agora com a configuração **semeada**: *«Configuração: já semeada — o Pix gravado na base é 189…63. O .env.local já não a altera.»*, catálogo 11 vendáveis + 8 a consultar, admin `admin@gmail.com` com linha ativa em `app.admins`.
- **Limpeza:** as contas de teste que as sondas criaram (`prova12-*`, `diag12-*`, `sonda12-*`, `harm12-*`, `sessao12-*`) foram apagadas da base gerida; sobram a conta do admin e um pedido `pendente` que já lá estava antes desta verificação (`14d0c27b…`, 147,90 ¢), que não é desta sessão.
- **Nota de tamanho:** o plano ronda as 2 800 palavras (standard 1 600), por causa dos 21 requisitos em três camadas; o corte natural é separar `/pedido/[id]` e o comprovante numa história seguinte.


## Code Review

### 2026-12-13 (Grupo 1 — Base de dados, migração, testes SQL e scripts)

**Code review completo.** `0` `decision-needed`, `10` `patch`, `0` `defer`, `1` rejeitado.

- [x] [Review][Patch] `public.preco_centavos()` falha com `42501 permission denied` para `authenticated` [supabase/migrations/20261217000000_composicao_e_pix.sql:148]
- [x] [Review][Patch] `app.pedido_criar` soma sempre `v_preco` no ramo `servico_indisponivel`, mesmo com `p_inclui_criacao = false` [supabase/migrations/20261217000000_composicao_e_pix.sql:425]
- [x] [Review][Patch] `public.configuracao_semear` ignora `p_preco_centavos` numa base nova [supabase/migrations/20261217000000_composicao_e_pix.sql:813]
- [x] [Review][Patch] Deduplicação de pacotes exclui serviços válidos quando um `pacote_id` não publicado é passado [supabase/migrations/20261217000000_composicao_e_pix.sql:296]
- [x] [Review][Patch] `public.arquivos_registar` permite registar comprovante num pedido com `estado = 'cancelado'` [supabase/migrations/20261217000000_composicao_e_pix.sql:992]
- [x] [Review][Patch] `public.pedido_pix_gravar` lança exceção SQL em TLV malformado / overflow do campo 54 e não valida `length(v_resto) = 8` nem `estado = 'cancelado'` [supabase/migrations/20261217000000_composicao_e_pix.sql:902]
- [x] [Review][Patch] `app.pedido_criar` contorna `total_vazio` quando `p_inclui_criacao` é `NULL` e `p_servicos` está vazio [supabase/migrations/20261217000000_composicao_e_pix.sql:399]
- [x] [Review][Patch] `scripts/seed-admin.mjs` trata configuração Pix pela metade como já semeada e sai com sucesso quando faltam variáveis Pix em modo não-`--check` [scripts/seed-admin.mjs:51]
- [x] [Review][Patch] Lacunas de verificação em `rls.test.sql` (`preco_centavos()`, `servico_indisponivel`, `divergente = true`, preservação de itens/total no `pedido_cancelar`, política `SELECT` em `storage.objects`) [supabase/tests/rls.test.sql:29]
- [x] [Review][Patch] `public.arquivos_registar` sem validação defensiva de `metadata ->> 'size'` e limite de 10 MB em SQL [supabase/migrations/20261217000000_composicao_e_pix.sql:1010]

**Rejeitado:** `arquivos_caminho_idx` não-único vs `unique_violation` (`low` — nota de clareza sem defeito em runtime).

### 2026-12-13 (Grupo 2 — Domínio, Pix BR Code, Server Actions, leitura, upload e i18n)

**Code review completo.** `0` `decision-needed`, `13` `patch`, `0` `defer`, `0` rejeitados.

- [x] [Review][Patch] `montarOGravarPix` movida para `lib/pedido/pix.ts` (`server-only`) fora de `"use server"` [lib/pedido/pix.ts:1]
- [x] [Review][Patch] `montarOGravarPix` devolve `ficha` original quando `pedido_pix_gravar` falha com erro [lib/pedido/pix.ts:43]
- [x] [Review][Patch] `uploadToSignedUrl` não depende de sessão em `localStorage` (`@supabase/ssr`) [lib/pedido/upload.ts:37]
- [x] [Review][Patch] `montarBrcode` inclui o campo obrigatório `60` (`BRASIL`) [lib/pix/brcode.ts:135]
- [x] [Review][Patch] `lib/pix/brcode.test.ts` usa fixture sintética em vez de telefone real [lib/pix/brcode.test.ts:21]
- [x] [Review][Patch] `campoUtf8` valida `len > 99` (`RangeError`) e `lerBrcode` fatia por bytes UTF-8 [lib/pix/brcode.ts:61]
- [x] [Review][Patch] `actions/pagamento.ts` valida UUID em `pedidoId`, bloqueia `estado === "cancelado"` em `prepararComprovante` e rejeita travessia em `caminho` [actions/pagamento.ts:79]
- [x] [Review][Patch] `CHAVES_DO_PEDIDO` inclui `"pedido.comprovante.confirmado"` e `"entrar.erro.sessao"` [lib/i18n/index.ts:261]
- [x] [Review][Patch] `lerPedido` valida `pedidoId` como UUID antes de chamar `pedido_resumo` [lib/pedido/leitura.ts:86]
- [x] [Review][Patch] `avisarPagamento` guarda `if (!lido.ficha)` antes de devolver `ok: true` [actions/compor.ts:233]
- [x] [Review][Patch] `escreverEscolha` ignora `livro`/`servicos` antigos vindos em `outros` [lib/dominio/catalogo.ts:196]
- [x] [Review][Patch] `validarComprovante` exige `Number.isInteger(ficheiro.size)` e `pixDoAmbiente` faz `trim()` [lib/dominio/pedido.ts:172]
- [x] [Review][Patch] Testes unitários adicionados para `actions/compor.ts`, `actions/pagamento.ts` e `lib/pedido/upload.ts` [actions/compor.test.ts:1]

### 2026-12-13 (Grupo 3 — UI, páginas, estilos e testes E2E/componentes)

**Code review completo.** `0` `decision-needed`, `8` `patch`, `0` `defer`, `0` rejeitados.

- [x] [Review][Patch] Removido `tabIndex={-1}` do `<button id="cancelar">` para manter navegação por teclado (`Tab`) [components/pedido/painel.tsx:223]
- [x] [Review][Patch] `comprovanteEnviado` separado de `avisou` e `mostraComprovante` limitado a `podeAvisar || (avisou && pedido.estado === "em_analise")` [components/pedido/painel.tsx:64]
- [x] [Review][Patch] `CampoDoComprovante` interrompe com estado `"falhou"` quando `onAvisar()` devolve `false` [components/pedido/campo-comprovante.tsx:112]
- [x] [Review][Patch] `BotaoDeCopia` remove `command`/`commandfor` divergente entre SSR e cliente [components/pedido/botao-de-copia.tsx:26]
- [x] [Review][Patch] `Composicao` usa `useSyncExternalStore` para `horaDaEditora` sem hydration mismatch e mostra botão de recalcular sempre que `falhou` [components/compor/composicao.tsx:120]
- [x] [Review][Patch] `/pedido/[id]` mostra `pedido.aguardando.nota` apenas quando `ficha.estado === "pendente"` e usa `preencher()` no fallback [app/(chrome)/pedido/[id]/page.tsx:94]
- [x] [Review][Patch] `/entrar` só lê `lerPixDaBase()` e `credenciaisDoStorage()` com sessão e usa `preencher()` [app/(chrome)/entrar/page.tsx:128]
- [x] [Review][Patch] Removido `console.log` de `ficha.test.tsx`, corrigido teste em `e2e/composicao.spec.ts` e adicionado teste de recusa de cancelamento (REQ-22) em `painel.test.tsx` [components/pedido/painel.test.tsx:378]
