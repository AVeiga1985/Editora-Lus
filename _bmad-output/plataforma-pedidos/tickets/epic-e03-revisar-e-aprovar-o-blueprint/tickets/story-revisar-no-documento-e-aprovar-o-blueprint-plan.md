---
title: 'Revisar no documento e aprovar o blueprint'
type: feature
ticket: '2'
created: '2026-12-21'
status: done
baseline_revision: 'd31d095aa0295b53beddfef60c138a852e87a963'
route: full
route_source: auto
risk: high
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

**Traces:** E03-REQ-03, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-10, E03-REQ-12, E03-REQ-13, E03-REQ-14, E03-REQ-18, E03-REQ-21, E03-REQ-22, E03-REQ-23, INV-10, OKR-2, OKR-3

**Problem:** O cliente precisa ler o blueprint em formato Markdown estruturado no Espaço do Autor (em vez de PDF, que fica reservado ao livro pronto), marcar trechos ancorados (ou enviar comentário geral), enviar até duas rodadas de revisão e aprovar o blueprint em diálogo de confirmação; o admin também precisa publicar/atualizar o blueprint em Markdown (upload `.md` ou colar texto), visualizar as marcações ancoradas no papel do pedido e ter `blueprint_publicado_em` e `revisao` sincronizados em `pedidos_operacao`.

**Approach:** Criar a migração aditiva de `app.blueprint_versoes` (Markdown versionado no banco) e `app.blueprint_anotacoes` (ancoradas por `versao_id`, `bloco_indice`, `trecho`, `offset_inicio`, `offset_fim`), as RPCs `public.blueprint_publicar_md`, `public.blueprint_revisao_enviar` e `public.blueprint_aprovar`, e a atualização de `app.pedidos_operacao`; substituir o visualizador PDF do blueprint por um visualizador/editor estruturado de Markdown (`MarkdownBlueprintViewer`), estender `EspacoDoBlueprint` e `PapelDoPedido` com publicação `.md`/texto, marcações ancoradas, comentário geral, diálogo nativo `<dialog>` de aprovação e catálogo trilíngue PT/EN/ES.

## Boundaries & Constraints

**Always:**
- `INV-10` — Teto de duas revisões imposto no banco (`app.blueprint_revisoes` e `blueprint_revisao_enviar`) e refletido na UI (após 2 rodadas, criação de marcações e comentários desabilitados, restando apenas "Aprovar blueprint").
- Na UI e no banco (`blueprint_aprovar`), a aprovação fica **bloqueada** enquanto o pedido possuir revisão aberta (`atendida_em is null`), retornando `{ ok: false, codigo: 'revisao_ja_aberta', chave_i18n: 'erros.revisao_ja_aberta' }`.
- Comentários vazios (ou só espaços) ou acima de 2000 caracteres recusados na UI e no banco (`E03-REQ-09`), mantendo rascunho e contador intactos.
- Diálogo nativo `<dialog>` para aprovação com foco inicial no botão de cancelar/fechar (`E03-REQ-12`, WCAG 2.2 AA).
- Todos os novos textos em PT/EN/ES com paridade validada em `lib/i18n/textos.test.ts` (`INV-6`, `INV-7`).

