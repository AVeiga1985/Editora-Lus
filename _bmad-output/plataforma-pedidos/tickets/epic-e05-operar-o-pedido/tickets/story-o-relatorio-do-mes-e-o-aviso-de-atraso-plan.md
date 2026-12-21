---
title: 'O relatório do mês e o aviso de atraso'
type: feature
ticket: '3'
created: '2026-12-20'
status: built
baseline_revision: '96b1e2b'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-relatorio.html
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-papel.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-53, E05-REQ-54, E05-REQ-56, E05-REQ-57, E05-REQ-58, E05-REQ-75, E05-REQ-76, E05-REQ-77, E05-REQ-78, E05-REQ-79, E05-REQ-80 · INV-4, INV-6, INV-7, INV-11, INV-12, INV-13 · OKR-1, OKR-2, OKR-3, OKR-5

**Problem:** O primeiro aviso de atraso (`app.aviso_atraso_registar`) já existe no banco mas não é chamado ao abrir o papel de um pedido atrasado; e o painel ainda não tem o relatório mensal (`/admin/relatorio`), a vista `relatorio_mensal` fechada em `America/Sao_Paulo`, nem a tabela/RPC de anotação manual de reclamação (`reclamacoes_pedido` / `reclamacao_anotar`) com suporte à segunda fonte de E06 (`app.conversas`).

**Approach:** Criar uma migração aditiva (`20261224000000_relatorio_e_reclamacoes.sql`) com `app.reclamacoes_pedido`, helper `app.reclamacoes_plataforma()` com guarda `to_regclass('app.conversas')`, vista `app.relatorio_mensal`/`public.relatorio_mensal` (`security_invoker = true`, `AT TIME ZONE 'America/Sao_Paulo'`) e RPC `app.reclamacao_anotar`/`public.reclamacao_anotar`; invocar `aviso_atraso_registar` ao abrir o papel do pedido; adicionar a rota protegida `/admin/relatorio`, link na secção "Fora do pedido" de `TrilhaDaFila`, leitura tipada, Server Action `anotarReclamacao`, traduções `pt`/`en`/`es` e UI fiel a `e05-relatorio.html`.

## Boundaries & Constraints

**Always:**
- `INV-4` — `/admin/relatorio` protegida por `guardaDoPainel`; cliente sem papel vê página neutra + registo em `acessos_negados`; `reclamacao_anotar` reconfirma `app.e_admin()`.
- `INV-6` / `INV-7` — todas as strings da interface, erros por código, rótulos de mês e ARIA em `lib/i18n/{pt,en,es}.ts`.
- `INV-11` / `INV-12` / `INV-13` — prazos e atrasos sempre derivados das datas gravadas na vista, nunca marcados à mão.
- `AD-32` / `AD-35` / `AD-36` — mês fechado em `America/Sao_Paulo` (nunca `::date` sem fuso nem `current_setting('TimeZone')`); `reclamacoes_pedido` com uma linha por `(pedido_id, mes)`, escrita exclusiva via `app.reclamacao_anotar`, sem coluna para texto livre ("Memória do que ouviu").
- `E05-REQ-77` — `app.conversas` é apenas lida como segunda fonte do OKR-5 através de `to_regclass('app.conversas')`, sem escrever nela e sem quebrar antes de E06 existir.
- O relatório não muda etapa de pedido, não grava aviso de atraso, não chama o n8n e não conta consultas.

