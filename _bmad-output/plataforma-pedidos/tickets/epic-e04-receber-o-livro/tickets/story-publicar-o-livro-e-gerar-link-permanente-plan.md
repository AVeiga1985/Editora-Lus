---
title: 'Publicar o livro e gerar link permanente'
type: feature
ticket: 1
created: '2026-12-22'
status: ready-for-dev
baseline_revision: '8d4932fc175924c930609f7fbb62e17670fe2572'
route: full
route_source: auto
risk: medium
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-01, E04-REQ-02, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-14, E04-REQ-15, INV-14, INV-15, INV-16, INV-17, OKR-2, OKR-3

**Problem:** E05's `app.arquivo_registar` only publishes a book once all 3 formats are uploaded, does not generate `link_token`, and closes the order immediately on upload instead of waiting for the author's first open (`livro_aberto_em`).

**Approach:** Add an idempotent SQL migration (`supabase/migrations/20261230000000_e04_publicar_livro.sql`) implementing `AD-49`, `AD-50`, and `AD-51` in `app.arquivo_registar`, expose `linkToken` in `actions/admin.ts`, and add/update tests. Updating `app.pedido_fechar` is deferred to Story `5.2`.

## Boundaries & Constraints

**Always:**
- `INV-14` (publicação pelo upload): book publication is recorded only via admin upload through `app.arquivo_registar`.
- `INV-15` (sem marcação manual): reject any manual "livro publicado" marking outside the upload flow.
- `INV-16` (limite 50 MB): reject files exceeding `50_000_000` bytes.
- `INV-17` (extensões declaradas): accept only `pdf`, `epub`, or `docx` for `p_tipo = 'livro'`.
- Preserve `p_tipo = 'blueprint'` behavior, the 9 `app.estado_pedido` enum values (`AD-50`), append-only `app.arquivos` (`AD-51`), and original `livro_publicado_em` and `link_token` on re-upload.