**Never:**
- Não alterar migrações já aplicadas (`20261222000100_operacao.sql`, `20261223000000_entregas_e_servicos.sql`, `20261228000000_e03_blueprint_base.sql`); toda evolução SQL vai em migração aditiva idempotente.
- Não alterar `app.revisoes` (avaliação 1..5) nem disparar WhatsApp/n8n no ciclo do blueprint (`AD-12`, `AD-45`).
- Não usar `npx eslint` (usar `npm run lint` / `npm run check`).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E03-REQ-03 / E03-REQ-05 | Cliente envia revisão com marcações | 2 marcações válidas na rodada 1 | `blueprint_revisoes` (rodada 1) + `blueprint_anotacoes` gravados; `pedidos.estado = 'em_revisao'`; `pedidos_operacao.situacao = 'revisao'` | Erro de rede/RPC → `role="alert"`, rascunho mantido |
| E03-REQ-06 | Leitura de marcação no documento | Cliente ou admin clica numa marcação | Caixa ancorada abre com comentário; no rascunho permite Editar/Remover; após envio/no admin fica somente leitura | — |
| E03-REQ-07 | Admin publica novo Markdown com revisão aberta | Novo `.md` ou texto colado via `blueprint_publicar_md` | Nova versão gravada em `blueprint_versoes`; revisão aberta recebe `atendida_em`; `pedidos.estado` volta a `aguardando_blueprint` | — |
| E03-REQ-08 / INV-10 | 3ª tentativa de revisão | Pedido já tem 2 rodadas usadas | UI desabilita marcações/comentário; RPC recusa com `revisoes_esgotadas` | `{ ok: false, codigo: 'revisoes_esgotadas', chave_i18n: 'erros.revisoes_esgotadas' }` |
| E03-REQ-09 | Comentário inválido | Só espaços ou 2001 caracteres | UI e RPC recusam envio; contador inalterado | `{ ok: false, codigo: 'comentario_invalido', chave_i18n: 'erros.comentario_invalido' }` |
| E03-REQ-10 | Nova revisão ou aprovação com rodada aberta | Pedido já possui revisão com `atendida_em is null` | UI bloqueia envio e botão aprovar; `blueprint_revisao_enviar` e `blueprint_aprovar` recusam com `revisao_ja_aberta` | `{ ok: false, codigo: 'revisao_ja_aberta', chave_i18n: 'erros.revisao_ja_aberta' }` |
| E03-REQ-23 | Comentário geral | Uso do botão "Comentário geral" sem marcação ancorada | Envio aceite com `p_anotacoes = []` e `p_comentario_geral` (1..2000 chars) | Validação idêntica a `E03-REQ-09` |
| E03-REQ-12 / E03-REQ-13 / E03-REQ-14 / E03-REQ-21 (OKR-2) | Aprovação com 0, 1 ou 2 revisões | Cliente clica "Aprovar blueprint" e confirma no `<dialog>` | `aprovado_em` gravado, `estado = 'aprovado'`, carimbo "aprovado" e promessa de 48h exibidos | Falha RPC → `role="alert"` |
| E03-REQ-18 | Publicação ou comentário após aprovação | Pedido com `aprovado_em is not null` | `blueprint_publicar_md` e `blueprint_revisao_enviar` recusam | `{ ok: false, codigo: 'blueprint_ja_aprovado', chave_i18n: 'erros.blueprint_ja_aprovado' }` |
| E03-REQ-22 (OKR-3) | Consulta operacional | `SELECT blueprint_publicado_em, aprovado_em FROM public.pedidos_operacao` | Ambas as colunas expostas com valores corretos | — |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261228000000_e03_blueprint_base.sql` -- Já criou `app.pedidos.blueprint_publicado_em`, `app.blueprint_revisoes`, `app.blueprint_publicado` e `public.blueprint_resumo`. **Não editar; estender em nova migração.**
- `supabase/migrations/20261222000100_operacao.sql` -- Define `app.pedidos_operacao` e `public.pedidos_operacao` (atualmente lê `app.revisoes_blueprint` e não expõe `blueprint_publicado_em`). **Atualizar as vistas na nova migração lendo exclusivamente `app.blueprint_revisoes` (sem fallback legado) e anexando `blueprint_publicado_em` ao final.**
- `lib/blueprint/leitura.ts` -- Lê `public.blueprint_resumo`. **Estender tipos para incluir `versao_atual` (`conteudo_md`, `versao`, `publicado_em`), `revisoes` e `anotacoes` retornadas pelo resumo.**
- `actions/blueprint.ts` -- **Adicionar Server Actions `publicarBlueprintMarkdown`, `enviarRevisaoBlueprint` e `aprovarBlueprint` delegando às RPCs (removendo dependência de URL assinada para leitura do blueprint).**
- `components/blueprint/markdown-viewer.tsx` -- **Novo visualizador estruturado de Markdown (substituindo `PdfBlueprintViewer` no blueprint; PDF fica reservado ao livro pronto) com seleção de texto/bloco (`bloco_indice`, `trecho`, `offset_inicio`, `offset_fim`) quando `modo === "editar"` e marcações clicáveis/teclado (`Tab`/`Enter`) com caixa ancorada.**
- `components/blueprint/espaco-blueprint.tsx` -- Cabeçalho, contador e visualizador no Espaço do Autor. **Converter para orquestrar `MarkdownBlueprintViewer`, rascunho de marcações, "Comentário geral", envio de revisão, estado `em_revisao` / `esgotadas` / `aprovado` e `<dialog>` nativo de aprovação.**
- `app/admin/pedido/[id]/page.tsx` e `components/admin/papel-do-pedido.tsx` -- Papel do pedido no Admin. **Permitir publicar/atualizar blueprint via upload `.md` ou colar Markdown, carregar `lerResumoDoBlueprint(id)` e exibir `MarkdownBlueprintViewer` em modo leitura com as marcações ancoradas e comentários gerais da revisão.**
- `lib/i18n/{pt,en,es,index}.ts` e `lib/i18n/textos.test.ts` -- Catálogos trilíngues. **Adicionar chaves de revisão, marcações, fallback, diálogo de aprovação e erros.**

## Tasks & Acceptance

**Execution:**
- [ ] `supabase/migrations/20261229000000_e03_blueprint_revisao_aprovacao.sql` -- Criar migração aditiva idempotente: tabelas `app.blueprint_versoes` (Markdown versionado no banco: `conteudo_md`, `versao`, `publicado_em`, `publicado_por`) e `app.blueprint_anotacoes` (ancoradas por `versao_id`, `bloco_indice`, `trecho`, `offset_inicio`, `offset_fim`) com RLS `SELECT` (dono + admin), RPCs `app.blueprint_publicar_md` / `public.blueprint_publicar_md` (recusa se aprovado, fecha eventual revisão aberta e retorna `estado = 'aguardando_blueprint'`), `app.blueprint_revisao_enviar` / `public.blueprint_revisao_enviar` e `app.blueprint_aprovar` / `public.blueprint_aprovar` (recusa se houver revisão aberta com `revisao_ja_aberta`), estender `app.blueprint_resumo` com `versao_atual` + histórico de revisões/anotações e atualizar `app.pedidos_operacao` / `public.pedidos_operacao` para checar exclusivamente `app.blueprint_revisoes` (sem fallback legado) e expor `blueprint_publicado_em` no final -- Cumpre `E03-REQ-03`, `05`, `07`, `08`, `09`, `10`, `14`, `18`, `21`, `22`, `23`, `INV-10`, `AD-45`, `AD-47`, `AD-48`.
- [ ] `lib/blueprint/leitura.ts` e `actions/blueprint.ts` -- Atualizar `ResumoDoBlueprint` com `versao_atual` (`conteudo_md`, `versao`, `publicado_em`) e `revisoes` (rodada, `comentario_geral`, `atendida_em`, `anotacoes[]`) e criar Server Actions `publicarBlueprintMarkdown`, `enviarRevisaoBlueprint` e `aprovarBlueprint` com validação Zod (1..2000 chars, âncora de bloco/offset) e `revalidatePath` -- Conecta UI às RPCs.
- [ ] `components/blueprint/markdown-viewer.tsx` -- Criar `MarkdownBlueprintViewer` para renderizar o Markdown estruturado do blueprint com seleção de trecho para adicionar anotação (quando `modo === "editar"`), clique/teclado (`Tab`/`Enter`) na marcação para abrir caixa ancorada (Editar/Remover no rascunho; somente leitura após envio ou no admin) -- Cumpre `E03-REQ-03`, `E03-REQ-06`, `E03-REQ-23`, `AD-44`.
- [ ] `components/blueprint/espaco-blueprint.tsx` -- Implementar fluxo interativo do cliente sobre `MarkdownBlueprintViewer`: lista de rascunho, botão "Comentário geral" (`E03-REQ-23`), envio de rodada (`enviarRevisaoBlueprint`), estado `em_revisao` (bloqueia novas marcações e botão "Aprovar blueprint"), teto `INV-10` (0 revisões restantes → só aprovação), `<dialog>` nativo de aprovação com foco inicial em cancelar (`E03-REQ-12`, `E03-REQ-13`) e estado `aprovado` com promessa de 48h (`E03-REQ-14`) -- Cumpre toda a jornada do autor.
- [ ] `app/admin/pedido/[id]/page.tsx` e `components/admin/papel-do-pedido.tsx` -- Permitir publicar/atualizar blueprint em Markdown (upload `.md` ou colar texto via `publicarBlueprintMarkdown`), carregar `lerResumoDoBlueprint(id)` no admin e renderizar `MarkdownBlueprintViewer` em modo leitura com as marcações ancoradas e comentários gerais das rodadas -- Cumpre `E03-REQ-05`, `E03-REQ-06`, `E03-REQ-07`.
- [ ] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts` -- Adicionar chaves trilíngues de revisão, marcações, fallback, diálogo de aprovação e erros (`revisoes_esgotadas`, `revisao_ja_aberta`, `comentario_invalido`, `blueprint_ja_aprovado`) -- Cumpre `INV-6`, `INV-7`.
- [ ] `supabase/tests/blueprint.test.sql`, `components/blueprint/espaco-blueprint.test.tsx`, `components/blueprint/markdown-viewer.test.tsx` -- Adicionar testes SQL cobrindo toda a matriz (publicação MD, rodada 1/2, `em_revisao`, fechamento ao publicar nova versão MD, 3ª tentativa `INV-10`, comentário vazio/2001 chars, revisão única aberta bloqueando nova revisão e aprovação, comentário geral, aprovação e bloqueio pós-aprovação, `pedidos_operacao` com `blueprint_publicado_em` e `aprovado_em`, atualizando testes legados que referenciavam `app.revisoes_blueprint`) e testes Vitest cobrindo marcações em Markdown, caixa ancorada, comentário geral, bloqueio `em_revisao`/`INV-10` e `<dialog>` de aprovação.

