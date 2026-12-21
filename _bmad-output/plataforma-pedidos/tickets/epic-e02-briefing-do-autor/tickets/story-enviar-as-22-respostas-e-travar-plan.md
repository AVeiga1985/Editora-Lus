---
title: 'Enviar as 22 respostas e travar'
type: feature
ticket: '2'
created: '2026-12-21'
status: built
baseline_revision: '04788737474b186851ec9ebbe3b5bc85594dc5c7'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e02-briefing-do-autor/ux-epic-e02-briefing-do-autor.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-39, E02-REQ-40, E02-REQ-41, E02-REQ-42, E02-REQ-43, E02-REQ-44, E02-REQ-45, E02-REQ-46, E02-REQ-47, E02-REQ-48, E02-REQ-49, E02-REQ-50, E02-REQ-51, E02-REQ-52, E02-REQ-53, E02-REQ-54, E02-REQ-55, E02-REQ-65, E02-REQ-66, E02-REQ-67, E02-REQ-68, INV-1, INV-2, INV-5, INV-6, INV-7, OKR-1, OKR-3, OKR-4

**Problem:** Story S1 implemented saving individual briefing answers, but on the 22nd answer there is no confirmation dialog, no final submission RPC/action to lock the form and transition the order to `aguardando_blueprint` with UTC `respostas_enviadas_em`, and no 4-stage author-space stepper marking «Briefing» as current.

**Approach:** Add `SECURITY DEFINER` RPC `public.briefing_enviar` (acquiring `FOR UPDATE` on the `app.pedidos` row before checking owner, `aguardando_blueprint` idempotency, and 22 non-empty answers; atomic `aguardando_blueprint` + UTC `respostas_enviadas_em` + `pedido.evento.briefing_enviado`), Server Action `enviarBriefingFinal`, native `<dialog>` confirmation (focus on Cancelar), «Enviar as 22 respostas» action, read-only locked view with localized «enviado em» timestamp (no hydration mismatch, no countdown timer) and 24h message, and the 4-stage stepper on `/pedido/[id]`.

## Boundaries & Constraints

**Always:** `INV-1`, `INV-2`, `INV-5`, `INV-6`, `INV-7`. Save the 22nd answer before opening the confirmation dialog. Record `respostas_enviadas_em` in UTC (`timestamptz`). Log only IDs, timestamps, and error codes—never answer text. No countdown timer. No n8n call on final submit.

