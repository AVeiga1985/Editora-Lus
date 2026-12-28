---
title: "Melhorar carregamento e recuperação do leitor EPUB"
type: bugfix
ticket: "2"
created: "2026-12-28"
status: ready-for-dev
baseline_revision: "73e5d07f467c1fc8d71867b94d888b6b89d42b"
route: oneshot
route_source: auto
risk: medium
review: ""
review_source: ""
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E04-REQ-03, E04-REQ-05, E04-REQ-07, E04-REQ-12, E04-REQ-13, INV-6, INV-7

**Problem:** O leitor EPUB não apresenta um estado de preparação próprio e expõe controlos de página antes de a primeira página estar disponível. Se a inicialização ou renderização falhar, o leitor compartilhado não oferece repetição e não liga diretamente ao download do EPUB.

**Approach:** Dar estados explícitos de carregamento, pronto e erro ao leitor EPUB reutilizado pelo painel autenticado e pela página pública. No erro, disponibilizar nova tentativa com o mesmo ficheiro e um link de download apropriado a cada superfície, mantendo mensagens localizadas e sem alterar a conclusão do pedido antes da resposta de sucesso do ficheiro.

**Always:** INV-6 (interface trilíngue) e INV-7 (traduções mantidas e revistas no código). A primeira abertura autenticada continua a depender do carregamento bem-sucedido do ficheiro.

**Never:** Não alterar a API de armazenamento, o fluxo de conclusão do pedido, leitores PDF, tokens visuais ou opções de formatos ausentes.

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E04-REQ-03 | EPUB a iniciar | Buffer EPUB recebido, inicialização pendente | Estado carregando visível e anunciável; navegação de página desativada | Manter estado carregando até a primeira página |
| E04-REQ-03 / E04-REQ-13 | EPUB renderizado | Primeira chamada display concluída | Leitor pronto e navegação ativa | Erro ao avançar ou recuar volta ao estado de erro |
| E04-REQ-13 | Erro de renderização EPUB | Importação, inicialização ou display falha | Alerta localizado, botão repetir e download EPUB visíveis | Nova tentativa reinicializa a renderização do mesmo buffer |
| E04-REQ-07 | Idiomas suportados | Leitor em PT, EN ou ES | Estado de carregamento, erro, repetição e download no idioma ativo | Sem chaves em falta |

</frozen-after-approval>

## Implementation Notes

- Reutilizar `livro.leitor.carregando`, `livro.erro.tentar_de_novo`, `livro.leitor.epub_vazio` e `livro.downloads.epub` já traduzidas em PT, EN e ES. O leitor público repete a transferência do buffer, enquanto o componente partilhado pode repetir a renderização sem nova requisição.

## Code Review

### 2026-12-28

**Code review complete.** 0 `decision-needed`, 9 `patch`, 0 `defer`, 3 rejected.

- [x] [Review][Patch] Authenticated EPUB download fallback in `EspacoDoLivro` links to a JSON endpoint [components/livro/espaco-livro.tsx:205]
- [x] [Review][Patch] `LeitorEpub` stays stuck in error state if `buffer` prop changes while `erro` is true [components/livro/leitor-epub.tsx:39-41]
- [x] [Review][Patch] `navegar` lacks stale-rendition and synchronous throw guards [components/livro/leitor-epub.tsx:89-92]
- [x] [Review][Patch] Pagination error path (`prev()` / `next()` rejection) in `LeitorEpub` is untested [components/livro/leitor-epub.test.tsx:88]
- [x] [Review][Patch] `EspacoDoLivro` EPUB download fallback wiring to `LeitorEpub` is unverified [components/livro/espaco-livro.test.tsx:266-268]
- [x] [Review][Patch] `LeitorPublico` EPUB download fallback in `erroEpub` and `urlDownload` prop are unverified [components/livro/leitor-publico.test.tsx:68-97]
- [x] [Review][Patch] `rendition.destroy()` throwing during cleanup skips `book.destroy()` [components/livro/leitor-epub.tsx:79-85]
- [x] [Review][Patch] `role="alert"` wraps interactive controls in `LeitorEpub` [components/livro/leitor-epub.tsx:96-117]
- [x] [Review][Patch] Duplicate assertion in `leitor-epub.test.tsx:88` [components/livro/leitor-epub.test.tsx:86-88]

#### Rejected

- Layout shift when loading completes (`low` — minor visual shift; fixing without altering visual structure adds layout complexity)
- Focus loss on retry (`low` — adds focus-management ref/effect complexity not required by plan)
- Download links lack `download` attribute (`low` — consistent with existing `leitor-publico.tsx` download links; authenticated JSON-endpoint defect tracked in F1)

