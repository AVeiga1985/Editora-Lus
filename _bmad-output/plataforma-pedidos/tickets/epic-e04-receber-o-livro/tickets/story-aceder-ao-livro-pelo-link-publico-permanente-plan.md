---
title: 'Aceder ao livro pelo link público permanente'
type: feature
ticket: 3
created: '2026-12-22'
status: built
baseline_revision: '9958a3cd570436df25789cf13432c542f1da7725'
route: full
route_source: auto
risk: low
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

**Traces:** E04-REQ-06, E04-REQ-11, E04-REQ-13

**Problem:** Qualquer visitante sem sessão ainda não dispõe da rota pública permanente `/l/[token]` nem do endpoint `/l/[token]/arquivo/[formato]` para abrir, ler ou descarregar um livro publicado em PDF ou EPUB sem expor DOCX nem dados privados do pedido ou do autor.

**Approach:** Criar uma camada de leitura pública server-only (`lib/livro/publico.ts`) usando `criarClienteAdmin()` (`service_role`, `AD-10`, `AD-53`), o endpoint `GET /l/[token]/arquivo/[formato]` (transporte híbrido: URL assinada de `300s` para `modo=download` e PDF `modo=ler`, proxy de bytes para EPUB `modo=ler`), as chaves trilíngues `livro.publico.*`, a UI pública em `/l/[token]` reutilizando `Chrome` em modo `publica`, `Dialogo` e `LeitorEpub`, e testes unitários/API/UI.

## Boundaries & Constraints

**Always:**
- O bucket `entregas` permanece privado (`public = false`) com acesso apenas por URL assinada de curta duração (`300s`, `AD-53`).
- `E04-REQ-06`: `/l/[token]` abre o livro publicado sem exigir sessão, permitindo ler e descarregar apenas `pdf` e `epub`.
- `E04-REQ-11`: tokens inexistentes ou de livros não publicados devolvem `404` neutro sem expor metadados do pedido ou do autor.
- `AD-51`: resolver sempre a versão mais recente de cada formato disponível (`pdf`, `epub`) em `app.arquivos`.

**Never:**
- Nunca expor `docx` nem dados privados do cliente/pedido em `/l/[token]` ou `/l/[token]/arquivo/[formato]`.
- Não alterar módulos autenticados nem criar migrações SQL nesta história.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-06 | Visitante sem sessão acede a `/l/[token]` válido e publicado | Pedido com `link_token` válido e `livro_publicado_em != null` | Página abre com contexto editorial da Editora LUS, leitor embutido/tela cheia e downloads apenas de `pdf` e `epub` disponíveis (sem `docx` nem dados do autor) | No error expected |
| E04-REQ-06 | Pedido publicado apenas com PDF ou EPUB | Um dos formatos ausente em `app.arquivos` | Oculta apenas o botão do formato ausente; se pedido diretamente na API devolve `404` | `404` neutro |
| E04-REQ-11 | Token inexistente ou livro não publicado | `/l/[token]` ou `/l/[token]/arquivo/[formato]` | `notFound()` na página e `404` JSON neutro na API, sem expor metadados | `404` neutro |
| E04-REQ-11 | Tentativa de aceder a `docx` pelo link público | `GET /l/[token]/arquivo/docx` | Recusado com `404` neutro | `404` neutro |
| E04-REQ-13 | Storage indisponível | Falha ao assinar URL ou descarregar bytes EPUB | API responde `503` com `chave_i18n: "erros.storage_indisponivel"` e UI exibe alerta no idioma ativo | `503` + `role="alert"` |

</frozen-after-approval>

## Code Map

- `lib/supabase/admin.ts` -- `criarClienteAdmin()` (`service_role`, `server-only`, `AD-10`, `AD-53`).
- `app/api/pedidos/[id]/livro/[formato]/route.ts` -- referência de transporte híbrido (URL assinada `300s` para download/PDF e proxy de bytes para EPUB `modo=ler`) e sanitização de `Content-Disposition`.
- `components/livro/leitor-epub.tsx` -- leitor EPUB client-only reutilizável.
- `components/chrome/chrome.tsx` -- `Chrome` com modo `publica` (logotipo Editora LUS, seletor de idioma e tema, sem sessão).
- `components/chrome/dialogo.tsx` -- `<dialog>` nativo acessível com retorno de foco.
- `app/not-found.tsx` -- 404 neutra do sítio na língua do chrome.
- `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts` -- catálogo trilíngue e chaves `livro.*`.

## Tasks & Acceptance

