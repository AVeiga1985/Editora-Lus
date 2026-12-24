---
title: 'A caixa de entrada do admin'
type: feature
ticket: '2'
created: '2026-12-24'
status: built
baseline_revision: '565fca7ad31c3d268382f9363da962cb0dec9854'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/mockups/e06-suporte.html
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E06-REQ-11, E06-REQ-12, E06-REQ-13, E06-REQ-14, E06-REQ-15, E06-REQ-16, E06-REQ-17, E06-REQ-21, E06-REQ-22, OKR-5, INV-1, INV-2, INV-4

**Problem:** O admin ainda não tem caixa de entrada para ler, responder e encerrar as conversas abertas pelos clientes na S1, nem vê a contagem quente de conversas com mensagem nova na trilha do painel.

**Approach:** Criar a migração aditiva da S2 (vista `app.suporte_contagens`/`public.suporte_contagens` e RPCs `public.suporte_mensagem_admin_enviar` e `public.suporte_conversa_encerrar`), acrescentar «Suporte» com contagem quente (`--signal-text`, `role="status"`) no grupo «Fora do pedido» da `TrilhaDaFila`, e entregar `/admin/suporte` (lista com filtro de encerradas para auditoria + painel lateral do fio em `>= 1080px`) e `/admin/suporte/[id]` (rota própria em telas estreitas) com resposta, encerramento via `<dialog>` nativo e tradução trilíngue.

## Boundaries & Constraints

**Always:**
- INV-1 (leitura isolada): lista e contagem leem `conversas_lista` e `suporte_contagens` com `security_invoker = true` sob RLS; cliente sem papel de admin cai na página neutra via `guardaDoPainel` com registo em `app.acessos_negados`.
- INV-2 (escrita isolada): nenhuma tabela de suporte aceita `insert`/`update`/`delete` direto de `authenticated`; escrita do admin passa só por `suporte_mensagem_admin_enviar` e `suporte_conversa_encerrar`.
- INV-4 (autoridade do admin): cada RPC de admin reconfirma `app.e_admin()` (AD-38); falha devolve `{ok: false, codigo: 'nao_admin', chave_i18n: 'erros.nao_admin'}` e grava em `app.acessos_negados (user_id, caminho)` com `'suporte.mensagem_admin_enviar'` ou `'suporte.conversa_encerrar'`.
- AD-40: `nova_para_admin` e `nova_para_cliente` são derivados de datas; abrir no admin grava `vista_pelo_admin_em` (via `suporte_conversa_abrir` disparado no cliente após o mount) sem alterar o selo do cliente.
- AD-41: `suporte_conversa_encerrar` é idempotente, marca `estado = 'encerrada'` e `encerrada_em` sem excluir nenhuma linha de `app.conversas_mensagens`; resposta de cliente ou admin reabre (`estado = 'aberta'`, `encerrada_em = null`).
- Continuidade S1: permitir ao admin filtrar conversas encerradas (ex.: Todas / Abertas / Encerradas) na caixa de entrada para auditoria e conferência de histórico.
- Trilha E05: «Suporte» entra como segunda fila do grupo «Fora do pedido» (logo após «Consultas») sem alterar os grupos dos pedidos nem a contagem neutra de Consultas.

