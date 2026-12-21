---
title: 'Publicar e ler o blueprint'
type: feature
ticket: '1'
created: '2026-12-21'
status: in-progress
baseline_revision: '74dae67'
route: full
route_source: auto
risk: medium
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/mockups/espaco-autor-blueprint.html
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/mockups/admin-papel-pedido-blueprint.html
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E03-REQ-01, E03-REQ-02, E03-REQ-04, E03-REQ-11, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-19, E03-REQ-20, INV-6, INV-7, INV-14, INV-15, INV-16, INV-17, OKR-1

**Problem:** O admin já lê as 22 respostas e envia o PDF do blueprint via `UploadEntrega` / `app.arquivo_registar`, mas o marco `blueprint_publicado_em` (`OKR-1`) ainda não é gravado na base e o cliente não tem etapa Blueprint com visualizador `pdfjs-dist`, renovação de URL assinada nem contador de revisões em `/pedido/{id}`.

**Approach:** Completar o gancho `app.blueprint_publicado` com `blueprint_publicado_em` e a tabela `app.blueprint_revisoes` (em migração aditiva), expor a leitura `public.blueprint_resumo` e a Server Action `gerarUrlBlueprintAssinada`, e entregar a etapa Blueprint no Espaço do Autor com `pdfjs-dist`, contador de revisões e textos trilíngues PT/EN/ES.

## Boundaries & Constraints

**Always:**
- `INV-6` — Interface trilíngue (PT/EN/ES) em todos os textos da etapa Blueprint e upload admin.
- `INV-7` — Traduções mantidas e revistas no código (`lib/i18n/{pt,en,es}.ts`).
- `INV-14` — Publicação do blueprint exclusivamente por upload concluído pelo admin (`app.arquivo_registar`).
- `INV-15` — Sem botão ou ação manual de "marcar publicado".
- `INV-16` — Recusa de ficheiros acima de 50 MB (`50_000_000` bytes) no cliente e no banco.
- `INV-17` — Apenas extensão `.pdf` aceite para blueprint.
- Reutilizar `UploadEntrega`, `autorizarUpload`, `app.arquivo_registar` e o bucket `entregas` sem reescrever.
- Manter `app.revisoes` (avaliação pós-pedido `1..5`) intacta (`AD-45`) e não disparar WhatsApp/n8n na publicação do blueprint (`AD-12`).

