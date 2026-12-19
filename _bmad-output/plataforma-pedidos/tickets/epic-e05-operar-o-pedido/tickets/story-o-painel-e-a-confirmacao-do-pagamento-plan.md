---
title: 'O painel e a confirmação do pagamento'
type: feature
ticket: '1'
created: '2026-12-18'
status: in-progress
baseline_revision: 'b66d200a5f6be18e775edc00f9ee53c1cc059d48'
route: full
route_source: auto
risk: high
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-fila.html
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-papel.html
  - _bmad-output/formulario-blueprint-22-perguntas.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-01..E05-REQ-24, E05-REQ-40, E05-REQ-41, E05-REQ-46, E05-REQ-47, E05-REQ-48, E05-REQ-49, E05-REQ-50, E05-REQ-55, E05-REQ-59..E05-REQ-68, E05-REQ-70 (contrato SQL da costura, sem UI/action em S1) · INV-1, INV-2, INV-3, INV-4, INV-6, INV-7, INV-11, INV-12, INV-13 · OKR-1, OKR-2

**Problem:** O painel ainda é um placeholder do E01: o admin não tem primeiro acesso obrigatório, fila com os onze filtros, papel do pedido nem confirmação de pagamento com outbox/reenvio; e a base de E01 não tem `app.pedidos_operacao`, `app.fila_contagens`, os estados/datas que a operação lê nem as RPCs de confirmação/reenvio/senha.

**Approach:** Duas migrações aditivas: `20261222000000_operacao_estados.sql` (apenas `ALTER TYPE ... ADD VALUE IF NOT EXISTS` para os enums existentes, comitada em transação própria pelo harness antes do rollback) e `20261222000100_operacao.sql` (enum novo `tipo_aviso_atraso`, datas de marco, tabela própria de revisão de blueprint separada da `revisoes` de estrelas do E01, tabela `app.avisos_atraso_vistos_admin`, `arquivos`/`respostas` compatíveis com E02–E04, views `app.*` + espelhos `public.*`, RPCs `pedido_confirmar_pagamento`/`notificacao_reenviar`/`senha_alterada` + costuras de E05 por trás dos mesmos delegates, bucket/políticas, grants); guarda de admin no layout/rotas (primeiro acesso com reautenticação da senha atual, tela *Acesso negado* indo limpa para `/entrar` sem `?negado=1`, registo), dispatcher n8n `server-only` (`N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO`, `APP_URL`, payload fixo/10 s), Server Actions finas, e `/admin` trilha + tabela/cartão responsiva + papel (22 rótulos de `_bmad-output/formulario-blueprint-22-perguntas.md`) + dialog nativo nos padrões de `e05-fila.html`/`e05-papel.html`.

## Boundaries & Constraints

**Always:**
- INV-1/2/3 — RLS em todas as vistas (`security_invoker=true`), `app` não exposto; leituras do painel pela sessão do admin, serviços só onde AD-11 determina; nenhuma linha de outro cliente/consulta visível.
- INV-4 — toda rota `/admin*` fecha no guard de servidor antes de dados: sem papel → tela *Acesso negado* sem dados + linha em `app.acessos_negados` + redirecionamento limpo para `/entrar` (sem `?negado=1`); senha provisória (`senha_trocada_em` nulo) → `/admin/primeiro-acesso` (valida senha atual por reautenticação antes de `updateUser`); inactivo → negado + registo.
- INV-6/7 — todas as strings (incl. erros por código, estados vazios/erro, ARIA, `<title>`) nas três línguas em `lib/i18n`; nenhuma tradução em tempo de pedido; nenhuma mensagem crua da base na tela.
- INV-11/12/13 — prazos sempre derivados de datas gravadas na vista, nunca coluna/marcação; o tempo decorrido aparece como pílula ao lado da etapa; o item vencido mais antigo é nomeado.
- AD-3/AD-24/AD-25/AD-26/AD-27/AD-34 — situação só na vista; toda escrita por RPC `SECURITY DEFINER` que reconfirma `app.e_admin()`; confirmação grava estado/data/evento/outbox na mesma transação antes do n8n, em vários passos/atomizando; dispatcher com 10 s, header `Header-Auth-Editora-Lus`, só campos do fluxo, tel. E.164, nenhum segredo/comprovante/respostas no corpo/log/UI; comprovante só leitura.
- Todo objeto na migração é aditivo e idempotente (`if not exists`, `create or replace`, `add column if not exists`, `insert on conflict do nothing`, `alter type … add value` guardado); `npm run verificar:migracao` e `npm run test:sql` provam reaplicação e do-zero.

