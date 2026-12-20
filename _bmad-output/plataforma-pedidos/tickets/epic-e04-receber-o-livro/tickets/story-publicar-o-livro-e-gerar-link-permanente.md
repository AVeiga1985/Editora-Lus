---
id: 1
type: story
title: "Publicar o livro e gerar link permanente"
parent: "epic-e04-receber-o-livro"
covers: ["E04-REQ-01", "E04-REQ-02", "E04-REQ-08", "E04-REQ-09", "E04-REQ-10", "E04-REQ-14", "E04-REQ-15"]
okrs: ["OKR-2", "OKR-3"]
invariants: ["INV-14", "INV-15", "INV-16", "INV-17"]
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md
after: ["epic-e03-revisar-e-aprovar-o-blueprint", "epic-e05-operar-o-pedido"]
refined: true
hitl: false
risk: medium
---

# Publicar o livro e gerar link permanente

## Description

O administrador envia PDF, EPUB ou DOCX pelo fluxo de upload de E05 (até 50 MB e nas extensões declaradas) e o sistema publica o livro com data registada e link público permanente `/l/[token]`. Novos uploads substituem a versão ativa mantendo o mesmo link e a data da primeira publicação para medição de `OKR-2` e `OKR-3`.

## Requirements

- **E04-REQ-01 — Publicação por upload:** WHEN o administrador concluir o upload de um ficheiro de livro válido, the sistema shall publicar o livro e registar a data de publicação.
- **E04-REQ-02 — Sem marcação manual:** The sistema shall impedir qualquer marcação manual de "livro publicado" fora do fluxo de upload.
- **E04-REQ-08 — Limite de tamanho:** IF o ficheiro de livro enviado exceder 50 MB, THEN the sistema shall recusar o upload e informar o administrador.
- **E04-REQ-09 — Extensões declaradas:** IF o ficheiro de livro enviado tiver extensão diferente de PDF, EPUB ou DOCX, THEN the sistema shall recusar o upload e informar o administrador.
- **E04-REQ-10 — Atualização por novo upload:** WHEN o admin enviar novo livro para pedido já publicado, the sistema shall servir a versão recente no mesmo link.
- **E04-REQ-14 (OKR-2) — Medição de prazo 48h:** WHEN o livro for publicado, the sistema shall registar o intervalo desde a aprovação para leitura de OKR-2.
- **E04-REQ-15 (OKR-3) — Medição de cumprimento mensal:** The sistema shall registar o cumprimento do prazo de 48h do livro em cada pedido para compor a leitura mensal de OKR-3.

## Invariants & Boundaries

- Binding invariants: `INV-14` (publicação pelo upload), `INV-15` (sem marcação manual), `INV-16` (limite 50 MB), `INV-17` (extensões declaradas).
- Must not change: o fluxo de upload de blueprint (`p_tipo = 'blueprint'`) nem os 9 estados do enum `estado_pedido` (`AD-50`); a publicação no primeiro formato válido (`AD-49`) e o histórico append-only em `app.arquivos` (`AD-51`) aplicam-se sem apagar versões anteriores.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01 | Admin envia PDF válido (`<= 50 MB`) em pedido `aprovado` | `app.arquivo_registar` grava linha em `app.arquivos`, define `livro_publicado_em` e gera `link_token` único | Teste de integração / RPC |
| E04-REQ-02 | Tentativa de marcar `livro_publicado` manualmente sem ficheiro | RPC/UI recusa alteração fora do fluxo de upload (`INV-14`, `INV-15`) | Teste negativo RPC |
| E04-REQ-08 | Ficheiro `> 52428800` bytes | Upload recusado com erro claro ao admin (`INV-16`) | Teste negativo upload/RPC |
| E04-REQ-09 | Ficheiro `.txt` ou `.zip` | Upload recusado com erro claro ao admin (`INV-17`) | Teste negativo upload/RPC |
| E04-REQ-10 | Admin envia novo PDF em pedido já publicado | Nova linha em `app.arquivos`; `link_token` e `livro_publicado_em` originais mantêm-se | Teste de integração |
| E04-REQ-14 / 15 | Pedido aprovado e publicado | `livro_publicado_em - blueprint_aprovado_em` calculável para OKR-2 e OKR-3 | Teste de query / métricas |

Verify: Admin envia um PDF válido (`<= 50 MB`) num pedido aprovado pelo upload de E05; o livro fica publicado com `link_token` gerado, rejeita > 50 MB ou extensão inválida, e um re-upload mantém o mesmo `link_token`.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/epic-e04-receber-o-livro.md, section Requirements
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
- design — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md#key-flows
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md (AD-49, AD-51)
