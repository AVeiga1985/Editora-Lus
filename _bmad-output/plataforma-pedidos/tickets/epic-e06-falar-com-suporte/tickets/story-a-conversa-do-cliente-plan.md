---
title: 'A conversa do cliente'
type: feature
ticket: '1'
created: '2026-12-23'
status: built
baseline_revision: 'f407fc5fcb5e0e5430445a5927b2b0b34b317cb7'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/ux-epic-e06-falar-com-suporte.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/mockups/e06-cliente.html
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E06-REQ-01, E06-REQ-02, E06-REQ-03, E06-REQ-04, E06-REQ-05, E06-REQ-06, E06-REQ-07, E06-REQ-08, E06-REQ-09, E06-REQ-10, E06-REQ-18, E06-REQ-19, E06-REQ-20, E06-REQ-23, E06-REQ-24, E06-REQ-25, E06-REQ-26, E06-REQ-27, E06-REQ-28, OKR-5, INV-1, INV-2, INV-3, INV-6, INV-7, INV-9

**Problem:** O cliente não tem canal dentro da plataforma para falar com a editora — dúvidas antes do pagamento e reclamações sobre pedidos atrasados ficam fora da conta, sem histórico nem medição da segunda fonte do OKR-5.

**Approach:** Criar a migração aditiva de suporte (tabelas `app.conversas` e `app.conversas_mensagens`, vista `conversas_lista`, e as três RPCs do cliente `suporte_conversa_criar`, `suporte_conversa_abrir` e `suporte_mensagem_enviar`), adicionar a barra de abas «Meus pedidos · Falar com Suporte» no chrome autenticado do cliente, e entregar as páginas `/suporte` (lista + formulário in-place de nova conversa) e `/suporte/[id]` (fio + resposta, com leitura `GET` pura no servidor e marcação como lida disparada no cliente após o mount) nos três idiomas.

## Boundaries & Constraints

**Always:**
- INV-1 (leitura isolada): lista lê `conversas_lista` com `security_invoker = true` sob RLS de dono/admin.
- INV-2 (escrita isolada): nenhuma tabela de suporte aceita `insert`/`update`/`delete` direto de `authenticated`; escrita só via RPC `SECURITY DEFINER` que confirma sessão e posse (AD-38).
- INV-3 (sem acesso cruzado): `suporte_conversa_abrir` e `suporte_mensagem_enviar` recusam conversa alheia com `acesso_negado` e gravam em `app.acessos_negados (user_id, caminho)`.
- INV-6, INV-7 (interface trilíngue e traduções revistas): todas as strings sob `suporte.*` e `erros.*` em `lib/i18n/{pt,en,es}.ts`.
- INV-9 (expurgo sem pagamento): `app.conversas.user_id` usa `on delete cascade` a `app.profiles(user_id)`; `pedido_id` usa `on delete set null` a `app.pedidos(id)` (E06-REQ-25).
- AD-37: conversa nasce com a primeira mensagem na mesma transação; nunca existe conversa vazia.
- AD-40: `nova_para_cliente` e `nova_para_admin` são derivados de datas na vista, nunca colunas guardadas.
- AD-43: `app.conversas` mantém `pedido_id`, `criado_em` e `tipo = 'reclamacao'` compatíveis com `app.reclamacoes_plataforma()` em `relatorio_mensal` (E05).

