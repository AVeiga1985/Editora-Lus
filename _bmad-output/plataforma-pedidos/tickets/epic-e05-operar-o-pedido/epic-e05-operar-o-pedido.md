---
type: epic
title: "E05 — Operar o pedido"
parent: "plataforma-pedidos"
covers: ["CAP-2", "CAP-6", "CAP-7", "CAP-8"]
okrs: ["OKR-1", "OKR-2", "OKR-3", "OKR-5"]
invariants: ["INV-1", "INV-2", "INV-3", "INV-4", "INV-6", "INV-7", "INV-11", "INV-12", "INV-13", "INV-14", "INV-15", "INV-16", "INV-17"]
sources:
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
companions:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md
after: ["epic-e01-entrar-e-pagar"]
refined: true
risk: "high"
---

# E05 — Operar o pedido

## Description

É o painel do administrador: confirma o pagamento e dispara o link de acesso pelo webhook n8n, filtra a fila por situação, lê respostas e comentários, vê o que estourou prazo, publica blueprint e livro por upload, e gere os administradores, o próprio perfil e a troca de senha, incluindo o primeiro acesso da conta semeada. É o épico que faz a promessa de 24h e 48h da landing depender de trabalho, não de memória.

## Outcome

O administrador abre o painel e sabe, numa tela, o que espera por ele e o que já está atrasado, sem perguntar a ninguém.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured |
| --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Blueprint publicado nas 24h após o envio das respostas | não existe | ≥ 85% dos pedidos | ≥ 95% | 100% e mediana ≤ 12h | Envio final da 22ª resposta × upload do blueprint, lida mensalmente |
| OKR-2 | Livro publicado nas 48h após a aprovação | não existe | ≥ 85% | ≥ 95% | 100% e mediana ≤ 24h | Aprovação × upload do livro, lida mensalmente |
| OKR-3 | Pedidos com todos os prazos cumpridos no mês | não existe | ≥ 80% | ≥ 92% | 100% | Pedidos do mês em que o blueprint saiu até 24h após a 22ª resposta e o livro até 48h após a aprovação |
| OKR-5 | Pedidos atrasados vistos pelo admin antes de o cliente reclamar | não existe | ≥ 80% | ≥ 95% | 100% | Primeiro aviso interno de atraso × primeira mensagem do cliente, lida mensalmente |

## Invariants

- **INV-1 — Leitura isolada:** Um cliente shall ler somente as próprias linhas.
- **INV-2 — Escrita isolada:** Um cliente shall escrever somente as próprias linhas.
- **INV-3 — Sem acesso cruzado:** Nenhum cliente shall acessar dados de outro cliente.
- **INV-4 — Autoridade do admin:** IF um usuário sem papel de administrador tentar abrir o painel do admin, THEN o sistema shall negar o acesso e registrar a tentativa.
- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface em português, inglês ou espanhol conforme a escolha do usuário.
- **INV-7 — Traduções revistas:** As traduções da interface shall ser mantidas no código e revistas.
- **INV-11 — Blueprint atrasado:** O sistema shall calcular "blueprint atrasado" como o pedido sem blueprint 24h após a 22ª resposta.
- **INV-12 — Livro atrasado:** O sistema shall calcular "criação de livro atrasado" como o pedido sem livro 48h após a aprovação.
- **INV-13 — Prazos sem marcação manual:** Os atrasos shall decorrer das datas registradas no sistema, nunca de marcação manual do admin.
- **INV-14 — Publicação pelo upload:** O sistema shall registrar a publicação do blueprint e do livro somente por upload do admin.
- **INV-15 — Publicação sem marcação manual:** O sistema shall não aceitar marcação manual de "publicado" em blueprint ou livro.
- **INV-16 — Upload limitado:** O sistema shall recusar arquivos acima de 50 MB.
- **INV-17 — Extensões declaradas:** O sistema shall aceitar apenas as extensões declaradas para blueprint e livro.

## Done when

- O admin confirma um pagamento, o estado muda para confirmado e o webhook n8n envia o link de acesso ao cliente.
- INV-14 e INV-15 provadas: blueprint e livro só ficam publicados por upload, e não existe nenhum caminho de marcação manual.
- INV-11, INV-12 e INV-13 provadas: os atrasos aparecem 24h após a 22ª resposta e 48h após a aprovação, calculados das datas, nunca marcados à mão.
- INV-16 e INV-17 provadas: um arquivo de 51 MB e um de extensão não declarada são recusados com mensagem clara.
- Um administrador entra, muda a própria senha no primeiro acesso, cria outro administrador e não consegue desativar a própria conta.
- O filtro por situação cobre os onze filtros do painel: os oito estados guardados e os três intervalos de prazo, incluindo `cancelado`, `em_preenchimento` e `servico_atrasado`; é a única porta de entrada para cada tarefa do dia.
- Um pedido cancelado continua visível na fila com o valor que deixou de entrar, e nenhuma ação de operação é oferecida sobre ele.
- O admin vê cada serviço do pedido com o seu estado e, quando o serviço tem prazo, a data-limite contada da confirmação do pagamento.
- O admin marca cada serviço como entregue; o pedido fecha quando não resta serviço pendente e, quando inclui a criação do livro, quando o livro está publicado.
- O painel tem a lista de consultas abertas, com o cliente e os serviços pedidos, e o admin marca cada uma como atendida; a consulta aberta chega por WhatsApp aos administradores pelo fluxo `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO`.
- O painel tem a gestão do catálogo: criar, editar, excluir, ativar e desativar serviços, nas duas secções; excluir um serviço já usado é recusado e a resposta é desativar.
- Banda alvo: OKR-1 ≥ 85%, OKR-2 ≥ 85%, OKR-3 ≥ 80% e OKR-5 ≥ 80% no primeiro mês de operação real.
- A instrumentação de OKR-1, OKR-2 e OKR-5 registra upload e primeiro aviso de atraso, para o relatório mensal.

