---
id: 2
type: story
title: "Ler, concluir e descarregar no painel"
parent: "epic-e04-receber-o-livro"
covers: ["E04-REQ-03", "E04-REQ-04", "E04-REQ-05", "E04-REQ-07", "E04-REQ-12", "E04-REQ-13", "E04-REQ-16"]
okrs: []
invariants: ["INV-6", "INV-7"]
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/mockups/e04-receber-o-livro.html
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md
after: [1]
refined: true
hitl: false
risk: medium
---

# Ler, concluir e descarregar no painel

## Description

O autor vê o indicador "entregue, não aberto" no seu idioma (PT, EN ou ES), lê o livro em PDF ou EPUB diretamente no painel (embutido ou em `<dialog>` de tela cheia) — concluindo o pedido na primeira abertura com celebração editorial —, descarrega os formatos carregados (PDF, EPUB, DOCX) e copia o link público permanente.

## Requirements

- **E04-REQ-03 — Leitura no painel:** WHILE o livro estiver publicado, the sistema shall permitir ao autor ler o livro no painel em formato PDF ou EPUB.
- **E04-REQ-04 — Conclusão do pedido:** WHEN o autor abrir o livro no painel pela primeira vez, the sistema shall alterar o estado do pedido para `concluido`.
- **E04-REQ-05 — Download nos três formatos:** WHILE o livro estiver publicado, the sistema shall permitir ao autor descarregar o livro nos formatos PDF, EPUB e DOCX disponíveis.
- **E04-REQ-07 — Interface trilíngue:** The sistema shall apresentar todos os textos da entrega e leitura do livro em português, inglês ou espanhol conforme a escolha do utilizador.
- **E04-REQ-12 — Formato ausente:** IF um formato (PDF, EPUB ou DOCX) não tiver sido carregado, THEN the sistema shall ocultar apenas a opção desse formato.
- **E04-REQ-13 — Indisponibilidade de armazenamento:** IF o armazenamento falhar ao servir o livro ou download, THEN the sistema shall mostrar erro temporário no idioma do utilizador.
- **E04-REQ-16 — Livro entregue não aberto:** WHILE o livro estiver publicado e o autor ainda não o tiver aberto, the sistema shall mostrar o indicador "entregue, não aberto" no pedido.

## Invariants & Boundaries

- Binding invariants: `INV-6` (interface trilíngue), `INV-7` (traduções revistas em código).
- Must not change: o fluxo de fecho de itens adicionais (`AD-21`) nem os tokens globais de `DESIGN.md`; a celebração com confetes e balões aplica-se exclusivamente na primeira abertura do livro (`livro_aberto_em` nulo → preenchido) e respeita `prefers-reduced-motion`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-16 | Pedido publicado com `livro_aberto_em = null` | Painel exibe badge "Entregue, não aberto" (PT/EN/ES) | Teste E2E / UI |
| E04-REQ-03 / 04 | Autor abre leitor PDF ou EPUB pela primeira vez | `public.livro_marcar_aberto` grava `livro_aberto_em`, pedido passa a `concluido`, exibe celebração e carimbo `CONCLUÍDO` | Teste E2E / RPC |
| E04-REQ-05 / 12 | Apenas PDF e EPUB carregados (sem DOCX) | Botões PDF e EPUB visíveis e descarregáveis; botão DOCX oculto | Teste UI / API |
| E04-REQ-13 | Storage indisponível ao gerar URL assinada | API devolve `503` (`storage_indisponivel`) e UI mostra `role="alert"` no idioma ativo | Teste negativo API/UI |
| E04-REQ-07 | Troca de idioma entre PT, EN e ES | Todos os rótulos, alertas e estados da entrega atualizam sem texto por traduzir | Teste E2E / i18n |

Verify: Autor entra em `/pedido/[id]` com livro publicado, vê "Entregue, não aberto", abre o leitor PDF/EPUB (vendo a celebração e o estado passar a `concluido`), descarrega os formatos disponíveis e copia `/l/[token]`.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/epic-e04-receber-o-livro.md, section Requirements
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
- design — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md#surfaces
- design — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/mockups/e04-receber-o-livro.html
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md (AD-50, AD-52)

## Notes

- Open question: E04-OQ-2 — compatibilidade de EPUB em leitores Android; verificar com um ficheiro real do LUSNE no primeiro pedido (Operação / E04).
