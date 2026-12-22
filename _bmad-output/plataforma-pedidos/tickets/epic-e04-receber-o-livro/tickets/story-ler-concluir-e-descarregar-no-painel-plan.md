---
title: 'Ler, concluir e descarregar no painel'
type: feature
ticket: 2
created: '2026-12-22'
status: built
baseline_revision: 'b93e298da57a5863e81509ccc22c5f38a29b4864'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/mockups/e04-receber-o-livro.html
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-07, E04-REQ-12, E04-REQ-13, E04-REQ-16, INV-6, INV-7

**Problem:** Após a publicação do livro na Story `5.1`, o painel do autor (`/pedido/[id]`) ainda não exibe o bloco de entrega do livro, não permite ler PDF ou EPUB embutido/em tela cheia, não marca a primeira abertura (`livro_aberto_em`) para concluir o pedido, nem oferece download dos formatos disponíveis ou cópia do link permanente.

**Approach:** Criar a migração `supabase/migrations/20261231000000_e04_leitura_conclusao.sql` (`public.livro_marcar_aberto`, `app.pedido_fechar` atualizado para exigir `livro_aberto_em`, e `app.pedido_resumo` com campos de entrega), adicionar o endpoint `GET /api/pedidos/[id]/livro/[formato]`, instalar `epubjs@0.3.93`, construir a UI trilíngue (PT/EN/ES) de leitura, celebração e download em `/pedido/[id]`, e cobrir com testes SQL, API e UI.

## Boundaries & Constraints

**Always:**
- `INV-6` (interface trilíngue) e `INV-7` (traduções revistas em código): todos os rótulos, alertas e estados da entrega e leitura devem existir em PT, EN e ES.
- Preservar o fluxo de fecho de itens adicionais (`AD-21`) e os tokens globais de `DESIGN.md`.
- A celebração com confetes e balões aplica-se exclusivamente na primeira abertura do livro (`livro_aberto_em` nulo → preenchido), respeita `prefers-reduced-motion` e aparece mesmo se houver itens adicionais pendentes (celebra a conquista do livro produzido; o carimbo `CONCLUÍDO` só aparece quando não há itens pendentes).
- O épico E04 inteiro (`5.1`, `5.2`, `5.3`) sobe junto no mesmo release, permitindo exibir o botão de cópia de `/l/[token]` já na `5.2`.
- A primeira abertura é disparada exclusivamente por clique explícito no botão «Ler agora» e `marcarLivroAberto` só executa após resposta `200` do arquivo (um erro `503` nunca grava abertura nem dispara celebração).