**Never:**
- Não implementar a vista `suporte_contagens`, as RPCs de admin (`suporte_mensagem_admin_enviar`, `suporte_conversa_encerrar`) nem a caixa de entrada/trilha/filtro de encerradas do admin — pertencem à história 6.2 (`story-a-caixa-de-entrada-do-admin.md`).
- Não enviar avisos por WhatsApp, e-mail ou n8n, nem mencionar WhatsApp/e-mail/SLA na UI (E06-REQ-23).
- Não alterar `app.pedidos`, `pedido_itens` ou `pedido_eventos` a partir de qualquer RPC de suporte (E06-REQ-24).
- Não abrir «Nova conversa» em modal/dialog; é um passo in-place em `/suporte`.
- Não alterar o modo público do `Chrome` (`publica = true`) nem criar novos tokens de cor/tipografia fora de `DESIGN.md`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E06-REQ-01 | Cliente autenticado entra na conta | Sessão válida em `/perfil` ou `/suporte` | Barra de abas «Meus pedidos · Falar com Suporte» com `aria-current="page"` na ativa; nome abre `/perfil` | Não autenticado redireciona para `/entrar?destino=/suporte` |
| E06-REQ-02 | Cliente sem conversas abre `/suporte` | 0 conversas na conta | Estado vazio com mensagem e botão «Nova conversa» | Erro de leitura mostra alerta com tentar novamente |
| E06-REQ-03, E06-REQ-04 | Submeter nova conversa com campos vazios | Assunto, tipo ou texto ausente | Erros por campo após interação e foco no primeiro inválido; nenhuma linha em `app.conversas` | RPC devolve `assunto_obrigatorio` / `texto_obrigatorio` |
| E06-REQ-05, E06-REQ-07 | Reclamação com pedido 12 | `tipo = 'reclamacao'`, `pedido_id` do pedido 12 | Pílula quente «Reclamação» e `pedido 12` em mono na lista e cabeçalho do fio | Sem pedido omite referência (nunca «sem pedido» na lista) |
| E06-REQ-06 | Cliente sem pedidos abre nova conversa | 0 pedidos na conta | `<select>` desabilitado com «sem pedido para referenciar»; conversa cria sem `pedido_id` | `pedido_id` alheio na RPC devolve `pedido_alheio` |
| E06-REQ-08, E06-REQ-26 | Enviar mensagem nas 3 línguas | Texto válido em `pt`, `en`, `es` | Mensagem gravada com autor e `<time datetime>`; strings só de `suporte.*` | Texto vazio devolve `texto_obrigatorio`; texto preservado no erro |
| E06-REQ-09, E06-REQ-10 | Admin responde; cliente abre fio | `ultima_mensagem_de = 'admin'` | Lista mostra selo «resposta nova»; abrir chama `suporte_conversa_abrir`, grava `vista_pelo_cliente_em` e apaga só o selo do cliente | Selo do admin permanece independente (AD-40) |
| E06-REQ-18, E06-REQ-19, E06-REQ-20 | Cliente A acede conversa de B | `suporte_conversa_abrir(id_B)` ou `suporte_mensagem_enviar(id_B, ...)` | Lista de A oculta B; RPC devolve `{ok: false, codigo: 'acesso_negado'}` e grava em `app.acessos_negados`; UI mostra 404 neutro | `insert` direto em `app.conversas` bloqueado por RLS/permissões |
| E06-REQ-24, E06-REQ-25 | Pedido referenciado | Mensagem enviada; depois `delete` no pedido | Estado do pedido não muda; após delete, conversa fica com `pedido_id = null` e histórico intacto | Sem perda de etiqueta nem mensagens |
| E06-REQ-27, E06-REQ-28 | OKR-5 no `relatorio_mensal` | Reclamação 21h30 30/11 SP com pedido atrasado vs sem pedido | Primeira entra no denominador de novembro; segunda não entra em mês nenhum | `app.reclamacoes_plataforma()` lê `app.conversas` |
| INV-9 | Expurgo de conta sem pagamento | Cadastro >= 90 dias com conversas | `app.expurgar_sem_pagamento()` apaga perfil, conversas e mensagens na mesma transação | Cascade por `user_id` |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261215000000_fundacao.sql` -- Define `app.profiles` (L81–107), `app.pedidos` (L151–179), `app.acessos_negados` (L355–365, coluna `caminho`), `app.e_admin()` (L377–393), `app.expurgar_sem_pagamento()` (L1317–1345). Não alterar.
- `supabase/migrations/20261224000000_relatorio_e_reclamacoes.sql` -- `app.reclamacoes_plataforma()` (L35–58) já consulta `app.conversas (pedido_id, criado_em)` onde `tipo = 'reclamacao' and pedido_id is not null`. Honrar este contrato.
- `supabase/migrations/20261231000000_e04_leitura_conclusao.sql` -- Última migração atual; a nova migração usa timestamp posterior (`20270101000000_e06_suporte.sql`).
- `lib/dominio/erros.ts` -- `MAPA_DE_ERROS` e `chaveDeErro(codigo)` (L1–54). Reusar para `assunto_obrigatorio`, `texto_obrigatorio`, `pedido_alheio`, `acesso_negado`.
- `lib/dominio/pedido.ts` -- Uniões e tipos de domínio; criar `lib/dominio/suporte.ts` (ou estender conforme padrão) para `TipoConversa`, `EstadoConversa`, `LadoConversa`, `ConversaLista`, `MensagemSuporte`.
- `lib/i18n/pt.ts`, `en.ts`, `es.ts`, `index.ts` -- Catálogos planos e `CHAVES_DO_*`; adicionar `suporte.*`, `chrome.abaPedidos`, `chrome.abaSuporte` e `erros.*`.
- `lib/supabase/server.ts` -- `criarClienteServidor()` e `comSessao(fn)` (L59–66) para autenticar rotas e server actions.
- `components/chrome/chrome.tsx` e `app/(chrome)/layout.tsx` -- Chrome autenticado do cliente; adicionar barra de abas `Meus pedidos` (`/perfil`) e `Falar com Suporte` (`/suporte`) só quando `visivel` (`!publica && perfil`).
- `app/globals.css` -- Tokens `DESIGN.md` e classes `.m-button`, `.m-field`, `.m-alert`, `.m-tag`, `.m-label`. Reusar e acrescentar estilos mínimos `.m-tabs*` e `.m-suporte*`.
- `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md` -- Emendar nota «sem menu» do chrome do cliente conforme `ux-epic-e06`.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/20270101000000_e06_suporte.sql` -- Criar tipos (`app.tipo_conversa`, `app.estado_conversa`, `app.lado_conversa`), tabelas (`app.conversas`, `app.conversas_mensagens`), índices, RLS (select dono/admin; sem insert/update/delete para `authenticated`), vista `app.conversas_lista` / `public.conversas_lista` (`security_invoker = true`), e RPCs `public.suporte_conversa_criar`, `public.suporte_conversa_abrir` e `public.suporte_mensagem_enviar` (`SECURITY DEFINER`) com registo em `app.acessos_negados (user_id, caminho)` e permissões `revoke all ... from public, anon` -- Entrega fundação de dados, isolamento, selos derivados e fonte do OKR-5. (`suporte_contagens` empurrada para a história 6.2.)
- [x] `supabase/tests/suporte.test.sql` -- Adicionar suíte SQL cobrindo RLS negativa (dois clientes), tentativa cruzada gravando `app.acessos_negados`, escrita direta bloqueada, selos independentes `nova_para_cliente`/`nova_para_admin`, não alteração de `app.pedidos`, `on delete set null` do pedido, `app.expurgar_sem_pagamento()` (INV-9) e OKR-5 em `relatorio_mensal` (com e sem pedido, fuso `America/Sao_Paulo`) -- Prova invariantes de base antes do UI.
- [x] `lib/dominio/suporte.ts` e `lib/dominio/erros.ts` -- Definir tipos de suporte (`TipoConversa`, `EstadoConversa`, `LadoConversa`, `ConversaResumo`, `MensagemSuporte`) e mapear códigos de erro (`assunto_obrigatorio`, `texto_obrigatorio`, `pedido_alheio`, `acesso_negado`) + testes unitários -- Contrato tipado partilhado entre servidor e UI.
- [x] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts`, `lib/i18n/sessao.ts` -- Adicionar chaves `chrome.abaPedidos`, `chrome.abaSuporte`, `suporte.*` e novos `erros.*` nos três idiomas, mais `CHAVES_DO_SUPORTE` -- Garante E06-REQ-26, INV-6 e INV-7 sem strings soltas.
- [x] `components/chrome/chrome.tsx`, `components/chrome/abas-cliente.tsx` e `app/globals.css` -- Adicionar barra de abas autenticada (`Meus pedidos` -> `/perfil`, `Falar com Suporte` -> `/suporte`, `aria-current="page"`) abaixo do header sem alterar o modo público, e estilos `.m-tabs*` / `.m-suporte*` alinhados ao `e06-cliente.html` e `DESIGN.md` -- Entrega E06-REQ-01 preservando identidade visual.
- [x] `app/(chrome)/suporte/page.tsx`, `app/(chrome)/suporte/acoes.ts` e `components/suporte/` -- Implementar lista de conversas (`suporte-lista`, estado vazio, erro, selo «resposta nova», etiqueta tipo, pedido opcional) e passo in-place «Nova conversa» (validação após interação, foco no primeiro erro, `<select>` desabilitado quando sem pedidos, envio por RPC) -- Entrega E06-REQ-02..07, E06-REQ-09.
- [x] `app/(chrome)/suporte/[id]/page.tsx` e `components/suporte/fio-conversa.tsx` -- Implementar leitura `GET` pura do fio no servidor (404 neutro em `acesso_negado`, `<time datetime>`, sem nota/selo de «encerrada» para o cliente — transparência total), marcar como lida via `suporte_conversa_abrir` disparada explicitamente no cliente após o mount (evitando que prefetch do Next apague o selo «resposta nova»), e compositor de resposta via `suporte_mensagem_enviar` (reabre conversa encerrada internamente e a devolve para a fila do admin) -- Entrega E06-REQ-08, E06-REQ-10, E06-REQ-18..20.
- [ ] `tests/suporte.spec.ts` -- Criar testes E2E Playwright cobrindo abas nos três viewports, estado vazio, validação de nova conversa, cliente sem pedidos, reclamação com pedido, fio e resposta nas três línguas, e selo «resposta nova» -- Valida fluxos fim a fim.
- [x] `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md` -- Emendar referência «sem menu» do chrome do cliente para refletir a linha de abas de E06 -- Mantém documentação UX consistente.

**Acceptance Criteria:**
- E06-REQ-01: WHEN o cliente autenticado navega no painel, o sistema shall exibir as abas «Meus pedidos» e «Falar com Suporte» com `aria-current="page"` na rota ativa.
- E06-REQ-23: WHEN qualquer tela de suporte é renderizada em `pt`, `en` ou `es`, o sistema shall não exibir referências a WhatsApp, e-mail ou cronómetro nem disparar notificações externas.
- E06-REQ-27, E06-REQ-28 (OKR-5): WHEN uma reclamação de plataforma referencia um pedido atrasado às 21h30 de 30/11 em `America/Sao_Paulo`, o sistema shall contá-la no denominador de novembro em `relatorio_mensal`, e manter reclamações sem pedido fora da medição.

## Implementation Notes

## Plan Change Log

- **2026-12-24 (party mode):**
  1. Leitura do fio em `/suporte/[id]` fica `GET` pura no servidor; marcação como lida (`suporte_conversa_abrir`) dispara no cliente após o mount para evitar que prefetch apague o selo «resposta nova».
  2. Vista `suporte_contagens` removida desta história (6.1) e movida para a história 6.2.
  3. Estado «encerrada» é transparente para o cliente (sem nota/cadeado na UI); enviar mensagem reabre silenciosamente a conversa e a devolve para a fila do admin.
  4. **Requisito explícito para a história 6.2 (`story-a-caixa-de-entrada-do-admin.md`):** o admin precisa conseguir filtrar conversas encerradas quando precisar auditar ou conferir histórico.

## Review Triage Log

## Design Notes

- **Vista `app.*` e `public.*`**: Criar `app.conversas_lista` com `security_invoker = true` e expor wrapper homónimo em `public.*` (também `security_invoker = true`) para acesso via PostgREST/Supabase client, seguindo o padrão exato de E05. A vista `suporte_contagens` fica para a história 6.2.
- **Registo de `acessos_negados`**: `app.acessos_negados` usa a coluna `caminho` (não `rota`). As RPCs `suporte_conversa_abrir` e `suporte_mensagem_enviar` inserem `(user_id, caminho)` com `'suporte.conversa_abrir'` e `'suporte.mensagem_enviar'`.
- **Worktree da história**: Antes de iniciar a execução (Step 3), criar o worktree dedicado em `worktrees/story-6-1-e06` a partir de `main`, respeitando `AGENTS.md`.

## Verification

**Commands:**
- `supabase db reset` -- expected: todas as migrações aplicam do zero sem erros.
- `npm run test:sql supabase/tests/suporte.test.sql` -- expected: todos os testes de RLS, RPC, expurgo e OKR-5 passam.
- `npm run check` -- expected: `lint` (TS6), `typecheck` (TS7) e `vitest run` passam sem erros.
- `npm run e2e -- tests/suporte.spec.ts` -- expected: todos os cenários E2E passam.

**Manual checks (if no CLI):**
- Verificar visualmente em `/suporte` e `/suporte/[id]` os estados `#lista`, `#vazia`, `#nova`, `#nova-sem-pedido`, `#fio` e `#erro` contra `mockups/e06-cliente.html`.

