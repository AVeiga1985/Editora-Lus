---
id: 2
type: story
title: "A composição e o Pix"
parent: epic-e01-entrar-e-pagar
covers: [E01-REQ-10, E01-REQ-11, E01-REQ-12, E01-REQ-13, E01-REQ-14, E01-REQ-15, E01-REQ-16, E01-REQ-17, E01-REQ-18, E01-REQ-19, E01-REQ-20, E01-REQ-21, E01-REQ-22, E01-REQ-23, E01-REQ-24, E01-REQ-41, E01-REQ-42, E01-REQ-51, E01-REQ-52, E01-REQ-53]
okrs: [OKR-3, OKR-4]
invariants: [INV-1, INV-2, INV-3, INV-8]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md]
after: [1]
refined: true
hitl: false
risk: high
---


# A composição e o Pix

## Description

O cliente escolhe a criação do livro e os serviços vendáveis, vê o total que o servidor calcula, cria o pedido com o Pix do valor gravado, cancela antes de pagar e avisa o pagamento.

A história fecha o caminho do dinheiro: o catálogo legível sem sessão, o ensaio que não grava nada, a criação que relê cada preço e congela o total, e o estado do pedido até `em_analise`. O que entra depois do aviso — a confirmação do pagamento, o link e o painel — é de E05.

## Requirements

- **E01-REQ-10 — Catálogo público:** O sistema shall mostrar nome, descrição e preço de cada serviço vendável a qualquer visitante, com ou sem sessão.
- **E01-REQ-11 — Escolha na URL:** WHEN o cliente marca ou desmarca um item, o sistema shall guardar a escolha no endereço e não gravar nenhuma linha.
- **E01-REQ-12 — Total do servidor:** WHEN a escolha muda, o sistema shall mostrar o total parcial devolvido pelo servidor, marcado como calculado no servidor.
- **E01-REQ-13 — Pedido vazio:** IF o cliente desmarcar a criação do livro e nenhum serviço, THEN o sistema shall mostrar zero e desabilitar «Criar pedido» com o motivo.
- **E01-REQ-14 — Serviço a consultar fora:** O sistema shall excluir da composição, do total e do pedido qualquer serviço da secção de consulta.
- **E01-REQ-15 — Serviço que saiu:** IF um serviço escolhido sair do catálogo antes da criação, THEN o sistema shall nomeá-lo, recalcular o total e não criar pedido.
- **E01-REQ-16 — Criação do pedido:** WHEN o cliente confirma a composição, o sistema shall criar um pedido, reler cada preço do catálogo e congelar itens e total.
- **E01-REQ-17 — Pix do valor gravado:** O sistema shall mostrar no bloco Pix o total gravado na criação e nunca o número simulado.
- **E01-REQ-18 — Total divergente:** IF o total gravado diferir do ecrã, THEN o sistema shall mostrar o valor gravado com «Seguir com este total» e «Cancelar este pedido».

- **E01-REQ-19 — Um pedido pendente:** IF o cliente já tiver um pedido aguardando pagamento, THEN o sistema shall mostrar esse pedido em vez de criar outro.
- **E01-REQ-20 — Aviso de pagamento:** WHEN o cliente confirma o aviso de pagamento, o sistema shall passar o pedido a `em_analise` e gravar a data do aviso.
- **E01-REQ-21 — Cancelamento:** WHEN o cliente cancela um pedido sem pagamento confirmado, o sistema shall passá-lo a `cancelado` e manter itens e total.
- **E01-REQ-22 — Cancelamento recusado:** IF o pagamento já estiver confirmado, THEN o sistema shall recusar o cancelamento e manter o pedido inalterado.
- **E01-REQ-23 — Pacote:** O sistema shall tratar cada pacote como uma linha do catálogo com preço próprio, nunca como soma de outros serviços.
- **E01-REQ-24 — Situação derivada:** O sistema shall derivar a situação de cada pedido do estado gravado e das datas registadas, sem coluna própria.

- **E01-REQ-41 (OKR-4) — Data do pagamento:** O sistema shall gravar a data de confirmação do pagamento no pedido para o relatório mensal contar o numerador de OKR-4.
- **E01-REQ-42 (OKR-3) — Datas do mês:** O sistema shall gravar em UTC as datas de criação e de aviso de pagamento que o relatório mensal lê.
- **E01-REQ-51 — Anexo do comprovante:** WHEN o cliente confirma o aviso de pagamento, o sistema shall oferecer o anexo do comprovante. O envio usa URL assinada no bucket `comprovantes`.
- **E01-REQ-52 — Aviso sem anexo:** IF o cliente confirmar o aviso sem anexar comprovante, THEN o sistema shall registrar o aviso e deixar o pedido em `em_analise`.
- **E01-REQ-53 — Comprovante que não entra:** IF o arquivo não for PDF, JPG ou PNG, ou passar de 10 MB, THEN o sistema shall recusar o anexo e mostrar o motivo.

## Invariants & Boundaries