**Never:**
- Não implementar a rota pública `/l/[token]` nem `/l/[token]/arquivo/[formato]` (pertence à Story `5.3`).
- Não adicionar um 10.º estado ao enum `app.estado_pedido` (`AD-50`).
- Não alterar os tokens globais de `DESIGN.md`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-16 | Livro entregue não aberto | Pedido publicado com `livro_aberto_em = null` | Painel exibe badge «Entregue, não aberto» (PT/EN/ES) | No error expected |
| E04-REQ-03 / E04-REQ-04 | Primeira abertura via botão «Ler agora» (sem itens pendentes) | Autor clica em «Ler agora» pela primeira vez e o arquivo responde `200` | `public.livro_marcar_aberto` grava `livro_aberto_em`, pedido passa a `concluido`, exibe celebração dispensável e carimbo `CONCLUÍDO` | Se a API falhar (`503`), não grava abertura nem exibe celebração |
| E04-REQ-04 | Primeira abertura com item adicional pendente | Autor clica em «Ler agora» com item adicional ainda aberto | `livro_aberto_em` é gravado, a celebração aparece pela conquista do livro, mas o pedido **não** transita para `concluido` | No error expected |
| E04-REQ-05 / E04-REQ-12 | Formato ausente | Apenas PDF e EPUB carregados (sem DOCX) | Botões PDF e EPUB visíveis e descarregáveis; botão DOCX oculto | `404` `formato_ausente` na API se pedido diretamente |
| E04-REQ-13 | Storage indisponível | Storage falha ao gerar URL assinada | API devolve `503` (`storage_indisponivel`) e UI mostra `role="alert"` no idioma ativo com botão «Tentar de novo» | `503` + `role="alert"` |
| E04-REQ-07 | Troca de idioma PT / EN / ES | Utilizador alterna idioma | Todos os rótulos, alertas e estados da entrega atualizam sem texto por traduzir | No error expected |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261230000000_e04_publicar_livro.sql` -- migração da Story `5.1` que adicionou `app.pedidos.livro_aberto_em` e publicação em `app.arquivo_registar`.
- `supabase/migrations/20261222000100_operacao.sql` -- definição atual de `app.pedido_fechar` (ainda verifica apenas `livro_publicado_em is not null`).
- `supabase/migrations/20261227000000_briefing_enviar_rpc.sql` -- definição atual de `app.pedido_resumo`.
- `app/(chrome)/pedido/[id]/page.tsx` -- página do pedido do autor; encaminhar para a coluna de entrega do livro quando `lida.inclui_criacao && lida.livro_publicado_em`.
- `lib/dominio/pedido.ts` -- tipo `FichaDoPedido` a estender com `livro_publicado_em`, `livro_aberto_em` e `link_token`.
- `lib/pedido/leitura.ts` -- `lerPedido` que consome `pedido_resumo`.
- `components/pedido/botao-de-copia.tsx` -- componente `BotaoDeCopia` reutilizável para copiar `/l/[token]`.
- `components/chrome/dialogo.tsx` -- `<dialog>` nativo acessível com retorno de foco.
- `components/briefing/etapas.tsx` -- régua de etapas do Espaço do autor.
- `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts` -- catálogo trilíngue e `CHAVES_DO_LIVRO`.
- `package.json` -- dependências do projeto (adicionar `epubjs@0.3.93`).

## Tasks & Acceptance

**Execution:**
- [ ] `supabase/migrations/20261231000000_e04_leitura_conclusao.sql` -- Atualizar `app.pedido_resumo` (expor `livro_publicado_em`, `livro_aberto_em`, `link_token`), extrair `app.pedido_fechar_interno` exigindo `livro_aberto_em is not null` quando `inclui_criacao = true` (`AD-50`, `AD-21`), atualizar `app.pedido_fechar`, e criar `app.livro_marcar_aberto` + wrapper `public.livro_marcar_aberto` (`grant execute` a `authenticated`).
- [ ] `package.json` -- Instalar `epubjs@0.3.93` com `npm install --legacy-peer-deps epubjs@0.3.93` (`AD-52`).
- [ ] `lib/dominio/pedido.ts`, `lib/livro/leitura.ts`, `actions/livro.ts` & `app/api/pedidos/[id]/livro/[formato]/route.ts` -- Estender `FichaDoPedido`, ler formatos disponíveis do livro, criar Server Action `marcarLivroAberto`, e implementar `GET /api/pedidos/[id]/livro/[formato]?modo=ler|download` (transporte híbrido: JSON com URL assinada de `300s` para `modo=download` e `modo=ler` em PDF; stream/proxy dos bytes para `modo=ler` em EPUB para evitar CORS no `epubjs`; `404 formato_ausente`, `503 storage_indisponivel`).
- [ ] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts` & `lib/i18n/index.ts` -- Adicionar chaves trilíngues de entrega, leitura, celebração, estados e erros de storage e exportar `CHAVES_DO_LIVRO`.
- [ ] `components/livro/leitor-epub.tsx`, `components/livro/celebracao-estreia.tsx`, `components/livro/espaco-livro.tsx` & `app/(chrome)/pedido/[id]/page.tsx` -- Construir leitor EPUB client-only (`dynamic(..., { ssr: false })`), leitor PDF em `<iframe>` nativo, `<dialog>` em tela cheia com retorno de foco, gatilho explícito por botão «Ler agora» (disparando `marcarLivroAberto` só após `200` do arquivo), celebração dispensável respeitando `prefers-reduced-motion` (inclusive com itens adicionais pendentes), barra de downloads ocultando formatos ausentes e cópia de `/l/[token]`.
- [ ] `app/api/pedidos/[id]/livro/[formato]/route.test.ts`, `components/livro/espaco-livro.test.tsx` & `supabase/tests/rls.test.sql` -- Adicionar testes de API (JSON URL assinada vs proxy EPUB, `404`, `503`), UI (PT/EN/ES, clique em «Ler agora», primeira abertura com e sem itens adicionais pendentes, formato ausente, erro `503` sem gravar abertura) e SQL (`livro_marcar_aberto` com e sem itens pendentes e `pedido_fechar`).