**Never:** Do not alter order states outside `confirmado` and `respondendo` (except idempotent read on `aguardando_blueprint`). Do not expose any UI or RPC to reopen a submitted briefing. Do not call n8n. Do not touch E03 (blueprint review/upload) or E01 payment flows.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E02-REQ-39 / E02-REQ-40 | 22ª resposta enviada | Envio da pergunta 22 válida | Grava resposta 22 primeiro; abre `<dialog>` «Enviar as 22 respostas?» com foco em «Cancelar» | No error expected |
| E02-REQ-39 (falha) | Falha ao gravar 22ª resposta | Erro de rede/servidor ao salvar pergunta 22 | Não abre o `<dialog>`; reutiliza o tratamento de erro da S1 e mantém o formulário editável | Mensagem de erro da S1 |
| E02-REQ-41 / E02-REQ-42 / E02-REQ-43 | Cancelar dialog | Clique em «Cancelar» ou ESC | Fecha dialog sem enviar; mantém todas as 22 posições da régua reabríveis | No error expected |
| E02-REQ-08 / E02-REQ-44 / E02-REQ-45 | Envio disponível | 22 respostas gravadas e `estado = 'respondendo'` | Exibe ação «Enviar as 22 respostas» que abre o dialog de confirmação | No error expected |
| E02-REQ-46 | Respostas incompletas | Chamada a `briefing_enviar` com `< 22` respostas | Recusa envio final e mantém formulário destravado | Erro `incompleto` |
| E02-REQ-47..50 / E02-REQ-65..67 | Confirmação do envio | Clique em confirmar no dialog | Transiciona para `aguardando_blueprint`, grava `respostas_enviadas_em` UTC e evento sem texto | No error expected |
| E02-REQ-09..11 / E02-REQ-52 | Briefing travado | `estado = 'aguardando_blueprint'` | Mostra briefing em leitura com carimbo «enviado em» formatado no fuso local (sem hydration mismatch) e «Seu blueprint sai em até 24h.» (sem cronômetro, sem reabertura) | No error expected |
| E02-REQ-51 | Escrita pós-envio | Chamada `briefing_resposta_gravar` em `aguardando_blueprint` | Recusa gravação e mantém texto original | Erro `ja_enviado` |
| E02-REQ-53 | Envio duplicado | Pedido já em `aguardando_blueprint` (outra aba) | Retorna estado travado sem gravar novamente nem sobrescrever `respostas_enviadas_em` | No error expected |
| E02-REQ-54 | Falha no envio final | Erro de rede/servidor em `enviarBriefingFinal` | Mantém formulário aberto e anuncia erro com opção de tentar de novo | Mensagem + retry |
| E02-REQ-55 | Sem n8n | Envio final gravado | Nenhuma chamada ou disparo para webhook n8n | No error expected |
| E02-REQ-68 | Etapa na régua | Página `/pedido/[id]` no briefing | Régua de 4 etapas do Espaço do autor marca «Briefing» como atual (`aria-current="step"`) | No error expected |
| INV-2 | Não-dono | `briefing_enviar` chamado por outro utilizador | Rejeita sem alterar `app.pedidos` nem `app.pedido_eventos` | Erro `pedido_nao_encontrado` |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261226000000_briefing_rpcs.sql` -- RPCs da S1 (`briefing_respostas_ler`, `briefing_resposta_gravar` já recusa `aguardando_blueprint`)
- `supabase/migrations/20261222000100_operacao.sql` -- já define `app.pedidos.respostas_enviadas_em` e fila admin que a consome
- `supabase/migrations/20261227000000_briefing_enviar_rpc.sql` -- nova migração com `app.briefing_enviar` e `public.briefing_enviar` (`SECURITY DEFINER`)
- `actions/briefing.ts` -- adicionar Server Action `enviarBriefingFinal`
- `lib/i18n/{pt,en,es}.ts` e `lib/i18n/index.ts` -- chaves trilíngues para dialog, envio final, erros, `pedido.evento.briefing_enviado` e régua de 4 etapas
- `components/briefing/dialog-envio.tsx` -- novo `<dialog>` nativo com foco inicial em «Cancelar»
- `components/briefing/etapas.tsx` -- nova régua de 4 etapas do Espaço do autor marcando «Briefing» como atual
- `components/briefing/briefing.tsx` -- integrar abertura do dialog na 22ª, botão «Enviar as 22 respostas», erro/retry e vista travada
- `app/(chrome)/pedido/[id]/page.tsx` -- renderizar `EtapasDoPedido` em `ColunaDoBriefing`
- `supabase/tests/rls.test.sql`, `actions/briefing.test.ts`, `components/briefing/briefing.test.tsx` -- testes unitários, de componente e pgTAP

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/20261227000000_briefing_enviar_rpc.sql` -- criar `app.briefing_enviar` e `public.briefing_enviar` (`SECURITY DEFINER`) com `SELECT ... FOR UPDATE` na linha do pedido antes de validar dono, `inclui_criacao = true`, idempotência em `aguardando_blueprint`, 22 respostas não vazias, transição para `aguardando_blueprint`, `respostas_enviadas_em = now()` (UTC) e evento `pedido.evento.briefing_enviado` sem texto -- garante envio atómico, idempotência concorrente e travamento seguro (INV-1, INV-2, OKR-1, OKR-3, OKR-4)
- [x] `actions/briefing.ts` -- adicionar `enviarBriefingFinal` chamando `briefing_enviar` sem chamadas n8n e revalidando `/pedido/[id]` -- liga UI à RPC
- [x] `lib/i18n/{pt,en,es}.ts` e `lib/i18n/index.ts` -- adicionar chaves de dialog, travamento, prazo 24h, erro/retry, `pedido.evento.briefing_enviado` e etapas da régua -- cumpre INV-6 e INV-7
- [x] `components/briefing/dialog-envio.tsx` -- criar `<dialog>` nativo com explicação da trava e foco programático em «Cancelar» -- cumpre E02-REQ-39..42
- [x] `components/briefing/etapas.tsx` -- criar régua de 4 etapas do Espaço do autor marcando «Briefing» com `aria-current="step"` -- cumpre E02-REQ-68
- [x] `components/briefing/briefing.tsx` e `app/(chrome)/pedido/[id]/page.tsx` -- integrar fluxo da 22ª resposta, ação «Enviar as 22 respostas», tratamento de falha/duplicidade, vista em leitura e régua de 4 etapas -- entrega fluxo completo S2
- [x] `actions/briefing.test.ts`, `components/briefing/briefing.test.tsx`, `supabase/tests/rls.test.sql` -- cobrir todos os cenários da matriz I/O e invariantes -- garante verificação sem regressões