**Acceptance Criteria:**
- E03-REQ-03 / E03-REQ-05: WHEN o cliente marca trechos e envia a revisão, the system shall gravar `blueprint_revisoes` e `blueprint_anotacoes` numa única rodada e marcar o pedido como `em_revisao` (`situacao = 'revisao'` em `pedidos_operacao`).
- E03-REQ-06: WHEN o admin ou cliente clica numa marcação do blueprint, the system shall abrir a caixa ancorada com o comentário correspondente.
- E03-REQ-07: WHEN o admin publica nova versão Markdown com revisão aberta, the system shall preencher `atendida_em` e retornar o pedido para `aguardando_blueprint`.
- E03-REQ-08 / INV-10: IF o pedido já tiver 2 rodadas usadas, THEN the system shall desabilitar criação de marcações/comentários na UI e recusar na RPC com `revisoes_esgotadas`.
- E03-REQ-12 / E03-REQ-14 / E03-REQ-21 (OKR-2): WHEN o cliente confirma a aprovação no `<dialog>`, the system shall gravar `aprovado_em`, exibir o estado "aprovado" e recusar novos uploads ou comentários (`E03-REQ-18`).
- E03-REQ-22 (OKR-3): O sistema shall expor `blueprint_publicado_em` e `aprovado_em` em `public.pedidos_operacao`.