**Acceptance Criteria:**
- E04-REQ-03: WHILE the book is published, the system shall allow the author to read the book in the panel in PDF or EPUB format (embedded or fullscreen `<dialog>`).
- E04-REQ-04: WHEN the author opens the book in the panel for the first time, the system shall transition the order state to `concluido` (when no pending additional items remain) and show the editorial celebration.
- E04-REQ-05: WHILE the book is published, the system shall allow the author to download the book in the available PDF, EPUB, and DOCX formats.
- E04-REQ-07: The system shall present all book delivery and reading copy in Portuguese, English, or Spanish according to the user's choice.
- E04-REQ-12: IF a format (PDF, EPUB, or DOCX) was not uploaded, THEN the system shall hide only that format's option.
- E04-REQ-13: IF storage fails to serve the book or download, THEN the system shall display a temporary error (`role="alert"`) in the user's language.
- E04-REQ-16: WHILE the book is published and the author has not yet opened it, the system shall display the "Entregue, não aberto" indicator on the order.

## Implementation Notes

## Plan Change Log

- **2026-12-22 (party mode):** Épico E04 inteiro sobe junto no mesmo release (botão de cópia de `/l/[token]` seguro na `5.2`). Primeira abertura via clique explícito em «Ler agora», gravada só após resposta `200` do arquivo. Transporte híbrido em `GET /api/pedidos/[id]/livro/[formato]`: JSON com URL assinada (`300s`) para `modo=download` e PDF `modo=ler`; stream/proxy de bytes para EPUB `modo=ler` (evita CORS no `epubjs`). Celebração aparece na primeira abertura mesmo com itens adicionais pendentes (mas `concluido` só quando não há pendências); adicionado caso de teste correspondente. Garantir ausência de verificação `eh_admin()` dentro de `app.pedido_fechar_interno`.

## Review Triage Log

- **medium (`patch`)** — `components/livro/espaco-livro.tsx:210`: kicker da estreia mostrava «Pedido concluído» mesmo quando `!estaConcluido`. **Corrigido**: usa `livro.celebracao.kicker` quando há itens pendentes.
- **medium (`patch`)** — `components/livro/espaco-livro.tsx:380`: Ficha da obra renderizava enum cru `{estadoPedido}`. **Corrigido**: usa rótulo localizado (`livro.carimbo.concluido` / `livro.carimbo.publicado`).
- **medium (`patch`)** — `components/livro/espaco-livro.tsx:297,419`: `renderizarLeitor()` montava em duplicado inline e dentro de `<Dialogo>`. **Corrigido**: inline só renderiza quando `!telaCheiaAberta`.
- **low (`patch`)** — `app/api/pedidos/[id]/livro/[formato]/route.ts:104`: sanitização de `Content-Disposition` apenas removia `"`. **Corrigido**: remove `[\r\n"\\\x00-\x1f\x7f]` com fallback.
- **low (`defer`)** — `components/livro/celebracao-estreia.tsx:42-48`: overlay usa `<div role="dialog">` sem trap/retorno de foco nativo de `<dialog>`.
- **low (`defer`)** — `app/(chrome)/pedido/[id]/page.tsx:70`: `urlPublica` usa path relativo `/l/[token]` (completo quando a Story `5.3` definir a origem canónica).

## Design Notes