**Never:**
- Não implementar criação/envio de marcações ancoradas, comentário geral, nem diálogo/RPC de aprovação do blueprint — pertencem à história `4.2` (`story-revisar-no-documento-e-aprovar-o-blueprint.md`).
- Não alterar migrações existentes nem o fluxo Pix/comprovante (`ColunaDoPedido`, `lib/pedido/upload.ts`).
- Não usar `npx eslint` (usar sempre `npm run lint`).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-01 | Admin lê respostas | Admin abre `/admin/pedido/{id}` com briefing enviado | As 22 respostas do cliente aparecem em ordem (1..22) | Pedido inexistente → `notFound()` |
| E03-REQ-15 / INV-16 | Upload > 50 MB | Admin envia `.pdf` de 51 MB | `autorizarUpload` e `app.arquivo_registar` recusam antes de gravar | Mensagem clara em `role="alert"` (`erros.ficheiro_grande`) |
| E03-REQ-16 / INV-17 | Extensão inválida | Admin envia `.docx` ou `.epub` como blueprint | `autorizarUpload` e `app.arquivo_registar` recusam | Mensagem clara em `role="alert"` (`erros.extensao`) |
| E03-REQ-17 / INV-14 / INV-15 | Objeto ausente no Storage | Chamada a `arquivo_registar` sem objeto em `entregas` | RPC recusa com `objeto_ausente`; sem ação manual na UI | `{ ok: false, codigo: 'objeto_ausente' }` |
| E03-REQ-20 / OKR-1 | Primeiro upload de blueprint | Admin conclui upload `.pdf` ≤ 50 MB | `app.arquivos` criado e `pedidos.blueprint_publicado_em` gravado (`coalesce`) | Preserva data original em reenvios |
| E03-REQ-02 / E03-REQ-04 | Cliente abre blueprint publicado | Cliente dono abre `/pedido/{id}` com `blueprint_publicado_em` | `PdfBlueprintViewer` renderiza PDF por URL assinada e exibe "Restam 2 revisões." | Sem permissão ou outro dono → `notFound()` |
| E03-REQ-11 | URL assinada expirada | Falha de carga do PDF por URL expirada | `gerarUrlBlueprintAssinada` gera nova URL (15 min) e recarrega na mesma página | Falha persistente → estado de erro com botão de recarregar |
| E03-REQ-19 / INV-6 / INV-7 | Troca de idioma | Idioma `pt`, `en` ou `es` | Todos os textos da etapa Blueprint e upload traduzidos | `lib/i18n/textos.test.ts` garante paridade |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261223000000_entregas_e_servicos.sql` -- Já implementa bucket `entregas` (50 MB), políticas RLS (`entregas_dono_select` libera `blueprint` ao dono) e `app.arquivo_registar` (valida `.pdf`, ≤ 50 MB, existência no Storage, bloqueia após aprovação, chama `app.blueprint_publicado`). **Reutilizar; não alterar.**
- `supabase/migrations/20261222000100_operacao.sql` -- Contém o stub `app.blueprint_publicado(p_pedido_id)` e a vista `app.pedidos_operacao`. **Substituir apenas a função via nova migração aditiva.**
- `app/admin/pedido/[id]/page.tsx` e `components/admin/papel-do-pedido.tsx` -- Já exibem as 22 respostas (`E03-REQ-01`) e `<UploadEntrega>` (`components/admin/upload-entrega.tsx`). **Reutilizar; verificar cobertura de testes.**
- `lib/upload/autorizar.ts` e `actions/admin.ts` -- Já validam extensão `.pdf`, limite 50 MB e criam URL assinada de upload. **Reutilizar.**
- `app/(chrome)/pedido/[id]/page.tsx` -- Hoje roteia apenas `confirmado`/`respondendo`/`aguardando_blueprint` para `<ColunaDoBriefing>` e o resto para `<ColunaDoPedido>`. **Atualizar para rotear pedidos com blueprint publicado para `<ColunaDoBlueprint>`.**
- `components/briefing/etapas.tsx` -- `EtapasDoPedido` aceita `atual="blueprint"`. **Reutilizar.**
- `lib/i18n/{pt,en,es,index}.ts` e `lib/i18n/textos.test.ts` -- Catálogos trilíngues e teste de paridade. **Estender com `CHAVES_DO_BLUEPRINT`.**

## Tasks & Acceptance

**Execution:**
- [ ] `supabase/migrations/20261228000000_e03_blueprint_base.sql` -- Criar migração aditiva idempotente: coluna `app.pedidos.blueprint_publicado_em`, tabela `app.blueprint_revisoes` com restrições (`AD-45`, `AD-47`) e RLS `SELECT` (dono + admin), implementar `app.blueprint_publicado(uuid)` (grava `blueprint_publicado_em = coalesce(blueprint_publicado_em, now())`, fecha revisão aberta se houver, regista evento sem n8n) e expor `public.blueprint_resumo(uuid)` -- Cumpre `E03-REQ-17`, `E03-REQ-20`, `OKR-1`, `AD-45`, `AD-48`. (`app.blueprint_anotacoes` movida para a história `4.2`.)
- [ ] `package.json` -- Instalar `pdfjs-dist` (`npm install --legacy-peer-deps pdfjs-dist`) e validar worker em `next build` com `turbopack.root` -- Habilita renderização PDF nativa no cliente (`AD-44`).
- [ ] `lib/blueprint/leitura.ts` e `actions/blueprint.ts` -- Criar `lerResumoDoBlueprint(pedidoId)` (via `public.blueprint_resumo`) e Server Action `gerarUrlBlueprintAssinada(pedidoId)` (valida dono/admin, devolve URL assinada de 15 min do último `blueprint` em `entregas`) -- Cumpre `E03-REQ-02`, `E03-REQ-11`.
- [ ] `components/blueprint/pdf-viewer.tsx` -- Criar `PdfBlueprintViewer` (`"use client"`) usando `pdfjs-dist` (canvas + navegação de página + estado de carregamento com skeleton e `loadingTask.onProgress` + 1 retry silencioso via `gerarUrlBlueprintAssinada` preservando a página atual em caso de expiração + card de erro `role="alert"` com botão «Tentar novamente») -- Cumpre `E03-REQ-02`, `E03-REQ-11`, `AD-44`.
- [ ] `components/blueprint/espaco-blueprint.tsx` -- Criar `EspacoDoBlueprint` exibindo cabeçalho de estado, contador de revisões restantes (`2 - revisoes_usadas`) e `PdfBlueprintViewer` com acessibilidade WCAG 2.2 AA -- Cumpre `E03-REQ-02`, `E03-REQ-04`, `E03-REQ-19`.
- [ ] `app/(chrome)/pedido/[id]/page.tsx` -- Quando `lida.inclui_criacao` e `lerResumoDoBlueprint(id)` tiver `blueprint_publicado_em` (ou `arquivo` publicado), renderizar `<ColunaDoBlueprint>` com `<EtapasDoPedido atual="blueprint" />` e `<EspacoDoBlueprint>` -- Liga a etapa Blueprint ao Espaço do Autor.
- [ ] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts` -- Adicionar chaves `blueprint.*` e exportar `CHAVES_DO_BLUEPRINT` mantendo paridade trilíngue -- Cumpre `E03-REQ-19`, `INV-6`, `INV-7`.
- [ ] `components/blueprint/pdf-viewer.test.tsx`, `components/blueprint/espaco-blueprint.test.tsx`, `lib/upload/autorizar.test.ts`, `supabase/tests/blueprint.test.sql` -- Cobrir renovação de URL sem perder página (`E03-REQ-11`), contador de revisões (`E03-REQ-04`), recusa de 51 MB e `.docx`/`.epub` (`E03-REQ-15`, `E03-REQ-16`), `blueprint_publicado_em` e recusa de objeto ausente em SQL (`E03-REQ-17`, `E03-REQ-20`).

