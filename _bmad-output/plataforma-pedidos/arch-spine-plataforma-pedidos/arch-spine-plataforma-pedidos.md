---
title: "Plataforma de Pedidos de Blueprint — Architecture Spine"
template: arch-spine
label: "Architecture Spine"
version: 1.0.0
category: delivery
status: final
created: "2026-12-09"
updated: "2026-12-14"
view: offer
mode: freeform
sources:
  - ../plataforma-pedidos.md
  - ../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - ../tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md
  - ../tickets/epic-e02-briefing-do-autor/epic-e02-briefing-do-autor.md
  - ../tickets/epic-e03-revisar-e-aprovar-o-blueprint/epic-e03-revisar-e-aprovar-o-blueprint.md
  - ../tickets/epic-e04-receber-o-livro/epic-e04-receber-o-livro.md
  - ../tickets/epic-e05-operar-o-pedido/epic-e05-operar-o-pedido.md
---

# Plataforma de Pedidos de Blueprint — Architecture Spine

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants)
- [Coupling radar](#coupling-radar)
- [Design paradigm and boundaries](#design-paradigm-and-boundaries)
- [AI and probabilistic boundaries](#ai-and-probabilistic-boundaries)
- [Invariants and decisions](#invariants-and-decisions)
- [Consistency conventions](#consistency-conventions)
- [Stack](#stack)
- [Structural seed and operations](#structural-seed-and-operations)
- [Contract index](#contract-index)
- [Capability map](#capability-map)
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)

## Context and inherited invariants

Este spine é o contrato de consistência dos cinco épicos de [plataforma-pedidos](../plataforma-pedidos.md) (E01, E02, E03, E04, E05), construído a partir do [PRD](../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md). Não existe `arch-enterprise` acima: nada é herdado por ID.

O repositório parte de zero em código: o único commit (`4e7030e`) traz documentos e o [design system](../../../doc/mesa-design-system.html). Não há esquema, migração ou convenção viva a ratificar. O projeto Supabase "Editora Lus" (`cpofgqmkibkhulfmjrlm`, `sa-east-1`) está vazio, e este spine com as migrações de E01 criam tudo. O projeto "Legendary Book" é de outro produto e não se toca.

| Origem | Alvo | Banda que o spine não pode violar |
| --- | --- | --- |
| PRD | [OKR-1](../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#okrs) blueprint em 24h | Passable ≥ 85%, Good ≥ 95% |
| PRD | OKR-2 livro em 48h | Passable ≥ 85%, Good ≥ 95% |
| PRD | OKR-3 prazos do mês | Passable ≥ 80%, Good ≥ 92% |
| PRD | OKR-4 formulário concluído sem ajuda | Passable ≥ 70%, Good ≥ 85% |
| PRD | OKR-5 atraso visto antes da reclamação | Passable ≥ 80%, Good ≥ 95% |
| PRD | [INV-1 a INV-4](../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md#invariants) isolamento e autoridade do admin | binário |
| PRD | INV-5 a INV-7 idioma e tradução | binário |
| PRD | INV-8 e INV-9 expurgo aos 90 dias | binário |
| PRD | INV-10 teto de duas revisões | binário |
| PRD | INV-11 a INV-13 prazos derivados de datas | binário |
| PRD | INV-14 e INV-15 publicação só por upload | binário |
| PRD | INV-16 e INV-17 limite e extensões | binário |

Factos lidos de `.env.local`, só nomes e valores não secretos: projeto Supabase `cpofgqmkibkhulfmjrlm`, buckets declarados `entregas` e `comprovantes`, host `N8N_BASE_URL`, preço base da criação `14790` centavos e admin inicial `admin@gmail.com`. Valores de credencial não aparecem neste documento, em logs ou em provas.

**Conflito de fonte resolvido (2026-12-14):** a tabela de costuras do PRD citava o projeto Supabase `uifnrksmcziljspqilbz`; o risco R-7 do mesmo PRD e o `.env.local` dizem `cpofgqmkibkhulfmjrlm`. Este spine adotou `cpofgqmkibkhulfmjrlm` (fonte viva) desde o início, e o PRD já foi corrigido para esse valor.

## Coupling radar

| Sinal | Onde aparece | O que o spine fixa |
| --- | --- | --- |
| Sessão e papéis | E01, E05, UX de ambos, INV-1 a INV-4 | AD-5, AD-6, AD-7 |
| Máquina de estados e prazos | E01 a E05, INV-11 a INV-13, OKR-1 a OKR-5 | AD-2, AD-3, AD-4, AD-17 |
| Upload de 50 MB e extensões | E03, E04, E05, INV-14 a INV-17 | AD-8, AD-9 |
| Link público permanente | E04, OQ-1 | AD-10 |
| Webhook n8n | E05, `Header-Auth-Editora-Lus` | AD-11 |
| Aviso de publicação | E03, E04, decisão de 2026-12-09 | AD-12 |
| Textos em três idiomas | E01 (fundação), E02 a E05 | AD-13 |
| Teto de duas revisões | E03, INV-10 | AD-15 |
| Expurgo de 90 dias | E01, INV-8, INV-9, OQ-7 | AD-16 |
| Instrumentação dos OKRs | Done when de E01 a E05 | AD-17 |
| Admin semeado e primeiro acesso | E01, E05, `.env.local` | AD-7 |
| Serviços complementares e total | E01, E05, jornada de compra | AD-19 |
| Serviços a consultar e o seu aviso | E01, E05, WhatsApp dos administradores | AD-22 |
| Edição do catálogo no painel | E05, operação da editora | AD-23 |
| Cancelamento antes do pagamento | E01, E05, painel do admin | AD-20 |
| Entrega dos serviços e prazos | E05, painel do admin, `notificacoes` | AD-21 |

Os `Saved for this epic` de E01 a E05 foram varridos um a um. Nenhum pede tabela ou endpoint próprio de épico: todos cabem nos ADs acima. As notas de UX de pergunta a pergunta (E02) e de campo de comentário desabilitado (E03) são regras de interface sobre AD-14 e AD-15.

## Design paradigm and boundaries

**Paradigma:** monolito modular. Uma aplicação Next.js (App Router, React Server Components e Server Actions junto ao Postgres via RPC), um Postgres Supabase como fonte única de estado, um Storage privado e o n8n como integração de saída. Sem fila, sem serviço próprio, sem segundo deployable.

Porquê: 30 pedidos por mês, uma equipa pequena, dois construtores em paralelo. Toda a complexidade que o volume não paga (fila, worker, API intermédia) fica de fora até haver sinal que a exija.

| Módulo | Caminho | Serve | Depende de |
| --- | --- | --- | --- |
| Painel do cliente | `app/(cliente)/` | E01, E02, E03, E04 | sessão, RPC de leitura |
| Painel do admin | `app/(admin)/` | E05 | `app.e_admin()`, vistas de operação |
| Link público | `app/l/[token]/` | E04 | service role, AD-10 |
| Sessão | `lib/supabase/{server,client,admin}.ts` | todos | `@supabase/ssr` |
| Esquema e políticas | `supabase/migrations/`, `supabase/tests/` | todos | CLI Supabase |
| Espelho da máquina de estados | `lib/dominio/pedido.ts` | E01 a E05 | AD-2, AD-3 |
| Catálogo de textos | `lib/i18n/{pt,en,es}.ts` | todos | AD-13 |
| Outbox e envio n8n | `lib/n8n/` | E05 | AD-11 |
| Upload | `lib/upload/` | E05, consumido por E03 e E04 | AD-8, AD-9 |

```mermaid
flowchart LR
  U[Cliente e admin] -->|HTTPS| N[Next.js 16.5.1]
  V[Visitante com link] -->|/l/token| N
  N -->|sessão do utilizador| P[(Postgres com RLS)]
  N -->|URL de upload assinada| S[(Storage: entregas)]
  N -->|service role, só link público| S
  N -->|POST com Header-Auth-Editora-Lus| W[n8n]
  N -->|notificacoes| P
  P -->|vistas de operação e relatório| N
```

**Fronteiras.** O Postgres é dono do estado e da identidade do pedido; o Storage é dono dos bytes; a tabela `arquivos` é dona dos metadados de cada ficheiro publicado. O Next.js não guarda estado de domínio em memória nem em cache que sobreviva ao pedido. O n8n é saída cega: recebe POST e não devolve decisão que altere estado.

**Autenticação.** Supabase Auth (e-mail e senha, Google OAuth; recuperação de senha parada por OQ-2). O middleware renova a sessão com `@supabase/ssr` e barra `/admin` sem papel de admin. A RLS é a última linha, não a primeira.

**Telemetria que prova os OKRs.** Datas de marco em `pedidos`; `arquivos.criado_em`; `pedido_eventos` append-only; `avisos_atraso_vistos` (primeiro aviso de atraso); `acessos_negados` (INV-4). A vista `relatorio_mensal` fecha OKR-1 a OKR-5 sem exportação manual.

## AI and probabilistic boundaries

Não aplicável. O sistema não usa LLM, RAG, agente ou modelo probabilístico: o blueprint e o livro são produzidos no LUSNE, fora do sistema. Todas as decisões de estado, prazo e publicação são determinísticas e verificadas na base de dados.

## Invariants and decisions

### AD-1 — Um monolito modular
- **Binds:** all
- **Prevents:** E05 construir API própria; E03 duplicar autenticação; dois deployables com o mesmo domínio.
- **Rule:** O sistema deve correr como uma aplicação Next.js e um projeto Supabase. Uma capacidade nova acrescenta um módulo, não um serviço.
- **Why:** 30 pedidos por mês não pagam rede, fila ou worker dedicado.

### AD-2 — O Postgres é o dono do estado do pedido
- **Binds:** E01, E02, E03, E04, E05
- **Prevents:** a interface escrever `estado`; dois épicos gravarem transições incompatíveis; admin marcar "publicado" à mão (INV-15).
- **Rule:** `pedidos.estado` só muda dentro de uma RPC `SECURITY DEFINER`. Cliente e admin nunca fazem `INSERT` ou `UPDATE` direto em `pedidos`. Transições permitidas: `aguardando_pagamento → em_analise → confirmado`, `aguardando_pagamento → cancelado` por `pedido_cancelar`, e as transições de entrega a partir de `confirmado`. Toda RPC regista a mudança em `pedido_eventos`.
- **Why:** CAP-7 exige uma fonte única de progresso e INV-13 proíbe prazos marcados à mão.

### AD-3 — A situação do filtro é derivada, nunca guardada (fecha o OQ-6)
- **Binds:** E01, E05
- **Prevents:** um segundo campo `situacao` a divergir de `estado`; filtros do painel e relatório mensal a contarem coisas diferentes.
- **Rule:** A vista `pedidos_operacao` calcula `situacao` a partir de `estado`, de `revisoes` abertas e das datas de marco. Nenhuma coluna guarda `situacao`. A vista é criada com `security_invoker = true`, para aplicar a RLS de quem a consulta.
- **Why:** uma expressão, um painel, um relatório; INV-13. Sem `security_invoker`, a vista contornaria a RLS e exporia pedidos alheios.

### AD-4 — Os prazos decorrem de datas registadas
- **Binds:** E05
- **Prevents:** atraso marcado à mão; prazos contados no browser; fuso a alterar o resultado.
- **Rule:** A mesma vista calcula `blueprint_atrasado` como ausência de ficheiro de blueprint e `now() > respostas_enviadas_em + interval '24 hours'`, e `livro_atrasado` como ausência de livro e `now() > aprovado_em + interval '48 hours'`.
- **Why:** INV-11, INV-12 e INV-13; as mesmas expressões alimentam OKR-1, OKR-2 e OKR-5.

### AD-5 — RLS em todas as tabelas, três famílias de política
- **Binds:** all
- **Prevents:** leitura ou escrita cruzada entre clientes; chave de serviço no browser; política escrita de duas formas.
- **Rule:** Toda tabela com dados de cliente tem RLS ligada. As políticas vêm de exatamente três famílias: dono (`cliente_id = auth.uid()`), admin (`app.e_admin()`) e serviço (só no runtime do servidor). O anónimo não lê linhas diretamente.
- **Why:** INV-1, INV-2 e INV-3.

### AD-6 — O cliente escreve por RPC e lê por política
- **Binds:** E01, E02, E03, E04
- **Prevents:** cliente a atualizar colunas de estado; E02 e E03 com validações de transição distintas.
- **Rule:** O cliente recebe apenas políticas de `SELECT`. Toda escrita do cliente passa por uma RPC que valida propriedade, estado atual e frequência antes de gravar.

### AD-7 — O papel de admin é uma linha na tabela `admins`
- **Binds:** E01, E05
- **Prevents:** papel escondido no JWT; allowlist de e-mails no código; segundo mecanismo de semeadura.
- **Rule:** `app.e_admin()` devolve verdadeiro só para uma linha `admins` com `ativo`. O script de semeadura cria o primeiro admin a partir de `ADMIN_INITIAL_EMAIL` e `ADMIN_INITIAL_PASSWORD`, com a chave de serviço. Cada acesso negado ao painel escreve uma linha em `acessos_negados`.
- **Why:** INV-4 pede negação registada, não só negação.

### AD-8 — Um bucket privado `entregas`, caminho por pedido
- **Binds:** E03, E04, E05
- **Prevents:** bucket público; ficheiros soltos na raiz; extensões aceites só no ecrã.
- **Rule:** O bucket `entregas` fica privado, com `fileSizeLimit` de 50 000 000 bytes e `allowedMimeTypes` para PDF, EPUB e DOCX. Todo o caminho começa em `{pedido_id}/{blueprint|livro}/`.
- **Why:** INV-16 e INV-17; 50 MB é também o limite global do plano Free da Supabase.

### AD-9 — Upload direto ao Storage com URL assinada
- **Binds:** E05, consumido por E03 e E04
- **Prevents:** ficheiro de 50 MB a passar pelo servidor; upload aceite antes de validado; E03 e E04 a construir dois uploads; objetos órfãos no bucket.
- **Rule:** O servidor emite a URL de upload só a um admin, depois de validar a extensão e o tamanho declarado. O browser envia o ficheiro ao Storage. `registar_arquivo` confirma tamanho e tipo do objeto antes de gravar em `arquivos`. Uma varredura diária apaga objetos sem linha em `arquivos` ao fim de 24h.
- **Why:** Server Actions e funções serverless limitam o corpo do pedido muito abaixo de 50 MB; o ficheiro não passa no caminho crítico.

### AD-10 — O link público é um token opaco servido pelo servidor
- **Binds:** E04
- **Prevents:** bucket público para partilhar o livro; link assinado de curta duração a fazer de link permanente; token adivinhável.
- **Rule:** A publicação do livro grava em `pedidos.link_token` um valor aleatório de 32 bytes. A rota `/l/[token]` lê os metadados com a chave de serviço e responde com um URL assinado de curta duração. Um `link_token` nulo responde 404. Um novo upload não gera token novo.
- **Why:** o link é permanente e não revogável até o pedido ser apagado; o bucket continua privado e a RLS intacta (INV-1, INV-3).

### AD-11 — O webhook n8n corre só no servidor, atrás de uma outbox
- **Binds:** E05
- **Prevents:** credencial no browser ou em log; confirmação a perder o link de acesso; chamada dupla ao n8n para o mesmo pedido.
- **Rule:** O servidor envia os três fluxos ao host de `N8N_BASE_URL` com o header `Header-Auth-Editora-Lus`, cujo valor vem de `N8N_HEADER_AUTH`. A RPC grava a linha de `notificacoes` na mesma transação da mudança de estado, com chave única por origem (pedido ou consulta) e fluxo. O dispatcher marca `enviado` ou `falhou`, com timeout de 10 s.
- **Why:** E05 decide que o estado é escrito antes da chamada; a outbox torna a falha visível e reenviável.

| Fluxo | Dispara quando | Chega a quem |
| --- | --- | --- |
| `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO` | o pedido passa a `em_analise` | administradores, com pedido, cliente e valor |
| `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO` | o pedido passa a `confirmado` | cliente, com o link de acesso ao formulário |
| `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO` | o cliente pede consulta de serviços | administradores, com cliente e serviços pedidos |

**Substituição:** a nota de E05 de 2026-12-09 manda o pedido "voltar a pagamento realizado" quando o webhook falha. Este spine mantém `confirmado`, porque o pagamento confirmado é um facto registado e revertê-lo esconderia o pagamento e quebraria a contagem da CM-1; a falha fica em `notificacoes.estado = falhou` e o painel mostra "falhou · reenviar". A nota do ticket de E05 foi atualizada a 2026-12-11 e mantém `confirmado`.

### AD-12 — Avisos de publicação vivem só no painel
- **Binds:** E03, E04, E05
- **Prevents:** um fluxo n8n para "blueprint publicado" ou "livro publicado"; mensagem de WhatsApp fora do contrato.
- **Rule:** Publicar blueprint ou livro muda estado e datas, e nada mais. O cliente vê a mudança na sua página; nenhuma mensagem sai por WhatsApp. O sistema chama o n8n apenas no aviso de pagamento, no envio do link de acesso e no pedido de consulta de serviços (AD-22).
- **Why:** decisão de 2026-12-09 que fecha o OQ-9.

### AD-13 — Os textos vivem em catálogos de código, em três idiomas
- **Binds:** all
- **Prevents:** tradução em tempo de pedido; catálogo no banco a divergir do código; texto solto no componente.
- **Rule:** Toda string de interface, incluindo as 22 perguntas e os exemplos, vem de `lib/i18n/{pt,en,es}.ts` com chaves idênticas. O idioma vem de `profiles.idioma`, com cookie como reserva.
- **Why:** INV-5, INV-6 e INV-7.

### AD-14 — Uma resposta por pergunta, travada no envio final
- **Binds:** E02
- **Prevents:** respostas reescritas depois do envio; duas linhas para a mesma pergunta; perda de respostas a meio.
- **Rule:** `respostas` guarda uma linha por `(pedido_id, pergunta_numero)`, numerada de 1 a 22. A RPC aceita escrita só com `estado` em `confirmado` ou `respondendo`. O envio final grava `respostas_enviadas_em` e passa `estado` a `aguardando_blueprint`.

### AD-15 — O teto de duas revisões é imposto na base de dados
- **Binds:** E03
- **Prevents:** terceiro comentário aceite por uma verificação só de interface; revisão aberta para sempre; contagem divergente entre painéis.
- **Rule:** `app.registar_revisao` recusa a inserção quando o pedido já tem duas revisões. Publicar um blueprint corrigido fecha as revisões abertas na mesma transação. A aprovação continua permitida com qualquer número de revisões. Depois da aprovação, `registar_arquivo` recusa um blueprint novo.
- **Why:** INV-10; a situação `revisao` lê a revisão aberta, não o estado.

### AD-16 — Expurgo diário por função SQL agendada
- **Binds:** E01
- **Prevents:** apagar cadastro com pagamento confirmado; expurgo manual esquecido; relógio no browser.
- **Rule:** A migração ativa `pg_cron`, que chama `app.expurgar_sem_pagamento()` todos os dias. A função apaga só perfis sem qualquer pedido com `pagamento_confirmado_em` e criados há mais de 90 dias.
- **Why:** INV-8 e INV-9; a retenção dos ficheiros ficou decidida a 2026-12-14 (OQ-7 fechado): o comprovante de um pedido com pagamento confirmado nunca é apagado nem substituído (E01-REQ-54), o bucket `entregas` só recebe escrita em E05, depois da confirmação, e o expurgo não tem passo de storage — a cascata de `storage.objects` apaga o resto.
- **Substituição:** a nota anterior dizia «a retenção dos ficheiros fica no OQ-7, em E01»; E01 fechou o OQ-7 a 2026-12-14.

### AD-17 — Os OKRs saem de datas e de três registos
- **Binds:** E01, E02, E03, E04, E05
- **Prevents:** cada épico inventar a sua métrica; OKR-5 medido por impressão de ecrã; relatório mensal montado à mão.
- **Rule:** `pedidos` guarda `criado_em`, `pagamento_realizado_em`, `pagamento_confirmado_em`, `respostas_enviadas_em`, `aprovado_em` e `livro_publicado_em`. A vista `relatorio_mensal` calcula OKR-1 a OKR-5 dessas datas, de `arquivos.criado_em` e de `avisos_atraso_vistos`; o denominador de OKR-5 lê as duas fontes da reclamação — a anotação manual em `reclamacoes_pedido` e a conversa de reclamação da plataforma em `app.conversas` (AD-43 do `arch-epic` de E06).

### AD-18 — As migrações são o único caminho do esquema
- **Binds:** all
- **Prevents:** esquema criado à mão no dashboard; ambiente local diferente da produção; RLS por aplicar.
- **Rule:** Toda alteração de esquema, política, função, vista ou bucket chega como `supabase/migrations/NNNN_*.sql` aplicada pela CLI. `supabase db reset` reproduz a produção a partir de zero.

### AD-19 — O total é a soma do que o cliente escolheu, congelado na criação
- **Binds:** E01, E05
- **Prevents:** total montado no browser; preço a mudar depois do Pix; serviço sem preço histórico; duas somas diferentes para o mesmo pedido; cliente com livro pago a pagar a criação outra vez.
- **Rule:** `pedidos` guarda `inclui_criacao` (booleano), `valor_base_centavos` (nulo quando não inclui) e `valor_total_centavos`, todos calculados no servidor. `servicos` tem duas secções: `catalogo`, com preço fixo e vendável, e `consulta`, sem preço e nunca vendável. Um pacote é um serviço da secção `catalogo`, com o seu próprio preço e a sua própria linha; não é a soma de outros serviços. A RPC `pedido_criar(inclui_criacao, servicos)` recusa qualquer valor vindo do browser: relê `PRECO_CENTAVOS` quando a criação entra, relê cada `servico_id` em `servicos`, recusa serviço da secção `consulta`, inativo ou fora do catálogo publicado, grava uma linha por serviço em `pedido_itens` e grava o total como a base (zero quando ausente) mais a soma dos itens. Um pedido sem criação e sem serviço é recusado: pelo menos um item tem de existir. Acrescentar ou retirar antes da criação é ensaio: `app.pedido_simular(inclui_criacao, servicos)` devolve a composição e não grava nada. Depois da criação, itens e total ficam imutáveis; mais serviços exigem um pedido novo, com o seu próprio Pix.
- **Why:** o Pix é pago à mão contra um valor fixo; um total que muda depois da criação parte a confirmação e a contagem da CM-1. A criação é opcional porque o cliente pode já ter o livro: obrigá-la seria cobrar duas vezes pelo mesmo trabalho.

### AD-20 — O cliente cancela antes do pagamento e abre outro pedido
- **Binds:** E01, E05
- **Prevents:** o pedido criado a menos virar dois Pix sobre o mesmo pedido; cancelamento depois do dinheiro entrar; pedido cancelado invisível no painel.
- **Rule:** `pedido_cancelar` aceita o dono e recusa quando `pagamento_confirmado_em` não é nulo; também recusa quando `estado` já é `cancelado`. A RPC não avisa o n8n, como manda a AD-12. Um pedido cancelado mantém itens, total e `link_token` nulos, e nunca recebe blueprint.
- **Why:** o total já foi congelado na criação (AD-19); alterar itens depois da criação faria um Pix de um valor e uma entrega de outro.

### AD-22 — O pedido de consulta é um objeto próprio, fora do pedido pago
- **Binds:** E01, E05
- **Prevents:** serviço sem preço a entrar num Pix; consulta tratada por WhatsApp pessoal sem rasto; consulta confundida com pedido e a contar para OKRs.
- **Rule:** `consultas` guarda o cliente, `estado` (`aberta` ou `atendida`), `criado_em` e `atendida_em`; `consulta_itens` guarda os serviços pedidos, um a um, todos da secção `consulta`. A RPC `consulta_criar(servicos)` exige sessão, pelo menos um serviço, e recusa serviço da secção `catalogo` ou inativo; grava a consulta e a linha de `notificacoes` do fluxo `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO` na mesma transação. Consulta não tem preço, total, Pix nem estado de pedido, e não entra em `pedido_eventos` nem no relatório mensal. No painel, o admin vê as consultas abertas e o que cada cliente pediu, e `app.consulta_atender` fecha-a sem disparar nada.
- **Why:** sem preço não há total para o Pix, e o guia de serviços já promete que o valor "se combina no momento da contratação". Manter a consulta fora do pedido impede que ela conte como venda confirmada.

### AD-23 — O catálogo de serviços edita-se no painel, sem tocar nos pedidos já criados
- **Binds:** E05
- **Prevents:** preço a mudar por migração a cada ajuste; serviço apagado a deixar pedido sem história; edição que reescreve o que um cliente já pagou.
- **Rule:** `app.servico_criar`, `app.servico_editar` e `app.servico_alternar` são só de admin e escrevem em `servicos`, com `atualizado_em` e `atualizado_por`. Criar e editar cobrem nome, descrição, secção, preço, prazo e ordem. Desativar tira o serviço do checkout e do painel de consulta sem apagar nada. Apagar (`app.servico_apagar`) só quando o serviço nunca foi usado em `pedido_itens` nem em `consulta_itens`; caso contrário a RPC recusa e a resposta é desativar. Editar um serviço não altera nenhum pedido já criado: `pedido_itens` guarda valor, prazo e nome no momento da criação (AD-19, AD-21).
- **Why:** o preço é dado comercial e muda mais depressa que uma migração; o histórico do que foi vendido tem de sobreviver a essa mudança.

### AD-21 — Cada serviço entregue é um passo manual, com prazo contado da confirmação
- **Binds:** E01, E05
- **Prevents:** serviço comprado sem rasto de entrega; prazo inventado no painel; pedido fechado com serviço por entregar; duas datas-limite para o mesmo serviço.
- **Rule:** `pedido_itens` guarda `estado` (`a_entregar` ou `entregue`), `entregue_em` e `prazo_horas`, cópia do serviço no momento da criação e nula quando o serviço não declara prazo. A data-limite não é guardada: a vista `pedido_itens_prazo` calcula-a como `pagamento_confirmado_em + prazo_horas`, e devolve nulo quando não há prazo. A RPC `app.item_entregar(item_id)` é só de admin, exige pedido em `confirmado` ou posterior, recusa item já entregue e grava `pedido_eventos`. `app.pedido_fechar` corre no fim de `item_entregar` e da publicação do livro: passa `estado` a `concluido` quando, e só quando, `(not inclui_criacao or livro_publicado_em is not null)` e não resta nenhum item `a_entregar`. `concluido` deixa de significar "livro publicado" e passa a significar "nada pendente".
- **Why:** o prazo que o guia promete começa no dinheiro confirmado, não na criação do pedido; guardar a data-limite a mais criaria duas verdades que divergem quando a confirmação atrasa.
### Cobertura dos invariantes

| Alvo | Onde é imposto | Como se prova |
| --- | --- | --- |
| INV-1, INV-2, INV-3 | AD-3, AD-5, AD-6 | Teste RLS com dois clientes e um pedido de cada; vista consultada como cliente |
| INV-4 | AD-7 | Utilizador sem papel abre `/admin`; linha em `acessos_negados` |
| INV-5, INV-6, INV-7 | AD-13 | Fluxo completo nos três idiomas, com o catálogo em código |
| INV-8, INV-9 | AD-16 | Linhas com 89 e 90 dias, com e sem pagamento confirmado |
| INV-10 | AD-15 | Terceira revisão recusada com código de erro |
| INV-11, INV-12, INV-13 | AD-3, AD-4 | Datas deslocadas a 23h59m, 24h01m, 47h59m e 48h01m |
| INV-14, INV-15 | AD-2, AD-9 | Nenhum caminho de escrita em `estado` ou "publicado" fora do upload |
| INV-16, INV-17 | AD-8, AD-9 | 51 MB e extensão não declarada recusados no Storage e no RPC |
| OKR-1, OKR-2 | AD-4, AD-17 | `relatorio_mensal` cruza `respostas_enviadas_em` e `aprovado_em` com o primeiro `arquivos.criado_em` |
| OKR-3, OKR-4, OKR-5 | AD-17 | Mesma vista, no mesmo relatório mensal |

## Consistency conventions

| Tema | Convenção |
| --- | --- |
| Tabelas e colunas | plural em português, `snake_case`: `pedidos`, `respostas`, `arquivos`, `revisoes`, `notificacoes`, `pedido_eventos`, `avisos_atraso_vistos`, `acessos_negados` |
| Datas | `timestamptz` em UTC com sufixo `_em`; apresentação em `America/Sao_Paulo` |
| Enums | tipo Postgres por domínio, valores do PRD em `snake_case`: `estado_pedido`, `tipo_arquivo`, `formato_arquivo`, `estado_notificacao` |
| Identificadores | `uuid` com `gen_random_uuid()`; `pedidos.numero` é identidade sequencial mostrada como `#0001` |
| Preço | base em `PRECO_CENTAVOS`; serviços em `servicos`; `pedido_itens` guarda o valor da linha; `valor_total_centavos` é somado no servidor na criação e nunca recalculado |
| Funções | helpers em `app.*` (`e_admin`, `e_dono`); escritas expostas como `public.*` com verbo (`pedido_confirmar_pagamento`, `resposta_guardar`) |
| Erros | RPC devolve `{ ok: false, codigo, chave_i18n }`; o ecrã mostra a `chave_i18n`, nunca a mensagem do Postgres |
| Validação | Zod na Server Action e CHECK no Postgres; a base é a autoridade |
| Escrita | uma transação por transição, com a outbox dentro dela; nunca duas chamadas de rede na mesma transição |
| Storage | `{pedido_id}/{tipo}/{uuid}.{ext}`, com `tipo` em `blueprint` ou `livro`; o nome original vive só em `arquivos.nome_original` |
| Segredos | só em `.env.local` e nas variáveis do host; nunca em documento, log, prova ou cliente |
| Registo | IDs e códigos de erro sim; nome, e-mail, telefone, texto de resposta e URL do webhook não |
| Sessão | cookie renovado no middleware com `@supabase/ssr`; nenhum papel lido do cookie |
| Ficheiros | `kebab-case` em `app/`; teste `*.test.ts` ao lado do módulo; E2E em `e2e/` |

## Stack

Versões verificadas no registo npm e na documentação Supabase em 2026-12-09.

| Nome | Versão | Papel |
| --- | --- | --- |
| Node.js | 24.24.0 LTS | runtime (local tem 24.12.0) |
| Next.js | 16.5.1 | App Router, RSC, Server Actions; exige Node ≥ 20.9 |
| React | 19.3.1 | interface |
| TypeScript | 7.0.2 | tipagem |
| Tailwind CSS | 4.3.5 | tokens e utilitários do [design system](../../../doc/mesa-design-system.html) |
| @supabase/supabase-js | 2.120.0 | cliente de dados |
| @supabase/ssr | 0.12.7 | sessão por cookie |
| zod | 4.6.7 | validação de entrada |
| Supabase CLI | 3.5.0 | migrações, tipos, testes |
| Vitest | 5.1.2 | testes de unidade |
| Playwright | 1.66.0 | testes de fluxo e de RLS no browser |
| @typescript/typescript6 | 6.0.2 | side-by-side só para `scripts/lint.mjs`: o typescript-eslint recusa TS 7.0 |
| Supabase | gerido | Auth, Postgres, Storage; projeto `cpofgqmkibkhulfmjrlm`, `sa-east-1` |
| Vercel | gerido | alojamento do Next.js e das funções |

O design system do repositório é a fonte visual: os tokens viram tema Tailwind e nenhuma cor ou tipo nasce fora dele.

## Structural seed and operations

**Ambientes.** Local (`supabase start` + `next dev`) e produção. Previews da Vercel não recebem `SUPABASE_SERVICE_ROLE_KEY` nem `AUTH_SECRET` de produção: correm contra o Supabase local ou ficam sem escrita.

**Entrega.** Migrações aplicadas antes do deploy; o deploy falha se a migração falhar. A ordem é: `supabase db reset` local para provar o esquema do zero, `supabase db push --dry-run` para ver o que falta, `supabase db push` na base com dados e só então o deploy da aplicação, porque o app chama RPCs (`app.arquivo_registar`, `app.pedido_confirmar_pagamento`, `app.aviso_atraso_registar`) e lê colunas (`admins.senha_trocada_em`) que só existem depois da migração. Toda migração é idempotente (`create or replace`, `add column if not exists`, `on conflict do nothing`), e o seed nunca corre no `push`, porque reescreveria o catálogo editado no painel (AD-30). Nenhuma alteração de esquema no dashboard. O detalhe vive no `arch-epic` de E05, secção "A ordem de deploy".

| Envelope | Valor |
| --- | --- |
| Volume | 30 pedidos/mês; ≤ 60 escritas de resposta/dia; ≤ 4 uploads/dia |
| Storage | ≤ 50 MB por ficheiro; 30 × 50 MB × 12 ≈ 18 GB/ano |
| Leitura do painel | P95 ≤ 1,5 s sobre 500 pedidos |
| Escrita RPC | P95 ≤ 500 ms |
| Upload | 50 MB em ≤ 3 min, direto ao Storage |
| Webhook | timeout de 10 s; falha fica `falhou` e é reenviável |
| Backup | diário Supabase Pro; RPO ≤ 24 h, RTO ≤ 4 h |
| Custo | Supabase Pro e Vercel Pro; sem dependência metrada por pedido |

| Portão antes do release | Prova |
| --- | --- |
| `supabase db reset` do zero | esquema, políticas, funções, vistas, cron e bucket criados só por migrações |
| Suíte RLS | dois clientes e um admin: leitura, escrita e negação cruzadas |
| Negativos de upload | 51 MB e extensão fora da lista recusados no Storage e no RPC |
| Expurgo | linhas com 89 e 90 dias, com e sem pagamento confirmado |
| Prazos | vista com datas a ±1 minuto do limite de 24 h e 48 h |
| Webhook | falha forçada deixa `falhou` e o reenvio funciona; valor do header nunca em log |
| E2E do caminho do dinheiro | cadastro, Pix, aviso, confirmação e link de acesso |

```
app/
  (cliente)/pedido/[numero]/…
  (admin)/admin/…
  l/[token]/route.ts
lib/
  supabase/{client,server,admin}.ts
  dominio/pedido.ts
  i18n/{pt,en,es}.ts
  upload/
  n8n/
middleware.ts
supabase/
  config.toml
  migrations/
  seed.ts
  tests/rls.test.sql
e2e/
```

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : perfil
  AUTH_USERS ||--o| ADMINS : papel
  PROFILES ||--o{ PEDIDOS : abre
  PEDIDOS ||--o{ PEDIDO_ITENS : escolhe
  SERVICOS ||--o{ PEDIDO_ITENS : precifica
  PEDIDOS ||--o{ RESPOSTAS : recolhe
  PEDIDOS ||--o{ ARQUIVOS : publica
  PEDIDOS ||--o{ REVISOES : recebe
  PEDIDOS ||--o{ NOTIFICACOES : dispara
  PEDIDOS ||--o{ PEDIDO_EVENTOS : regista
  PEDIDOS ||--o{ AVISOS_ATRASO_VISTOS : avisa
  AUTH_USERS ||--o{ ACESSOS_NEGADOS : tenta
```

### Dados: tabelas, políticas e buckets (fecha o OQ-8)

Dezasseis tabelas. Nenhuma pertence a um épico em exclusivo: E01 escreve as migrações e cada épico acrescenta o que a sua entrega exige.

| Tabela | Guarda | Quem escreve | Quem lê | AD |
| --- | --- | --- | --- | --- |
| `profiles` | nome, idioma e datas da conta; 1:1 com `auth.users` | trigger de novo utilizador; RPC de perfil | dono, admin | AD-5, AD-13 |
| `admins` | papel de administrador e estado ativo | RPC de E05; script de semeadura | admin, helpers | AD-7 |
| `pedidos` | estado, se inclui a criação, valor base quando inclui, total, datas de marco e `link_token` | RPC | dono, admin | AD-2, AD-10, AD-19, AD-20 |
| `servicos` | catálogo em duas secções: vendável com preço, e a consultar sem preço; prazo, ordem e estado | migração e RPC de E05 (AD-23) | qualquer sessão, incluindo anónima | AD-19, AD-23 |
| `pedido_itens` | serviços escolhidos, com nome, valor, prazo e estado de entrega congelados | RPC `pedido_criar`; `app.item_entregar` para o estado | dono, admin | AD-19, AD-21 |
| `consultas` | pedido de consulta de um cliente, aberto ou atendido | RPC `consulta_criar`, `app.consulta_atender` | dono, admin | AD-22 |
| `consulta_itens` | serviços a consultar, um por linha | RPC `consulta_criar` | dono, admin | AD-22 |
| `respostas` | 22 linhas por pedido | RPC de E02 | dono, admin | AD-14 |
| `arquivos` | metadados de blueprint e livro publicados | RPC `registar_arquivo` | dono (metadados), admin | AD-9 |
| `revisoes` | comentário do cliente e data de atendimento | RPC de E03 | dono, admin | AD-15 |
| `notificacoes` | outbox do n8n: fluxo, estado e tentativas | RPC e dispatcher | admin | AD-11 |
| `pedido_eventos` | transições e marcos, append-only | RPC | admin | AD-17 |
| `avisos_atraso_vistos` | primeiro aviso de atraso visto pelo admin | RPC do painel | admin | AD-17 |
| `acessos_negados` | tentativa recusada em `/admin` | middleware e RPC | admin | AD-7 |

Colunas, índices e assinaturas exatas ficam no `arch-epic` de cada épico. As decisões que dois épicos teriam de partilhar estão fechadas acima.

**Cancelamento.** O cliente cancela um pedido só enquanto `pagamento_confirmado_em` é nulo: a RPC `pedido_cancelar` passa `estado` a `cancelado`, grava `cancelado_em` em `pedido_eventos` e não avisa o n8n, como manda a AD-12. Do painel, o admin vê a situação `cancelado` e o valor que deixou de entrar. Depois da confirmação do pagamento o cliente já não cancela: pede o reembolso pelo canal de sempre. Depois de cancelado, criar outro pedido é a única via, e cada pedido tem o seu próprio Pix com o seu próprio total.

**Preço.** A criação do livro custa `PRECO_CENTAVOS` e é opcional: quem já tem livro tira-a do pedido e compra só serviços. Os serviços vendáveis vivem na secção `catalogo` de `servicos`, com nome e descrição no catálogo de textos (AD-13), valor, prazo e ordem. Um pacote é um serviço dessa secção, com preço próprio — a soma de outros serviços não é o preço do pacote. O cliente escolhe zero, um ou vários no checkout, e o ecrã Pix mostra a composição. `pedido_criar` relê o catálogo, recalcula cada linha e congela o total com nome, valor e prazo; `pedido_itens` só é escrito dentro dessa RPC. Acrescentar serviços depois não altera o pedido: cria um segundo pedido, com um segundo Pix e o seu próprio total.

**Consulta.** Os serviços sem preço vivem na secção `consulta` e nunca entram num pedido: o cliente escolhe-os noutra lista, carrega em "Fazer consulta" e isso cria uma `consulta` com os serviços pedidos (AD-22). A RPC grava a notificação do fluxo `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO` na mesma transação, para os administradores receberem o pedido no WhatsApp; o painel mostra a consulta aberta com o cliente e os serviços. O valor combina-se fora do sistema, e nenhum pedido, Pix ou OKR conta com ela.

**Serviços entregues.** Depois da confirmação do pagamento, cada serviço do pedido é entregue pelo admin, um a um, no painel (AD-21). O prazo de cada serviço conta da confirmação, não da criação: `prazo_horas` vem copiado do catálogo e a data-limite é calculada na vista, nunca guardada. Serviço sem prazo declarado aparece sem data-limite e sem alerta. O pedido só fecha quando não resta serviço por entregar e, quando inclui a criação do livro, quando o livro está publicado.

| Tabela | Cliente dono | Admin | Anónimo | service_role |
| --- | --- | --- | --- | --- |
| `profiles` | select e update do próprio, por RPC | select all | nada | all |
| `admins` | nada | select; escrita só por RPC | nada | all |
| `pedidos` | select das próprias linhas | select all | nada | all |
| `servicos` | select dos publicados | select all; escrita por RPC (AD-23) | select dos publicados | all |
| `pedido_itens` | select dos do próprio pedido | select all; entrega por RPC | nada | all |
| `consultas` | select das próprias | select all; atendida por RPC | nada | all |
| `consulta_itens` | select das da própria consulta | select all | nada | all |
| `respostas` | select das do próprio pedido | select all | nada | all |
| `arquivos` | select das do próprio pedido | select all | nada | all |
| `revisoes` | select das do próprio pedido | select all | nada | all |
| `notificacoes` | nada | select das que falharam | nada | all |
| `pedido_eventos` | nada | select | nada | all |
| `avisos_atraso_vistos` | nada | select | nada | all |
| `acessos_negados` | nada | select | nada | all |

`service_role` contorna a RLS por desenho: só existe no servidor, em três pontos — a rota do link público (AD-10), o dispatcher de notificações (AD-11) e a criação de administrador (AD-31 do `arch-epic` de E05). Os três importam `lib/supabase/admin.ts`; nenhum outro módulo o importa. Nenhum código de cliente recebe essa chave.

| Bucket | Público | Limite | MIME | Estrutura |
| --- | --- | --- | --- | --- |
| `entregas` | não | 50 000 000 B | `application/pdf`, `application/epub+zip`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | `{pedido_id}/blueprint/{uuid}.pdf` e `{pedido_id}/livro/{uuid}.{pdf,epub,docx}` |
| `comprovantes` | não | 10 000 000 B | `application/pdf`, `image/jpeg`, `image/png` | `{pedido_id}/comprovante/{uuid}.{pdf,jpg,png}`; escrito pelo cliente com URL assinada em E01, lido pelo admin em E05, nunca escrito pelo painel |

A escrita em `entregas` só acontece por URL assinada emitida a um admin (AD-8, AD-9); a escrita em `comprovantes` só acontece por URL assinada emitida ao dono do pedido, em E01 (E01-REQ-51 a E01-REQ-53), e o painel de E05 só lê (AD-34 do `arch-epic` de E05). A leitura pelo cliente usa uma política de `storage.objects` que compara o primeiro segmento do caminho com um pedido que ele possui. O blueprint aceita `pdf`. O livro fica publicado quando os três formatos declarados existem; um envio parcial fica em `arquivos` sem publicar, e E04 pode afrouxar a regra no seu `arch-epic`.

### Máquina de estados e situação derivada

Nove estados armazenados. O PRD nomeia nove; `livro_pendente` continua a ser a situação derivada de `aprovado` sem livro publicado, porque não tem transição própria e dois nomes para o mesmo momento divergem. `cancelado` é o nono, acrescentado para o cliente desistir antes do pagamento.

**A situação do filtro é mais fina do que o estado.** Duas razões: o admin trabalha por tarefa do dia, não por estado, e o painel não pode somar o mesmo pedido em duas filas. Os oito estados guardados dão os oito primeiros valores; um estado que aparece dividido gera dois filtros, ambos exclusivos entre si. Por isso o painel tem onze filtros e a coluna guarda oito valores — não são a mesma contagem.

| Estado | Entra por | Data que para o prazo |
| --- | --- | --- |
| `aguardando_pagamento` | criação do pedido | — |
| `em_analise` | cliente clica "Pagamento realizado" | `pagamento_realizado_em` |
| `confirmado` | admin confirma o pagamento | `pagamento_confirmado_em` |
| `cancelado` | cliente cancela antes de o pagamento ser confirmado | — |
| `respondendo` | primeira resposta guardada | — |
| `aguardando_blueprint` | envio final do formulário | `respostas_enviadas_em` (+24 h) |
| `em_revisao` | primeiro comentário | — |
| `aprovado` | aprovação do cliente | `aprovado_em` (+48 h) |
| `concluido` | nada pendente: livro publicado (quando inclui criação) e todos os serviços entregues | `livro_publicado_em` e `entregue_em` |

| Situação do filtro | Expressão na vista |
| --- | --- |
| `pendente_pagamento` | `estado = aguardando_pagamento` |
| `cancelado` | `estado = cancelado` |
| `pagamento_realizado` | `estado = em_analise` |
| `em_preenchimento` | `estado in (confirmado, respondendo)` |
| `formulario_enviado` | `estado = aguardando_blueprint` |
| `revisao` | `estado = em_revisao` e existe `revisoes` com `atendida_em` nulo |
| `criacao_livro_pendente` | `estado = aprovado` |
| `livro_concluido` | `estado = concluido` |
| `blueprint_atrasado` | AD-4 |
| `criacao_livro_atrasada` | AD-4 |
| `servico_atrasado` | AD-21: item `a_entregar` com data-limite no passado |

A lista de oito filtros de E05 não prevê `em_preenchimento`, `cancelado` nem `servico_atrasado`.

**Os onze filtros fecham o pedido, sem buraco e sem duplicação.** Os oito primeiros são exclusivos entre si e cobrem uma linha cada: `criacao_livro_pendente` é só `aprovado`, `criacao_livro_atrasada` é `aprovado` além das 48 h, `livro_concluido` é só `concluido`. Os três de prazo atravessam os outros de propósito — um pedido pode estar em preenchimento e ter um serviço atrasado — e por isso aparecem como aviso na linha, além de fila própria. O resultado é um pedido em nenhum filtro de estado só quando está fora da operação, e isso é decisão, não esquecimento. Sem o primeiro, um pedido entre a confirmação e o envio do formulário desaparece do painel; sem o segundo, um pedido cancelado some da operação em vez de ficar visível com o valor que deixou de entrar; sem o terceiro, um serviço com prazo vencido não aparece em fila nenhuma, e o prazo que o guia promete existe só no papel. E05 acrescenta os três valores e não precisa de campo novo.

## Contract index

| Contract | Status | Owning epic | Caminho canónico |
| --- | --- | --- | --- |
| Esquema, RLS, vistas e bucket | fechado neste spine; colunas por épico | E01 escreve as migrações; cada épico acrescenta | `supabase/migrations/` |
| Upload de entregas | forma fechada (AD-8, AD-9); formulário por épico | E05, consumido por E03 e E04 | `lib/upload/`, `supabase/migrations/` |
| Outbox e webhook n8n | fechado; payload no `arch-epic` de E05 (SP-7) | E05 | `lib/n8n/`, tabela `notificacoes` |
| Link público | forma fechada (AD-10); domínio e formato em E04 | E04 | `app/l/[token]/` |
| Catálogo de textos | fundação em E01; chaves por épico | E01 | `lib/i18n/` |
| Preço e serviços | fechado (AD-19); catálogo semeado por migração | E01 | tabela `servicos`, `pedido_itens` |
| Consulta de serviços | fechado (AD-22); fluxo n8n e ecrã do painel em E05 | E05 | `consultas`, `consulta_itens` |
| Catálogo editável | fechado (AD-23); RPCs de admin em E05 | E05 | `servicos`, `app.servico_*` |
| Entrega dos serviços | fechado (AD-21); estado por item e prazo derivado da confirmação | E05 | `pedido_itens`, `app.item_entregar` |
| Relatório mensal | vista fechada (AD-17); leitura mensal | E05 | `relatorio_mensal` |
| Suporte em plataforma | fechado no `arch-epic` de E06 (AD-37 a AD-43); RPCs e vistas por épico | E06 | `conversas`, `conversas_mensagens`, RPCs `public.suporte_*` |

## Capability map

| Épico | Módulos | ADs que governam |
| --- | --- | --- |
| E01 Entrar e pagar | `app/(cliente)/entrar`, `lib/supabase`, `lib/i18n`, `supabase/migrations` | AD-2, AD-5, AD-6, AD-7, AD-13, AD-16, AD-18, AD-19, AD-20, AD-21, AD-22 |
| E02 Briefing do autor | `app/(cliente)/briefing`, `lib/dominio` | AD-2, AD-6, AD-13, AD-14 |
| E03 Revisar e aprovar | `app/(cliente)/blueprint`, `app/(admin)/pedido` | AD-2, AD-3, AD-4, AD-8, AD-9, AD-12, AD-15 |
| E04 Receber o livro | `app/(cliente)/livro`, `app/l/[token]` | AD-4, AD-8, AD-9, AD-10, AD-12 |
| E05 Operar o pedido | `app/(admin)/*`, `lib/n8n`, `lib/upload`, `lib/admin` | AD-3, AD-4, AD-7, AD-8, AD-9, AD-11, AD-12, AD-17, AD-21, AD-22, AD-23 |
| E06 Falar com suporte | `app/(cliente)/suporte`, `app/(admin)/suporte`, `lib/dominio` | AD-2, AD-3, AD-5, AD-6, AD-7, AD-13, AD-16, AD-18, AD-37, AD-38, AD-39, AD-40, AD-41, AD-42, AD-43 |

## Explicitly deferred decisions

| Decisão adiada | Dono | Gatilho |
| --- | --- | --- |
| Colunas, índices, assinaturas de RPC e payloads | `arch-epic` de E01 a E05 | inception de cada épico |
| Configuração dos nós n8n (o payload está fechado no `arch-epic` de E05) | E05 e Luís | primeira confirmação real |
| Domínio, formato e base do link público | E04 | OQ-1, inception de E04 |
| Leitura do comprovante pelo cliente (E01/F01) depois de anexado | E01 | decidido o anexo; falta desenhar onde o cliente revê o que enviou |
| Retenção dos ficheiros de um pedido expurgado | E01 | ~~OQ-7~~ — **fechado a 2026-12-14**: E01-REQ-54 e a cascata de `storage.objects` (AD-16) |
| Provedor de e-mail e recuperação de senha | dono do produto | OQ-2, antes do primeiro cliente real |
| Endereços de e-mail permanentes do admin | dono do produto | OQ-5, antes do primeiro release |
| Registo da leitura do livro como evento, sem estado novo | E04 | `arch-epic` de E04 |
| Reembolso de um pedido já pago | dono do produto | primeiro cliente que peça devolução depois da confirmação |
| Limites de tentativas de login para além dos da Supabase Auth | E01 | primeiro incidente de abuso |
| Plano Supabase e retenção de backups | operação | antes do primeiro release |

## Open questions

- ~~O PRD cita o projeto Supabase `uifnrksmcziljspqilbz` na tabela de costuras~~ — **resolvido a 2026-12-14**: o PRD passou a `cpofgqmkibkhulfmjrlm` e a costura n8n foi corrigida para os dois fluxos com Header Auth.
- ~~`admin@gmail.com` é provisório (OQ-5)~~ — continua em aberto como OQ-5: dono do produto, antes do primeiro release.
- ~~`em_preenchimento` passa a nono filtro em E05~~ — **resolvido a 2026-12-14**: é o nono filtro da trilha (E05-REQ-47), na E05-S1.
- ~~`cancelado` passa a nono estado e o painel precisa de um filtro próprio~~ — **resolvido a 2026-12-14**: `cancelado` é o décimo filtro (E05-REQ-48), na E05-S1, ao lado dos oito de etapa.
- ~~a vista derivada dos pedidos tem dois nomes~~ — **resolvido a 2026-12-14**: é `app.pedidos_operacao` (AD-3); o `pedido_situacao` do `arch-epic` de E01 era lapso de escrita e ficou corrigido.