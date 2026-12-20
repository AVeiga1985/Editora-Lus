---
type: epic
title: "E04 — Receber o livro"
parent: "plataforma-pedidos"
covers: ["CAP-5", "CAP-7", "CAP-8"]
okrs: ["OKR-2", "OKR-3"]
invariants: ["INV-6", "INV-7", "INV-14", "INV-15", "INV-16", "INV-17"]
sources:
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro.md
companions:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md
after: ["epic-e03-revisar-e-aprovar-o-blueprint", "epic-e05-operar-o-pedido"]
refined: true
risk: "medium"
---

# E04 — Receber o livro

## Description

Entrega ao admin o upload do livro e ao cliente a leitura em PDF ou EPUB, o download em PDF, EPUB e DOCX e um link público permanente para partilhar. Fecha o pedido e é a única ponta do sistema que fica exposta para fora.

## Outcome

O cliente recebe o livro dentro das 48h prometidas e partilha-o por um link que não expira.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured |
| --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | Livro publicado nas 48h após a aprovação | não existe | ≥ 85% | ≥ 95% | 100% e mediana ≤ 24h | Aprovação × upload do livro, lida mensalmente |
| OKR-3 | Pedidos com todos os prazos cumpridos no mês | não existe | ≥ 80% | ≥ 92% | 100% | Pedidos do mês em que o blueprint saiu até 24h após a 22ª resposta e o livro até 48h após a aprovação |

## Requirements

- **E04-REQ-01 — Publicação por upload:** WHEN o administrador concluir o upload de um ficheiro de livro válido, the sistema shall publicar o livro e registar a data de publicação.
- **E04-REQ-02 — Sem marcação manual:** The sistema shall impedir qualquer marcação manual de "livro publicado" fora do fluxo de upload.
- **E04-REQ-03 — Leitura no painel:** WHILE o livro estiver publicado, the sistema shall permitir ao autor ler o livro no painel em formato PDF ou EPUB.
- **E04-REQ-04 — Conclusão do pedido:** WHEN o autor abrir o livro no painel pela primeira vez, the sistema shall alterar o estado do pedido para `concluido`.
- **E04-REQ-05 — Download nos três formatos:** WHILE o livro estiver publicado, the sistema shall permitir ao autor descarregar o livro nos formatos PDF, EPUB e DOCX disponíveis.
- **E04-REQ-06 — Link público permanente:** WHILE o livro estiver publicado, the sistema shall disponibilizar um link público permanente (`/l/[token]`) que abre o livro sem exigir sessão.
- **E04-REQ-07 — Interface trilíngue:** The sistema shall apresentar todos os textos da entrega e leitura do livro em português, inglês ou espanhol conforme a escolha do utilizador.
- **E04-REQ-08 — Limite de tamanho:** IF o ficheiro de livro enviado exceder 50 MB, THEN the sistema shall recusar o upload e informar o administrador.
- **E04-REQ-09 — Extensões declaradas:** IF o ficheiro de livro enviado tiver extensão diferente de PDF, EPUB ou DOCX, THEN the sistema shall recusar o upload e informar o administrador.
- **E04-REQ-10 — Atualização por novo upload:** WHEN o admin enviar novo livro para pedido já publicado, the sistema shall servir a versão recente no mesmo link.
- **E04-REQ-11 — Link de livro não publicado:** IF um visitante aceder a um link público de livro não publicado, THEN the sistema shall responder não encontrado sem expor dados.
- **E04-REQ-12 — Formato ausente:** IF um formato (PDF, EPUB ou DOCX) não tiver sido carregado, THEN the sistema shall ocultar apenas a opção desse formato.
- **E04-REQ-13 — Indisponibilidade de armazenamento:** IF o armazenamento falhar ao servir o livro ou download, THEN the sistema shall mostrar erro temporário no idioma do utilizador.
- **E04-REQ-14 (OKR-2) — Medição de prazo 48h:** WHEN o livro for publicado, the sistema shall registar o intervalo desde a aprovação para leitura de OKR-2.
- **E04-REQ-15 (OKR-3) — Medição de cumprimento mensal:** The sistema shall registar o cumprimento do prazo de 48h do livro em cada pedido para compor a leitura mensal de OKR-3.
- **E04-REQ-16 — Livro entregue não aberto:** WHILE o livro estiver publicado e o autor ainda não o tiver aberto, the sistema shall mostrar o indicador "entregue, não aberto" no pedido.

## Invariants

- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface em português, inglês ou espanhol conforme a escolha do utilizador.
- **INV-7 — Traduções revistas:** As traduções da interface shall ser mantidas no código e revistas.
- **INV-14 — Publicação pelo upload:** O sistema shall registar a publicação do blueprint e do livro somente por upload do admin.
- **INV-15 — Publicação sem marcação manual:** O sistema shall não aceitar marcação manual de "publicado" em blueprint ou livro.
- **INV-16 — Upload limitado:** O sistema shall recusar ficheiros acima de 50 MB.
- **INV-17 — Extensões declaradas:** O sistema shall aceitar apenas as extensões declaradas para blueprint e livro.

## Done when

- O admin publica o livro por upload e o pedido passa a concluído depois da leitura.
- O cliente abre o livro no painel, descarrega em PDF, EPUB e DOCX e o link público abre sem sessão.
- INV-14 e INV-15 provadas: o estado publicado só nasce do upload.
- INV-16 e INV-17 provadas no upload do livro, com as mesmas regras do blueprint.
- A instrumentação de OKR-2 e OKR-3 regista upload do livro contra a data de aprovação.
- Banda alvo: OKR-2 ≥ 85% e OKR-3 ≥ 80% no primeiro mês de operação real.

## Boundaries

- Non-goal: o sistema não edita o livro publicado; corrigir é um novo upload.
- Non-goal: o link público não é revogável na v1.
- Touch point: E05 — o livro chega por upload de E05; o download e o link público consomem esse ficheiro.
- Touch point: link público permanente `/l/[token]` no domínio próprio da plataforma.
- Touch point: LUSNE — produção dos ficheiros PDF, EPUB e DOCX.

## References

- parent — _bmad-output/plataforma-pedidos/plataforma-pedidos.md, section Capabilities
- prd — _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md, section Epic map, E04: Receber o livro
- prd-epic — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro/prd-epic-e04-receber-o-livro.md
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
- ux-epic — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro.md
- experience — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/EXPERIENCE.md
- mockup — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/ux-epic-e04-receber-o-livro/mockups/e04-receber-o-livro.html
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro/arch-epic-e04-receber-o-livro.md (AD-49..AD-53)

## Notes

- Decision: 2026-12-09 — o aviso de livro publicado fica só no estado do painel, sem WhatsApp.
- Decision: 2026-12-20 — OQ-1 fechado: o link público permanente usa `/l/[token]` no domínio próprio da plataforma, com token aleatório não adivinhável mantido em re-upload (`AD-10`, `AD-53`).
- Decision: 2026-12-20 — fatiação verbatim do `Chunky story slice map` do `prd-epic` em 3 histórias (`5.1` publicar e gerar link, `5.2` ler/concluir/descarregar no painel, `5.3` link público permanente).
- Assumption: E04-REQ-12 — os formatos (PDF, EPUB, DOCX) são carregados e validados individualmente pelo administrador.
- Open question: E04-OQ-2 — compatibilidade de EPUB em leitores Android; verificar com um ficheiro real do LUSNE no primeiro pedido (Operação / E04).