- **INV-1 — Leitura isolada:** Um cliente shall ler somente as próprias linhas.
- **INV-2 — Escrita isolada:** Um cliente shall escrever somente as próprias linhas.
- **INV-3 — Sem acesso cruzado:** Nenhum cliente shall aceder a dados de outro cliente.
- **INV-8 — Pagamento confirmado sobrevive:** Um cadastro com pagamento confirmado shall nunca ser expurgado.
- **Decisão vinculativa — AD-2:** `pedidos.estado` só muda dentro de RPC `SECURITY DEFINER` e cada transição escreve uma linha em `pedido_eventos`.
- **Decisão vinculativa — AD-19:** `pedido_criar` relê `PRECO_CENTAVOS` e cada `servico_id` em `servicos`; depois da criação, itens e total são imutáveis.
- **Decisão vinculativa — AD-20:** `pedido_cancelar` recusa quando `pagamento_confirmado_em` não é nulo e não avisa o n8n.
- **Decisão vinculativa — AD-6:** o cliente tem só políticas de `SELECT`; toda a escrita passa por RPC.
- **Não muda:** a criação do livro é o preço base e não uma linha do catálogo; um pacote é uma linha com preço próprio.
- **Não muda:** a situação do filtro vem derivada, nunca de uma coluna gravada (AD-3).
- **Fora do âmbito:** confirmar o pagamento, o link de acesso e o painel do admin (E05); a consulta de serviços (S3).
- **Touch point:** a confirmação do pagamento escreve `pagamento_confirmado_em`, e é o E05 que a escreve — a coluna e o índice nascem aqui.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-10 | Abrir a página pública sem sessão | Nome, descrição e preço de cada serviço vendável aparecem; nenhum serviço a consultar aparece com preço | E2E |
| E01-REQ-11 | Marcar e desmarcar três itens | O endereço muda e nenhuma linha nasce em `pedidos` nem em `pedido_itens` | E2E + consulta à base |
| E01-REQ-12 | Acrescentar e retirar um serviço | O total parcial é o que `pedido_simular` devolve, marcado como calculado no servidor | E2E + teste da RPC |
| E01-REQ-13 | Desmarcar a criação e todos os serviços | Total zero, «Criar pedido» desabilitado e o motivo escrito | E2E |
| E01-REQ-14 | Pedir a simulação com um `servico_id` da secção de consulta | A resposta não traz esse serviço e o total não o soma | Teste da RPC |
| E01-REQ-15 | Desativar um serviço escolhido antes de criar | `servico_indisponivel` nomeia o serviço, o total volta a ser calculado e nenhum pedido nasce | Teste da RPC |
| E01-REQ-16 | Criar um pedido com a criação e dois serviços | Uma linha em `pedidos`, duas em `pedido_itens` e o total igual à base mais os itens relidos | Teste de integração |
| E01-REQ-17 | Criar o pedido e ler o bloco Pix | O valor mostrado é igual a `valor_total_centavos` gravado, mesmo que o browser envie outro número | E2E + teste da RPC |
| E01-REQ-18 | Mudar o preço de um serviço entre a simulação e a criação | O ecrã mostra o valor gravado com «Seguir com este total» e «Cancelar este pedido» | Teste de integração |
| E01-REQ-19 | Criar um segundo pedido com um aguardando pagamento | O ecrã mostra o pedido existente e nenhuma linha nova nasce | E2E + consulta à base |
| E01-REQ-51 | Anexar um PDF de 2 MB antes de carregar em «Pagamento realizado» | O objeto entra em `comprovantes/{pedido_id}/comprovante/…` e uma linha nasce em `comprovantes`; nada passa pelo servidor | E2E + consulta ao bucket |
| E01-REQ-52 | Carregar em «Pagamento realizado» sem anexo | O pedido fica `em_analise` e o comprovante fica ausente, sem aviso de erro | E2E + teste da RPC |
| E01-REQ-53 | Anexar um `.docx` e um PDF de 12 MB | O anexo é recusado com o motivo escrito e o aviso continua disponível | E2E |
| E01-REQ-20 | Carregar em «Pagamento realizado» | `estado` passa a `em_analise`, a data do aviso fica gravada e uma linha entra em `pedido_eventos` | Teste de integração |
| E01-REQ-21 e E01-REQ-22 | Cancelar um pedido sem pagamento e outro com `pagamento_confirmado_em` | O primeiro fica `cancelado` com itens e total; o segundo recusa e fica inalterado | Teste da RPC |
| E01-REQ-23 | Escolher o pacote de R$ 247,00 ao lado de dois serviços | O total soma a linha do pacote uma vez e não os serviços que ele agrupa | Teste da RPC |
| E01-REQ-24 | Ler a lista de pedidos de um cliente com pedidos em estados diferentes | A situação vem derivada do estado e das datas, e não existe coluna `situacao` | Teste de integração |
| E01-REQ-41 e E01-REQ-42 | Confirmar um pagamento e ler as datas do pedido | `pagamento_confirmado_em`, `criado_em` e a data do aviso ficam gravados em UTC | Teste de integração |

**Verify:** Uma conta nova marca a criação e dois serviços, vê o total do servidor, cria o pedido e o Pix mostra o mesmo valor gravado; desmarcar tudo desabilita a criação; um pedido sem pagamento confirmado cancela-se e o outro recusa-se.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, section Componentes e bloco Pix
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, sections `compor`, `servico-item`, `total-parcial`, `total-divergente`, `pedido-new` e Estados da composição
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md, sections A composição do pedido, A criação do livro é opcional e O pacote é uma linha, não uma soma
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-3, AD-16, AD-17, AD-19, AD-20, AD-21)
- architecture — _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md, sections Story seam contracts e Component and state flows

## Notes

- Assumption: a RPC do aviso de pagamento não está nomeada no arch-epic; a S2 fecha-a pela AD-2, como transição dentro de uma RPC `SECURITY DEFINER`, e o nome acompanha as outras (`pedido_*`).
- Assumption: o total simulado e o gravado comparam-se em centavos, para que a `E01-REQ-18` não dispare por arredondamento de formatação.
- Source conflict: a vista derivada é `pedidos_operacao` na AD-3 do spine e `pedido_situacao` no arch-epic. A história lê a que o spine fixar; o nome não muda nenhum requisito.

