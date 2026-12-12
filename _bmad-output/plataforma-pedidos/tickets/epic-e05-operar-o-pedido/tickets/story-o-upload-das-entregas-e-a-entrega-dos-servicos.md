---
id: 2
type: story
title: "O upload das entregas e a entrega dos serviços"
parent: epic-e05-operar-o-pedido
covers: [E05-REQ-25, E05-REQ-26, E05-REQ-27, E05-REQ-28, E05-REQ-29, E05-REQ-30, E05-REQ-31, E05-REQ-32, E05-REQ-33, E05-REQ-34, E05-REQ-35, E05-REQ-36, E05-REQ-37, E05-REQ-69, E05-REQ-70, E05-REQ-71, E05-REQ-74]
okrs: [OKR-1, OKR-2, OKR-3]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-6, INV-7, INV-13, INV-14, INV-15, INV-16, INV-17]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md, _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-upload.html, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-papel.html]
after: [1]
refined: true
hitl: false
risk: high
---

# O upload das entregas e a entrega dos serviços

## Description

O administrador publica o blueprint e o livro por upload assinado, recusa o que passa de 50 MB ou traz extensão não declarada, e marca cada serviço como entregue; o pedido fecha quando nada resta pendente. É o caminho que faz o prazo de 24 h e 48 h depender de trabalho registado, e não de memória de alguém.

## Requirements

**O envio assinado**

- **E05-REQ-27 — Upload assinado:** O sistema shall emitir a URL de upload só a um admin e só para o caminho do pedido e do tipo escolhidos.
- **E05-REQ-32 — Ficheiro grande recusado:** IF o ficheiro tiver mais de 50 000 000 bytes, THEN o sistema shall recusar o upload e mostrar o peso e o limite.
- **E05-REQ-33 — Extensão recusada:** IF a extensão do ficheiro não for a declarada para o tipo, THEN o sistema shall recusar o upload e mostrar as extensões aceites.
- **E05-REQ-34 — Objeto ausente:** IF o objeto não existir no Storage no momento do registo, THEN o sistema shall recusar com `objeto_ausente` e não criar linha de arquivo.

**A publicação pelo registo**

- **E05-REQ-28 — Blueprint publicado:** WHEN o admin regista um PDF de blueprint, o sistema shall publicar a versão registada.
- **E05-REQ-70 — Blueprint não mexe na etapa:** WHEN o admin regista um blueprint, o sistema shall não alterar a situação do pedido.
- **E05-REQ-29 — Livro publicado:** WHEN os formatos `pdf`, `epub` e `docx` do livro estiverem registados, o sistema shall publicar o livro e gravar a data de publicação.
- **E05-REQ-30 — Upload é o único caminho:** O sistema shall publicar blueprint e livro somente pelo registo do upload.
- **E05-REQ-71 — Nada de marcar publicado:** O sistema shall não expor nenhuma ação de marcar publicado.
- **E05-REQ-31 — Versão nova não apaga:** WHEN o admin publica uma versão nova, o sistema shall manter todas as versões anteriores.
- **E05-REQ-35 — Blueprint depois da aprovação:** IF o admin tentar publicar um blueprint de um pedido aprovado, THEN o sistema shall recusar com `apos_aprovacao`.

**A entrega dos serviços e o fecho**

- **E05-REQ-36 — Marcar serviço entregue:** WHEN o admin marca um serviço da lista como entregue, o sistema shall gravar a data de entrega e registar o evento.
- **E05-REQ-37 — Fecho do pedido:** WHEN não resta serviço por entregar e o livro publicado existe quando o pedido o inclui, o sistema shall passar o pedido a `concluido`.

**O prazo que nasce do upload**

- **E05-REQ-25 (OKR-3) — Serviço atrasado:** WHEN um serviço com prazo não está entregue depois da data-limite, o sistema shall listar o pedido em serviço atrasado.
- **E05-REQ-26 — Sem prazo não atrasa:** WHILE um serviço não declara prazo, o sistema shall mostrá-lo sem data-limite.
- **E05-REQ-69 — Serviço sem prazo nunca atrasa:** WHILE um serviço não declara prazo, o sistema shall nunca contá-lo como atrasado.
- **E05-REQ-74 — Atraso não é coluna:** O sistema shall não guardar atraso em nenhuma coluna.

## Invariants & Boundaries

