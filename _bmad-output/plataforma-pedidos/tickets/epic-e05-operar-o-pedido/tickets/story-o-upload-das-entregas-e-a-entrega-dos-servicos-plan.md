---
title: 'O upload das entregas e a entrega dos serviços'
type: feature
ticket: '2'
created: '2026-12-20'
status: approved
baseline_revision: 'aea674bf610302bf44564390a870fccb01cbf793'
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
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-upload.html
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-papel.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E05-REQ-25, E05-REQ-26, E05-REQ-27, E05-REQ-28, E05-REQ-29, E05-REQ-30, E05-REQ-31, E05-REQ-32, E05-REQ-33, E05-REQ-34, E05-REQ-35, E05-REQ-36, E05-REQ-37, E05-REQ-69, E05-REQ-70, E05-REQ-71, E05-REQ-74 · INV-1, INV-2, INV-3, INV-4, INV-6, INV-7, INV-13, INV-14, INV-15, INV-16, INV-17 · OKR-1, OKR-2, OKR-3

**Problem:** O painel já lista a fila e confirma o pagamento (E05 S1), mas o administrador ainda não consegue publicar o blueprint nem o livro por URL assinada, nem marcar serviços como entregues para fechar o pedido. Além disso, a costura `app.arquivo_registar` deixada em S1 bloqueia uma segunda versão de blueprint, não valida objeto ausente no Storage, não recusa `apos_aprovacao`, não fecha o livro ao completar os 3 formatos, e `app.item_entregar` ainda não existe.

**Approach:** Uma migração aditiva (`20261223000000_entregas_e_servicos.sql`) ajusta o limite do bucket `entregas` para `50000000` bytes, substitui `app.arquivo_registar` com todas as validações (`nao_admin`, `extensao`, `ficheiro_grande`, `objeto_ausente`, `tamanho_divergente` contra `storage.objects.metadata->>'size'`, `apos_aprovacao`, multi-versão de blueprint, `SELECT ... FOR UPDATE` em `app.pedidos`, idempotência por `caminho`, publicação automática única do livro com `pdf`+`epub`+`docx`), cria `app.item_entregar` (também com `FOR UPDATE` e `pedido_fechar` idempotente), adiciona wrappers `public.*`, garante políticas de `storage.objects` em `entregas` e expõe `app.listar_entregas_orfas()` para varredura diária (>24 h) via API de Storage (sem depender de `DELETE FROM storage.objects` ou `pg_cron` «se disponível»). Na aplicação, cria `lib/upload/autorizar.ts` (server-only, pré-filtro barato que gera URL assinada para `PUT` direto do browser; o Postgres continua a ser a fonte única de verdade), estende `actions/admin.ts`, `lib/admin/leitura.ts`, `lib/dominio/erros.ts`, `lib/i18n/{pt,en,es}.ts` e o papel do pedido (`components/admin/papel-do-pedido.tsx`) com o bloco de upload (`#enviando`, `#erro`, retry de `registarEntrega(caminho)` após `PUT` bem-sucedido), lista de versões (atual destacada + anteriores discretas), entrega de serviços com prazo/"sem prazo declarado" e aviso de atraso derivado.

## Boundaries & Constraints

**Always:**
- INV-1/2/3 — bucket `entregas` privado; caminho `{pedido_id}/{blueprint|livro}/...`; nenhuma leitura/escrita cruzada entre clientes.
- INV-4 — `autorizar`, `arquivo_registar`, `item_entregar` e `abrirEntrega` validam `app.e_admin()` antes de agir.
- INV-6/7 — todas as strings de UI e códigos de erro em `pt`, `en` e `es` no catálogo `lib/i18n`; nenhuma mensagem crua da base na tela.
- INV-13 / E05-REQ-74 — atraso de serviço é sempre derivado das datas na vista `app.pedidos_operacao`; nunca criar coluna de atraso.
- INV-14 / INV-15 / E05-REQ-30 / E05-REQ-71 — blueprint e livro são publicados exclusivamente pelo registo do upload; não expor nenhuma ação ou RPC de "marcar publicado".
- INV-16 / E05-REQ-32 — limite estrito de `50 000 000` bytes (50 MB decimais) no bucket, em `autorizar` e em `app.arquivo_registar`; recusa mostra peso e limite.
- INV-17 / E05-REQ-33 — blueprint aceita somente `pdf`; livro aceita somente `pdf`, `epub`, `docx`; recusa mostra extensões aceites.
- E05-REQ-31 — nova versão de blueprint não apaga nem substitui as versões anteriores em `app.arquivos`.
- E05-REQ-70 — registar blueprint não altera `pedidos.estado` nem `situacao`.
- Manter intactas as assinaturas das costuras de E03 (`app.arquivo_registar`, `app.blueprint_publicado`).