**Never:**
- Não alterar migrações antigas nem criar coluna de atraso em `pedidos`, `pedido_itens` ou `revisoes`.
- Não expor nome, e-mail ou telefone do cliente na tabela de atrasos do relatório.
- Não criar coluna para o texto livre "Memória do que ouviu" no diálogo de reclamação.
- Não remover nenhum worktree existente sem confirmação explícita do utilizador.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-57 | Primeiro aviso de atraso | Admin abre duas vezes o papel do mesmo pedido atrasado | Uma única linha em `app.avisos_atraso_vistos_admin` para `(pedido_id, tipo)` | Operação idempotente e não bloqueante no carregamento do papel |
| E05-REQ-75 | Guarda do relatório | Cliente comum abre `/admin/relatorio` | Página neutra sem dados e tentativa registada em `acessos_negados` | `guardaDoPainel` |
| E05-REQ-79 | Fronteira de mês SP | Pedido com janela fechada às 21h30 de 30/11 em Brasília (com host em UTC) | Conta em novembro, não em dezembro | `AT TIME ZONE 'America/Sao_Paulo'` fixo na vista e na RPC |
| E05-REQ-53, E05-REQ-54, E05-REQ-56 | OKRs de prazo | Fixture com pedidos dentro e fora de 24 h / 48 h | Numerador, denominador e percentagem exatos nas três linhas; consultas não entram | Denominador 0 exibe mensagem de sem janelas fechadas |
| E05-REQ-58 | Contagem de avisos | Três pedidos atrasados, dois com aviso registado | Contagem 2 no mês, por tipo | — |
| E05-REQ-76, E05-REQ-78, E05-REQ-80 | Anotação manual | Dois admins anotam o mesmo pedido no mesmo mês | Uma linha por `(pedido_id, mes)` com o autor da última anotação visível | `nao_admin`, `escolha_obrigatoria`, `dia_futuro`, `pedido_fora_do_mes` traduzidos via `lib/dominio/erros.ts` |
| E05-REQ-77 | Segunda fonte (E06) | Conversa de suporte `tipo='reclamacao'` num pedido do mês | Entra no denominador do OKR-5 como segunda fonte, ao lado da anotação manual; se ambas existirem, desconta uma vez | Sem `app.conversas`, retorna conjunto vazio sem erro |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261224000000_relatorio_e_reclamacoes.sql` (novo) -- `app.reclamacoes_pedido`, RLS admin, `app.reclamacoes_plataforma()`, `app.relatorio_mensal`/`public.relatorio_mensal`, `app.reclamacao_anotar`/`public.reclamacao_anotar`, `revoke`/`grant`.
- `supabase/tests/relatorio.test.sql` (novo) & `supabase/tests/rls.test.sql` -- testes pgTAP de idempotência, fuso SP, OKR-1/2/3/5, upsert por dois admins, erros e segunda fonte E06.
- `scripts/verificar-migracao.mjs` -- atualizar `TABELAS`, `RPCS_PUBLICAS` e `vistasEsperadas` com `reclamacoes_pedido`, `reclamacao_anotar` e `relatorio_mensal`.
- `lib/dominio/erros.ts` -- adicionar `escolha_obrigatoria`, `dia_futuro`, `pedido_fora_do_mes`.
- `lib/admin/leitura.ts` -- adicionar `lerRelatorioMensal(mes?)` e `registarAvisosDeAtrasoDoPapel(papel)`.
- `actions/admin.ts` -- adicionar Server Action `anotarReclamacao` com `revalidatePath("/admin/relatorio")`.
- `lib/i18n/{pt,en,es}.ts` -- chaves `admin.relatorio.*` e `erros.*` nos três idiomas.
- `app/admin/pedido/[id]/page.tsx` -- chamar `registarAvisosDeAtrasoDoPapel` ao abrir o papel.
- `components/admin/trilha.tsx` -- secção "Fora do pedido" com link para `/admin/relatorio`.
- `app/admin/relatorio/page.tsx` (novo) -- rota protegida com `guardaDoPainel`, `Suspense`, filtro `?mes=YYYY-MM`.
- `components/admin/relatorio-mensal.tsx` & `components/admin/dialogo-reclamacao.tsx` (novos) -- réguas OKR, breakdown OKR-5, tabela sem PII (ficha a 620px), `<dialog>` nativo com foco restaurado e campo "Memória do que ouviu" desabilitado.
- `app/globals.css` -- estilos do relatório e réguas OKR (se necessários).
- `actions/admin.test.ts`, `lib/admin/leitura.test.ts`, `components/admin/relatorio-mensal.test.tsx` -- testes unitários e de componente.

## Tasks & Acceptance

**Execution:**
- [ ] `supabase/migrations/20261224000000_relatorio_e_reclamacoes.sql` -- criar tabela, RLS, helper E06, vista e RPC -- base SQL de AD-35/AD-36
- [ ] `supabase/tests/relatorio.test.sql` & `supabase/tests/rls.test.sql` & `scripts/verificar-migracao.mjs` -- cobrir casos da matriz e atualizar listas do harness -- E05-REQ-53..58, 76..80
- [ ] `lib/dominio/erros.ts` -- mapear `escolha_obrigatoria`, `dia_futuro`, `pedido_fora_do_mes` -- tradução de erros sem mensagem crua
- [ ] `lib/admin/leitura.ts` & `app/admin/pedido/[id]/page.tsx` -- leitura tipada do relatório e registo automático de primeiro aviso ao abrir o papel -- E05-REQ-57
- [ ] `actions/admin.ts` -- Server Action `anotarReclamacao` -- E05-REQ-76, 78, 80
- [ ] `lib/i18n/{pt,en,es}.ts` -- catálogo trilíngue do relatório e erros -- INV-6, INV-7
- [ ] `components/admin/trilha.tsx`, `app/admin/relatorio/page.tsx`, `components/admin/relatorio-mensal.tsx`, `components/admin/dialogo-reclamacao.tsx`, `app/globals.css` -- UI fiel a `e05-relatorio.html` e `EXPERIENCE.md` -- E05-REQ-75..80
- [ ] `actions/admin.test.ts`, `lib/admin/leitura.test.ts`, `components/admin/relatorio-mensal.test.tsx` -- testes unitários/componente da história

**Acceptance Criteria:**
- E05-REQ-57: WHEN o admin abre o papel de um pedido atrasado duas vezes, the system shall gravar uma única linha em `app.avisos_atraso_vistos_admin` para o tipo.
- E05-REQ-75: WHEN um cliente comum abre `/admin/relatorio`, the system shall mostrar página neutra sem dados e registar a tentativa em `acessos_negados`.
- E05-REQ-79: WHEN uma janela fecha às 21h30 de 30/11 em `America/Sao_Paulo`, the system shall contá-la em novembro mesmo com o host em UTC.
- E05-REQ-53, E05-REQ-54, E05-REQ-56, E05-REQ-58: WHEN o admin abre `/admin/relatorio`, the system shall apresentar numerador, denominador e percentagem exatos de OKR-1, OKR-2, OKR-3 e OKR-5, sem contar consultas.
- E05-REQ-76, E05-REQ-78, E05-REQ-80: WHEN dois admins anotam o mesmo pedido e mês, the system shall manter uma linha por `(pedido_id, mes)` com o autor da última anotação visível.
- E05-REQ-77: IF existir conversa de suporte `tipo='reclamacao'` num pedido do mês, THEN the system shall contá-la no denominador do OKR-5 sem duplicar com a anotação manual.

## Implementation Notes

## Plan Change Log

## Review Triage Log

| Location | Verdict | Route | Evidence |
|----------|---------|-------|----------|
| `supabase/migrations/20261224000000_relatorio_e_reclamacoes.sql:16` | high | patch | `anotado_por not null ... on delete set null` fails on user deletion because NULL violates NOT NULL. Fix: drop `not null` so `on delete set null` works cleanly. |
| `lib/admin/leitura.ts:402` & `components/admin/relatorio-mensal.tsx:310-322` | medium | patch | `RelatorioMensal` only renders `estadoTexto` and never shows who annotated last (`anotado_por_nome` / `anotado_por`). Fix: display the author when annotated. |
| `app/admin/relatorio/page.tsx:19` | low | patch | Hardcoded `"Carregando relatório…"` violates INV-6/INV-7 when `admin.relatorio.carregando` already exists in i18n. Fix: use `t("admin.relatorio.carregando")`. |
| `supabase/tests/relatorio.test.sql` | medium | defer | Missing assertions for December=0, winning author, OKR-2/3/5, `pedido_fora_do_mes`, E05-REQ-57/58/77. Deferred because `npm run test:sql` requires live Postgres (`SUPABASE_DB_URL`). |
| `components/admin/relatorio-mensal.test.tsx` | low | defer | Thin UI test coverage (dialog open/submit, focus restore, error display). Deferred to avoid speculative edits without full E2E harness. |

## Verification

**Commands:**
- `npm run check` -- expected: lint + typecheck + vitest verde
- `npm run test:sql` -- expected: pgTAP verde (incluindo `supabase/tests/relatorio.test.sql`)
- `npm run verificar:migracao` -- expected: migração aditiva idempotente e listas atualizadas
- `npm run build` -- expected: build Next verde


## Code Review

### 2026-12-20

**Code review complete.** 3 `decision-needed`, 14 `patch`, 1 `defer`, 4 rejected.

- [x] [Review][Decision] Edição de migração antiga `supabase/migrations/20261223000000_entregas_e_servicos.sql`
- [x] [Review][Decision] Denominador do OKR-5 (`okr5_universo`)
- [x] [Review][Decision] Tabela de atrasos em `lerRelatorioMensal` não filtra pelo mês selecionado
- [x] [Review][Patch] `app.reclamacoes_plataforma()` `security definer` aberta a `authenticated` sem `app.e_admin()` [supabase/migrations/20261224000000_relatorio_e_reclamacoes.sql:35]
- [x] [Review][Patch] `lerRelatorioMensal` engole erros de `pedidos_operacao` e `reclamacoes_pedido` [lib/admin/leitura.ts:334]
- [x] [Review][Patch] `anotado_por_nome` sempre `null`, exibindo UUID cru na UI [lib/admin/leitura.ts:402]
- [x] [Review][Patch] Validação de mês (`01..12`) e UUID ausente em `lerRelatorioMensal` e `anotarReclamacao` [lib/admin/leitura.ts:309]
- [x] [Review][Patch] `registarAvisosDeAtrasoDoPapel` ignora `{ error }` de `supabase.rpc` [lib/admin/leitura.ts:290]
- [x] [Review][Patch] `DialogoReclamacao` sem `try/catch/finally`, permite Esc durante gravação e dispara `onFechar` duas vezes [components/admin/dialogo-reclamacao.tsx:42]
- [x] [Review][Patch] `RelatorioMensal` com `<select defaultValue={mes}>` stale e `setTimeout` do toast sem cleanup [components/admin/relatorio-mensal.tsx:100]
- [x] [Review][Patch] Fallback de Suspense em `"pt"` e rótulos de mês crus (`YYYY-MM`) sem i18n [app/admin/relatorio/page.tsx:19]
- [x] [Review][Patch] Cobertura pgTAP em falta em `supabase/tests/relatorio.test.sql` (dezembro=0, autor vencedor, OKR-1/2/3, avisos REQ-58, idempotência REQ-57, `pedido_fora_do_mes`, segunda fonte E06 REQ-77) [supabase/tests/relatorio.test.sql:1]
- [x] [Review][Patch] Testes unitários/ação/rota em falta (`actions/admin.test.ts`, `lib/admin/leitura.test.ts`, guarda de `/admin/relatorio`) [actions/admin.ts:456]
- [x] [Review][Patch] `lib/auth/painel.test.ts` com stub `eAdminMock` potencialmente morto após troca para `maybeSingle` [lib/auth/painel.test.ts:1]
- [x] [Review][Patch] Fallback hardcoded `'2026'` em `mesAtualSP` [lib/admin/leitura.ts:1]
- [x] [Review][Patch] Chave `admin.filtro.${linha.situacao}` sem fallback seguro [components/admin/relatorio-mensal.tsx:310]
- [x] [Review][Patch] `reclamacao_anotar` retorna `pedido_fora_do_mes` quando `p_pedido_id` não existe [supabase/migrations/20261224000000_relatorio_e_reclamacoes.sql:271]
- [x] [Review][Defer] `bp_first` usa `min(arquivos.criado_em)` em OKR-1 [supabase/migrations/20261224000000_relatorio_e_reclamacoes.sql:58] — deferred: `maybe-false`; verificar se `arquivos.criado_em` para `tipo='blueprint'` coincide sempre com a primeira publicação do blueprint.

### Rejected
- `rls.test.sql:plan(180)` (`false`): verificado que existem 180 asserções em `supabase/tests/rls.test.sql`.
- `nao_admin` em `MAPA_DE_ERROS` (`false`): chave existe em `lib/dominio/erros.ts:6`.
- `comum.cancelar` em i18n (`false`): chave existe em `lib/i18n/pt.ts:631`.
- `instance_id` / checkboxes do plano (`low`): diferença inócua em fixture pgTAP e bookkeeping do plano.
