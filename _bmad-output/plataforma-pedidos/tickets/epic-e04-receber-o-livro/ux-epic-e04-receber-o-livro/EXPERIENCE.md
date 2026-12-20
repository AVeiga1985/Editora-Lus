---
name: "E04 — Receber o livro"
description: "Contrato de experiência para entrega, leitura, download e link público permanente do livro."
status: final
updated: "2026-12-20"
sources:
  - ../../../ux-system-plataforma-pedidos/DESIGN.md
  - ../../../ux-system-plataforma-pedidos/EXPERIENCE.md
  - ../epic-e04-receber-o-livro.md
  - ../prd-epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro.md
---

# E04 — Receber o livro · EXPERIENCE.md

Contrato de UX do épico E04, herdando integralmente os tokens de [DESIGN.md](../../../ux-system-plataforma-pedidos/DESIGN.md) e as regras globais de [EXPERIENCE.md](../../../ux-system-plataforma-pedidos/EXPERIENCE.md). Em conflito com qualquer mockup, este documento e o `DESIGN.md` pai vencem.

**Protótipo interativo:** [mockups/e04-receber-o-livro.html](./mockups/e04-receber-o-livro.html).

## Surfaces

- **Espaço do autor — Entrega do livro (`/pedido/{id}`):** bloco de entrega na página do pedido quando o estado é `livro_publicado` ou `concluido`. Inclui indicador **"entregue, não aberto"** (`E04-REQ-16`) enquanto o autor não abrir o livro, leitor embutido de **PDF ou EPUB** com botão de **tela cheia** (`E04-REQ-03`), celebração dupla na primeira abertura (overlay central com confetes, balões e parabéns dispensável ao clicar fora + carimbo `CONCLUÍDO` e faixa de estreia da obra no MESA, `E04-REQ-04`), downloads diretos de **PDF, EPUB e DOCX** (`E04-REQ-05`, ocultando apenas formatos não carregados, `E04-REQ-12`) e bloco de cópia do link público permanente `/l/[token]` (`E04-REQ-06`).
- **Página pública do livro (`/l/[token]`):** superfície pública sem sessão (`E04-REQ-06`). Apresenta cabeçalho editorial da Editora LUS (logotipo por modo claro/escuro), título da obra, leitor direto (embutido + tela cheia) e botões de download **apenas para formatos de leitura (PDF e EPUB)** — DOCX permanece exclusivo do autor no painel. Não expõe dados privados do pedido ou do autor (`E04-REQ-11`).
- **Upload do livro no Admin (E05):** reutiliza o componente `{components.upload}` de E05 para envio de PDF, EPUB e DOCX até 50 MB (`E04-REQ-01`, `E04-REQ-08`, `E04-REQ-09`, `INV-16`, `INV-17`), sem marcação manual de publicado (`E04-REQ-02`, `INV-14`, `INV-15`). Re-upload substitui os ficheiros mantendo `/l/[token]` (`E04-REQ-10`).

## Key Flows

1. **Publicar e atualizar o livro (`E04-UJ-1`, `E04-UJ-4`):**
   1. Admin envia PDF, EPUB e DOCX pelo upload de E05 (`E04-REQ-01`, `INV-14`, `INV-15`).
   2. Sistema valida tamanho ≤ 50 MB (`E04-REQ-08`, `INV-16`) e extensões declaradas (`E04-REQ-09`, `INV-17`), regista publicação e prazo (`E04-REQ-14`, `E04-REQ-15`) e gera `/l/[token]`.
   3. Em caso de correção, novo upload substitui os ficheiros mantendo o mesmo `/l/[token]` (`E04-REQ-10`).
2. **Ler, concluir e descarregar no painel (`E04-UJ-2`):**
   1. Autor entra no Espaço do autor no seu idioma (`E04-REQ-07`, `INV-6`, `INV-7`) e vê `livro_publicado` com o indicador "entregue, não aberto" (`E04-REQ-16`).
   2. Autor abre o livro no leitor embutido (PDF ou EPUB) ou expande para tela cheia (`E04-REQ-03`).
   3. **Clímax:** na primeira abertura, o pedido passa a `concluido` (`E04-REQ-04`), surge a celebração central com confetes, balões e parabéns (dispensável ao clicar fora da área da animação ou com `Esc`), e a página exibe o carimbo `CONCLUÍDO` junto à faixa editorial de estreia da obra.
   4. Autor descarrega PDF, EPUB e DOCX disponíveis (`E04-REQ-05`, `E04-REQ-12`) ou copia `/l/[token]` (`E04-REQ-06`).