**Never:**
- Não fazer o upload passar pelo corpo de Server Action ou Route Handler (upload é sempre `PUT` direto na URL assinada do Storage).
- Não criar ação ou botão de "marcar publicado".
- Não adicionar coluna de atraso nem de "publicado_em" em `app.arquivos`.
- Não alterar migrações antigas (`20261214*`–`20261222*`).
- Não implementar relatório mensal / reclamações (S3) nem consultas / catálogo / administradores (S4).
- Não fazer merge no `main` nem remover o worktree.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E05-REQ-27 | Autorização de upload | Cliente comum pede URL assinada | Recusa `nao_admin`; admin recebe `{ caminho, token, signedUrl }` para `{pedido_id}/{tipo}/...` | `erros.nao_admin` |
| E05-REQ-32 | Ficheiro grande | PDF de 51 000 000 bytes | Recusa com peso e limite (50 MB); nenhuma linha em `app.arquivos` | `erros.ficheiro_grande` |
| E05-REQ-33 | Extensão recusada | Ficheiro `.doc` no blueprint | Recusa com extensões aceites (`pdf`); nenhuma linha em `app.arquivos` | `erros.extensao` |
| E05-REQ-34 | Objeto ausente | `arquivo_registar` sem objeto em `storage.objects` | Recusa `objeto_ausente`; nenhuma linha em `app.arquivos` | `erros.objeto_ausente` |
| E05-REQ-28 / E05-REQ-70 | Blueprint publicado | Admin regista PDF de blueprint em `aguardando_blueprint` / `em_revisao` | Versão publicada com data e link «abrir»; situação do pedido não muda | — |
| E05-REQ-31 | Segunda versão blueprint | Segundo upload de PDF de blueprint no mesmo pedido | Nova linha criada; versão anterior continua listada e acessível | — |
| E05-REQ-35 | Blueprint após aprovação | Upload/registo de blueprint em pedido `aprovado` ou `concluido` | Recusa `apos_aprovacao` | `erros.apos_aprovacao` |
| E05-REQ-29 / E05-REQ-30 / E05-REQ-71 | Livro publicado | `pdf`, `epub` e `docx` registados em pedido `aprovado` | `livro_publicado_em` gravado, evento registado, `pedido_fechar` avaliado; sem ação de marcar publicado | — |
| E05-REQ-36 / E05-REQ-37 | Entrega de serviços e fecho | Admin marca todos os serviços pendentes como entregues; livro publicado (se inclui) | `entregue_em` gravado, evento registado; pedido passa a `concluido` | `nao_admin`, `item_entregue`, `estado_invalido` |
| E05-REQ-25 / E05-REQ-26 / E05-REQ-69 / E05-REQ-74 | Atrasos e sem prazo | Serviço com prazo vencido há 3 dias e serviço com `prazo_horas = null` | Exibe «atrasado há 3d» e «sem prazo declarado» (sem data-limite); sem prazo nunca entra no filtro de atraso; nenhuma coluna de atraso | — |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261223000000_entregas_e_servicos.sql` -- (novo) migração aditiva: `entregas` com `file_size_limit = 50000000`; `app.arquivo_registar` completo (multi-versão, `apos_aprovacao`, `extensao`, `ficheiro_grande`, `objeto_ausente`, `tamanho_divergente` via `metadata->>'size'`, `FOR UPDATE` em `app.pedidos`, idempotência por `caminho`, publicação única do livro nos 3 formatos + `pedido_fechar` idempotente); `app.item_entregar` (com `FOR UPDATE` em `app.pedidos`); wrappers `public.arquivo_registar` e `public.item_entregar`; políticas de `storage.objects` em `entregas`; função `app.listar_entregas_orfas()` (>24 h) para remoção via API de Storage.
- `lib/upload/autorizar.ts` -- (novo, `server-only`) `autorizarUpload(pedidoId, tipo, formato, tamanhoBytes, nomeOriginal)`: valida admin, extensão, tamanho (`1..50_000_000`), estado (`apos_aprovacao` para blueprint; `aprovado` para livro), gera caminho `{pedido_id}/{tipo}/{timestamp}-{uuid}.{formato}` e emite `createSignedUploadUrl` no bucket `entregas`.
- `lib/dominio/erros.ts` -- adicionar códigos `extensao`, `ficheiro_grande`, `objeto_ausente`, `tamanho_divergente`, `apos_aprovacao`, `item_entregue`, `entrega_ausente`, `entrega_falhou`.
- `actions/admin.ts` -- adicionar Server Actions finas: `solicitarUploadEntrega`, `registarEntrega`, `abrirArquivoEntrega`, `entregarServico`.
- `lib/admin/leitura.ts` -- ler `arquivos` do pedido (`lerPapelDoPedido`) e devolver versões de blueprint/livro + helper de cálculo de prazo/atraso de item.
- `components/admin/upload-entrega.tsx` -- (novo) componente cliente para upload direto via `PUT` na URL assinada com estados `#enviando`, `#erro` (peso/limite ou extensões aceites) e retry de `registarEntrega(caminho)` caso o `PUT` já tenha concluído; lista de versões de blueprint (atual destacada + anteriores acessíveis e discretas) e status dos 3 formatos do livro (`pdf`, `epub`, `docx`).
- `components/admin/papel-do-pedido.tsx` -- integrar `UploadEntrega` e atualizar secção de serviços com data-limite / «sem prazo declarado», pílula de atraso e botão «Marcar entregue».
- `lib/i18n/{pt,en,es}.ts` e `lib/i18n/index.ts` -- novas chaves `admin.upload.*`, `admin.servicos.*`, `erros.*` nos 3 idiomas e inclusão em `CHAVES_DO_ADMIN`.
- `lib/upload/autorizar.test.ts` -- (novo) testes unitários de autorização (não-admin, >50 MB, extensão inválida, `apos_aprovacao`, sucesso).
- `supabase/tests/rls.test.sql` -- acrescentar casos de teste para `arquivo_registar` (objeto ausente, extensão, tamanho, multi-versão, `apos_aprovacao`, 3 formatos do livro, retry com mesmo `caminho` sem duplicar linha), `item_entregar` (fecho do pedido, ordem inversa livro↔serviços e idempotência de `pedido_fechar`), e bloqueio não-admin em `item_entregar` / `abrirArquivoEntrega`.
- `scripts/verificar-migracao.mjs` -- atualizar `RPCS_PUBLICAS` com `arquivo_registar` e `item_entregar`.

