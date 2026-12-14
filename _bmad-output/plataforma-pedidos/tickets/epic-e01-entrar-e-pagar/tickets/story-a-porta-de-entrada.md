---
id: 4
type: story
title: "A porta de entrada"
parent: epic-e01-entrar-e-pagar
covers: [E01-REQ-55, E01-REQ-56, E01-REQ-57, E01-REQ-58]
invariants: [INV-6, INV-7]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md]
after: [3]
refined: true
hitl: false
risk: high
---

# A porta de entrada

## Description

Quem chega à plataforma por um link do WhatsApp deixa de encontrar uma página de scaffold: `/` diz o que a plataforma faz e leva a `/entrar`, e o teclado, a língua do documento e as páginas de erro passam a tratar o visitante como autor. A frase de `/` foi fechada por Sally na Endpoint Cover de 2026-12-14 e é a que esta história constrói.

## Requirements

- **E01-REQ-55 — A página pública:** WHEN um visitante abre `/`, o sistema shall mostrar o que a plataforma faz e um botão para `/entrar`.
- **E01-REQ-55 — Sem texto de construtor:** O sistema shall nunca mostrar em `/` texto que fale ao construtor em vez do autor.
- **E01-REQ-55 — Texto no catálogo:** O sistema shall ler todos os textos de `/` do catálogo, nas três línguas.
- **E01-REQ-56 — Salto para o conteúdo:** WHEN o visitante com chrome carregar em Tab como primeiro elemento, o sistema shall focar «Ir para o conteúdo».
- **E01-REQ-56 — Salto visível no foco:** WHEN «Ir para o conteúdo» receber foco, o sistema shall mostrá-lo dentro da margem com o anel de foco do sistema.
- **E01-REQ-57 — Língua do documento:** WHEN o visitante escolher a língua, o sistema shall gravar no idioma do documento o mesmo valor que o chrome usa.
- **E01-REQ-57 — Português como `pt-BR`:** WHILE a língua escolhida for português, o sistema shall declarar o idioma do documento como `pt-BR`.
- **E01-REQ-58 — A 404 na língua escolhida:** IF o visitante abrir uma rota inexistente, THEN o sistema shall mostrar a página de erro na língua escolhida.
- **E01-REQ-58 — A 404 com o logotipo:** O sistema shall mostrar na página de erro o logotipo, um filete e uma ligação a `/entrar`.
- **E01-REQ-58 — Chrome nas rotas protegidas:** WHEN uma rota do grupo com chrome não existir, o sistema shall manter o `header` e o `main#conteudo` do grupo.

## Invariants & Boundaries

- **INV-6 — Interface trilíngue:** os textos novos de `/` e das páginas de erro nascem no catálogo (INV-7), nunca soltos nos componentes.
- Must not change: as rotas com chrome (`/entrar`, `/consultar`, `/perfil`, `/completar-cadastro`, `/pedido/{id}`) e o destino guardado depois do login.
- Not in this story: a recuperação de senha e a lista de pedidos `/pedidos`; um teste e2e da landing que fale de scaffold acompanha a mudança.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-55 | Abrir `/` sem sessão | Há pelo menos um botão visível que leva a `/entrar` e o texto «scaffold» não aparece no corpo | E2E |
| E01-REQ-55 | Abrir `/` com a língua EN e ES | O texto muda de língua com o botão no mesmo lugar | E2E |
| E01-REQ-56 | Tabular desde o endereço em `/entrar` | O primeiro foco é «Ir para o conteúdo» e o salto fica visível | E2E |
| E01-REQ-56 | Carregar em Enter sobre o salto | O foco passa para `main#conteudo` | E2E |
| E01-REQ-57 | Escolher a bandeira EN e recarregar | O idioma do documento é `en` nas duas cargas | E2E |
| E01-REQ-57 | Escolher a bandeira PT | O idioma do documento é `pt-BR` | E2E |
| E01-REQ-58 | Abrir `/pedidos` e uma rota inexistente, em PT, EN e ES | A página de erro aparece na língua escolhida, com o logotipo e uma ligação a `/entrar`, sem o texto do framework | E2E |

Verify: Em `/`, a tabulação encontra primeiro «Ir para o conteúdo» e um botão que leva a `/entrar`; com EN escolhido, o documento diz `en` e `/pedidos` devolve uma 404 em inglês com o logotipo, não o texto do Next.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, sections `landing`, `As três línguas da landing`, Information Architecture, Component Patterns e Accessibility Floor
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, sections Brand & Style e Components (brand, button)
- ux-audit — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, sections Remediation backlog R1, Accessibility and keyboard, State and edge coverage e Perguntas abertas
- architecture — _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md, section Component and state flows

## Notes

- Assumption: o salto para o conteúdo desenha-se com `position: absolute` e `left` negativo em repouso e entra na margem com `:focus-visible`; a 404 usa um componente de moldura partilhado que repete o logotipo e o filete dentro e fora do grupo com chrome.
- Decision: 2026-12-14 — Sally fechou a Endpoint Cover da `/` em `ux-epic-e01-entrar-e-pagar/EXPERIENCE.md`, secção `landing`: rótulo, título «Sua história já esperou demais.», frase da editora, prazo de 24h e 48h, total parcial de R$ 147,90 na tipografia do total e o botão «Começar o meu pedido →» para `/entrar`, nas três línguas (`landing.*`). A história fica `refined: true` e entra no build.
- Assumption: a Endpoint Cover não desenha a 404; ela fica com os requisitos desta história (logotipo, filete, ligação a `/entrar`, na língua escolhida) e com a moldura partilhada descrita nas Notas, como a auditoria pede.
- Assumption: o preço de entrada (`R$ 147,90`) aparece em `/` como o total parcial mostra, lido do catálogo e formatado por `reais()`; a frase e as três línguas vêm da Endpoint Cover de Sally.