**Never:**
- Não disparar n8n, e-mail, WhatsApp nem gravar em `notificacoes` (AD-42).
- Não escrever em `app.pedidos`, `pedido_itens` ou `pedido_eventos` a partir de qualquer RPC de suporte (AD-42).
- Não criar RPC «reabrir» separada — a reabertura é interna a `suporte_mensagem_enviar` e `suporte_mensagem_admin_enviar` (AD-41).
- Não bloquear o painel do admin se `suporte_contagens` falhar ou estiver indisponível — o item «Suporte» aparece sem número.
- Não criar tokens de cor ou tipografia fora de `DESIGN.md`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E06-REQ-11, E06-REQ-12 | Cliente envia duas mensagens novas | 2 conversas com `nova_para_admin = true` | Trilha mostra «Suporte» no grupo «Fora do pedido» (2.º item) com contagem em `--signal-text` e `role="status"` | Falha na vista omite número sem quebrar o painel |
| E06-REQ-13 | Admin abre `/admin/suporte` | Conversas abertas e encerradas | Lista ordenada por `ultima_mensagem_em desc` com cliente, assunto, `etiqueta-tipo`, `pedido N` quando há, estado (`aberta` / `encerrada · data`), última mensagem e filtro de estado (Todas/Abertas/Encerradas) | Erro de leitura exibe alerta com tentar novamente; 0 conversas exibe estado vazio |
| E06-REQ-14, AD-40 | Admin abre conversa com mensagem nova | Clique na folha (`>=1080px` painel lateral; `<1080px` `/admin/suporte/[id]`) | Mostra todas as mensagens em ordem com autor, lado e `<time datetime>`; dispara `suporte_conversa_abrir` no cliente e zera contagem sem alterar `nova_para_cliente` | UUID inválido ou inexistente exibe 404 neutro |
| E06-REQ-15 | Admin responde | Texto válido (1..10000 chars) | `suporte_mensagem_admin_enviar` grava mensagem com `autor_id = auth.uid()`, `autor_de = 'admin'`, `nova_para_cliente = true`, `nova_para_admin = false` | Texto vazio devolve `texto_obrigatorio` e mantém texto digitado |
| E06-REQ-16 | Admin encerra no `<dialog>` | Confirmação em `encerrar-dialog` | `suporte_conversa_encerrar` marca `encerrada` + `encerrada_em`; tag `encerrada · {data}` na lista e fio; 0 mensagens excluídas; foco volta ao botão | Encerrar já encerrada é idempotente (sucesso silencioso) |
| E06-REQ-17 | Cliente responde à conversa encerrada | `suporte_mensagem_enviar` em conversa `encerrada` | Conversa volta a `aberta`, `encerrada_em = null` e `novas_para_admin` sobe | Nenhuma mensagem anterior perdida |
| E06-REQ-21, E06-REQ-22 | Sem autoridade nas RPCs de admin | Cliente comum chama `suporte_mensagem_admin_enviar`; admin desativado chama `suporte_conversa_encerrar` | Ambas devolvem `{ok: false, codigo: 'nao_admin'}` e gravam `app.acessos_negados (user_id, caminho)` | Nenhuma linha escrita em `conversas` ou `conversas_mensagens` |
| INV-1, INV-2, INV-4 | Cliente sem papel abre `/admin/suporte` | Sessão não-admin em `/admin/suporte` | `guardaDoPainel` redireciona/exibe página neutra com registo em `app.acessos_negados`; 0 linhas vazadas | Sem sessão vai para `/entrar` |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20270101000000_e06_suporte.sql` -- Fundação S1 (`app.conversas`, `app.conversas_mensagens`, `conversas_lista`, `conversas_mensagens_lista`, `suporte_conversa_criar`, `suporte_conversa_abrir`, `suporte_mensagem_enviar`). Não alterar; criar migração aditiva `20270102000000_e06_suporte_admin.sql`.
- `supabase/tests/suporte.test.sql` -- Suíte SQL de S1; estender (ou adicionar `suporte-admin.test.sql`) para `suporte_contagens`, `suporte_mensagem_admin_enviar`, `suporte_conversa_encerrar`, reabertura e testes negativos `nao_admin` + `acessos_negados`.
- `lib/admin/leitura.ts` -- `lerContagensDaFila()` e leituras do painel admin; acrescentar `lerSuporteContagens()`, `lerConversasAdmin()` e `lerConversaAdminPorId(id)`.
- `components/admin/trilha.tsx` -- `TrilhaDaFila` e `RotaForaDoPedido`; adicionar `/admin/suporte` como 2.º item de `linksFora` com prop `suporteNovas?: number` e badge quente (`text-signal-text`, `role="status"`).
- `app/admin/page.tsx`, `app/admin/consultas/page.tsx`, `app/admin/catalogo/page.tsx`, `app/admin/relatorio/page.tsx`, `app/admin/administradores/page.tsx`, `app/admin/perfil/page.tsx` -- Páginas que renderizam `TrilhaDaFila`; passar `suporteNovas` obtido em paralelo com `lerContagensDaFila()`.
- `lib/dominio/suporte.ts` e `lib/dominio/erros.ts` -- Tipos de suporte e mapeamento de `nao_admin` (verificar se já existe em `MAPA_DE_ERROS`).
- `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts` -- Adicionar chaves `admin.trilha.suporte` e `admin.suporte.*` nos três idiomas (prefixo único para a caixa de entrada do admin, incluindo aviso de reabertura e formatação de data com `Intl.DateTimeFormat(locale)`).
- `components/suporte/etiqueta-tipo.tsx` e `components/suporte/fio-conversa.tsx` -- Reusar `EtiquetaTipo` e padrões do fio de S1.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/20270102000000_e06_suporte_admin.sql`
- [x] `supabase/tests/suporte-admin.test.sql` -- Criar vista `app.suporte_contagens` + wrapper `public.suporte_contagens` (`security_invoker = true`) e RPCs `public.suporte_mensagem_admin_enviar(p_conversa_id, p_texto)` e `public.suporte_conversa_encerrar(p_conversa_id)` (`SECURITY DEFINER`, checando `app.e_admin()`, gravando `app.acessos_negados (user_id, caminho)` em falha, idempotência no encerrar e reabertura interna ao enviar) -- Entrega contrato de base da S2 (E06-REQ-12, 15, 16, 17, 21, 22).
- [ ] `supabase/tests/suporte-admin.test.sql` -- Testar `suporte_contagens`, `suporte_mensagem_admin_enviar`, `suporte_conversa_encerrar` (sem excluir mensagens, idempotente), reabertura via `suporte_mensagem_enviar` (cliente) e via `suporte_mensagem_admin_enviar` (admin, ex.: duas abas) subindo contagem/reabrindo estado, e testes negativos de cliente comum e admin desativado gravando `app.acessos_negados` -- Prova invariantes INV-1, INV-2, INV-4 e AD-38..41 na base.
- [ ] `lib/admin/leitura.ts` -- Adicionar `lerSuporteContagens()` (fallback silencioso se falhar), `lerConversasAdmin()` e `lerConversaAdminPorId(id)` -- Centraliza leitura server-side do painel admin.
- [ ] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts` -- Adicionar chaves trilíngues de `admin.trilha.suporte` e `admin.suporte.*` (prefixo único, sem `suporte.admin.*`), incluindo aviso de reabertura e estados vazios distintos -- Garante INV-6 e INV-7 sem strings soltas.
- [ ] `components/admin/trilha.tsx` e páginas `app/admin/**/page.tsx` -- Adicionar «Suporte» como 2.º item do grupo «Fora do pedido» com contagem quente (`--signal-text`, `role="status"`), passando `suporteNovas` em todas as páginas admin + atualizar `components/admin/trilha.test.tsx` -- Entrega E06-REQ-11 e E06-REQ-12 sem alterar grupos de pedidos.
- [ ] `app/admin/suporte/acoes.ts` -- Server Actions autenticadas (`responderConversaAdminAction`, `encerrarConversaAdminAction`, `marcarConversaLidaAdminAction`) chamando as RPCs de suporte e revalidando a rota/contagem após `marcarConversaLidaAdminAction` (`revalidatePath` / `router.refresh()` no cliente) -- Separa mutações e validações do UI e evita badge congelado na trilha.
- [ ] `components/admin/suporte-inbox.tsx`, `components/admin/fio-conversa-admin.tsx`, `components/admin/dialogo-encerrar.tsx` -- Implementar lista de conversas do admin (com filtro Todas/Abertas/Encerradas, dot quente `nova_para_admin`, cliente, assunto, `EtiquetaTipo`, `pedido N`, estado e última mensagem; estados vazios distintos para caixa vazia vs. filtro sem resultado), painel lateral `>=1080px` / link para `/admin/suporte/[id]` em `<1080px`, compositor de resposta (com aviso discreto acima do campo quando `estado === 'encerrada'`, ex.: «Responder reabre esta conversa», sem modal de confirmação), `<dialog>` nativo de encerramento (cancelar/`Escape` devolve foco ao botão «Encerrar»; confirmar move foco ao título/selo da conversa encerrada com `tabIndex={-1}`) e marcação como lida no cliente após mount com revalidação imediata do badge + testes de componente -- Entrega E06-REQ-13..16 e AD-40.
- [ ] `app/admin/suporte/page.tsx` e `app/admin/suporte/[id]/page.tsx` -- Montar rotas do admin protegidas por `guardaDoPainel`, leitura pura no servidor e 404 neutro em conversa inexistente/UUID inválido -- Completa a superfície web da S2.
- [ ] `e2e/suporte-admin.spec.ts` -- Criar testes E2E Playwright cobrindo contagem quente na trilha, lista e filtro de encerradas, painel lateral (`>=1080px`) e rota estreita (`<1080px`), resposta com nome gravado, encerramento via `<dialog>`, leitura zerando contagem sem apagar selo do cliente e acesso negado para não-admin -- Valida todos os casos da tabela de verificação.

**Acceptance Criteria:**
- E06-REQ-11, E06-REQ-12: WHEN existem conversas com mensagem nova do cliente, the system shall exibir «Suporte» como segundo item de «Fora do pedido» na trilha do admin com contagem em `--signal-text` anunciada por `role="status"`.
- E06-REQ-15, E06-REQ-16, E06-REQ-17: WHEN o admin responde e encerra uma conversa no `<dialog>`, the system shall gravar o nome do admin, marcar `encerrada · {data}` sem apagar mensagens, e reabrir automaticamente com retorno à contagem quando o cliente responder.
- E06-REQ-21, E06-REQ-22, INV-4: IF um não-admin ou admin desativado chama `suporte_mensagem_admin_enviar` ou `suporte_conversa_encerrar`, THEN the system shall retornar `nao_admin` e registar a tentativa em `app.acessos_negados`.

## Implementation Notes

## Plan Change Log

- **2026-12-24 (party-mode, rodada 2)**: Três ajustes adicionais de UX/i18n incorporados: (1) foco no `<dialog>` — `cancel`/`Escape` devolve foco ao botão «Encerrar», enquanto confirmar move foco ao título/selo da conversa encerrada (`tabIndex={-1}`); (2) estados vazios distintos para «nenhuma conversa ainda» vs. «nenhuma conversa neste filtro»; (3) prefixo único de i18n (`admin.trilha.suporte` e `admin.suporte.*`), removendo `suporte.admin.*` duplicado, e data formatada via `Intl.DateTimeFormat(locale)`.
- **2026-12-24 (party-mode)**: Três ajustes mínimos incorporados sem alterar escopo congelado: (1) revalidação do badge da `TrilhaDaFila` após `marcarConversaLidaAdminAction` para não ficar congelado até F5; (2) aviso discreto acima do compositor quando `estado === 'encerrada'` (ex.: «Responder reabre esta conversa»), sem modal de confirmação; (3) cobertura explícita em `supabase/tests/suporte-admin.test.sql` da reabertura pelo admin via `suporte_mensagem_admin_enviar`.

## Review Triage Log

- `high` (`patch`) — `components/admin/suporte-inbox.tsx`: em `<1080px` o clique na conversa apontava para `?conversa=<id>` com o painel lateral oculto; corrigir para navegar para `/admin/suporte/${conversa.conversa_id}` abaixo de `1080px` (E06-REQ-14, AD-40).
- `medium` (`patch`) — `components/admin/fio-conversa-admin.tsx`: `.focus()` era chamado sincronamente antes do `dialog.close()` no `useEffect`; mover o foco após o fechamento do `<dialog>` (E06-REQ-16).
- `medium` (`patch`) — `app/admin/suporte/page.tsx`: `?conversa=<id>` inválido ou inexistente silenciava o erro em vez de chamar `notFound()` (E06-REQ-14).
- `medium` (`patch`) — `supabase/tests/suporte-admin.test.sql`: faltavam asserções para retorno `nao_admin` do admin desativado, registos em `app.acessos_negados (user_id, caminho)` e reabertura pelo cliente via `suporte_mensagem_enviar` (E06-REQ-17, E06-REQ-21, E06-REQ-22, INV-4).
- `low` (`defer`) — `components/admin/trilha.test.tsx` e testes de componente de suporte não foram adicionados neste ciclo.
- `low` (`defer`) — `e2e/suporte-admin.spec.ts` cobre apenas redirecionamento sem sessão; fluxos autenticados dependem de seed/sessão local do Supabase.

## Design Notes

- **Coluna `caminho` em `app.acessos_negados`**: A fundação (E01) nomeou a coluna `caminho` (e não `rota`). As RPCs de admin inserem `'suporte.mensagem_admin_enviar'` e `'suporte.conversa_encerrar'` em `caminho`, alinhado com S1.
- **Leitura pura + marcar lida no mount**: Seguindo o padrão consolidado na S1, a leitura do fio no servidor (`GET`) não tem efeito colateral; o componente cliente dispara `suporte_conversa_abrir` após o mount para gravar `vista_pelo_admin_em` e atualizar a contagem sem interferência de prefetch do Next.js.
- **Worktree dedicado**: Antes de iniciar a execução (Step 3), criar `worktrees/story-6-2-e06` na branch `story-6-2-e06` a partir de `main`, conforme `AGENTS.md`.

## Verification

**Commands:**
- `supabase db reset` -- expected: todas as migrações (incluindo `20270102000000_e06_suporte_admin.sql`) aplicam do zero sem erros.
- `npm run test:sql supabase/tests/suporte-admin.test.sql` -- expected: todos os testes de RPC, contagem, reabertura e RLS/autoridade negativa passam.
- `npm run check` -- expected: `lint` (TS6), `typecheck` (TS7) e `vitest run` passam sem erros.
- `npm run e2e -- e2e/suporte-admin.spec.ts` -- expected: todos os cenários E2E passam nos viewports desktop e estreito.

**Manual checks (if no CLI):**
- Verificar visualmente `/admin/suporte` e `/admin/suporte/[id]` contra `_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/mockups/e06-suporte.html` (`#lista`, `#fio`, `#dialogo`, `#vazia`, `#erro`).