## Implementation Notes

## Plan Change Log

- **2026-12-21 (Party Mode):**
  1. **Pivot do blueprint para Markdown versionado no banco:** substitui leitura/anotação em PDF (`pdfjs-dist`, coordenadas `0..1`, URL assinada) por `app.blueprint_versoes` (`conteudo_md`) + `MarkdownBlueprintViewer` no autor e no admin (upload `.md` ou colar texto); PDF fica reservado ao livro pronto.
  2. **Bloqueio de aprovação com revisão aberta:** `app.blueprint_aprovar` passa a recusar com `revisao_ja_aberta` enquanto existir revisão com `atendida_em is null` (alinhando banco e UI).
  3. **Remoção do fallback legado na view operacional:** `app.pedidos_operacao` passa a ler exclusivamente `app.blueprint_revisoes` (sem `OR EXISTS (... app.revisoes_blueprint ...)`), atualizando testes legados no mesmo PR.

## Review Triage Log

## Design Notes

- **Evolução de `app.pedidos_operacao` sem quebra de colunas:** Em PostgreSQL, `CREATE OR REPLACE VIEW` exige que novas colunas sejam adicionadas ao final da lista. `p.blueprint_publicado_em` é anexada como última coluna de `app.pedidos_operacao` e `public.pedidos_operacao`, e a condição de `situacao = 'revisao'` passa a verificar exclusivamente `app.blueprint_revisoes` (sem fallback legado em `app.revisoes_blueprint`).
- **Bloqueio de aprovação com revisão aberta:** `app.blueprint_publicar_md` recusa se `aprovado_em is not null or estado = 'aprovado'`; `app.blueprint_aprovar` recusa com `revisao_ja_aberta` se existir revisão com `atendida_em is null`, e caso contrário grava `aprovado_em = now()` e `estado = 'aprovado'`.

## Verification

**Commands:**
- `npm run check` -- expected: lint (`scripts/lint.mjs`) e `tsc --noEmit` passam sem erros.
- `npm test` -- expected: todos os testes Vitest (incluindo `textos.test.ts`, `markdown-viewer.test.tsx`, `espaco-blueprint.test.tsx`) passam.
- `npm run test:sql` -- expected: suíte SQL (incluindo `blueprint.test.sql` com todos os cenários da matriz) passa.

**Manual checks (if no CLI):**
- No Espaço do Autor (`/pedido/{id}`), criar marcação ancorada no Markdown e comentário geral, enviar 1ª revisão (ver bloqueio de aprovação), publicar novo Markdown no Admin (`/admin/pedido/{id}`) lendo a caixa ancorada, enviar 2ª revisão, publicar correção, verificar bloqueio da 3ª tentativa (`INV-10`) e aprovar no `<dialog>`.

## Code Review

### 2026-12-21