## Boundaries

- Non-goal: o admin não edita o livro publicado; corrigir é um novo upload.
- Non-goal: não há ações em massa, nem desativação da própria conta por si mesma.
- Non-goal: o admin não gera blueprint nem livro; o LUSNE continua fora do sistema.
- Touch point: webhook n8n — dois fluxos: aviso do pagamento aos administradores (`N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO`) e link de acesso ao cliente (`N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO`), autenticados por `N8N_HEADER_AUTH`; o call site é deste épico, o nome do header no n8n é do Winston.
- Touch point: Supabase Storage, bucket `entregas` — criado pelo `arch-spine`, usado a partir deste épico; upload até 50 MB (INV-16, INV-17).
- Touch point: LUSNE — produção dos arquivos; operação humana fora do sistema.

## References

- parent — _bmad-output/plataforma-pedidos/plataforma-pedidos.md, section Capabilities
- prd — _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md, section Epic map, E05: Operar o pedido
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md

## Notes

- Decision: 2026-12-09 — E05 vem logo depois de E01, antes de E02, para que o primeiro release mínimo feche o caminho do dinheiro e a editora comece a confirmar pagamentos reais com o formulário ainda por construir.
- Decision: 2026-12-09 — o estado é escrito antes da chamada ao n8n; se o webhook falhar, o pedido fica `confirmado` e a linha de `notificacoes` fica "falhou · reenviar". O `arch-spine` substituiu a nota anterior: reverter esconderia um pagamento confirmado e quebraria a contagem da CM-1 (AD-11).
- Decision: 2026-12-09 — contrato do webhook vem fechado do `ux-system`: dois fluxos no host de `N8N_BASE_URL`, `N8N_HEADER_AUTH`, valor da credencial nunca em documento, log ou prova, e resposta da tela sem depender do WhatsApp.
- Decision: 2026-12-09 — o header de autenticação no n8n é `Header-Auth-Editora-Lus`; só o valor da credencial fica fora de documentos e logs.
- Decision: 2026-12-09 — os avisos de blueprint e de livro publicados ficam só no estado do painel; o webhook n8n serve apenas o aviso do pagamento e o link de acesso.
- Decision: 2026-12-09 — OQ-6 fechada: situação derivada numa vista com `security_invoker`, sem coluna própria (AD-3). Valores: `pendente_pagamento`, `cancelado`, `pagamento_realizado`, `em_preenchimento`, `formulario_enviado`, `revisao`, `criacao_livro_pendente`, `livro_concluido`, `blueprint_atrasado`, `criacao_livro_atrasada`. Substituída a 2026-12-13 pela decisão seguinte (ver abaixo).
- Decision: 2026-12-11 — a trilha passou a onze situações, com `servico_atrasado`; o K3 mantém `confirmado` com "falhou · reenviar" no ux-epic revisto. Substituída a 2026-12-13 pela decisão seguinte (ver abaixo).
- Decision: 2026-12-13 — o modelo é de **oito estados guardados mais três intervalos de prazo**. Os guardados estão na coluna `situacao`: `pendente_pagamento`, `cancelado`, `confirmado`, `em_preenchimento`, `formulario_enviado`, `revisao`, `criacao_livro_pendente` e `livro_concluido`. Os três intervalos — `blueprint_atrasado`, `criacao_livro_atrasada` e `servico_atrasado` — não são estados: são contas feitas sobre datas, e ficam na vista `app.pedidos_operacao` (AD-25 do `arch-epic` de E05). O painel mostra onze filtros, porque cada intervalo é também uma forma de filtrar; os onze são a união dos oito estados com os três intervalos, e não onze valores guardados. A vista de situação derivada de AD-3 deixa de existir: a vista do painel nasce neste épico.
- Decision: 2026-12-11 — o admin recebe as consultas de serviços no painel e por WhatsApp, e edita o catálogo no painel (AD-22, AD-23).
- Decision: 2026-12-11 — cancelar é ato exclusivo do cliente; o painel não oferece botão de cancelar e só mostra o pedido cancelado com o valor que não entrou.
- Decision: 2026-12-11 — os serviços complementares têm passo manual de entrega no painel; o prazo de cada um começa na confirmação do pagamento, e os que não declaram prazo aparecem sem data-limite.
- Decision: 2026-12-14 — fatiamento fechado em quatro histórias, na ordem de build S1 → S2 → S3 → S4: S1 (o painel, a trilha de dez filtros e a confirmação do pagamento), S2 (o upload assinado do blueprint e do livro, a entrega dos serviços), S3 (o relatório do mês com os cinco OKRs e o primeiro aviso de atraso) e S4 (consultas, catálogo e administradores). Os `covers` das quatro seguem a tabela de cobertura do PRD de E05, e `app.pedidos_operacao` é a vista de operação (OQ-6).
- Open question: OQ-5 — endereços de e-mail permanentes da editora para o admin; owner dono do produto.