## Code Review

### 2026-12-24

**Code review complete.** 0 `decision-needed`, 16 `patch`, 0 `defer`, 4 rejected.

- [x] [Review][Patch] Missing UUID validation and error/not-found conflation in `/suporte/[id]/page.tsx` [app/(chrome)/suporte/[id]/page.tsx:32-65]
- [x] [Review][Patch] `mensagensRes.error` silently ignored in `/suporte/[id]/page.tsx` (empty thread + premature mark-read) [app/(chrome)/suporte/[id]/page.tsx:54-64]
- [x] [Review][Patch] `pedidosRes.error` silently ignored in `/suporte/page.tsx` [app/(chrome)/suporte/page.tsx:49-53]
- [x] [Review][Patch] Stale `mensagens` and skipped mark-as-read when `conversa.conversa_id` changes in `FioConversa` [components/suporte/fio-conversa.tsx:30-43]
- [x] [Review][Patch] Missing `erros.campos_obrigatorios` in `CHAVES_DO_SUPORTE` [app/(chrome)/suporte/acoes.ts:38-44]
- [x] [Review][Patch] `autor_nome` returns empty for admin messages in `public.conversas_mensagens_lista` under RLS [supabase/migrations/20270101000000_e06_suporte.sql:172-182]
- [x] [Review][Patch] Missing `on delete` clause on `conversas_mensagens.autor_id` and missing index on `conversas.pedido_id` [supabase/migrations/20270101000000_e06_suporte.sql:55-68]
- [x] [Review][Patch] Missing SQL tests for owner `suporte_conversa_abrir`, `suporte_mensagem_enviar` reopen, direct writes on `conversas_mensagens`, and OKR-5 `relatorio_mensal` metrics [supabase/tests/suporte.test.sql:86-148]
- [x] [Review][Patch] Missing unit/component tests for `AbasCliente`, `SuporteCliente`, `FioConversa`, `/suporte/[id]`, and `acoes.ts` [components/chrome/abas-cliente.tsx:11-42]
- [x] [Review][Patch] Incomplete E2E coverage in `e2e/suporte.spec.ts` [e2e/suporte.spec.ts:1-17]
- [x] [Review][Patch] Runtime type mismatch on `ConversaDetalhe` (`vista_pelo_cliente_em` / `vista_pelo_admin_em` omitted by view) [app/(chrome)/suporte/[id]/page.tsx:62]
- [x] [Review][Patch] `<Suspense>` fallback in `/suporte/page.tsx` flashes Portuguese empty state [app/(chrome)/suporte/page.tsx:16-26]
- [x] [Review][Patch] Missing character counter and error focus on reply form in `FioConversa` [components/suporte/fio-conversa.tsx:50-58]
- [x] [Review][Patch] Unhandled promise rejection on `marcarConversaLidaAction` in `FioConversa` [components/suporte/fio-conversa.tsx:42]
- [x] [Review][Patch] Missing null guard on `usePathname()` in `AbasCliente` [components/chrome/abas-cliente.tsx:18-20]
- [x] [Review][Patch] Missing runtime string guard on `criarConversaAction` and `enviarMensagemAction` inputs [app/(chrome)/suporte/acoes.ts:27-28]

#### Rejected

- `suporte_contagens` view deferred to Story 6.2 — false: explicitly decided in plan Boundaries & Plan Change Log.
- Client UI hardcodes `suporte.estado_aberta` regardless of DB `estado` — false: explicitly decided in plan Plan Change Log item 3 (closed state is transparent to client).
- Admin-side UI/RPCs deferred to Story 6.2 — false: explicitly out of scope for Story 6.1 per plan Never section.
- Pure GET + client-mount mark-read design — false: explicitly decided in plan Plan Change Log item 1 (the error-branch bug is tracked separately in F1).
