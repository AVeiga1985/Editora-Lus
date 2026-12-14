---
id: 5
type: story
title: "O Pix inteiro"
parent: epic-e01-entrar-e-pagar
covers: [E01-REQ-59, E01-REQ-60, E01-REQ-61]
invariants: [INV-6]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md]
after: [3]
refined: true
hitl: false
risk: high
---

# O Pix inteiro

## Description

O bloco Pix do pedido criado em `/entrar` passa a mostrar os três caminhos que o DESIGN promete — QR, chave e Pix copia e cola — sobre o valor já gravado. Fecha a lacuna que a auditoria de UX chamou o bloqueio mais visível no caminho mais usado.

## Requirements

- **E01-REQ-59 — QR no pedido criado:** WHEN o pedido criado em `/entrar` mostrar o bloco Pix, o sistema shall mostrar o QR desenhado a partir do BR Code gravado no pedido.
- **E01-REQ-59 — Mesmo código:** O sistema shall gerar o QR do bloco Pix a partir do valor que o «Pix copia e cola» mostra, nunca de outro valor.
- **E01-REQ-60 — Branco nos dois temas:** O sistema shall mostrar o QR sobre papel branco fixo nos temas claro e escuro.
- **E01-REQ-60 — Nome do QR:** O sistema shall anunciar o QR com o código do pedido e a alternativa de copiar o código.
- **E01-REQ-61 — Chave em dado:** O sistema shall mostrar a chave Pix na tipografia de dado do DESIGN, quebrando a palavra em vez de cortá-la.
- **E01-REQ-61 — Aviso de cópia:** WHEN o visitante copiar a chave ou o código, o sistema shall mostrar o aviso do DESIGN por alvo durante 2,8 segundos.

## Invariants & Boundaries

- **INV-6 — Interface trilíngue:** a legenda do QR e o nome acessível vêm do catálogo nas três línguas.
- Must not change: o valor do Pix continua a ser o total gravado (E01-REQ-17); o BR Code e a chave vêm de `pedido_pix_gravar`, não do browser.
- Must not change: o bloco Pix de `/pedido/{id}` mantém a composição, o diálogo de cancelamento e a nota «Precisa de outro serviço?».
- Not in this story: o compartilhamento do QR por imagem, o comprovante e o aviso de pagamento (S6).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-59 | Criar um pedido em `/entrar` e abrir o bloco Pix | `[data-pix-qr] svg` existe e o seu conteúdo é o mesmo BR Code do «Pix copia e cola» | E2E |
| E01-REQ-59 | Criar o mesmo pedido com um total diferente do ecrã | O QR codifica o total gravado, não o simulado | Teste da RPC + E2E |
| E01-REQ-60 | Abrir o bloco Pix no tema claro e no escuro | O fundo do `[data-pix-qr]` é `rgb(255, 255, 255)` nas duas leituras | E2E |
| E01-REQ-60 | Ler o bloco com leitor de ecrã | O QR tem `role="img"` e nome com o número do pedido; o código está copiável ao lado | Inspeção + teste de componente |
| E01-REQ-61 | Ver a chave a 390 px | A chave usa a tipografia de dado e quebra a linha sem cortar caracteres | E2E |
| E01-REQ-61 | Copiar a chave e depois o código | Cada botão mostra o aviso do seu alvo e volta ao rótulo original aos 2,8 s | E2E |

Verify: Um pedido criado em `/entrar` mostra o QR sobre branco nos dois temas, e quem lê as âncoras do SVG chega ao mesmo BR Code do Pix copia e cola; a chave aparece na tipografia de dado e cada botão de copiar mostra o seu aviso durante 2,8 s.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, sections Components (pix, qr, pix-code) e Do's and Don'ts
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, section Pix em duas casas
- ux-audit — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, sections Remediation backlog R2 e Visual hierarchy and craft
- architecture — _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md, section Story seam contracts

## Notes

- Assumption: o QR gera-se no servidor pelo caminho que `/pedido/{id}` já usa, e o pedido criado em `/entrar` recebe o `qrSvg` como `BlocoPix`. Se o gerador existente não servir, o desenho do QR é decisão de Winston (`arch-epic`).
- Source conflict: o `EXPERIENCE.md` do E01 manda a chave em «mono» e o `DESIGN.md` em `mono-display`; esta história segue o DESIGN.
- Decision: 2026-12-14 — o aviso de cópia dura 2,8 s com feedback por alvo («Chave copiada» / «Código copiado»), como o DESIGN fixa; o `EXPERIENCE.md` do E01 acompanha.