## Tasks & Acceptance

**Execution:**
- [ ] `supabase/migrations/20261223000000_entregas_e_servicos.sql` -- migração aditiva com bucket 50 000 000, `app.arquivo_registar`, `app.item_entregar`, wrappers `public.*`, políticas de `storage.objects` e varredura diária de órfãos -- E05-REQ-27..37, INV-14..17
- [ ] `lib/dominio/erros.ts` -- mapear novos códigos de erro -- INV-6/7
- [ ] `lib/upload/autorizar.ts` -- autorização server-only e URL assinada no bucket `entregas` -- E05-REQ-27, E05-REQ-32, E05-REQ-33, E05-REQ-35
- [ ] `actions/admin.ts` -- Server Actions de upload assinado, registo, abertura assinada e entrega de serviço -- E05-REQ-27..37
- [ ] `lib/admin/leitura.ts` -- carregar `arquivos` do pedido em `lerPapelDoPedido` -- E05-REQ-28, E05-REQ-29, E05-REQ-31
- [ ] `lib/i18n/{pt,en,es,index}.ts` -- traduções `admin.upload.*`, `admin.servicos.*`, `erros.*` nos 3 idiomas -- INV-6/7
- [ ] `components/admin/upload-entrega.tsx` -- UI de upload direto (`#enviando`, `#erro`), versões de blueprint e 3 formatos do livro -- E05-REQ-28..33, E05-REQ-71
- [ ] `components/admin/papel-do-pedido.tsx` -- integrar `UploadEntrega` e botão «Marcar entregue» com prazo / «sem prazo declarado» / atraso -- E05-REQ-25, E05-REQ-26, E05-REQ-36, E05-REQ-37, E05-REQ-69
- [ ] `lib/upload/autorizar.test.ts`, `supabase/tests/rls.test.sql`, `scripts/verificar-migracao.mjs` -- testes unitários, SQL e lista de RPCs -- verificação