**Never:**
- Não criar UI/actions de upload de blueprint/livro, entregas, consultas, catálogo, administradores, perfil ou relatório (S2–S4); nada escreve no bucket `entregas` (S1); o painel nunca anexa/apaga comprovante.
- Não guardar `situacao`/atraso em coluna; não usar serviço nos Server Components; não pôr guard no `proxy.ts`; não expor `app` no PostgREST; não ler o corpo da resposta n8n nem registar header/segredo.
- Não implementar `relatorio_mensal`/`reclamacao_anotar`/`consulta_atender`/catálogo/admin (fora de S1), nem confundir `respostas` de briefing (E02) com as respostas de equipa de E01.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-40/41 | Primeiro acesso | Admin semeado (`senha_trocada_em` nulo) abre `/admin` ou qualquer rota; troca de senha válida (reautenticação da senha atual + nova >=10, repetida) | Redireciona a `/admin/primeiro-acesso`; reautentica senha atual antes de `updateUser`, grava data e `/admin` abre a fila | Senha atual inválida ou erro de validação em `role="alert"`; RPC `nao_admin` |
| E05-REQ-46 | Sem papel | Cliente comum abre `/admin` ou chama confirmação/reenvio | Tela *Acesso negado* sem dados + linha em `acessos_negados` + redirecionamento limpo para `/entrar` (sem `?negado=1`); RPC `nao_admin` | Negação nunca vira 500 se o registo falhar |
| E05-REQ-01/02/03/47/48/59 | Fila e filtros | Pedidos em 8 etapas + atrasos + cancelado; filtro escolhido | Onze filtros em 4 grupos com contagens separadas; linha mais antiga (último evento) no topo; colunas cliente/pedido/situação/valor/último evento/comprovante; nenhuma soma de totais | Vazio: frase do guia; erro: “Não conseguimos ler a fila. Tente outra vez.” |
| E05-REQ-04/05/60 | Contagens e cancelado | Pedido em atraso + outro filtro; pedido cancelado | Cada filtro a sua contagem; nunca total somado; cancelado visível com “não entrou” e sem ação de operação | — |
| E05-REQ-06/07/08/09/61/62/63/68 | Papel | Pedido confirmado com/sem comprovante, respostas enviadas, item vencido; clique abrir comprovante | Secções valor, comprovante (nome/peso/hora/abrir em nova aba ou “sem comprovante · pedir”), notificação, serviços com estado/data-limite da confirmação + pílula de atraso nomeada; 22 respostas; confirmar aceite sem comprovante; sem anexar/apagar | Comprovante em falta: frase; confirmação continua disponível; abrir assinado falha → aviso |
| E05-REQ-10/11/12/13/14 | Confirmação | Admin clica Confirmar pagamento; dialog; dois admins em simultâneo; não-admin | Dialog repete número, cliente e “Confirme após conferir o extrato”; RPC grava estado/data/evento/outbox e devolve `notificacao_id`; segundo recebe `estado_invalido` e sem nova notificação | `estado_invalido` traduzido; n8n nunca antes do commit |
| E05-REQ-15/16/17/18/19/20/21/64/65/66/67 | Aviso/reenvio | n8n 2xx, fora, 12 s, pendente há 11 min; reenvio de falhado/pendente >10 min/enviado | POST em `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO` só `fluxo`,`pedido{id,numero}`,`cliente{ nome,email,telefone:+55… }`,`link` (`APP_URL` + `/pedido/{numero}`); 2xx→enviado+data, falha/timeout→`falhou` com erro só código; pedido fica `confirmado`; pílula “enviado 09:24”/“na fila · reenviar”/“falhou · reenviar”; reenvio (`FOR UPDATE`) aceita `falhou` ou `pendente` >10 min, põe `pendente`, `tentativas + 1`, `atualizada_em = now()` sem nova linha | `notificacao_nao_falhou` para `enviada` ou `pendente` ≤10 min; header nunca mostrado/logado; sem corpo do comprovante |
| E05-REQ-22/23/24/55 | Atrasos | Respostas +25 h sem blueprint; aprovação +49 h sem livro; relógio avança | Filtros de atraso contam, pílulas com tempo ao lado da etapa, vistas recalculam sem campo novo | — |
| E05-REQ-49/50 | Línguas/erros | `lang=en`/`es`; RPC recusa | Trilha/fila/papel traduzidos; mensagem traduzida do código | Fallback de chave só se ausente, nunca texto cru |
| E05-REQ-70/10 | Registos blueprint (contrato SQL) | Registo de blueprint duas vezes (sem UI/action em S1) | Primeiro não muda situação; segundo `estado_invalido` | Recusa não grava nada |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261222000000_operacao_estados.sql` -- migração aditiva separada: **apenas** `ALTER TYPE ... ADD VALUE IF NOT EXISTS` para os enums existentes (`confirmado`,`respondendo`,`aguardando_blueprint`,`em_revisao`,`aprovado`; `blueprint`,`livro`), comitada em transação própria pelo harness antes do rollback.
- `supabase/migrations/20261222000100_operacao.sql` -- migração aditiva principal: enum novo `tipo_aviso_atraso`, colunas de datas em `pedidos`, tabela própria de revisão de blueprint (sem tocar na `revisoes` de estrelas do E01), `app.avisos_atraso_vistos_admin`, `admins.criado_por`, `arquivos.criado_por`, `respostas.pergunta_numero/texto` compatíveis, recursos de `notificacoes` (`atualizada_em`, `tentativas`, `evento`, `enviada_em`), buckets/políticas, índices, views `app.pedidos_operacao`/`app.fila_contagens` + espelhos `public.*`, RPCs `app.pedido_confirmar_pagamento`/`app.notificacao_reenviar`/`app.senha_alterada` + wrappers `public.*`, costuras de E05 mínimas, grants. Adaptar o modelo real de E01 sem alterar migrações antigas.
- `supabase/tests/rls.test.sql` -- estender contagem/plano e casos: vista/RLS admin, não-admin `nao_admin`, `acessos_negados`, `pedidos_operacao`/`fila_contagens`, confirmação/estado/outbox, concorrência `estado_invalido`, reenvio/`notificacao_nao_falhou`, atrasos deslocados, `arquivo_registar`/`item_entregar` costura; `supabase/tests/operacao.test.sql` (novo) se útil para carga de dados.
- `scripts/verificar-migracao.mjs` -- atualizar listas de vistas/RPCs públicas e aplicar `20261222000000_operacao_estados.sql` comitada em transação própria antes da transação com rollback de `20261222000100_operacao.sql`; `scripts/test-sql.mjs` continua a aplicar todas as migrações e com `--sem-migracoes` falha cedo se os novos rótulos de enum não existirem no banco.
- `lib/dominio/pedido.ts` -- ampliar `EstadoPedido`, tipos `Situacao`, `FiltroFila`, `GRUPOS_DA_FILA`, 4 grupos/11 filtros, `ItemDoPedido`, `ContagemDaFila`, helpers de atraso/`eAtrasado`.
- `lib/dominio/erros.ts` (novo) -- mapa código → chave i18n (`nao_admin`, `estado_invalido`, `notificacao_nao_falhou`, `senha_curta`, etc.) sem mensagens da base.
- `lib/env.ts` -- registrar `APP_URL` e nomes das variáveis n8n (`N8N_HEADER_AUTH`, `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO`, `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO`, `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO`, `N8N_BASE_URL`); o dispatcher pode lê-las diretamente no módulo `server-only`.
- `lib/n8n/dispatcher.ts` (novo, `server-only`) -- `enviar(notificacaoId)`: carrega linha/relacionado, valida fluxo (`N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO`), monta payload fixo com `link` a partir de `APP_URL`, `POST` JSON com header, `AbortSignal.timeout(10_000)`, ignora corpo; grava `enviada`/`enviada_em` (ou `falhou`/`erro` só código); nunca loga header/PII; usado pela confirmação e pela action de reenvio.
- `lib/supabase/admin.ts` -- manter único ponto service role; `registarAcessoNegado` já existe; sem novas leituras de painel com serviço.
- `lib/auth/painel.ts` -- nova guarda para layout/rotas: sessão → `eAdmin()`/estado do admin (`senha_trocada_em`, `ativo`) → redirect `/admin/primeiro-acesso` ou negado neutro (regista) ; expor `estadoDoAdmin()`/`utilizadorDoPainel()`; manter `guardaDoPainel` compatível ou substituir com testes.
- `lib/auth/guarda.ts`, `lib/auth/validacao.ts`, `lib/auth/sessao.ts` -- helper de sessão/perfil, schemas de senha (>=10, repetição), códigos auth; sem mudar regras de cliente.
- `app/admin/layout.tsx` (novo) -- guard no servidor + chrome/label do painel; rotas filhas (`page.tsx`, `primeiro-acesso/page.tsx`, `pedido/[id]/page.tsx`) em `Suspense`+`await io()` com reserva pt; `metadata robots noindex`.
- `app/admin/page.tsx` -- reescrever placeholder: fila (Server Component lê views via sessão) + `searchParams` do filtro; estados vazio/erro/loading/offline; trilha + tabela/cartão; todos os textos do catálogo.
- `app/admin/primeiro-acesso/page.tsx` + `components/admin/primeiro-acesso.tsx` -- formulário (senha atual verificada por reautenticação antes de `updateUser`, nova, repetir, >=10, erro `role=alert`), chamada `supabase.auth.updateUser({password})` e RPC `senha_alterada`; redirect `/admin`.
- `app/admin/pedido/[id]/page.tsx` -- rota própria estreita do papel; `components/admin/papel-do-pedido.tsx` -- secções + serviços/atrasos + respostas + comprovante + notificação + dialog.
- `components/admin/*` -- `trilha.tsx`, `fila.tsx`/`tabela-da-fila.tsx` (card em container query 620px), `pilha.tsx`/`pills.tsx`, `dialogo-de-confirmacao.tsx`, `aviso-de-notificacao.tsx`, `cartao-de-comprovante.tsx`, `respostas.tsx`, `servicos.tsx`.
- `actions/admin.ts` (novo) -- Server Actions finas: `confirmarPagamento(pedidoId)` (RPC → dispatcher → revalidate/troca de estado `{ok,estado,aviso}`), `reenviarAviso(notificacaoId)`, `abrirComprovante(pedidoId)` (URL assinada curta serviço), `alterarSenhaProvisoria`; todas devolvem `{ok,codigo,chave}` e nunca expõem mensagens cruas.
- `lib/pedido/leitura.ts`/`lib/admin/leitura.ts` (novo) -- leitura tipada das vistas/papel/respostas/serviços/notificação com o cliente de sessão; formatação de datas/valores/prazos (pt/en/es) fora do componente; usar `reais`.
- `lib/i18n/{pt,en,es}.ts`, `lib/i18n/index.ts` -- novas famílias `admin.*` (trilha, fila, papel, diálogo, estados, notificação, comprovante, respostas com os 22 rótulos baseados em `_bmad-output/formulario-blueprint-22-perguntas.md`, serviços, primeiro acesso, acesso negado, erros), `erros.*`, `pedido.evento.*`; listas `CHAVES_DO_ADMIN`, `CHAVES_DO_PRIMEIRO_ACESSO`, `chavesDoEcra`; paridade nos 3 idiomas.
- `components/chrome/*` (se necessário) -- variante admin do chrome (logotipo, idioma, tema, perfil) sem rótulo de espaço cliente; aterrar no padrão existente.
- `app/globals.css` -- classes/tokens do painel (trilha, tabela, papel, pills, dialog, comprovante, respostas, estados, breakpoint container 620px) seguindo DESIGN.md, sem sombras difusas/pílulas decorativas e com foco/contraste.
- `e2e/admin.spec.ts` (novo) -- fluxos do primeiro acesso, fila/filtros/contagens/atrasos/cancelado, papel/comprovante/respostas, diálogo/confirmação/notification com n8n simulado (route mock/worker), reenvio, não-admin neutro+registo, ES e erro RPC; 3 viewports.
- `lib/n8n/dispatcher.test.ts`, `lib/auth/painel.test.ts`, `actions/admin.test.ts`, `components/admin/*.test.tsx`, `lib/i18n/textos.test.ts` -- unidade/componente e paridade; `supabase/tests/code-review-1-1.sql` atualizar se contagens/planos fixos (novos objetos da migração operação).

## Tasks & Acceptance

**Execution:**
- [ ] `supabase/migrations/20261222000000_operacao_estados.sql` -- migração aditiva só com `ALTER TYPE ... ADD VALUE IF NOT EXISTS` para enums existentes (comitada em transação própria)
- [ ] `supabase/migrations/20261222000100_operacao.sql` -- migração aditiva principal (enum novo `tipo_aviso_atraso`, tabela própria de revisão de blueprint, `app.avisos_atraso_vistos_admin`, colunas/índices/buckets-políticas/vistas/RPCs/costuras/grants) reconciliada com o schema E01 real -- entrega a base que as 4 histórias herdam
- [ ] `supabase/tests/rls.test.sql`, `supabase/tests/operacao.test.sql`, `scripts/verificar-migracao.mjs` -- provar vistas/RLS/costuras/idempotência/do-zero e atualizar listas -- E05-REQ-10..14/21/22/55/70/INV-4/13
- [ ] `lib/dominio/pedido.ts`, `lib/dominio/erros.ts`, `lib/env.ts` -- tipos/filtros/erros/env n8n -- base tipada
- [ ] `lib/n8n/dispatcher.ts` -- dispatcher server-only (payload fixo, 10 s, header, outbox) -- E05-REQ-15..21/64..67
- [ ] `lib/auth/painel.ts`, `lib/auth/validacao.ts` (+testes) -- guard primeiro acesso/negado registado/estado admin -- E05-REQ-40/41/46/INV-4
- [ ] `actions/admin.ts` -- Server Actions de confirmação/reenvio/comprovante/senha com RPC + dispatcher -- E05-REQ-10..27/50
- [ ] `app/admin/layout.tsx`, `app/admin/page.tsx`, `app/admin/primeiro-acesso/page.tsx`, componentes admin e `app/globals.css` -- trilha/fila/papel/dialog/estados em 3 línguas -- E05-REQ-01..09/11/17..20/24/49/50/59..68/INV-6/7/11..13
- [ ] `lib/admin/leitura.ts`, `lib/i18n/{pt,en,es,index}.ts` -- leitura tipada, formatação datas/prazos e catálogo completo -- INV-6/7/11..13
- [ ] `e2e/admin.spec.ts` + testes unitários/componente -- cobrir tabela de verificação e 3 viewports -- aceitação
- [ ] `README`/`.env.example` (se necessário) -- documentar chaves n8n usadas (sem valores) e comandos -- operação

**Acceptance Criteria:**
- E05-REQ-40: WHILE admin tem `senha_trocada_em` nulo, WHEN abre qualquer rota do painel, THEN cai em `/admin/primeiro-acesso`; senha atual é verificada por reautenticação antes de `updateUser`; após troca, data gravada e fila abre.
- E05-REQ-46/INV-4: WHEN cliente sem papel abre `/admin`, THEN tela *Acesso negado* sem dados, linha em `app.acessos_negados` e redirecionamento limpo para `/entrar` (sem `?negado=1`); RPC de confirmação devolve `nao_admin`.
- E05-REQ-01..05/47/48/59: WHEN admin abre `/admin`, THEN onze filtros em 4 grupos com contagens separadas nunca somadas e fila ordenada pelo último evento mais antigo.
- E05-REQ-06..09/61..63/68: WHEN abre papel, THEN valor gravado, comprovante só leitura (ou “sem comprovante · pedir”), serviços com estado/data-limite e pílula nomeada do item vencido mais antigo, 22 respostas, confirmação possível sem comprovante.
- E05-REQ-10..14: WHEN admin confirma em análise, THEN dialog com número/cliente/“Confirme após conferir o extrato”, RPC grava estado/data/evento/outbox antes do n8n; segunda confirmação concorrente recebe `estado_invalido`.
- E05-REQ-15..21/64..67: WHEN confirmação commita, THEN POST em `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO` só com campos do fluxo/tel. E.164/`link` via `APP_URL`/sem header/comprovante/respostas e timeout 10 s; falha mantém `confirmado` e `falhou · reenviar`; reenvio (`FOR UPDATE`) aceita `falhou` ou `pendente` >10 min, repõe `pendente`, `tentativas + 1` e `atualizada_em = now()` sem nova notificação; header nunca visível/logado.
- E05-REQ-22..24/55/INV-13: WHEN relógio passa de 24 h/48 h/itens vencem, THEN vistas e filtros de atraso mudam só por datas, pílula com tempo ao lado da etapa.
- E05-REQ-49/50/INV-6/7: WHEN `lang=en`/`es` ou RPC recusa, THEN trilha/fila/papel na língua e mensagem traduzida do código.
- E05-REQ-70/10 (contrato SQL): WHEN blueprint registado e repetido via RPC de costura (sem UI/action em S1), THEN situação não muda e segundo recebe `estado_invalido`.

## Implementation Notes

## Plan Change Log

- **2026-12-18 (party mode):** (1) Migração dividida em `20261222000000_operacao_estados.sql` (apenas `ALTER TYPE ... ADD VALUE IF NOT EXISTS`, comitada em transação própria) e `20261222000100_operacao.sql` (restante, incl. enum novo `tipo_aviso_atraso`); `test:sql --sem-migracoes` falha cedo se rótulos ausentes. (2) Revisão de blueprint isolada em tabela própria (sem tocar em `revisoes` de estrelas do E01) e `app.avisos_atraso_vistos_admin` criada como tabela nova. (3) `notificacao_reenviar` com `FOR UPDATE` aceitando `falhou` ou `pendente` >10 min, `tentativas + 1` e `atualizada_em = now()`, mantendo `notificacao_nao_falhou` fora disso. (4) Dispatcher usa `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO` e monta `link` a partir de `APP_URL`. (5) Primeiro acesso reautentica senha atual antes de `updateUser`; não-admin vê *Acesso negado* e redireciona limpo para `/entrar` (sem `?negado=1`); 22 rótulos vêm de `_bmad-output/formulario-blueprint-22-perguntas.md`. (6) `E05-REQ-70` adicionado aos `Traces` como teste de contrato SQL da costura (sem UI/action em S1).

## Review Triage Log

## Design Notes

- **Primeiro acesso no layout do painel, não no proxy.** Com `cacheComponents`, o redirect do `proxy.ts` para rota sem página dava 404; a guarda corre dentro de `Suspense` com `await io()` no `app/admin/layout.tsx` e nas páginas (molde de `lib/auth/guarda.ts`), e a página `/admin/primeiro-acesso` fica fora da própria exclusão. Rota desconhecida sob `/admin` também passa pelo layout antes do 404.
- **Vista derivada em uma única expressão.** `app.pedidos_operacao` entrega uma linha por pedido (join `profiles`), `situacao` por `case` sobre `estado` + existência de revisão aberta, datas de marco, `ultimo_evento_em = greatest(...)`, três intervalos nulos sem atraso e nome do item vencido mais antigo por `lateral` sobre `pedido_itens_prazo` (data-limite `pagamento_confirmado_em + prazo_horas`); `app.fila_contagens` faz `count(*) filter` por filtro/dia de atraso a partir da mesma vista, sem soma total.
- **Outbox é a transação, dispatcher é pós-commit.** `app.pedido_confirmar_pagamento` trava o pedido (`for update`), exige `estado='em_analise'` e admin, grava `estado='confirmado'`, `pagamento_confirmado_em`, evento e a linha única de `notificacoes` (`evento = N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO`, `pendente`) com índice único por (pedido/consulta, evento); a action chama `enviar(notificacao_id)` depois do `await` e traduz `{estado, erro}`; falha só marca `falhou` (`erro` = código de 2–3 palavras, nunca mensagem n8n). Reenvio (`for update`) aceita `falhou` ou `pendente` >10 min, põe `pendente`, `tentativas + 1`, `atualizada_em = now()` e mesma linha; >10 min pendente vira chip “na fila · reenviar”; `enviada` ou `pendente` ≤10 min devolvem `notificacao_nao_falhou`. O dispatcher lê `profiles`/`pedidos`/`pedido_itens` via service client no momento do envio e não guarda cópia no `payload` além do mínimo; `link` é a URL pública do pedido (`/pedido/{numero}`) montada a partir de `APP_URL`, sem segredo.
- **Reconciliação com E01 (contrato real).** O schema E01 tem `estado_pedido` reduzido (`pendente/em_analise/em_producao/concluido/cancelado`), `revisoes` como avaliação 1–5 estrelas (não fluxo de revisão aberta), sem `respostas_enviadas_em/aprovado_em/livro_publicado_em`, `arquivos` sem `criado_por` e com `tipo` sem `blueprint/livro`, `respostas` de equipa, `notificacoes.evento/enviada_em`, `pedido_itens_prazo` sem `data_limite` e `avisos_atraso_vistos` de cliente. A migração aditiva preserva o que existe, adiciona o que E05/E02/E03/E04 esperam (sem renomear nem apagar), e mapeia valores legados (`pendente→pendente_pagamento`, `em_analise→pagamento_realizado`, `em_producao→criacao_livro_pendente` só fallback documentado, `respondendo/confirmado→em_preenchimento`, `aguardando_blueprint`/`em_revisao` sem aberta→`formulario_enviado`, `em_revisao` com aberta→`revisao`, `aprovado→criacao_livro_pendente`, `concluido→livro_concluido`, `cancelado→cancelado`). O comprovante mais recente vem de `app.arquivos` (`tipo='comprovante'`) — o caminho real `<uid>/<pedido_id>/comprovante/...` continua válido; não se cria tabela `comprovantes`. A revisão aberta de blueprint vive em tabela própria, sem misturar com a `revisoes` de estrelas do E01.
- **Respostas do briefing vs respostas da equipa.** `app.respostas` de E01 tem `corpo`/`autor_id`; E02 espera `(pedido_id, pergunta_numero, texto)`. A migração adiciona `pergunta_numero smallint` (1..22) e `texto text`, relaxa `corpo` (default/constraint para linhas de briefing não exigirem `corpo`), e o painel lê `pergunta_numero/texto` (ou `corpo` como fallback) com os 22 rótulos de `_bmad-output/formulario-blueprint-22-perguntas.md` traduzidos no catálogo; E02 escreve só essas colunas.
- **Notificações e avisos.** Mantém `estado_notificacao ('pendente','enviada','falhou')` e mapeia `enviada → “enviado”` na UI; índice único por (pedido_id ou consulta_id, evento) serve de `(origem, fluxo)`; avisos de atraso vistos pelo admin ficam em tabela nova `app.avisos_atraso_vistos_admin`, sem alterar a tabela `avisos_atraso_vistos` de cliente do E01.
- **Camada de tradução de erros.** `lib/dominio/erros.ts` centraliza o mapa e `textos["erros."+codigo]`; toda action/RPC devolve `{ok,codigo,chave}`, nunca `error.message`.
- **Design do painel.** Reutilizar tokens MESA (`--paper`, `--ink`, `--signal-text` só atrasos, Fraunces/Plex Mono) e o molde do mockup: trilha em `<nav>` com 4 grupos + “Fora do pedido” desabilitada/omitida nesta história (consultas/catálogo/relatório são S3/S4 — não prometer links mortos), botões 44px, `dialog` nativo via componente `Dialogo` existente ou equivalente, tabela vira lista de cartões com `@container (max-width: 620px)`, foco volta ao invocador, `aria-live` para estado vazio/erro. Links de “abrir em nova aba” e `target=_blank rel=noopener`.

## Verification

**Commands:**
- `npm run check` -- expected: lint + typecheck + vitest verde (novos testes de dispatcher/guarda/actions/componentes/i18n)
- `npm run test:sql` -- expected: suíte RLS nova verde (incl. `nao_admin`, vistas, atrasos, idempotência)
- `npm run verificar:migracao` -- expected: listas de vistas/RPCs atualizadas, reaplicação idempotente verde
- `npm run build` -- expected: build Next com `cacheComponents` verde (Suspense/streaming do painel)
- `npm run e2e -- e2e/admin.spec.ts` (e suíte se estável; servidor 127.0.0.1:3100) -- expected: fluxos admin/primeiro acesso/fila/papel/confirmar/reenviar/não-admin/ES
- (extra risco alto) `supabase db reset` em projeto local se Docker/CLI disponível + `npm run test:sql -- --sem-migracoes` -- expected: esquema/vistas/RLS criados do zero e suíte verde

**Manual checks:**
- Rota `/admin` com admin semeado sem troca → `/admin/primeiro-acesso`; após troca `admins.senha_trocada_em` preenchido e fila visível; cliente comum → página neutra + `acessos_negados`.
- Papel: comprovante com nome/peso/hora/abrir; sem comprovante frase e confirmação aceite; 22 respostas; pílulas de atraso ao lado da etapa; nenhuma soma de contagens no topo.
- n8n simulado com 2xx, falha e atraso 12 s: pedido continua confirmado, notificação `falhou`, reenvio repõe `pendente` sem nova linha; payload sem header/comprovante/respostas e telefone E.164; logs sem `N8N_HEADER_AUTH`.


## Code Review

### 2026-12-19 (Bloco 1 — Backend/SQL/Domínio/Auth/Dispatcher/Actions)
> **Code review complete.** 0 `decision-needed`, 17 `patch`, 0 `defer`, 3 rejected.

- [x] [Review][Patch] `estadoDoAdmin` omite `.eq("user_id", ...)` e ignora `error`, podendo cair no fallback `eAdmin()` e pular `/admin/primeiro-acesso` [lib/auth/painel.ts:1]
- [x] [Review][Patch] `formatarHoras` faz `parseFloat` em strings de `interval` do Postgres (ex.: `"1 day 02:30:00"`), exibindo horas erradas [lib/admin/leitura.ts:217]
- [x] [Review][Patch] `normalizarTelefone` preserva pontuação quando começa com `+` e exclui DDDs `11`–`19` (`!numeros.startsWith("1")`) [lib/n8n/dispatcher.ts:55]
- [x] [Review][Patch] `app.pedido_fechar(uuid)` (`SECURITY DEFINER`) não verifica `app.e_admin()` no corpo da função [supabase/migrations/20261222000100_operacao.sql:1]
- [x] [Review][Patch] `alterarSenhaProvisoria` executa `signInWithPassword` e `updateUser` antes de verificar `eAdmin()` / `estadoDoAdmin()` [actions/admin.ts:1]
- [x] [Review][Patch] `abrirComprovante` gera URL assinada via service client sem checagem explícita de admin antes [actions/admin.ts:1]
- [x] [Review][Patch] `app.senha_alterada()` não checa `IF NOT FOUND` após `UPDATE app.admins` [supabase/migrations/20261222000100_operacao.sql:1]
- [x] [Review][Patch] `alterarSenhaProvisoria` pode deixar o usuário preso em `/admin/primeiro-acesso` se `updateUser` passar e a RPC `senha_alterada` falhar [actions/admin.ts:1]
- [x] [Review][Patch] `confirmarPagamento` não envolve `enviar()` em `try/catch` após o commit no banco [actions/admin.ts:1]
- [x] [Review][Patch] `enviar()` ignora erro do `update` ao marcar `enviada` [lib/n8n/dispatcher.ts:118]
- [x] [Review][Patch] `RPCS_PUBLICAS` lista RPCs sem wrapper `public.*` na seção 6.8 de `20261222000100_operacao.sql` [scripts/verificar-migracao.mjs:1]
- [x] [Review][Patch] `reenviarAviso` não chama `revalidatePath(\`/admin/pedido/${pedidoId}\`)` [actions/admin.ts:1]
- [x] [Review][Patch] Faltam testes unitários para `actions/admin.ts` [actions/admin.ts:1]
- [x] [Review][Patch] Faltam testes unitários para `lib/admin/leitura.ts` [lib/admin/leitura.ts:1]
- [x] [Review][Patch] Faltam testes para `filtroValido` / `eFiltroDeAtraso` em `lib/dominio/pedido.test.ts` [lib/dominio/pedido.ts:1]
- [x] [Review][Patch] Faltam testes para `chaveDeErro` em `lib/dominio/erros.ts` [lib/dominio/erros.ts:1]
- [x] [Review][Patch] Faltam testes para os ramos de `normalizarTelefone` em `lib/n8n/dispatcher.test.ts` [lib/n8n/dispatcher.test.ts:1]

#### Rejected
- `R7` (`low`): `pedidos.numero` é inteiro sequencial no banco; fallback para `NaN` é apenas defensivo.
- `R11` (`false`): o plano da história 5.1 especifica explicitamente `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO` para S1.
- `R24` (`false`): a ausência de `app/admin/**` no Bloco 1 é intencional (divisão em Bloco 1 e Bloco 2).

### 2026-12-19 (Bloco 2 — UI /admin + i18n)
> **Code review complete.** 0 `decision-needed`, 12 `patch`, 0 `defer`, 4 rejected.

- [x] [Review][Patch] `AdminGuard` em `app/admin/layout.tsx` chama `guardaDoPainel("/admin")` sem permitir `/admin/primeiro-acesso`, causando loop de redirecionamento [app/admin/layout.tsx:9]
- [x] [Review][Patch] `components/admin/papel-do-pedido.tsx` renderiza `{item.nome_chave}` cru em vez de traduzir com `t(item.nome_chave)` [components/admin/papel-do-pedido.tsx:1]
- [x] [Review][Patch] `app/admin/layout.tsx` usa `"Pedidos"` fixo em português e não define `lang` no wrapper [app/admin/layout.tsx:1]
- [x] [Review][Patch] Fallbacks de `<Suspense>` em `/admin`, `/admin/pedido/[id]` e `/admin/primeiro-acesso` têm strings fixas em português [app/admin/page.tsx:25]
- [x] [Review][Patch] Fallback `"comprovante"` hardcoded em `app/admin/page.tsx` e `components/admin/papel-do-pedido.tsx` [app/admin/page.tsx:176]
- [x] [Review][Patch] `<dialog>` em `components/admin/papel-do-pedido.tsx` não restaura foco quando fechado via `Escape` [components/admin/papel-do-pedido.tsx:1]
- [x] [Review][Patch] `papel-do-pedido.tsx` e `primeiro-acesso.tsx` não envolvem chamadas de Server Actions em `try/catch` [components/admin/papel-do-pedido.tsx:1]
- [x] [Review][Patch] `components/admin/primeiro-acesso.tsx` não associa `aria-describedby` nem `aria-invalid` aos inputs [components/admin/primeiro-acesso.tsx:1]
- [x] [Review][Patch] `components/admin/primeiro-acesso.tsx` não valida `senhaAtual` vazia antes de enviar [components/admin/primeiro-acesso.tsx:18]
- [x] [Review][Patch] Faltam testes para `TrilhaDaFila` e `PaginaDaFila` [components/admin/trilha.tsx:1]
- [x] [Review][Patch] Faltam testes para `PapelDoPedido` e `PapelConteudo` [components/admin/papel-do-pedido.tsx:1]
- [x] [Review][Patch] Faltam testes para `FormularioPrimeiroAcesso` [components/admin/primeiro-acesso.tsx:1]
