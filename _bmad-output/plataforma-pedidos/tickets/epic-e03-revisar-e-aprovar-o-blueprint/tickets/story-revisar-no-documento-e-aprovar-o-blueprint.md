---
id: 2
type: story
title: "Revisar no documento e aprovar o blueprint"
parent: "epic-e03-revisar-e-aprovar-o-blueprint"
covers: ["E03-REQ-03", "E03-REQ-05", "E03-REQ-06", "E03-REQ-07", "E03-REQ-08", "E03-REQ-09", "E03-REQ-10", "E03-REQ-12", "E03-REQ-13", "E03-REQ-14", "E03-REQ-18", "E03-REQ-21", "E03-REQ-22", "E03-REQ-23"]
okrs: ["OKR-2", "OKR-3"]
invariants: ["INV-10"]
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/mockups/espaco-autor-blueprint.html
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/mockups/admin-papel-pedido-blueprint.html
after: [1]
refined: true
hitl: false
risk: high
---

# Revisar no documento e aprovar o blueprint

## Description

Entrega ao cliente a marcação ancorada de trechos no PDF (ou comentário geral como fallback) com até duas revisões e ao administrador a leitura das caixas ancoradas e publicação da correção que fecha a rodada; bloqueia a 3ª tentativa (`INV-10`) e conclui com a aprovação em diálogo que grava `aprovado_em` (`OKR-2`, `OKR-3`).

## Requirements

- **E03-REQ-03 — Comentários ancorados:** WHEN o cliente marca um ou mais trechos e envia a revisão, o sistema shall registar todos os comentários como uma rodada.
- **E03-REQ-05 — Situação em revisão:** WHILE existir comentário de revisão aberto, o sistema shall marcar o pedido como "em revisão" para o admin.
- **E03-REQ-06 — Leitura da marcação:** WHEN o admin ou o cliente clica numa marcação do blueprint, o sistema shall abrir a caixa com o comentário correspondente.
- **E03-REQ-07 — Fechamento da revisão:** WHEN o admin publica nova versão PDF do blueprint, o sistema shall fechar a revisão aberta.
- **E03-REQ-08 — Teto de duas revisões:** IF o pedido tiver usado duas revisões, THEN o sistema shall bloquear novos comentários e permitir apenas aprovação.
- **E03-REQ-09 — Validação do comentário:** IF o comentário estiver vazio ou exceder 2000 caracteres, THEN o sistema shall recusar o envio. `[ASSUMPTION: limite máximo de 2000 caracteres]`
- **E03-REQ-10 — Revisão única aberta:** IF já existir revisão aberta no pedido, THEN o sistema shall impedir novo comentário até nova publicação.
- **E03-REQ-12 — Confirmação de aprovação:** WHEN o cliente aciona "Aprovar blueprint", o sistema shall exigir confirmação explícita em diálogo antes de aprovar.
- **E03-REQ-13 — Aprovação sem revisão:** WHERE o cliente não enviou comentários, o sistema shall permitir a aprovação direta do blueprint publicado.
- **E03-REQ-14 — Estado aprovado:** WHEN o cliente confirma a aprovação, o sistema shall registar `aprovado_em` e exibir o estado "aprovado".
- **E03-REQ-18 — Bloqueio após aprovação:** IF o pedido estiver aprovado, THEN o sistema shall recusar novos uploads de blueprint e novos comentários.
- **E03-REQ-21 (OKR-2) — Início do prazo do livro:** WHEN o cliente aprova o blueprint, o sistema shall gravar `aprovado_em` para iniciar a janela de 48 horas.
- **E03-REQ-22 (OKR-3) — Dados para cumprimento mensal:** O sistema shall expor `blueprint_publicado_em` e `aprovado_em` na vista operacional para apuramento mensal dos prazos.
- **E03-REQ-23 — Fallback sem seleção:** IF o dispositivo ou PDF impedir seleção de texto, THEN o sistema shall permitir comentário geral da revisão.

## Invariants & Boundaries

- Binding invariants: `INV-10` (integridade do blueprint: teto de duas revisões).
- Must not change: na UI, o botão "Aprovar blueprint" fica desabilitado enquanto o pedido está `em_revisao` (`ux-epic`), enquanto a RPC `blueprint_aprovar` fecha eventual revisão aberta caso invocada (`arch-epic`).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-03 / E03-REQ-05 | Cliente marca 2 trechos e envia revisão | `blueprint_revisoes` (rodada 1) e `blueprint_anotacoes` gravados; pedido em `em_revisao` | Teste de integração SQL |
| E03-REQ-06 | Admin ou cliente clica em marcação no PDF | Caixa ancorada abre com o texto do comentário correspondente | Teste E2E |
| E03-REQ-07 | Admin publica novo PDF com revisão aberta | Revisão aberta recebe `atendida_em` e pedido volta a `aguardando_blueprint` | Teste de integração SQL |
| E03-REQ-08 / INV-10 | Pedido já com 2 rodadas usadas | Campo/criação de marcações desabilitados na UI e RPC recusa com `revisoes_esgotadas` | Teste negativo / E2E |
| E03-REQ-09 | Comentário só com espaços ou com 2001 caracteres | Envio recusado e contador de revisões inalterado | Teste unitário / SQL |
| E03-REQ-10 | Tentativa de enviar revisão com rodada aberta | RPC recusa com `revisao_ja_aberta` até nova publicação | Teste negativo SQL |
| E03-REQ-23 | PDF sem camada de texto ou seleção indisponível | Campo de comentário geral disponível e aceite em `blueprint_revisao_enviar` | Teste de componente / SQL |
| E03-REQ-12 / E03-REQ-13 / E03-REQ-14 / E03-REQ-21 (OKR-2) | Cliente clica "Aprovar blueprint" (com 0, 1 ou 2 revisões) e confirma no `<dialog>` | `aprovado_em` gravado, estado "aprovado" exibido e janela de 48h iniciada | Teste E2E / SQL |
| E03-REQ-18 | Pedido já aprovado recebe tentativa de upload ou comentário | `blueprint_publicar` e `blueprint_revisao_enviar` recusam | Teste de concorrência SQL |
| E03-REQ-22 (OKR-3) | Consulta à vista operacional | `blueprint_publicado_em` e `aprovado_em` expostos corretamente | Teste de integração SQL |

Verify: O cliente envia a 1ª revisão com marcações ancoradas, o pedido fica "em revisão", o admin lê as caixas ancoradas e sobe novo PDF fechando a rodada; após a 2ª revisão, a 3ª tentativa é bloqueada restando apenas "Aprovar blueprint", e a confirmação em `<dialog>` grava `aprovado_em` e recusa novos uploads/comentários.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/epic-e03-revisar-e-aprovar-o-blueprint.md, section Requirements
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/EXPERIENCE.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/mockups/espaco-autor-blueprint.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/mockups/admin-papel-pedido-blueprint.html
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint.md (AD-44, AD-45, AD-47, AD-48), _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-2, AD-4, AD-5, AD-6, AD-15, AD-17)
