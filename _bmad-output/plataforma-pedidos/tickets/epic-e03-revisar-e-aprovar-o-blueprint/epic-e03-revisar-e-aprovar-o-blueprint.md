---
type: epic
title: "E03 — Revisar e aprovar o blueprint"
parent: "plataforma-pedidos"
covers: ["CAP-4", "CAP-7", "CAP-8"]
okrs: ["OKR-1", "OKR-2", "OKR-3"]
invariants: ["INV-6", "INV-7", "INV-10", "INV-14", "INV-15", "INV-16", "INV-17"]
sources:
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
companions:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/ux-epic-e03-revisar-e-aprovar-o-blueprint.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/EXPERIENCE.md
after: ["epic-e02-briefing-do-autor", "epic-e05-operar-o-pedido"]
refined: true
risk: "medium"
---

# E03 — Revisar e aprovar o blueprint

## Description

Entrega ao admin a leitura das respostas e o upload do blueprint, e ao cliente a leitura, o comentário com até duas revisões e a aprovação. É o épico onde o prazo de 24h se prova ou se perde, e onde o cliente decide se o livro avança.

## Outcome

O cliente lê o blueprint, comenta no máximo duas vezes e aprova sem sair do painel, e o admin sabe exatamente que pedidos esperam por ele.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured |
| --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Blueprint publicado nas 24h após o envio das respostas | não existe | ≥ 85% dos pedidos | ≥ 95% | 100% e mediana ≤ 12h | Envio final da 22ª resposta × upload do blueprint, lida mensalmente |
| OKR-2 | Livro publicado nas 48h após a aprovação | não existe | ≥ 85% | ≥ 95% | 100% e mediana ≤ 24h | Aprovação × upload do livro, lida mensalmente |
| OKR-3 | Pedidos com todos os prazos cumpridos no mês | não existe | ≥ 80% | ≥ 92% | 100% | Pedidos do mês em que o blueprint saiu até 24h após a 22ª resposta e o livro até 48h após a aprovação |

## Invariants

- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface em português, inglês ou espanhol conforme a escolha do utilizador.
- **INV-7 — Traduções revistas:** As traduções da interface shall ser mantidas no código e revistas.
- **INV-10 — Integridade do blueprint:** IF o pedido já tiver usado as duas revisões do blueprint, THEN o sistema shall impedir novo comentário e aceitar apenas a aprovação.
- **INV-14 — Publicação pelo upload:** O sistema shall registar a publicação do blueprint e do livro somente por upload do admin.
- **INV-15 — Publicação sem marcação manual:** O sistema shall não aceitar marcação manual de "publicado" em blueprint ou livro.
- **INV-16 — Upload limitado:** O sistema shall recusar ficheiros acima de 50 MB.
- **INV-17 — Extensões declaradas:** O sistema shall aceitar apenas as extensões declaradas para blueprint e livro.

## Requirements

- **E03-REQ-01 — Leitura das respostas:** WHEN o admin abre um pedido com briefing enviado, o sistema shall exibir as 22 respostas do cliente.
- **E03-REQ-02 — Leitura do blueprint:** WHILE o pedido tiver blueprint publicado, o sistema shall exibir o PDF no visualizador incorporado por URL assinada.
- **E03-REQ-03 — Comentários ancorados:** WHEN o cliente marca um ou mais trechos e envia a revisão, o sistema shall registar todos os comentários como uma rodada.
- **E03-REQ-04 — Contador de revisões:** WHILE o blueprint estiver publicado antes da aprovação, o sistema shall exibir quantas revisões restam ao cliente.
- **E03-REQ-05 — Situação em revisão:** WHILE existir comentário de revisão aberto, o sistema shall marcar o pedido como "em revisão" para o admin.
- **E03-REQ-06 — Leitura da marcação:** WHEN o admin ou o cliente clica numa marcação do blueprint, o sistema shall abrir a caixa com o comentário correspondente.
- **E03-REQ-07 — Fechamento da revisão:** WHEN o admin publica nova versão PDF do blueprint, o sistema shall fechar a revisão aberta.
- **E03-REQ-08 — Teto de duas revisões:** IF o pedido tiver usado duas revisões, THEN o sistema shall bloquear novos comentários e permitir apenas aprovação.
- **E03-REQ-09 — Validação do comentário:** IF o comentário estiver vazio ou exceder 2000 caracteres, THEN o sistema shall recusar o envio. `[ASSUMPTION: limite máximo de 2000 caracteres]`
- **E03-REQ-10 — Revisão única aberta:** IF já existir revisão aberta no pedido, THEN o sistema shall impedir novo comentário até nova publicação.
- **E03-REQ-11 — Renovação de link:** IF a URL assinada do PDF expirar, THEN o sistema shall gerar nova URL quando o utilizador abrir o ficheiro.
- **E03-REQ-12 — Confirmação de aprovação:** WHEN o cliente aciona "Aprovar blueprint", o sistema shall exigir confirmação explícita em diálogo antes de aprovar.
- **E03-REQ-13 — Aprovação sem revisão:** WHERE o cliente não enviou comentários, o sistema shall permitir a aprovação direta do blueprint publicado.
- **E03-REQ-14 — Estado aprovado:** WHEN o cliente confirma a aprovação, o sistema shall registar `aprovado_em` e exibir o estado "aprovado".
- **E03-REQ-15 — Limite de tamanho:** IF o ficheiro de blueprint exceder 50 MB, THEN o sistema shall recusar o upload com mensagem clara.
- **E03-REQ-16 — Extensão permitida:** IF a extensão do ficheiro de blueprint não for `.pdf`, THEN o sistema shall recusar o upload.
- **E03-REQ-17 — Publicação por upload:** O sistema shall registar a publicação do blueprint exclusivamente através do upload concluído pelo admin.
- **E03-REQ-18 — Bloqueio após aprovação:** IF o pedido estiver aprovado, THEN o sistema shall recusar novos uploads de blueprint e novos comentários.
- **E03-REQ-19 — Interface trilíngue:** O sistema shall apresentar todos os textos de E03 em português, inglês ou espanhol conforme a escolha do utilizador.
- **E03-REQ-20 (OKR-1) — Registo do prazo do blueprint:** WHEN o admin publica o primeiro blueprint, o sistema shall gravar `blueprint_publicado_em` para cálculo contra `respostas_enviadas_em`.
- **E03-REQ-21 (OKR-2) — Início do prazo do livro:** WHEN o cliente aprova o blueprint, o sistema shall gravar `aprovado_em` para iniciar a janela de 48 horas.
- **E03-REQ-22 (OKR-3) — Dados para cumprimento mensal:** O sistema shall expor `blueprint_publicado_em` e `aprovado_em` na vista operacional para apuramento mensal dos prazos.
- **E03-REQ-23 — Fallback sem seleção:** IF o dispositivo ou PDF impedir seleção de texto, THEN o sistema shall permitir comentário geral da revisão.