**Never:**
- Do not add manual "publish book" toggles.
- Do not modify `app.pedido_fechar` in this story (deferred to Story `5.2`, together with `public.livro_marcar_aberto`).
- Do not implement author reading/download or `public.livro_marcar_aberto` (Story `5.2`).
- Do not implement the `/l/[token]` public route (Story `5.3`).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-01 | First valid book upload | Admin uploads valid `pdf` (`<= 50_000_000` bytes) on `aprovado` order with `inclui_criacao = true` | `app.arquivo_registar` inserts row in `app.arquivos`, sets `livro_publicado_em`, generates unique `link_token`, logs `pedido.evento.livro_publicado`, returns `{ ok: true, publicado: true, link_token }` | No error expected |
| E04-REQ-02 / INV-14 / INV-15 | Manual publication attempt | Attempt to mark `livro_publicado` outside upload flow or by non-admin | Rejected by RPC/UI | `nao_admin` or `estado_invalido` |
| E04-REQ-08 / INV-16 | File exceeds 50 MB | `p_tamanho_bytes > 50_000_000` | Upload/RPC refused before recording | `ficheiro_grande` |
| E04-REQ-09 / INV-17 | Invalid extension | `.txt` or `.zip` file for `p_tipo = 'livro'` | Upload/RPC refused before recording | `extensao` |
| E04-REQ-10 / AD-51 | Re-upload on published order | Admin uploads new valid `pdf`/`epub`/`docx` on already-published order | New row appended to `app.arquivos`; original `livro_publicado_em` and `link_token` preserved; no duplicate `pedido.evento.livro_publicado` | No error expected |
| E04-REQ-14 / E04-REQ-15 / OKR-2 / OKR-3 | OKR 48h interval | Order with `aprovado_em` and `livro_publicado_em` | `livro_publicado_em - aprovado_em` remains computable for OKR-2 and OKR-3 monthly metrics | No error expected |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261223000000_entregas_e_servicos.sql` -- current `app.arquivo_registar` requiring 3 formats and calling `app.pedido_fechar`
- `supabase/migrations/20261222000100_operacao.sql` -- current `app.pedido_fechar` checking `livro_publicado_em is not null`
- `supabase/migrations/20261224000000_relatorio_e_reclamacoes.sql` -- OKR-2 and OKR-3 views using `livro_publicado_em` and `aprovado_em`
- `lib/upload/autorizar.ts` -- server-side pre-filter for signed upload URLs (`LIMITE_ENTREGA_BYTES = 50_000_000`, `FORMATOS_ACEITOS`)
- `lib/upload/autorizar.test.ts` -- unit tests for `autorizarUpload`
- `actions/admin.ts` -- `registarEntrega` server action calling `arquivo_registar`
- `components/admin/upload-entrega.tsx` -- admin upload UI for blueprint and livro
- `components/admin/upload-entrega.test.tsx` -- component tests for `UploadEntrega`

## Tasks & Acceptance

**Execution:**
- [ ] `supabase/migrations/20261230000000_e04_publicar_livro.sql` -- Add `app.pedidos.livro_aberto_em`, index `idx_arquivos_pedido_tipo_formato_criado`, ensure unique index on `app.pedidos(link_token)` (if not already present), and update `app.arquivo_registar` (`p_tipo = 'livro'` publishes on first valid format, sets `livro_publicado_em = coalesce(livro_publicado_em, now())`, `link_token = coalesce(link_token, encode(extensions.gen_random_bytes(32), 'hex'))`, logs `pedido.evento.livro_publicado` only on first publish, returns `link_token` including on idempotent retry) -- Implements `AD-49`, `AD-50`, `AD-51`, `E04-REQ-01`, `E04-REQ-10`.
- [ ] `actions/admin.ts` -- Return `linkToken` in `registarEntrega` -- Exposes generated `link_token` to caller.
- [ ] `components/admin/upload-entrega.tsx` -- Update post-upload feedback to reflect book publication on the first valid format (`pdf`, `epub`, or `docx`) instead of waiting for 3 formats, distinguishing first publish from re-upload ("nova versão adicionada — link permanente mantido"); do not render a clickable `/l/[token]` link yet (belongs to Story `5.3`).
- [ ] `lib/upload/autorizar.test.ts`, `components/admin/upload-entrega.test.tsx`, & `actions/admin.test.ts` -- Add unit/component tests for `livro` extension/size validation, `registarEntrega` returning `linkToken`, and `UploadEntrega` reflecting first-format publication vs. re-upload -- Covers I/O matrix edge cases.

**Acceptance Criteria:**
- E04-REQ-01: WHEN an admin completes a valid book file upload (`pdf`, `epub`, or `docx`, `<= 50_000_000` bytes) on an `aprovado` order, the system shall publish the book, record `livro_publicado_em`, and generate a unique `link_token`.
- E04-REQ-02: The system shall reject any manual "livro publicado" marking outside the upload flow.
- E04-REQ-08: IF a book file exceeds `50_000_000` bytes, THEN the system shall refuse the upload and inform the admin.
- E04-REQ-09: IF a book file has an extension other than `pdf`, `epub`, or `docx`, THEN the system shall refuse the upload and inform the admin.
- E04-REQ-10: WHEN an admin uploads a new book file for an already-published order, the system shall append a new row in `app.arquivos` while preserving the original `link_token` and `livro_publicado_em`.
- E04-REQ-14 / E04-REQ-15: WHEN the book is published, the system shall keep `livro_publicado_em` and `aprovado_em` recorded so `livro_publicado_em - aprovado_em` is computable for `OKR-2` and `OKR-3`.

## Implementation Notes

## Plan Change Log

- 2026-12-22 (party mode, pass 2): Deferred `app.pedido_fechar` change to Story `5.2` (removing release coupling with `5.2`); confirmed exact test file `actions/admin.test.ts` and SQL scripts (`npm run verificar:sql`, `npm run verificar:migracao`); specified first-publish vs. re-upload feedback in `components/admin/upload-entrega.tsx`.
- 2026-12-22 (party mode): Paired release with Story `5.2` (so `app.pedido_fechar` requiring `livro_aberto_em` does not block orders in production); ensured `UNIQUE` index on `app.pedidos(link_token)`; added `components/admin/upload-entrega.tsx` post-upload status update (no clickable `/l/[token]` link until `5.3`); added SQL verification and `actions/admin.test.ts` to Verification.

## Review Triage Log

## Design Notes

- `app.pedido_fechar` update is deferred to Story `5.2` (alongside `public.livro_marcar_aberto`) so Story `5.1` can ship independently without blocking order closure in production.
- Use migration timestamp `20261230000000_e04_publicar_livro.sql` because migrations `20261223000000` through `20261229000000` already exist in `supabase/migrations/`.
- Keep the `50_000_000` bytes decimal limit established in E05 S2 (`20261223000000_entregas_e_servicos.sql` and `lib/upload/autorizar.ts`).
- Do not render a clickable `/l/[token]` link or copy-link button in `upload-entrega.tsx` during Story `5.1` (the route ships in Story `5.3`).

## Verification

**Commands:**
- `npm test -- lib/upload/autorizar.test.ts components/admin/upload-entrega.test.tsx actions/admin.test.ts` -- expected: all tests pass
- `npm run verificar:migracao` -- expected: migration `20261230000000_e04_publicar_livro.sql` applies cleanly
- `npm run verificar:sql` -- expected: SQL tests pass, verifying `livro_publicado_em` and unique `link_token` are set on first valid upload, preserved on re-upload, and `pedido.evento.livro_publicado` is logged once
- `npm run lint` -- expected: exit code 0
- `npm run typecheck` -- expected: exit code 0


## Code Review

### 2026-12-22

**Code review complete.** 0 `decision-needed`, 8 `patch`, 4 `defer`, 2 rejected.

- [x] [Review][Patch] Stale pgTAP assertions in rls.test.sql break SQL verification against new book-publish contract [supabase/tests/rls.test.sql:1827]
- [x] [Review][Patch] Missing pgTAP/SQL tests for first-format publication, link_token generation, and re-upload preservation [supabase/migrations/20261230000000_e04_publicar_livro.sql:145]
- [x] [Review][Patch] Hardcoded Portuguese string in UploadEntrega breaks trilingual i18n (INV-6/INV-7) [components/admin/upload-entrega.tsx:93]
- [x] [Review][Patch] Consecutive book uploads before router.refresh() settles show wrong publication message [components/admin/upload-entrega.tsx:81]
- [x] [Review][Patch] Stale estado_pedido returned for blueprint uploads in app.arquivo_registar [supabase/migrations/20261230000000_e04_publicar_livro.sql:154]
- [x] [Review][Patch] Unbounded numeric regex before bigint cast on storage.objects metadata size [supabase/migrations/20261230000000_e04_publicar_livro.sql:131]
- [x] [Review][Patch] Implicit pgcrypto extension dependency for extensions.gen_random_bytes [supabase/migrations/20261230000000_e04_publicar_livro.sql:167]
- [x] [Review][Patch] Minor unit test coverage gaps for linkToken null fallback and blueprint upload with livroPublicadoEm set [actions/admin.test.ts:193]
- [x] [Review][Defer] Missing validation for p_nome_original in app.arquivo_registar [supabase/migrations/20261230000000_e04_publicar_livro.sql:146] — deferred: pre-existing pattern from E05 app.arquivo_registar
- [x] [Review][Defer] Fragile LIKE path validation in app.arquivo_registar [supabase/migrations/20261230000000_e04_publicar_livro.sql:71] — deferred: pre-existing path validation pattern from E05 app.arquivo_registar
- [x] [Review][Defer] Unrelated agent memory file modified in working tree [_bmad-output/party-mode/memories/installed/memory.md:1] — deferred: non-production memory file; exclude from story commit
- [x] [Review][Defer] Duplicated servico_criar drop workaround in SQL verification scripts [scripts/_testes-sql.mjs:1] — deferred: pre-existing migration-replay workaround across SQL runners

#### Rejected

- 50 MB boundary (`50_000_000` vs `52_428_800` bytes) — `false`: approved plan Design Notes explicitly mandate keeping the `50_000_000` decimal bytes limit established in E05 S2.
- `/l/[token]` route, OKR views, and proactive `livro_aberto_em` column scope — `false`: explicitly scoped in the approved plan (`livro_aberto_em` is tasked in Story 5.1; `/l/[token]` is Story 5.3; OKR views exist in `20261224000000_relatorio_e_reclamacoes.sql`).