## Code Review

### 2026-12-24

**Code review complete.** `0` `decision-needed`, `20` `patch`, `0` `defer`, `2` rejected.

- [x] [Review][Patch] Reply button permanently locked if `responderConversaAdminAction` throws [components/admin/fio-conversa-admin.tsx:89-112]
- [x] [Review][Patch] Close-conversation modal traps user if `encerrarConversaAdminAction` throws [components/admin/fio-conversa-admin.tsx:115-126]
- [x] [Review][Patch] "Tentar novamente" error link is a no-op on `/admin/suporte` [components/admin/suporte-inbox.tsx:88-93]
- [x] [Review][Patch] Synchronous `.focus()` on close error runs before `<dialog>` closes [components/admin/fio-conversa-admin.tsx:122-126]
- [x] [Review][Patch] Unhandled promise rejection when `marcarConversaLidaAdminAction` fails on mount [components/admin/fio-conversa-admin.tsx:69-76]
- [x] [Review][Patch] Unconditional `marcarConversaLidaAdminAction` + `router.refresh()` on every mount and redundant RPC after reply [components/admin/fio-conversa-admin.tsx:67-112]
- [x] [Review][Patch] Incomplete cache revalidation across admin routes [app/admin/suporte/acoes.ts:55-56]
- [x] [Review][Patch] Missing row-level locking (`FOR UPDATE`) in admin RPCs [supabase/migrations/20270102000000_e06_suporte_admin.sql:69-71]
- [x] [Review][Patch] Inbox list card omits last-message hour and author (`E06-REQ-13`) [components/admin/suporte-inbox.tsx:131-162]
- [x] [Review][Patch] Stale link-count assertion (16 vs 17) and missing support-badge coverage in `TrilhaDaFila` [components/admin/trilha.test.tsx:27]
- [x] [Review][Patch] Missing component tests, authenticated E2E coverage, and negative RLS read tests [components/admin/suporte-inbox.tsx:1]
- [x] [Review][Patch] Unverified admin support server actions [app/admin/suporte/acoes.ts:1]
- [x] [Review][Patch] Unverified admin support readers and fallback behavior [lib/admin/leitura.ts:684-755]
- [x] [Review][Patch] Missing localized `not-found.tsx` and 4 unused i18n keys [app/admin/suporte/page.tsx:1]
- [x] [Review][Patch] Missing `conversaId` UUID validation in Server Actions [app/admin/suporte/acoes.ts:1]
- [x] [Review][Patch] Misleading error code `texto_obrigatorio` for oversized messages (>10,000 chars) [app/admin/suporte/acoes.ts:18]
- [x] [Review][Patch] Duplicate card `<Link>` DOM and missing `aria-current` on selected conversation [components/admin/suporte-inbox.tsx:167-180]
- [x] [Review][Patch] Hardcoded dialog heading ID and missing `onClose` sync [components/admin/dialogo-encerrar.tsx:45-51]
- [x] [Review][Patch] Duplicated `formatarDataCurta` and inconsistent locale codes [components/admin/suporte-inbox.tsx:13-22]
- [x] [Review][Patch] Sidebar count `role="status"` announces bare number without label (`E06-REQ-12`) [components/admin/trilha.tsx:115-123]

**Rejected:**
- `app/admin/relatorio/page.tsx` without `suporteNovas` — false: that page does not render `TrilhaDaFila`.
- `app.acessos_negados.caminho` instead of `rota` — false: the existing table column in E01 is `caminho` (documented in Design Notes).