- Usar o timestamp `20261231000000_e04_leitura_conclusao.sql` porque `20261230000000_e04_publicar_livro.sql` já existe em `supabase/migrations/`.
- Extrair `app.pedido_fechar_interno(p_pedido_id uuid)` para partilhar a lógica de fecho entre `app.pedido_fechar` (admin) e `app.livro_marcar_aberto` (autor) sem exigir permissão de admin na primeira abertura pelo autor — validar que nenhuma verificação `eh_admin()` permanece dentro da função interna.
- Transporte híbrido em `GET /api/pedidos/[id]/livro/[formato]`: JSON com URL assinada de `300s` para `modo=download` e PDF `modo=ler` (permite intercetar `404`/`503` antes de montar o `<iframe>`), e stream/proxy dos bytes para EPUB `modo=ler` (evita falhas de CORS do Storage no `epubjs`).
- Carregar `epubjs@0.3.93` exclusivamente no cliente via `dynamic(..., { ssr: false })` (`AD-52`) e usar `<iframe>` nativo para PDF com fallback de download.
- No leitor em tela cheia, usar `<dialog>` nativo garantindo que o foco regressa ao botão invocador ao fechar.

## Verification

**Commands:**
- `npm test -- app/api/pedidos/[id]/livro/[formato]/route.test.ts components/livro/espaco-livro.test.tsx lib/i18n/textos.test.ts` -- expected: all tests pass
- `npm run verificar:migracao` -- expected: migration `20261231000000_e04_leitura_conclusao.sql` applies cleanly
- `npm run verificar:sql` -- expected: SQL tests pass, verifying `public.livro_marcar_aberto` and `app.pedido_fechar`
- `npm run lint` -- expected: exit code 0
- `npm run typecheck` -- expected: exit code 0

## Code Review

### 2026-12-22

**Code review complete.** 0 `decision-needed`, 11 `patch`, 0 `defer`, 6 rejected.

- [x] [Review][Patch] Missing SQL pgTAP tests for `public.livro_marcar_aberto`, `app.pedido_fechar`, and `app.pedido_resumo` [supabase/tests/rls.test.sql:1]
- [x] [Review][Patch] `Dialogo` mounts `renderizarLeitor()` even when closed, duplicating the PDF iframe / `epubjs` instance [components/livro/espaco-livro.tsx:425]
- [x] [Review][Patch] `Content-Disposition` header throws `TypeError` (500) when `nome_original` contains characters > U+00FF [app/api/pedidos/[id]/livro/[formato]/route.ts:99]
- [x] [Review][Patch] Race condition on rapid format tab switching in `carregarFormato` [components/livro/espaco-livro.tsx:65]
- [x] [Review][Patch] Silent failure when `marcarLivroAberto` returns `ok: false` [components/livro/espaco-livro.tsx:104]
- [x] [Review][Patch] Empty reader container for DOCX-only books [components/livro/espaco-livro.tsx:288]
- [x] [Review][Patch] `app.livro_marcar_aberto` mutates cancelled orders [supabase/migrations/20261231000000_e04_leitura_conclusao.sql:151]
- [x] [Review][Patch] Untested download flow and EPUB reading branch in `EspacoDoLivro` [components/livro/espaco-livro.test.tsx:52]
- [x] [Review][Patch] Untested `401 sessao_invalida` auth guard and error cases in `GET /api/pedidos/[id]/livro/[formato]` [app/api/pedidos/[id]/livro/[formato]/route.test.ts:47]
- [x] [Review][Patch] Unhandled promise rejection on `rendition.prev()` / `rendition.next()` in `LeitorEpub` [components/livro/leitor-epub.tsx:100]
- [x] [Review][Patch] Download error handler ignores server `chave_i18n` [components/livro/espaco-livro.tsx:129]

#### Rejected

- `R12` (`false`): By `INV-14`/`INV-15`, uploading a book file atomically sets `livro_publicado_em` in `app.arquivo_registar`, so a `livro` row in `app.arquivos` cannot exist before publication.
- `R5` (`low`): Retry button after download failure is a rarely visible edge case and tracking last failed action adds state complexity.
- `R8` (`low`): Returning a signed URL for `docx` on direct `modo=ler` is harmless and not exposed in the UI.
- `R10` (`low`): Incomplete ARIA tablist/focus trap in `CelebracaoEstreia` is already deferred in `Review Triage Log` and requires non-trivial scaffolding.
- `R11` (`low`): No per-format loading state on download buttons is a minor inconvenience and adds extra state complexity.
- `R22` (`low`): Informational surface-alignment observation; concrete verification gaps are already tracked in `F1`, `F8`, and `F9`.