3. **Aceder pelo link público (`E04-UJ-3`):**
   1. Visitante sem sessão abre `/l/[token]` (`E04-REQ-06`).
   2. Vê o contexto editorial da Editora LUS, lê o livro e descarrega em PDF ou EPUB.
   3. Se o livro não estiver publicado, recebe 404 neutro sem expor metadados (`E04-REQ-11`).

## State Patterns

### Keyframe Storyboard — Primeira abertura no Espaço do autor
`K0 Entregue, não aberto (livro_publicado + badge "Entregue, não aberto" + botão "Abrir livro")` → `K1 Primeira abertura (registo de conclusão + overlay central com confetes, balões e parabéns; clique fora dispensa)` → `K2 Concluído (carimbo "CONCLUÍDO" + faixa editorial de estreia + badge removido)`.

### Matriz de estados

| Estado | Espaço do autor (`/pedido/{id}`) | Página pública (`/l/[token]`) |
| --- | --- | --- |
| Cold load | Esqueleto estático do bloco de leitura e ficha (sem pulso) | Esqueleto estático do cabeçalho editorial e leitor |
| Vazio / não publicado | Não aplicável (bloco só aparece após `livro_publicado`) | Página 404 neutra sem dados do pedido (`E04-REQ-11`) |
| Formato ausente (`E04-REQ-12`) | Oculta apenas o botão do formato ausente (ex.: sem DOCX) | Oculta apenas o botão do formato ausente (PDF ou EPUB) |
| Erro de storage (`E04-REQ-13`) | Alerta `{colors.signal}` no idioma ativo com botão "Tentar de novo" | Alerta `{colors.signal}` no idioma ativo com botão "Tentar de novo" |
| Erro de validação (upload E05) | — | — (Admin vê erro de > 50 MB ou extensão inválida acima da zona de upload) |
| Sem permissão | Redireciona para `/entrar` preservando destino (regra `ux-system`) | Não aplicável (página pública sem sessão) |
| Dados desatualizados (re-upload) | Próxima abertura serve a versão mais recente (`E04-REQ-10`) | Mesmo `/l/[token]` serve a versão mais recente (`E04-REQ-10`) |
| Offline / retry | Barra fina no chrome; tentativa de download/leitura mostra erro recuperável | Mensagem de falha de rede com botão de tentar novamente |

## Component Patterns

- **Leitor embutido + tela cheia:** barra superior com seletor de formato (`PDF` / `EPUB`) e botão `Tela cheia` que abre `<dialog>` nativo; foco retorna ao botão invocador ao fechar.
- **Faixa editorial de estreia + carimbo + overlay de parabéns:** na transição `livro_publicado` → `concluido`, exibe overlay central com confetes, balões e mensagem de parabéns (dispensável ao clicar fora do cartão central ou com `Esc`, respeitando `prefers-reduced-motion` ao ocultar partículas) e atualiza a página com a faixa `{colors.signal-soft}` de estreia e `{components.stamp}` `CONCLUÍDO`.
- **Barra de downloads:** no painel do autor exibe `PDF`, `EPUB` e `DOCX` (apenas os carregados); na página pública exibe apenas `PDF` e `EPUB`.
- **Cópia do link público:** reutiliza `{components.copy-button}` com feedback `role="status"` ("Link copiado") por 2,8s.

## Microcopy and Accessibility

| Chave | PT | EN | ES |
| --- | --- | --- | --- |
| Indicador não aberto | Entregue, não aberto | Delivered, unopened | Entregado, sin abrir |
| Botão abrir | Abrir livro | Open book | Abrir libro |
| Faixa de estreia | Estreia da obra · Pedido concluído | Book debut · Order completed | Estreno de la obra · Pedido completado |
| Parabéns (overlay) | Parabéns pelo seu livro! | Congratulations on your book! | ¡Felicidades por tu libro! |
| Dica de fechar (overlay) | Clique fora desta área para continuar | Click outside this area to continue | Haz clic fuera de esta área para continuar |
| Erro de storage | Não conseguimos carregar o ficheiro agora. Tente outra vez — o seu livro continua disponível. | We could not load the file right now. Please try again — your book is still available. | No pudimos cargar el archivo ahora. Inténtalo de nuevo — tu libro sigue disponible. |
| 404 público | Livro não encontrado | Book not found | Libro no encontrado |

- **Acessibilidade (WCAG 2.2 AA herdado de `ux-system`):** contraste verificado nos pares `{colors.*}`, alvos ≥ 44px nas ações principais, `<dialog>` nativo com retorno de foco no leitor em tela cheia, `role="status"` no feedback de cópia e na faixa de estreia, `role="alert"` em erros de storage, e `prefers-reduced-motion` desativando qualquer transição.
