---
id: 1
type: story
title: "Publicar e ler o blueprint"
parent: "epic-e03-revisar-e-aprovar-o-blueprint"
covers: ["E03-REQ-01", "E03-REQ-02", "E03-REQ-04", "E03-REQ-11", "E03-REQ-15", "E03-REQ-16", "E03-REQ-17", "E03-REQ-19", "E03-REQ-20"]
okrs: ["OKR-1"]
invariants: ["INV-6", "INV-7", "INV-14", "INV-15", "INV-16", "INV-17"]
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/mockups/espaco-autor-blueprint.html
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/mockups/admin-papel-pedido-blueprint.html
after: ["epic-e02-briefing-do-autor", "epic-e05-operar-o-pedido"]
refined: true
hitl: false
risk: medium
---

# Publicar e ler o blueprint

## Description

Entrega ao administrador a leitura das 22 respostas e a publicação do blueprint em `.pdf` via upload assinado (≤ 50 MB, sem marcação manual), gravando `blueprint_publicado_em` (`OKR-1`), e entrega ao cliente a leitura no visualizador incorporado (`pdfjs-dist`) com renovação de URL assinada e contador de revisões.

## Requirements

- **E03-REQ-01 — Leitura das respostas:** WHEN o admin abre um pedido com briefing enviado, o sistema shall exibir as 22 respostas do cliente.
- **E03-REQ-02 — Leitura do blueprint:** WHILE o pedido tiver blueprint publicado, o sistema shall exibir o PDF no visualizador incorporado por URL assinada.
- **E03-REQ-04 — Contador de revisões:** WHILE o blueprint estiver publicado antes da aprovação, o sistema shall exibir quantas revisões restam ao cliente.
- **E03-REQ-11 — Renovação de link:** IF a URL assinada do PDF expirar, THEN o sistema shall gerar nova URL quando o utilizador abrir o ficheiro.
- **E03-REQ-15 — Limite de tamanho:** IF o ficheiro de blueprint exceder 50 MB, THEN o sistema shall recusar o upload com mensagem clara.
- **E03-REQ-16 — Extensão permitida:** IF a extensão do ficheiro de blueprint não for `.pdf`, THEN o sistema shall recusar o upload.
- **E03-REQ-17 — Publicação por upload:** O sistema shall registar a publicação do blueprint exclusivamente através do upload concluído pelo admin.
- **E03-REQ-19 — Interface trilíngue:** O sistema shall apresentar todos os textos de E03 em português, inglês ou espanhol conforme a escolha do utilizador.
- **E03-REQ-20 (OKR-1) — Registo do prazo do blueprint:** WHEN o admin publica o primeiro blueprint, o sistema shall gravar `blueprint_publicado_em` para cálculo contra `respostas_enviadas_em`.

## Invariants & Boundaries

- Binding invariants: `INV-6` (interface trilíngue), `INV-7` (traduções revistas no código), `INV-14` (publicação pelo upload), `INV-15` (sem marcação manual), `INV-16` (limite de 50 MB), `INV-17` (apenas `.pdf` para blueprint).
- Must not change: `app.revisoes` (avaliação pós-pedido `1..5` da fundação); notificações WhatsApp/n8n não são disparadas na publicação do blueprint (`AD-12`).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-01 | Admin abre `/admin/pedido/{id}` com briefing enviado | As 22 respostas do cliente são exibidas em ordem | Teste de integração / E2E |
| E03-REQ-15 / INV-16 | Admin tenta enviar PDF de 51 MB | Upload recusado antes de gravar com mensagem de limite de 50 MB | Teste unitário / negativo |
| E03-REQ-16 / INV-17 | Admin tenta enviar ficheiro `.docx` ou `.epub` | Upload recusado informando que apenas `.pdf` é aceite | Teste unitário / negativo |
| E03-REQ-17 / INV-14 / INV-15 | Chamada a `blueprint_publicar` sem objeto válido em `entregas` | RPC recusa e não há botão/ação manual de "publicado" | Teste de contrato / SQL |
| E03-REQ-20 (OKR-1) | Admin conclui upload de PDF ≤ 50 MB | `app.arquivos` (`tipo = 'blueprint'`) criado e `blueprint_publicado_em` gravado | Teste de integração SQL |
| E03-REQ-02 / E03-REQ-04 | Cliente abre `/pedido/{id}` com blueprint publicado | Visualizador `pdfjs-dist` renderiza PDF por URL assinada e mostra "Restam 2 revisões" | Teste E2E |
| E03-REQ-11 | URL assinada expirada ao carregar PDF | `gerarUrlBlueprintAssinada` gera nova URL e visualizador recarrega sem perder a página | Teste de componente |
| E03-REQ-19 / INV-6 / INV-7 | Utilizador alterna idioma entre PT, EN e ES | Todos os textos da etapa Blueprint e upload admin aparecem traduzidos | Teste unitário / i18n |

Verify: O admin abre um pedido com 22 respostas, envia um PDF ≤ 50 MB (enquanto 51 MB e `.docx` são recusados) e `blueprint_publicado_em` é gravado; o cliente abre o Espaço do Autor, lê o PDF no visualizador incorporado, vê "Restam 2 revisões" e a URL renova automaticamente se expirar.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/epic-e03-revisar-e-aprovar-o-blueprint.md, section Requirements
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/EXPERIENCE.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/mockups/espaco-autor-blueprint.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e03-revisar-e-aprovar-o-blueprint/mockups/admin-papel-pedido-blueprint.html
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint/arch-epic-e03-revisar-e-aprovar-o-blueprint.md (AD-44, AD-45, AD-46, AD-48), _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-2, AD-5, AD-6, AD-8, AD-9, AD-12, AD-13, AD-17, AD-18)