**Acceptance Criteria:**
- E05-REQ-27: WHEN um não-admin pede URL de upload, the system shall recusar com `nao_admin`; WHEN um admin pede, shall emitir token para `{pedido_id}/{blueprint|livro}/...`.
- E05-REQ-32/33: WHEN o ficheiro excede `50 000 000` bytes ou traz extensão não declarada, the system shall recusar sem criar linha em `app.arquivos` e mostrar o motivo.
- E05-REQ-34/35: WHEN `app.arquivo_registar` é chamado sem objeto no Storage ou para blueprint após aprovação, the system shall recusar com `objeto_ausente` / `apos_aprovacao`.
- E05-REQ-28/31/70: WHEN um PDF de blueprint é registado (inclusive 2ª versão), the system shall publicar a nova versão, manter as anteriores acessíveis e não alterar a situação do pedido.
- E05-REQ-29/30/71: WHEN `pdf`, `epub` e `docx` do livro são registados, the system shall publicar o livro com data e não expor ação de «marcar publicado».
- E05-REQ-36/37: WHEN todos os serviços pendentes são marcados como entregues (e o livro publicado existe se incluído), the system shall passar o pedido a `concluido`.
- E05-REQ-25/26/69/74: WHEN um serviço tem prazo vencido ou não declara prazo, the system shall mostrar o atraso derivado ou «sem prazo declarado», sem coluna de atraso no banco.

## Implementation Notes

## Plan Change Log

- **2026-12-20 (BMad Party Mode):**
  - Substituído o agendamento vago de `pg_cron` + `DELETE FROM storage.objects` por `app.listar_entregas_orfas()` (>24 h), com remoção efetiva via API de Storage.
  - Adicionado retry de `registarEntrega(caminho)` no cliente quando o `PUT` já retornou `200 OK` mas o registo falhou por rede.
  - Exigido `SELECT ... FOR UPDATE` em `app.pedidos` em `app.arquivo_registar` e `app.item_entregar`, `app.pedido_fechar` idempotente e silencioso, e emissão única do evento de publicação do livro (`livro_publicado_em IS NULL`).
  - Esclarecido que `storage.objects.metadata->>'size'` é a fonte autoritativa para tamanho e que `app.arquivo_registar` é idempotente para o mesmo `caminho`.
  - Expandidos os testes em `supabase/tests/rls.test.sql` para ordem inversa (serviços ↔ livro), retry com mesmo `caminho`, e acesso não-admin em `item_entregar` / `abrirArquivoEntrega`.

## Review Triage Log

## Design Notes

- O upload nunca passa pelo corpo de uma função Next.js: `solicitarUploadEntrega` devolve `{ caminho, token, signedUrl }`, o browser faz `PUT` direto para a URL assinada do Supabase Storage, e em seguida chama `registarEntrega`. Se o `PUT` concluir mas `registarEntrega` falhar, o retry tenta primeiro `registarEntrega(caminho)` antes de pedir nova URL assinada.
- `lib/upload/autorizar.ts` é pré-filtro barato para não desperdiçar banda; o Postgres é a fonte única de verdade.
- `app.arquivo_registar` trava `app.pedidos` com `FOR UPDATE`, é idempotente para o mesmo `caminho`, e verifica `storage.objects` diretamente (`bucket_id = 'entregas' and name = p_caminho`) usando `metadata->>'size'` como tamanho real para garantir `objeto_ausente`, `tamanho_divergente` e `ficheiro_grande` (`<= 50000000`).
- A publicação do livro é derivada da existência dos três formatos distintos (`pdf`, `epub`, `docx`) em `app.arquivos` para o pedido; o evento e `livro_publicado_em` são gravados uma única vez (`livro_publicado_em IS NULL`), e `app.pedido_fechar` é chamado de forma idempotente e silenciosa (não fecha nem lança erro se ainda houver serviço pendente).
- `app.item_entregar` também trava `app.pedidos` com `FOR UPDATE` antes de avaliar `app.pedido_fechar`.
- Nenhuma ação de «marcar publicado» existe na UI nem nas RPCs.