## Done when

- O admin publica o blueprint por upload e o cliente vê o blueprint publicado no painel.
- O cliente comenta uma vez, recebe a correção, comenta a segunda, e na terceira tentativa já não consegue comentar, só aprovar.
- INV-10 provada por tentativa de terceiro comentário, recusada com mensagem clara.
- INV-16 e INV-17 provadas no upload do blueprint: 51 MB e extensão não declarada recusados.
- A aprovação regista a data que inicia o prazo de 48h do livro e aparece no painel do admin.
- A instrumentação de OKR-1 regista o upload do blueprint contra a data da 22ª resposta.
- Banda alvo: OKR-1 ≥ 85%, OKR-2 ≥ 85% e OKR-3 ≥ 80% no primeiro mês de operação real.

## Boundaries

- Non-goal: o cliente não edita o blueprint; só comenta ou aprova.
- Non-goal: o blueprint não é gerado no sistema; vem do LUSNE pelo upload do admin.
- Touch point: E05 — componente de upload e bucket `entregas`; este épico consome-o e fixa limite e extensões do blueprint.
- Touch point: LUSNE — produção do blueprint fora do sistema.

## References

- parent — _bmad-output/plataforma-pedidos/plataforma-pedidos.md, section Capabilities
- prd — _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md, section Epic map, E03: Revisar e aprovar o blueprint
- prd-epic — _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint/prd-epic-e03-revisar-e-aprovar-o-blueprint.md, sections Requirements, Chunky story slice map
- arch-epic — _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint.md, sections Story seam contracts, Data schema and migrations, Invariants and decisions (AD-44..AD-48)
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
- ux-epic — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/ux-epic-e03-revisar-e-aprovar-o-blueprint.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/EXPERIENCE.md, mockups/espaco-autor-blueprint.html, mockups/admin-papel-pedido-blueprint.html

## Notes

- Decision: 2026-12-09 — duas revisões é o máximo por pedido; a terceira tentativa de comentário é recusada e só resta aprovar.
- Decision: 2026-12-09 — o aviso de blueprint publicado fica só no estado do painel, sem WhatsApp; o webhook n8n não é chamado aqui.
- Decision: 2026-12-19 — adotados `prd-epic`, `arch-epic` e `ux-epic` (`status: final`) e o fatiamento verbatim em 2 histórias do `Chunky story slice map` (`3.1 Publicar e ler o blueprint` e `3.2 Revisar no documento e aprovar o blueprint`).
- Decision: 2026-12-19 — `E03-OQ-1` resolvido no `ux-epic`: Flow 3 em `EXPERIENCE.md` atualizado sem menção a WhatsApp.
- Decision: 2026-12-19 — alinhamento UX/Arch: na UI o botão "Aprovar blueprint" fica desabilitado enquanto `em_revisao` (`ux-epic`), e na base a RPC `blueprint_aprovar` fecha eventual revisão aberta caso invocada (`arch-epic`).