**Acceptance Criteria:**
- E03-REQ-01: WHEN o admin abre `/admin/pedido/{id}` com briefing enviado, the system shall exibir as 22 respostas em ordem.
- E03-REQ-02: WHILE o pedido tiver blueprint publicado, the system shall renderizar o PDF no visualizador `pdfjs-dist` via URL assinada.
- E03-REQ-04: WHILE o blueprint estiver publicado antes da aprovação, the system shall exibir o contador de revisões restantes (ex.: "Restam 2 revisões.").
- E03-REQ-11: IF a URL assinada do PDF expirar durante a leitura, THEN the system shall gerar nova URL via `gerarUrlBlueprintAssinada` e recarregar sem perder a página atual.
- E03-REQ-20 / OKR-1: WHEN o admin conclui o primeiro upload de blueprint `.pdf` ≤ 50 MB, the system shall gravar `pedidos.blueprint_publicado_em` sem sobrescrevê-lo em versões posteriores.
- E03-REQ-19 / INV-6 / INV-7: WHEN o utilizador usa idioma PT, EN ou ES, the system shall apresentar todos os textos da etapa Blueprint traduzidos sem chaves faltantes.

## Implementation Notes

## Plan Change Log

- **2026-12-21 (party-mode):** Três decisões fechadas antes da execução:
  1. **Worker `pdfjs-dist`:** usar `new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url)` sem `postinstall` e validar no `next build` com `turbopack.root`; fallback para `public/pdf.worker.min.mjs` versionado apenas se o Turbopack falhar.
  2. **Loading/Erro (PDF até 50 MB):** skeleton com proporção de página + mensagem traduzida + `loadingTask.onProgress` (indeterminado se `total` não vier), 1 retry silencioso via `gerarUrlBlueprintAssinada` mantendo a página atual e, em falha persistente, card `role="alert"` com botão «Tentar novamente».
  3. **Escopo da migração:** `app.blueprint_anotacoes` removida desta história e movida para a `4.2`; `app.blueprint_revisoes` mantida para o contador e fecho no `app.blueprint_publicado`.

## Review Triage Log

## Design Notes

- **Reutilização de `app.arquivo_registar`:** Em vez de duplicar a RPC `blueprint_publicar`, a migração implementa o corpo real de `app.blueprint_publicado(p_pedido_id)` que `app.arquivo_registar` já invoca após validar `.pdf`, ≤ 50 MB, objeto em `entregas` e estado não aprovado. Isso evita dois caminhos de escrita e preserva `INV-14`/`INV-15` e o fluxo já testado em E05.
- **Worker do `pdfjs-dist` no Next.js 16:** Configurar `GlobalWorkerOptions.workerSrc` com `new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString()` dentro do Client Component e validar em `next build` com `turbopack.root`. Se o Turbopack falhar ao resolver o worker, fazer fallback para `public/pdf.worker.min.mjs` versionado (sem script de `postinstall`).
- **Estados de carregamento e erro no `PdfBlueprintViewer`:** Usar `loadingTask.onProgress` para barra de progresso real (até 50 MB) com skeleton proporcional e mensagem traduzida; cair para barra indeterminada apenas quando `total` não estiver disponível. Na expiração da URL assinada, executar 1 retry silencioso via `gerarUrlBlueprintAssinada` preservando a página atual; em caso de nova falha, exibir card `role="alert"` com botão «Tentar novamente».

## Verification

**Commands:**
- `npm run check` -- expected: lint (`scripts/lint.mjs`) e `tsc --noEmit` passam sem erros.
- `npm test` -- expected: todos os testes Vitest (incluindo `textos.test.ts`, `pdf-viewer.test.tsx`, `espaco-blueprint.test.tsx`, `autorizar.test.ts`) passam.
- `npm run test:sql` -- expected: suíte SQL (incluindo `blueprint.test.sql`) passa.

**Manual checks (if no CLI):**
- Abrir `/admin/pedido/{id}` com 22 respostas, confirmar envio de PDF ≤ 50 MB (e recusa de 51 MB / `.docx`), depois abrir `/pedido/{id}` como cliente e validar renderização do PDF e contador "Restam 2 revisões.".