## Verification

**Commands:**
- `npm run lint` -- expected: 0 erros
- `npm test` -- expected: todos os testes Vitest verdes
- `npm run build` -- expected: build Next.js verde

## Code Review

### 2026-12-20

**Code review complete.** 0 decision-needed, 19 patch, 0 defer, 1 rejected.

- [x] [Review][Patch] `app.arquivo_registar` lacks `p_tipo in ('blueprint', 'livro')` allowlist — other `app.tipo_arquivo` enum values bypass extension/state checks and enter the `livro` branch [supabase/migrations/20261223000000_entregas_e_servicos.sql:87-95]
- [x] [Review][Patch] `app.arquivo_registar` idempotency branch always returns `'publicado': true`, even when retrying the 1st or 2nd format of a book before all 3 formats exist [supabase/migrations/20261223000000_entregas_e_servicos.sql:112-125]
- [x] [Review][Patch] `app.arquivo_registar` fails open when `storage.objects.metadata->>'size'` is `NULL` or non-numeric, bypassing authoritative 50 MB and size-match validation [supabase/migrations/20261223000000_entregas_e_servicos.sql:150-159]
- [x] [Review][Patch] Race condition in `app.item_entregar`: `v_item` is selected before `FOR UPDATE` lock on `app.pedidos` and without locking `app.pedido_itens` [supabase/migrations/20261223000000_entregas_e_servicos.sql:221-233]
- [x] [Review][Patch] `UploadEntrega` falls back to `application/octet-stream` when `file.type` is empty (common on Windows for `.epub`/`.docx`), which the `entregas` bucket `allowed_mime_types` rejects [components/admin/upload-entrega.tsx:134-140]
- [x] [Review][Patch] Service deadline and overdue display (`E05-REQ-25`, `E05-REQ-26`, `E05-REQ-69`) not wired in `PapelDoPedido`: `admin.servicos.prazo_ate` and `admin.servicos.atrasado_ha` are unused and raw `${item.prazo_horas}h` is rendered [components/admin/papel-do-pedido.tsx:296-306]
- [x] [Review][Patch] Missing i18n keys `pedido.evento.livro_publicado` and `pedido.evento.item_entregue` in `lib/i18n/{pt,en,es}.ts` [lib/i18n/pt.ts:1]
- [x] [Review][Patch] `autorizarUpload` indexes `FORMATOS_ACEITOS[entrada.tipo]` without guarding against unvalidated runtime `tipo`, throwing unhandled `TypeError` [lib/upload/autorizar.ts:63-67]
- [x] [Review][Patch] Premature blueprint upload allowed in `pendente`/`em_analise` states before payment confirmation [lib/upload/autorizar.ts:89-99]
- [x] [Review][Patch] Missing `inclui_criacao` check for book uploads in `autorizarUpload`, `app.arquivo_registar`, and `UploadEntrega` [lib/upload/autorizar.ts:79-105]
- [x] [Review][Patch] `UploadEntrega` client-side size/extension validation and `registarEntrega` retry have no tests (`E05-REQ-32`, `E05-REQ-33`) [components/admin/upload-entrega.tsx:93-159]
- [x] [Review][Patch] `PapelDoPedido` service delivery button and `"sem prazo declarado"` display are untested (`E05-REQ-26`, `E05-REQ-36`) [components/admin/papel-do-pedido.tsx:127-145]
- [x] [Review][Patch] `abrirArquivoEntrega` admin guard and new delivery Server Actions (`solicitarUploadEntrega`, `registarEntrega`, `entregarServico`) have no tests (`E05-REQ-27`) [actions/admin.ts:282-452]
- [x] [Review][Patch] `app.arquivo_registar` SQL tests miss `E05-REQ-70` state preservation, `livro_publicado_em`, and `extensao`/`ficheiro_grande`/`tamanho_divergente` rejections [supabase/tests/rls.test.sql:1734-1790]
- [x] [Review][Patch] `app.listar_entregas_orfas()` has no pgTAP tests [supabase/migrations/20261223000000_entregas_e_servicos.sql:265-287]
- [x] [Review][Patch] Overdue service vs. no-deadline service filtering (`app.pedidos_operacao`) has no test with backdated timestamps (`E05-REQ-25`, `E05-REQ-69`, `E05-REQ-74`) [supabase/tests/rls.test.sql:1734-1790]
- [x] [Review][Patch] Clicking "Marcar entregue" on a second service while the first is pending overwrites `itemEntregando`; button should use `disabled={pendenteEntregar}` [components/admin/papel-do-pedido.tsx:311-318]
- [x] [Review][Patch] 0-byte file passes client check in `UploadEntrega` and is rejected by server with misleading `ficheiro_grande` [components/admin/upload-entrega.tsx:108-115]
- [x] [Review][Patch] Disabled book format upload `<label>` retains `cursor-pointer` and active hover styles when `fase !== "idle"` [components/admin/upload-entrega.tsx:240-270]