**Execution:**
- [x] `lib/livro/publico.ts` -- Criar helper `server-only` com `criarClienteAdmin()` que valida `link_token`, exige `livro_publicado_em is not null` e devolve apenas metadados editoriais públicos e a versão mais recente de `pdf` e `epub` (`AD-51`, `AD-53`).
- [x] `app/l/[token]/arquivo/[formato]/route.ts` -- Implementar `GET /l/[token]/arquivo/[formato]?modo=ler|download` aceitando apenas `pdf` e `epub`, devolvendo `404` JSON neutro (`{ erro: 'nao_encontrado' }`) para token inexistente, não publicado, `docx` ou formato ausente, `503` JSON (`{ chave_i18n: 'erros.storage_indisponivel' }`) em falha de Storage, `302` para URL assinada de `300s` em `modo=download` e PDF `modo=ler`, e proxy de bytes (`Content-Type: application/epub+zip` + `Content-Disposition` sanitizado) para EPUB `modo=ler`.
- [x] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts` -- Adicionar chaves `livro.publico.*` e exportar `CHAVES_DO_LIVRO_PUBLICO`.
- [x] `components/livro/leitor-publico.tsx` & `app/l/[token]/page.tsx` -- Renderizar cabeçalho editorial (`Chrome` em modo `publica`), título da obra, leitor embutido PDF (`<iframe>` + fallback de download) e EPUB (`dynamic(..., { ssr: false })`) com `<dialog>` em tela cheia e botões de download apenas para `pdf` e `epub` disponíveis (apontando sempre para `/l/[token]/arquivo/[formato]?modo=...`, inicializando no único formato disponível quando o outro faltar, e exibindo `role="alert"` com botão de retry em falha `503`); chamar `notFound()` quando ausente ou não publicado.
- [x] `lib/livro/publico.test.ts`, `app/l/[token]/arquivo/[formato]/route.test.ts` & `components/livro/leitor-publico.test.tsx` -- Cobrir token válido publicado (sem `docx` e sem dados privados), token inexistente/não publicado (`404`), `docx` recusado (`404`), transporte híbrido, falha `503` e UI trilíngue.

**Acceptance Criteria:**
- E04-REQ-06: WHILE the book is published, the system shall expose `/l/[token]` without requiring a session, allowing visitors to read and download PDF or EPUB without exposing DOCX or private author/order data.
- E04-REQ-11: IF a visitor accesses `/l/[token]` for a nonexistent token or unpublished book, THEN the system shall return a neutral `404` without exposing any metadata.
- E04-REQ-13: IF Storage fails while signing the URL or streaming EPUB bytes, THEN the API shall return `503` with `chave_i18n: "erros.storage_indisponivel"` and the UI shall render an accessible alert (`role="alert"`) in the active language with a retry button.

## Implementation Notes

## Plan Change Log

- 2026-12-23 (party-mode): Adicionado `E04-REQ-13` aos `Traces` e `Acceptance Criteria`; explicitado contrato do endpoint (`302` para URL assinada `300s` em `modo=download` e PDF `modo=ler`, proxy de bytes em EPUB `modo=ler`, `404` JSON neutro e `503` com `chave_i18n`); definida UX de re-assinatura sob demanda, formato inicial único e alerta `role="alert"` com retry; mantida a rota autenticada intocada (refactor comum fica como follow-up opcional).

## Review Triage Log

| Finding | Verdict | Evidence / Disposition |
|---|---|---|
| `lib/livro/publico.ts:20,89` — `titulo: null` hardcoded | `low` / `defer` | Fallback para `livro.publico.titulo` evita expor colunas privadas de `app.pedidos`; confirmar coluna de título público em follow-up. |
| `components/livro/leitor-publico.tsx:232,283` — montagem duplicada em `telaCheia` | `medium` / `defer` | Real em modo tela cheia (`iframe` e `LeitorEpub` montados em simultâneo); adiar correção de unmount condicional para não alargar o diff pós-testes. |
| `components/livro/leitor-publico.tsx:60-110,121-137` — `503` no PDF via `<iframe>` | `low` / `defer` | O plano exige `iframe src={pdfLerUrl}` (sem URL assinada em estado React); alerta com retry cobre o fluxo EPUB `fetch()`. |
| `lib/livro/publico.ts:48-50` — `pedidoError` tratado como `null` (`404`) | `low` / `defer` | Comportamento fail-closed seguro para `E04-REQ-11`; pode ser distinguido para `503` num follow-up. |
| `app/l/[token]/page.tsx:24,41` — `lerLivroPublico` chamado em `generateMetadata` e na página | `low` / `defer` | Otimização menor com `React.cache()` para follow-up. |
| `app/l/[token]/arquivo/[formato]/route.ts:40-46` — `dbError` devolve `erros.storage_indisponivel` | `false` | Segue a mesma convenção de `app/api/pedidos/[id]/livro/[formato]/route.ts:69-74`. |

## Design Notes

- Seguir o ciclo de worktree do projeto: criar `worktrees/story-5-3-e04` (branch `story-5-3-e04` a partir de `main`) antes de iniciar a implementação.
- Reutilizar `Chrome` em modo `publica`, `Dialogo` e `LeitorEpub` para manter consistência visual e acessibilidade com a Story `5.2`.
- Filtrar estritamente `formato in ('pdf', 'epub')` tanto em `lib/livro/publico.ts` quanto em `app/l/[token]/arquivo/[formato]/route.ts`.
- Manter `app/api/pedidos/[id]/livro/[formato]/route.ts` intocado nesta história (restrição `Never`); extração de helper comum de transporte híbrido / sanitização de `Content-Disposition` fica como follow-up opcional.
- Garantir que `iframe` e botões de download apontem sempre para `/l/[token]/arquivo/[formato]?modo=...` (nunca para URL assinada crua em estado React), evitando expiração após `300s` com o separador aberto.

## Verification

**Commands:**
- `npm test -- lib/livro/publico.test.ts app/l/[token]/arquivo/[formato]/route.test.ts components/livro/leitor-publico.test.tsx lib/i18n/textos.test.ts` -- expected: all tests pass
- `npm run lint` -- expected: exit code 0
- `npm run typecheck` -- expected: exit code 0

## Code Review

### 2026-12-23

**Code review complete.** 0 `decision-needed`, 9 `patch`, 0 `defer`, 7 rejected.

- [x] [Review][Patch] Montagem duplicada do leitor em modo tela cheia [components/livro/leitor-publico.tsx:246,290]
- [x] [Review][Patch] Exceção de `lerLivroPublico` não tratada em `generateMetadata` e `PaginaLivroPublico` [app/l/[token]/page.tsx:25,42]
- [x] [Review][Patch] Rejeição de `storage.download`, `blob.arrayBuffer` ou `createSignedUrl` não capturada como `503` [app/l/[token]/arquivo/[formato]/route.ts:63-90]
- [x] [Review][Patch] Falta de testes para a página `app/l/[token]/page.tsx` (`E04-REQ-06`, `E04-REQ-11`) [app/l/[token]/page.tsx:40-82]
- [x] [Review][Patch] Caminho de erro `503` quando `lerLivroPublico` lança exceção sem cobertura em `route.test.ts` [app/l/[token]/arquivo/[formato]/route.ts:39-47]
- [x] [Review][Patch] Sanitização de `nomeOriginal` sem `.trim()` e não aplicada em `modo=download` [app/l/[token]/arquivo/[formato]/route.ts:13-16,86]
- [x] [Review][Patch] Cabeçalhos de hardening (`X-Robots-Tag`, `X-Content-Type-Options`, `Cache-Control` em erros) ausentes na rota pública de arquivo [app/l/[token]/arquivo/[formato]/route.ts:36-101]
- [x] [Review][Patch] Chamada duplicada de `lerLivroPublico` sem `React.cache()` em `generateMetadata` e `PaginaLivroPublico` [app/l/[token]/page.tsx:25,42]
- [x] [Review][Patch] Estado `formatoAtivo` não se ajusta se `formatosDisponiveis` mudar [components/livro/leitor-publico.tsx:47-52]

**Rejected:**
- `R2` (`low`): alerta `503` no `<iframe>` PDF — o plano exige `iframe src={pdfLerUrl}` sem guardar URL assinada em estado React.
- `R3`/`R17` (`low`): `pedidoError` devolve `null` (`404`) — comportamento fail-closed seguro para não expor existência.
- `R5`/`R24` (`low`): `titulo: null` hardcoded — evita expor colunas privadas de `app.pedidos` sem coluna pública definida.
- `R12` (`false`): `livro_publicado_em` inválido em `Intl.DateTimeFormat` — coluna `timestamptz` filtrada por `not null`.
- `R18` (`low`): `caminho_storage` vazio — coluna `NOT NULL` em `app.arquivos`.
- `R23` (`false`): proxy EPUB vs URL assinada — transporte híbrido explicitamente especificado no plano.
- `R25` (`false`): inclusão de `E04-REQ-13` — adicionado explicitamente ao plano na revisão de 2026-12-23.