- Binding invariants: `INV-14` (publicação pelo upload), `INV-15` (publicação sem marcação manual), `INV-16` (upload limitado a 50 MB), `INV-17` (extensões declaradas), `INV-13` (prazos sem marcação manual)
- Must not change: a E03 lê `app.arquivo_registar` e `app.blueprint_publicado` como costura; o payload e os códigos de erro das RPCs ficam como o `arch-epic` os fixa.
- Must not change: o bucket `entregas` é privado e o caminho começa em `{pedido_id}/{blueprint|livro}/` (AD-8); o upload não passa pelo corpo de nenhuma função.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-27 | Cliente comum pede URL de upload | Recusa `nao_admin`; só o admin com o caminho do pedido e do tipo recebe token | Teste negativo |
| E05-REQ-32 | PDF de 51 MB | Recusa com o peso e o limite; nenhuma linha em `arquivos` | E2E |
| E05-REQ-33 | Ficheiro `.doc` no blueprint | Recusa com as extensões aceites; nenhuma linha em `arquivos` | E2E |
| E05-REQ-34 | Registo sem o objeto no Storage | `objeto_ausente` e nenhuma linha em `arquivos` | Teste da RPC |
| E05-REQ-28, E05-REQ-70 | PDF de blueprint registado num pedido em `formulario_enviado` | Blueprint publicado com data e «abrir»; a situação do pedido não muda | E2E |
| E05-REQ-29, E05-REQ-30, E05-REQ-71 | `pdf`, `epub` e `docx` registados; procura de «marcar publicado» | Livro publicado com data; nenhuma ação de marcação manual existe | E2E e revisão da interface |
| E05-REQ-31 | Segundo upload de blueprint | A versão anterior continua acessível | Teste da RPC |
| E05-REQ-35 | Blueprint de pedido aprovado | Recusa `apos_aprovacao` | Teste negativo |
| E05-REQ-36, E05-REQ-37 | Todos os serviços entregues de um pedido com livro publicado | Data de entrega gravada por serviço e pedido em `concluido` | E2E |
| E05-REQ-25, E05-REQ-69, E05-REQ-74 | Capa vencida há três dias e serviço sem prazo | «Capa atrasada há 3 dias»; o sem prazo nunca aparece no filtro; nenhuma coluna de atraso | Teste com datas recuadas |
| E05-REQ-26 | Serviço sem prazo no papel do pedido | «sem prazo declarado», sem data-limite | E2E |

Verify: Um PDF de blueprint sobe por URL assinada e fica publicado; um ficheiro de 51 MB e um `.doc` são recusados com o motivo e não criam linha em `arquivos`; os três formatos do livro publicam e, entregues os serviços, o pedido fica concluído.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/epic-e05-operar-o-pedido.md, section Requirements
- prd — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido.md, section Chunky story slice map (S2) e Requirements
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md, sections O papel do pedido, em ordem de leitura e States and edge cases (Upload: o que é recusado)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md, section Key Flows (Fluxo 2 — Publicar o blueprint, Fluxo 3 — O atraso avisa)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-upload.html (estados #enviando, #erro), _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/mockups/e05-papel.html
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md (AD-28, AD-29), sections Story seam contracts e Data schema and migrations
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-4, AD-8, AD-9, AD-18, AD-21)

## Notes

- Decision: 2026-12-14 — o conjunto de `covers` foi reescrito a partir da tabela de cobertura do PRD de E05: os identificadores da `tickets.toml` tinham deslizado, faltavam aqui a E05-REQ-69, a E05-REQ-71 e a E05-REQ-74, e entravam as sete do relatório (E05-REQ-52 a E05-REQ-57), que são da história 3.
- Decision: 2026-12-14 — a E05-REQ-74 (o atraso não é coluna) fica aqui, junto dos prazos de serviço que o fazem nascer; a E05-REQ-38 e a E05-REQ-39 (entrega recusada) ficam na história 1, com as RPCs que nascem na migração de operação.
- Decision: 2026-12-14 — a varredura diária que apaga um objeto do Storage sem registo ao fim de 24 h (PRD, caso «Objeto no Storage sem registo») acompanha a E05-REQ-30 nesta história, porque é o mesmo caminho de registo.
- Check extra (risco alto): correr `supabase db reset` e provar os limites de tamanho e de extensão no esquema do zero, além dos casos da tabela de verificação.