#### Rejected

- **R1** (`blind-hunter`): Missing `CHAVES_DO_ADMIN` in `lib/i18n/index.ts` — `false`: `app/admin/pedido/[id]/page.tsx:35,88` passes the full `textos(perfil.idioma)` catalog directly to `PapelDoPedido`.

### 2026-12-20 (Rodada 2)

**Code review complete.** 0 decision-needed, 12 patch, 0 defer, 0 rejected.

- [x] [Review][Patch] `entregas_dono_select` RLS policy on `storage.objects` exposes unpublished/partial book formats and unregistered orphan objects to clients [supabase/migrations/20261223000000_entregas_e_servicos.sql:35-55]
- [x] [Review][Patch] `app.arquivo_registar` does not guard `p_formato is null`, allowing SQL `NULL` comparisons to bypass extension checks [supabase/migrations/20261223000000_entregas_e_servicos.sql:93-98]
- [x] [Review][Patch] `PapelDoPedido` applies order-level `pedido.servico_atraso_ha` badge to every pending service with a deadline instead of scoping to the overdue item(s) [components/admin/papel-do-pedido.tsx:299-309]
- [x] [Review][Patch] `formatarPeso` in `UploadEntrega` divides by `1024 * 1024` (MiB) while `LIMITE_BYTES` is decimal `50_000_000` (50 MB) [components/admin/upload-entrega.tsx:35-38]
- [x] [Review][Patch] `UploadEntrega` sends `file.type || MIME_POR_FORMATO[auth.formato]`, which still fails when browsers report `application/octet-stream` or `application/zip` for `.epub`/`.docx` [components/admin/upload-entrega.tsx:148-153]
- [x] [Review][Patch] Lock-order inversion in `app.item_entregar` (`app.pedido_itens FOR UPDATE` before `app.pedidos FOR UPDATE`) [supabase/migrations/20261223000000_entregas_e_servicos.sql:232-242]
- [x] [Review][Patch] `p_caminho` validation in `app.arquivo_registar` does not reject `..` segments or verify `.` + `p_formato` suffix [supabase/migrations/20261223000000_entregas_e_servicos.sql:104-107]
- [x] [Review][Patch] `app.listar_entregas_orfas()` SQL test only asserts `count(*) >= 0` instead of seeding a >24h orphan and verifying filtering [supabase/tests/rls.test.sql:1814-1827]
- [x] [Review][Patch] `E05-REQ-25` and `E05-REQ-69` overdue vs. no-deadline service filtering is untested [supabase/tests/rls.test.sql:1828-1832]
- [x] [Review][Patch] `autorizarUpload` and `app.arquivo_registar` guards for `inclui_criacao = false`, premature blueprint states, and book retry `publicado = false` are untested [lib/upload/autorizar.test.ts:43-131]
- [x] [Review][Patch] `UploadEntrega` omits publication dates (`arq.criado_em`, `livroPublicadoEm`) and duplicates `preencher` [components/admin/upload-entrega.tsx:45-47]
- [x] [Review][Patch] `PapelDoPedido` hardcodes `"pt-BR"` in `toLocaleDateString` and has dead/misleading `atrasoMs` variable [components/admin/papel-do-pedido.tsx:303-319]
