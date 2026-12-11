# Delta para Sofia — E01 e E05 depois do `arch-spine`

**Aplicado a 2026-12-09 nos dois tickets.** Este ficheiro fica como registo do que mudou e porquê; não voltar a colar.

O spine fechou a 2026-12-09 com 20 decisões. Duas mudam o que estes dois tickets prometem: **AD-19** (o total é a criação do livro mais os serviços escolhidos, congelado na criação) e **AD-20** (o cliente cancela antes do pagamento e abre outro pedido). O resto é o fecho das OQ-6 e OQ-8, que estavam atribuídas ao Winston.

Os tickets ficam nos sítios onde estão; isto é o texto a colar. Não mexi nos ficheiros porque o `refined` é teu e um conflito a meio do refinamento custa mais do que colar quatro bullets.

## E01 — Entrar e pagar

O E01 passa a vender uma composição, não um preço fixo, e passa a deixar o cliente desistir antes de pagar. O "Done when" atual não cobre nenhum dos dois: um construtor pode fechar o épico com o Pix a mostrar `14790` fixo e o spine dado por cumprido.

### Acrescentar a Done when

- O checkout mostra o total parcial a cada serviço acrescentado ou retirado, e o valor que o Pix mostra vem de `pedido_criar`, nunca do browser.
- Acrescentar ou retirar um serviço antes de confirmar não grava nada; o total parcial é calculado pelo servidor e o preço de cada linha é relido do catálogo no momento da criação.
- O cliente cancela o próprio pedido enquanto o pagamento não está confirmado; o pedido passa a `cancelado`, deixa de aceitar blueprint e o painel mostra-o com o valor que deixou de entrar.

### Substituir em Notes

- `Open question: OQ-8 — modelo de dados e políticas RLS; owner Winston, no arch-spine.` →
  `Decision: 2026-12-09 — OQ-8 fechada pelo arch-spine: 12 tabelas, políticas RLS, bucket privado e a vista derivada de operação estão em arch-spine-plataforma-pedidos.md, secção "Dados: tabelas, políticas e buckets (fecha o OQ-8)".`
- Acrescentar: `Decision: 2026-12-09 — preço é base mais serviços escolhidos (AD-19); depois de criado, o pedido não muda de valor nem de itens.`
- Acrescentar: `Decision: 2026-12-09 — cancelamento só antes da confirmação do pagamento (AD-20); depois disso é reembolso, ainda sem desenho.`

### Boundary a acrescentar

- `Non-goal: acrescentar serviços a um pedido já criado; quem se lembrou de mais um serviço cancela e cria outro pedido.`

### O que continua teu

- Se o check-out parte do catálogo semeado por migração ou já prevê um ecrã de escolha condicionado por disponibilidade. O spine fixa os dados, não a ordem dos ecrãs.
- A decisão de UX sobre mostrar serviços na página pública. Não tomei por ti.

## E05 — Operar o pedido

O painel ganha uma fila a mais e perde uma mentira. O `Done when` diz que o filtro "cobre todos os estados", mas a lista de oito de E05 não tem `cancelado` nem `em_preenchimento`.

### Substituir em Done when

- `O filtro por situação cobre todos os estados do pedido e é a única porta de entrada para cada tarefa do dia.` →
  `O filtro por situação cobre os nove estados armazenados e as dez situações derivadas, incluindo cancelado e em_preenchimento; é a única porta de entrada para cada tarefa do dia.`
- Acrescentar: `Um pedido cancelado continua visível na fila com o valor que deixou de entrar, e nenhuma ação de operação é oferecida sobre ele.`

### Substituir em Notes

- `Decision: 2026-12-09 — o estado é escrito antes da chamada ao n8n; se o webhook falhar, o pedido volta a "pagamento realizado" mostrado como "falhou · reenviar".` →
  `Decision: 2026-12-09 — o estado é escrito antes da chamada ao n8n; se o webhook falhar, o pedido fica confirmado e a linha de notificacoes fica "falhou · reenviar". O arch-spine substituiu a nota anterior: reverter esconderia um pagamento confirmado e quebraria a contagem da CM-1 (AD-11).`
- `Open question: OQ-6 — "situação" do filtro derivada do estado do pedido ou campo explícito; decidir na inception.` →
  `Decision: 2026-12-09 — OQ-6 fechada: situação derivada numa vista com security_invoker, sem coluna própria (AD-3). Valores: pendente_pagamento, cancelado, pagamento_realizado, em_preenchimento, formulario_enviado, revisao, criacao_livro_pendente, livro_concluido, blueprint_atrasado, criacao_livro_atrasada.`

### O que continua teu

- Se `cancelado` é filtro com contador no painel ou uma secção separada. O spine garante que o dado aparece; a forma da fila é produto.
- Se o admin precisa de ver quantos cancelamentos acontecem por mês. Se sim, é OKR novo e não um campo novo — `pedido_eventos` já guarda a data.

## O que não decidimos e continua aberto

- Reembolso depois do pagamento confirmado: sem desenho, deferred no spine com gatilho no primeiro caso real.
- Edição do catálogo de serviços pelo painel: E05 leva o gatilho "primeiro serviço novo fora de migração".
- Os dois tickets continuam `refined: false`. Flipping para `true` só depois de os bullets entrarem e o `arch-epic` de E01 abrir.

## Checklist

- [ ] E01 — três bullets em Done when, um boundary, três notas.
- [ ] E05 — um bullet substituído e um acrescentado, duas notas substituídas.
- [ ] E05 — confirmar que a lista de filtros no UX do painel acompanha as dez situações.
- [ ] Confirmar que nenhum destes textos cria invariante novo; se criar, é ticket novo.