**Acceptance Criteria:**
- E02-REQ-08 / E02-REQ-44 / E02-REQ-45: WHILE all 22 answers are saved and the form is not submitted, the system shall offer «Enviar as 22 respostas» and open «Enviar as 22 respostas?» on click.
- E02-REQ-39 / E02-REQ-40 / E02-REQ-42: WHEN the client submits answer 22, the system shall save answer 22 first, then open «Enviar as 22 respostas?» with focus on «Cancelar».
- E02-REQ-47..50 / E02-REQ-65..67 / OKR-1 / OKR-3 / OKR-4: WHEN the client confirms submission, the system shall atomically set `estado = 'aguardando_blueprint'`, record `respostas_enviadas_em` in UTC, log `pedido.evento.briefing_enviado` without answer text, and lock the form.
- E02-REQ-09..11 / E02-REQ-52: WHEN `estado = 'aguardando_blueprint'`, the system shall render the briefing read-only with the localized «enviado em» timestamp (formatted in the author's local timezone without hydration mismatch) and «Seu blueprint sai em até 24h.», no countdown timer, and no reopen action.

## Implementation Notes

## Plan Change Log

- **2026-12-21 (party-mode):** (1) `app.briefing_enviar` adquire `FOR UPDATE` na linha de `app.pedidos` antes de validar estado e contar as 22 respostas, garantindo idempotência concorrente real; (2) vista travada passa a exibir o carimbo «enviado em» em `pt`/`en`/`es`, formatado no fuso local do autor sem hydration mismatch e sem cronômetro; (3) adicionada linha explícita na matriz I/O para falha ao gravar a 22ª resposta (não abre `<dialog>` e reutiliza erro da S1).

## Review Triage Log

- **high (`patch`)** — `app/(chrome)/pedido/[id]/page.tsx` (lines 214–216) & `supabase/migrations/20261217000000_composicao_e_pix.sql` (`app.pedido_resumo`): `app.pedido_resumo` does not include `respostas_enviadas_em`, so after reloading `/pedido/[id]` in `aguardando_blueprint` the «enviado em» timestamp is omitted (`E02-REQ-09..11`, `E02-REQ-52`). Verified: `app.pedido_resumo` only returns `criado_em`, `pagamento_solicitado_em`, `pagamento_confirmado_em`, `cancelado_em`.
- **medium (`patch`)** — `supabase/tests/rls.test.sql`: Plan execution task required pgTAP tests for `briefing_enviar` (`INV-1`, `INV-2`, `E02-REQ-46`, `E02-REQ-51`, `E02-REQ-53`), but the file was not updated. Verified: absent from diff.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck e vitest passam sem erros
- `npm run build` -- expected: build Next.js conclui com código 0

**Manual checks (if no CLI):**
- Em `/pedido/[id]`, enviar a 22ª resposta, confirmar foco em «Cancelar», cancelar e reabrir posições na régua, clicar em «Enviar as 22 respostas», confirmar e verificar estado travado com mensagem de 24h e régua de 4 etapas marcando «Briefing».

## Code Review

### 2026-12-21
0 `decision-needed`, 10 `patch`, 0 `defer`, 3 `rejected`.

- [x] [Review][Patch] Unsaved edits in active textarea silently discarded on final submission [components/briefing/briefing.tsx:304]
- [x] [Review][Patch] `<dialog>` missing `onClose` handler can desync React state [components/briefing/dialog-envio.tsx:64]
- [x] [Review][Patch] Missing UI test for final-submission error and retry (E02-REQ-54) [components/briefing/briefing.test.tsx:368]
- [x] [Review][Patch] Missing UI test for ESC (`onCancel`) dismissal and reopen (E02-REQ-41, E02-REQ-42) [components/briefing/briefing.test.tsx:368]
- [x] [Review][Patch] Missing `/pedido/[id]` page integration assertions for `EtapasDoPedido` and `respostasEnviadasEmInicial` [app/(chrome)/pedido/[id]/page.test.tsx:44]
- [x] [Review][Patch] Missing pgTAP assertions for `estado_invalido` and `respostas_enviadas_em` preservation on duplicate submit [supabase/tests/rls.test.sql:2015]
- [x] [Review][Patch] Inline type cast on `ficha` for `respostas_enviadas_em` [app/(chrome)/pedido/[id]/page.tsx:214]
- [x] [Review][Patch] `Intl.DateTimeFormat(undefined, ...)` uses browser locale instead of app locale [components/briefing/briefing.tsx:69]
- [x] [Review][Patch] Hardcoded `22` instead of `TOTAL_PERGUNTAS_BRIEFING` [components/briefing/briefing.tsx:522]
- [x] [Review][Patch] `confirmarEnvioFinal` lacks `if (enviandoFinal) return;` guard [components/briefing/briefing.tsx:315]

**Rejected:**
- `R1` (`false`): `EtapasDoPedido` marking `atual="briefing"` in `aguardando_blueprint` matches the frozen intent (`E02-REQ-68` and `Never: Do not touch E03`).
- `R3` (`low`): `{data}` at the end of `briefing.leitura.enviadoEm` is consistent across `pt`, `en`, and `es`; negligible impact.
- `R12` (`false`): 22 saved answers in `confirmado` state is unreachable because `briefing_resposta_gravar` transitions `confirmado` to `respondendo`.