**Code review complete.** 0 `decision-needed`, 16 `patch`, 0 `defer`, 4 rejected.

- [x] [Review][Patch] Filtrar marcações exibidas no `MarkdownBlueprintViewer` por `versao_id === resumo.versao_atual.id` [components/blueprint/espaco-blueprint.tsx, components/admin/papel-do-pedido.tsx]
- [x] [Review][Patch] Bloquear `estado in ('cancelado', 'concluido')` em `blueprint_publicar_md`, `blueprint_revisao_enviar` e `blueprint_aprovar`, e exigir `blueprint_publicado_em is not null` em `blueprint_aprovar` [supabase/migrations/20261229000000_e03_blueprint_revisao_aprovacao.sql]
- [x] [Review][Patch] Mover strings hardcoded em português (`Rodada`, `Atendida`, `Aberta`) para o catálogo trilíngue PT/EN/ES [components/admin/papel-do-pedido.tsx, components/blueprint/markdown-viewer.tsx]
- [x] [Review][Patch] Tratar `invalid_text_representation` ao converter `bloco_indice`/`offset_inicio`/`offset_fim` em `app.blueprint_revisao_enviar` retornando `comentario_invalido` [supabase/migrations/20261229000000_e03_blueprint_revisao_aprovacao.sql]
- [x] [Review][Patch] Adicionar `reader.onerror`, limite de tamanho e reset de `e.target.value` em `aoCarregarArquivoMd` [components/admin/papel-do-pedido.tsx]
- [x] [Review][Patch] Exibir anotações ancoradas (trecho + comentário) nos cards de rodada no admin para preservar histórico de versões anteriores [components/admin/papel-do-pedido.tsx]
- [x] [Review][Patch] Criar `actions/blueprint.test.ts` cobrindo validação Zod, repasse de erros da RPC (`codigo`/`chave_i18n`) e `revalidatePath` [actions/blueprint.ts]
- [x] [Review][Patch] Cobrir em `espaco-blueprint.test.tsx`: envio de revisão (sucesso + erro preservando rascunho), confirmação de aprovação, foco inicial no botão Cancelar do `<dialog>` e comentário geral >2000 chars [components/blueprint/espaco-blueprint.test.tsx]
- [ ] [Review][Patch] Cobrir em `papel-do-pedido.test.tsx`: publicação de Markdown com `inclui_criacao: true`, ocultação após aprovação e exibição de anotações em modo leitura [components/admin/papel-do-pedido.test.tsx]
- [x] [Review][Patch] Cobrir em `markdown-viewer.test.tsx`: rejeição de comentário vazio/2001 chars e callbacks `onEditar`/`onRemover` no rascunho [components/blueprint/markdown-viewer.test.tsx]
- [x] [Review][Patch] Recusar `p_anotacoes` não-array em `app.blueprint_revisao_enviar` em vez de coagir silenciosamente para `[]` [supabase/migrations/20261229000000_e03_blueprint_revisao_aprovacao.sql]
- [x] [Review][Patch] Registar eventos em `app.pedido_eventos` ao enviar revisão e aprovar blueprint [supabase/migrations/20261229000000_e03_blueprint_revisao_aprovacao.sql]
- [x] [Review][Patch] Usar `crypto.randomUUID()` para `chaveLocal` em `aoAdicionar` evitando colisão no mesmo milissegundo [components/blueprint/espaco-blueprint.tsx]
- [x] [Review][Patch] Usar `startOffset` da seleção (em vez de `indexOf`) para palavras repetidas no mesmo bloco [components/blueprint/markdown-viewer.tsx]
- [x] [Review][Patch] Remover chamada desnecessária a `gerarUrlBlueprintAssinada(id)` em `app/(chrome)/pedido/[id]/page.tsx` [app/(chrome)/pedido/[id]/page.tsx]
- [x] [Review][Patch] Rejeitar trecho vazio em `confirmarNovaMarcacao` em vez de gravar literal `"trecho"` [components/blueprint/markdown-viewer.tsx]

#### Rejected

- R1/R2/R3 (`blind-hunter`, `intent-alignment`, `verification-gap`): UTF-8 mojibake nos ficheiros novos — **false**: os ficheiros em disco são UTF-8 limpo (confirmado via `read_file`); o mojibake foi apenas um artefacto do `Get-Content` do PowerShell 5.1 sem `-Encoding utf8` ao gerar o `review.diff`.
- R22 (`edge-case-hunter`): Remoção do fallback PDF legado em `EspacoDoBlueprint` — **false**: o plano documenta explicitamente o pivot para Markdown versionado (`app.blueprint_versoes`) com PDF reservado ao livro pronto.
