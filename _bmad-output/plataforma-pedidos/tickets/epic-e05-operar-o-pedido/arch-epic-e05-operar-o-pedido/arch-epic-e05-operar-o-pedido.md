---
title: "E05 — Operar o pedido · desenho técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.2.0
category: delivery
description: "Epic tech design de E05 contra o código que E01 entrega: a vista de operação, a confirmação do pagamento com outbox, o upload assinado, a entrega dos serviços, as consultas, o catálogo, os administradores e o relatório mensal."
not_for: "Multi-epic system spine (`arch-spine`); enterprise platform topology (`arch-enterprise`); uma história que caiba nos padrões de E01 (`bmad-build`)."
agents: [bmad-agent-architect]
facilitation_order: [context-and-inherited-spine, codebase-grounding, story-seam-contracts, data-schema-and-migrations, component-and-state-flows, ai-and-probabilistic-boundaries, invariants-and-decisions, stack, spine-impact-and-deferred, open-questions]
guidance: C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/.agents/skills/bmod-method/doc-templates/guidance-method.md
rubric: C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/.agents/skills/bmod-method/doc-templates/rubric-architecture.md
lint: uv run "{project-root}/_bmad/method/scripts/spec_lint.py" "{doc}"
status: final
created: "2026-12-13"
updated: "2026-12-13"
view: offer
mode: freeform
parent: "plataforma-pedidos"
ticket: "_bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/epic-e05-operar-o-pedido.md"
sources:
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/epic-e05-operar-o-pedido.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-conta-e-a-base.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido/prd-epic-e05-operar-o-pedido.md
  - .env.local
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - _bmad-output/brief-plataforma-blueprint.md
companions: []
---

# E05 — Operar o pedido · desenho técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine)
- [Codebase grounding](#codebase-grounding)
- [Story seam contracts](#story-seam-contracts)
- [Data schema and migrations](#data-schema-and-migrations)
- [Component and state flows](#component-and-state-flows)
- [AI and probabilistic boundaries](#ai-and-probabilistic-boundaries)
- [Invariants and decisions](#invariants-and-decisions)
- [Stack](#stack)
- [Spine impact and deferred](#spine-impact-and-deferred)
- [Open questions](#open-questions)

## Context and inherited spine

Ticket: [E05 — Operar o pedido](../epic-e05-operar-o-pedido.md). Spine: [Architecture Spine](../../../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md). UX: [UX de E05](../../../ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md) e [EXPERIENCE](../../../ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/EXPERIENCE.md).

E05 é o segundo épico da ordem de build e o outro lado do primeiro release mínimo: sem ele, o pagamento avisado em E01 nunca é confirmado. Assume a migração de fundação de E01 como piso e não a reabre. Cobre CAP-2 (a metade da confirmação), CAP-6, a projeção operacional de CAP-7 e as chaves de CAP-8 no painel.

| Métrica | Banda | O que este épico faz para caber |
| --- | --- | --- |
| OKR-1 — blueprint em 24 h | Passable ≥ 85%, Good ≥ 95% | a fila ordena pelo evento mais antigo, a pílula vermelha é o único alarme e o upload vive no papel do pedido, sem uma segunda navegação |
| OKR-2 — livro em 48 h | Passable ≥ 85%, Good ≥ 95% | o filtro `criacao_livro_pendente` e o envio dos três formatos no mesmo fluxo |
| OKR-3 — prazos do mês | Passable ≥ 80%, Good ≥ 92% | as mesmas duas superfícies; nenhum atraso marcado à mão |
| OKR-5 — atraso visto antes da reclamação | Passable ≥ 80%, Good ≥ 95% | `avisos_atraso_vistos` no papel, pílula de prazo na fila e filtro de prazo |

| Invariante | Onde este épico a impõe |
| --- | --- |
| INV-4 — autoridade do admin | layout do painel, RPCs de admin e `acessos_negados` (AD-24, AD-31) |
| INV-6 e INV-7 — trilíngue | chaves `admin.*` em `lib/i18n`, nenhuma string solta (AD-13 herdada) |
| INV-11 e INV-12 — atrasos por data | `app.pedidos_operacao` calcula os intervalos de atraso (AD-25) |
| INV-13 — prazos sem marcação | nenhuma coluna de atraso; a data-limite é derivada (AD-25, AD-29) |
| INV-14 e INV-15 — publicação só por upload | `app.arquivo_registar` é o único caminho; não existe RPC de "marcar publicado" (AD-28) |
| INV-16 e INV-17 — 50 MB e extensões | limite do bucket, `autorizar` e a revalidação do objeto (AD-28) |
| E05-REQ-53 a E05-REQ-58, E05-REQ-75 a E05-REQ-80 — relatório e reclamação | `relatorio_mensal`, `reclamacoes_pedido`, `app.reclamacao_anotar` e os três fusos chamados por nome (AD-32, AD-35, AD-36) |

| Decisão herdada | O que obriga neste épico |
| --- | --- |
| AD-1 — um monolito modular | o painel é mais um módulo de `app/`; nada de API ou worker próprio |
| AD-2 — o Postgres é dono do estado | nenhuma transição em Route Handler, cache ou Server Action fora de RPC; a anotação da reclamação é uma RPC (AD-35) |
| AD-3 — a situação é derivada | a fila lê uma vista; não existe coluna de situação |
| AD-4 — os prazos decorrem de datas | os três atrasos são intervalos calculados, nunca campos |
| AD-5 — RLS em todas as tabelas | as políticas de admin de `arquivos`, `revisoes`, `notificacoes` e `avisos_atraso_vistos` |
| AD-7 — o papel é uma linha | `app.e_admin()`, o admin semeado e o registro de acesso negado |
| AD-8 — bucket privado por pedido | o caminho `{pedido_id}/{blueprint\|livro}/` e os limites do bucket |
| AD-9 — upload por URL assinada | `lib/upload/autorizar` e a revalidação em `app.arquivo_registar` |
| AD-11 — outbox e webhook no servidor | a linha de `notificacoes` na transação e o dispatcher com 10 s |
| AD-12 — avisos de publicação só no painel | publicar não chama o n8n |
| AD-17 — os OKRs saem de datas | `arquivos.criado_em`, `avisos_atraso_vistos` e `relatorio_mensal` |
| AD-19 e AD-21 — total congelado e entrega manual | o papel lê o valor gravado; cada item tem estado e prazo |
| AD-22 e AD-23 — consulta e catálogo | superfícies próprias, fora da fila de pedidos |

**Duas correções ao que estava escrito.** O ticket, nas notas de 2026-12-09 e 2026-12-11, descreve onze valores de `situacao`. Este desenho mantém `situacao` como a etapa (oito valores) e expõe os três prazos em intervalos separados, porque o UX mostra o mesmo pedido em duas lentes ao mesmo tempo e uma coluna não carrega dois valores; os onze filtros continuam a existir como união em código. O nome `pedido_situacao`, usado no rascunho do `arch-epic` de E01, cede ao `app.pedidos_operacao` da AD-3. As duas correções estão em [Spine impact](#spine-impact-and-deferred).

## Codebase grounding

O repositório não tem aplicação: não há `package.json`, `app/`, `lib/` nem `supabase/`. E05 é desenhado contra os contratos escritos de E01 — a migração de fundação e as três histórias — porque E01 é construído primeiro. O que E01 deixa no checkout e este épico consome:

| Base deixada por E01 | Uso em E05 |
| --- | --- |
| `supabase/migrations/<ts>_fundacao.sql` | as catorze tabelas, as políticas de dono e admin, `app.e_admin()`, `pedido_itens_prazo`, o cron e a semente do catálogo |
| `lib/supabase/{client,server,admin}.ts` e `middleware.ts` | a sessão do admin, o guard do painel e o único ponto que importa a chave de serviço |
| `lib/dominio/pedido.ts` | as uniões `Estado` e `SecaoServico`; E05 acrescenta `Situacao` e `FiltroFila` |
| `lib/i18n/{pt,en,es}.ts` | o catálogo de chaves; E05 acrescenta o espaço `admin.*` |
| bucket `entregas` e `storage.objects` | o upload de blueprint e livro (AD-8) |
| bucket `comprovantes` e a tabela `comprovantes` | o comprovante que o cliente anexa em E01; E05 lê e mostra, nunca escreve (AD-34) |
| `pedidos`, `pedido_itens`, `consultas`, `notificacoes`, `pedido_eventos`, `servicos` | escrita por RPC de admin (AD-2) |
| `respostas` (vazia até E02), `revisoes` (vazia até E03), `arquivos`, `avisos_atraso_vistos` | leitura pelo painel; E05 fixa as colunas que lê |

Chaves do `.env.local` que este épico usa, só por nome: `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO`, `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO`, `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO`, `N8N_HEADER_AUTH`, `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`, esta última só no dispatcher e na criação de administrador. Nenhum valor aparece em documento, log ou prova.

**Lacunas que este épico não pode tapar sozinho.** O painel mostra o e-mail do cliente e o dispatcher envia o WhatsApp, mas `profiles` não tem `email` nem `telefone` no desenho de E01. O guia de produto é explícito: o cliente informa nome, sobrenome, WhatsApp, e-mail e senha, e quem entra com Google completa nome, sobrenome e WhatsApp em `/completar-cadastro` (brief, secção Cadastro e pagamento). A história S1 de E01 perdeu os campos, a correção entrou no ticket (E01-REQ-43 a E01-REQ-47) e no `arch-epic` de E01, e a S1 está refinada com eles: `profiles.telefone` e `profiles.email` passam a ser `not null` e o guard nunca deixa o painel ler um telefone vazio (SP-2, fechado). O mesmo vale para o comprovante, que agora nasce em E01 e não aqui (AD-34, SP-8). O `arch-epic` de E01 promete catorze tabelas mas lista treze objetos e omite `respostas`, `arquivos`, `revisoes`, `avisos_atraso_vistos` e `acessos_negados`, que a história S1 diz criar. As duas coisas estão em SP-2 e SP-3, já emendadas nos documentos de E01.

## Story seam contracts

Escopo antes das histórias: o épico não está cortado no `tickets.toml`. Estas são as costuras que valem entre histórias de E05 e entre E05 e os épicos seguintes.

| Costura | Forma | Recusa com | Herda |
| --- | --- | --- | --- |
| `app.pedido_confirmar_pagamento(pedido_id)` | devolve `{estado, notificacao_id}`; grava estado, data, evento e outbox na mesma transação; idempotente | `nao_admin`, `estado_invalido` | E05 |
| `app.notificacao_reenviar(notificacao_id)` | devolve `{estado}`; repõe a linha em `pendente` e incrementa nada | `nao_admin`, `notificacao_nao_falhou` | E05 |
| `app.arquivo_registar(pedido_id, tipo, formato, caminho, nome_original, tamanho_bytes)` | devolve `{arquivo_id, publicado, estado_pedido}` | `nao_admin`, `extensao`, `objeto_ausente`, `tamanho_divergente`, `apos_aprovacao` | E03, E04 |
| `app.item_entregar(item_id)` | devolve `{estado_pedido}` | `nao_admin`, `estado_invalido`, `item_entregue` | E05 |
| `app.pedido_fechar(pedido_id)` e `app.blueprint_publicado(pedido_id)` | internos; `pedido_fechar` devolve `{estado}`; `blueprint_publicado` é o ponto que E03 substitui e hoje não grava nada | — | E03 |
| `app.consulta_atender(consulta_id)` | devolve `{estado}`; grava `atendida_em` e não chama o n8n | `nao_admin`, `consulta_fechada` | E05 |
| `app.servico_criar/editar/alternar/apagar(...)` | devolvem `{servico_id}` ou `{estado}`; `apagar` devolve `em_uso` com as contagens | `nao_admin`, `secao_preco`, `nome_repetido`, `em_uso` | E05 |
| `app.admin_registar(user_id, nome)` e `app.admin_desativar(user_id)` | devolvem `{estado}` | `nao_admin`, `auto_desativacao`, `ultimo_admin` | E05 |
| `app.senha_alterada()` | devolve `{senha_trocada_em}`; chamada depois de `auth.updateUser` | `nao_admin` | E05 |
| `app.aviso_atraso_registar(pedido_id, tipo)` | `void`; idempotente pela chave primária; ignora pedido sem atraso | `nao_admin` | E05 |
| `app.reclamacao_anotar(pedido_id, mes, reclamou, dia_mensagem)` | devolve `{reclamacao_id, atualizado_em, autor_nome}`; inserção ou alteração da linha do par `(pedido_id, mes)`, com autor e `atualizado_em`; idempotência sobre a mesma escolha e o mesmo dia | `nao_admin`, `escolha_obrigatoria`, `dia_futuro`, `pedido_fora_do_mes` | E05 |
| `lib/upload/autorizar(pedido_id, tipo, formato, tamanho, nome)` | devolve `{caminho, token}` para `storage.uploadToSignedUrl` | `extensao`, `ficheiro_grande`, `estado_invalido` | E03, E04 |
| `lib/n8n/dispatcher.enviar(notificacao_id)` | servidor apenas; devolve `{estado, erro}`; `POST` com 10 s | — | E05 |
| `app.pedidos_operacao`, `app.fila_contagens`, `relatorio_mensal` | vistas com `security_invoker`; `relatorio_mensal` fecha o mês em `America/Sao_Paulo` (AD-36) | — | E05 |
| `app.conversas`, `app.conversas_mensagens` (E06) | a E05 cabe só a leitura, dentro de `relatorio_mensal`, como segunda fonte do OKR-5 (AD-36); a escrita é toda de E06 | E06 |
| `respostas(pedido_id, pergunta_numero, texto)` | leitura do painel | — | escrita de E02 |
| `revisoes(pedido_id, atendida_em)` | leitura do painel; o resto da tabela é de E03 | — | escrita de E03 |

O payload é o contrato que o spine deixou em aberto. O dispatcher envia sempre a mesma forma, com os campos do fluxo e mais nenhum:

```json
{
  "fluxo": "envio_acesso",
  "pedido": { "id": "uuid", "numero": 137 },
  "cliente": { "nome": "Marina Prado", "email": "marina.prado@gmail.com", "telefone": "+5511987654321" },
  "link": "https://editora.example/pedido/137",
  "total_centavos": 34190,
  "servicos": ["Capa", "ISBN"]
}
```

`cliente.telefone` é o WhatsApp que o cliente deu no cadastro, em E.164, e acompanha os três fluxos; é para esse número que o n8n envia. `fluxo` vale `aviso_pagamento`, `envio_acesso` ou `consulta`. `link` acompanha `aviso_pagamento` e `envio_acesso`; `total_centavos` acompanha `aviso_pagamento`; `servicos` acompanha `consulta`. O texto da mensagem não viaja: vive no fluxo do n8n, e mudá-lo não exige deploy. O corpo nunca leva o valor do header, o comprovante nem resposta do cliente.

Os erros que a interface traduz são códigos, não mensagens: `lib/dominio/erros.ts` mapeia cada código para uma chave de `lib/i18n`. Nenhuma `message` da base chega à tela.

## Data schema and migrations

Uma migração aditiva, `supabase/migrations/<ts>_operacao.sql`, aplicada por `supabase db push`. Não altera a migração de E01, não cria tabelas que E01 já cria e não tem `down`: o caminho é para a frente e `supabase db reset` prova o esquema do zero (AD-18).

| Ordem | Objeto | O que fica aqui |
| --- | --- | --- |
| 1 | `admins` | `+ senha_trocada_em timestamptz`, `+ criado_por uuid references auth.users` |
| 2 | `notificacoes` | `+ enviado_em timestamptz`; chave única `(origem_tipo, origem_id, fluxo)`; índice parcial em `estado = 'falhou'` |
| 3 | `storage.buckets` | `insert … on conflict do nothing` de `entregas` e de `comprovantes`. Primeiro, porque `storage.objects.bucket_id` tem chave estrangeira para `storage.buckets`: a política da linha seguinte não pode existir sem o bucket |
| 4 | `storage.objects` | políticas de `entregas`: `insert` para admin em `{pedido_id}/…`, `select` do dono pelo primeiro segmento, `select` do admin; nenhuma escrita de cliente. Políticas de `comprovantes`: `insert` do dono em `{pedido_id}/comprovante/…`, `select` do dono e do admin; nenhuma escrita de admin, porque o comprovante é prova do cliente (AD-34) |
| 5 | vista `app.pedidos_operacao` | uma linha por pedido; `security_invoker = true` |
| 6 | vista `app.fila_contagens` | uma linha com as onze contagens, `security_invoker = true` |
| 7 | tabela `reclamacoes_pedido` | uma linha por pedido e mês, com a escolha, o dia da mensagem, o autor e `atualizado_em`; RLS de admin e escrita só por `app.reclamacao_anotar` (AD-35) |
| 8 | vista `relatorio_mensal` | uma linha por mês com numerador e denominador de OKR-1 a OKR-5, o mês fechado em `America/Sao_Paulo` e o confronto com `reclamacoes_pedido` (AD-32, AD-36) |
| 9 | funções | as funções da tabela de costuras, `app.pedido_fechar`, `app.blueprint_publicado` e `app.reclamacao_anotar` |
| 10 | permissões | `revoke all on … from anon`; `grant execute … to authenticated`; as vistas restritas a `authenticated`; `reclamacoes_pedido` sem `insert`, `update` nem `delete` para `authenticated` nem para `anon` |

`arquivos` e `avisos_atraso_vistos` nascem em E01. Este épico fixa as colunas que lê e escreve; E01 tem de as criar como aqui, e um desvio corrige-se por migração aditiva de E05 (SP-3).

| Tabela | Colunas que este épico exige | Regra |
| --- | --- | --- |
| `arquivos` | `id`, `pedido_id`, `tipo` (`blueprint` ou `livro`), `formato` (`pdf`, `epub`, `docx`), `caminho` único, `nome_original`, `tamanho_bytes` (1 a 50 000 000), `criado_em`, `criado_por` | imutável; sem `publicado_em`: publicado é derivado (AD-28) |
| `avisos_atraso_vistos` | `pedido_id`, `tipo` (`blueprint`, `livro`, `servico`), `visto_em`, `visto_por`; chave primária `(pedido_id, tipo)` | idempotente (AD-32) |
| `comprovantes` | `id`, `pedido_id`, `caminho` único, `nome_original`, `tamanho_bytes` (1 a 10 000 000), `enviado_em`, `enviado_por` | imutável; o mais recente do pedido é o que a vista mostra; nenhuma coluna diz "conferido" (AD-34) |
| `reclamacoes_pedido` | `id`, `pedido_id`, `mes` (`date`, o primeiro dia do mês de São Paulo), `reclamou` (`boolean`), `dia_mensagem` (`date`), `anotado_por`, `atualizado_em` | a linha é a última anotação: a RPC faz `insert … on conflict (pedido_id, mes) do update`, `atualizado_por` é o próprio `anotado_por` (AD-35) |
| `revisoes` | `pedido_id`, `atendida_em` | o resto é de E03 |
| `respostas` | `pedido_id`, `pergunta_numero`, `texto` | escrita só por E02 |

### A ordem de deploy

`supabase db reset` e `supabase db push` não são o mesmo caminho: o `reset` prova que as migrações criam o esquema do zero, o `push` aplica só as pendentes num banco que já tem dados. Um esquema que passa no `reset` pode falhar no `push` por três motivos — objeto que já existe, dependência de um seed, ou ordem de deploy entre o banco e a aplicação. A ordem abaixo fecha os três. Cada passo tem um teste que falha cedo se o passo anterior não aconteceu.

| Passo | Momento | O quê | Falha se | Prova |
| --- | --- | --- | --- | --- |
| 1 | local | `supabase db reset` com a migração de E01 e a de E05 | qualquer objeto não nascer de migração | esquema, políticas, vistas, `pg_cron` e os dois buckets criados só por migrações; o seed corre depois |
| 2 | antes do merge | `supabase db push --dry-run` contra o banco do projeto | divergência entre o histórico local e o remoto | lista de migrações pendentes igual em `database/migrations` e na tabela `supabase_migrations.schema_migrations` |
| 3 | no deploy | `supabase db push` de E05 **antes** do deploy da aplicação | `relation "app.pedidos_operacao" does not exist` | o deploy da aplicação só arranca com o comando de migração a sair com código 0 |
| 4 | no deploy | deploy da aplicação | `lib/upload/autorizar`, `lib/n8n` e `app/(admin)` a chamar funções que não existem | /admin responde e a fila lê a vista com dados |
| 5 | depois do deploy | o bucket `comprovantes` já existe desde o passo 1; os `allowedMimeTypes` e o limite de 10 MB são os da linha 3 | um MIME não declarado a entrar | `GET /storage/v1/bucket/comprovantes` sem a chave `public` ligada |

**Por que o banco vem antes da aplicação.** A aplicação chama RPCs novas (`app.arquivo_registar`, `app.pedido_confirmar_pagamento`, `app.aviso_atraso_registar`) que só existem depois do passo 3, e o guard do painel lê `admins.senha_trocada_em`. Uma aplicação nova contra um banco antigo dá erro em toda a escrita do painel; um banco novo com uma aplicação antiga não dá erro, porque nada da aplicação antiga usa os objetos novos. Quando a ordem tem de inverter para uma janela de manutenção, a aplicação sobe atrás de uma flag que abre o painel só depois do passo 3.

**Idempotência obrigatória.** A migração usa `create or replace function`, `create or replace view` e `add column if not exists` em tudo o que pode já existir do lado de E01, e `insert … on conflict do nothing` para os buckets. Repetir o `push` depois de uma correção não pode falhar.

**O seed não faz parte da migração.** O catálogo, o admin semeado e o `PRECO_CENTAVOS` entram por `supabase/seed.ts`, que só corre com `db reset` ou à mão. Um `push` num banco com dados não pode repor o catálogo por cima do que a editora editou no painel (AD-30). É por isso que o passo 1 prova o seed e o passo 3 não o corre.

**Os dois buckets nascem por migração.** `entregas` e `comprovantes` são criados em SQL (`storage.buckets`), não no dashboard, para que o `reset` e o `push` vejam o mesmo estado. Os limites de tamanho e MIME usam `least()`/listas que a linha 3 fixa, porque um bucket criado com limite maior do que o das políticas não falha alto: aceita o arquivo e o painel só descobre na revalidação.

Índices que esta migração garante, criando-os só se E01 os não trouxer: `arquivos (pedido_id, tipo, criado_em desc)`, `pedidos (estado)`, `pedido_itens (pedido_id)`, `revisoes (pedido_id) where atendida_em is null`. Com 500 pedidos e 30 por mês, qualquer plano cumpre o P95 de 1,5 s sem materialização.

| Coluna de `app.pedidos_operacao` | Regra |
| --- | --- |
| `pedido_id`, `numero`, `cliente_user_id`, `cliente_nome`, `cliente_email` | do pedido e do perfil |
| `estado` | o estado armazenado, sem tradução |
| `situacao` | a etapa por `case`: `pendente_pagamento`, `cancelado`, `pagamento_realizado`, `em_preenchimento` (`confirmado` ou `respondendo`), `formulario_enviado` (`aguardando_blueprint` ou `em_revisao` sem revisão aberta), `revisao` (`em_revisao` com revisão aberta), `criacao_livro_pendente` (`aprovado`), `livro_concluido` (`concluido`) |
| `valor_total_centavos`, `inclui_criacao` | o que ficou gravado na criação |
| `pagamento_confirmado_em`, `respostas_enviadas_em`, `aprovado_em`, `livro_publicado_em` | as datas de marco |
| `ultimo_evento_em` | o maior entre as datas de marco e o `entregue_em` mais recente dos itens; ordena a fila |
| `blueprint_criado_em` | `max(arquivos.criado_em)` do tipo `blueprint` |
| `blueprint_atraso_ha`, `livro_atraso_ha`, `servico_atraso_ha` | intervalo desde o limite, nulo quando não há atraso (AD-4) |
| `servico_atraso_item_id`, `servico_atraso_item_nome` | o item vencido mais antigo, por junção lateral com `pedido_itens_prazo` |
| `notificacao_id`, `notificacao_fluxo`, `notificacao_estado` | a notificação mais recente do pedido, para a pílula "enviado · na fila · falhou" |
| `comprovante_caminho`, `comprovante_nome`, `comprovante_tamanho_bytes`, `comprovante_enviado_em` | o comprovante mais recente do pedido, de `comprovantes`; nulos quando o cliente não anexou (AD-34) |

```mermaid
erDiagram
  PEDIDOS ||--o{ ARQUIVOS : publica
  PEDIDOS ||--o{ NOTIFICACOES : dispara
  PEDIDOS ||--o{ AVISOS_ATRASO_VISTOS : avisa
  PEDIDOS ||--o{ REVISOES : le
  PEDIDOS ||--o{ RESPOSTAS : le
  PEDIDOS ||--o{ PEDIDO_ITENS : entrega
  PEDIDOS ||--o{ COMPROVANTES : anexa
  ADMINS ||--o{ AVISOS_ATRASO_VISTOS : ve
```

## Component and state flows

```mermaid
sequenceDiagram
  actor A as Admin
  participant UI as Painel (Server Action)
  participant DB as Postgres (RPC)
  participant D as Dispatcher
  participant N as n8n
  A->>UI: «Confirmar pagamento»
  UI->>DB: app.pedido_confirmar_pagamento(id)
  DB->>DB: estado, data, evento e outbox (1 transação)
  DB-->>UI: {estado, notificacao_id}
  UI->>D: enviar(notificacao_id)
  D->>N: POST com Header-Auth-Editora-Lus (10 s)
  N-->>D: 2xx, corpo ignorado
  D->>DB: enviado_em = now()
  UI-->>A: «pagamento confirmado às 09:24»
  alt O n8n falha ou estoura os 10 s
    D->>DB: estado = falhou, erro
    UI-->>A: «aviso ao cliente falhou · reenviar»
  end
```

O pedido fica confirmado nos dois ramos: a falha do aviso não reverte o pagamento (AD-26). Dois admins a confirmar ao mesmo tempo passam por `update … where estado = 'em_analise' returning`; o segundo recebe `estado_invalido` e não cria uma segunda notificação.

```mermaid
sequenceDiagram
  actor A as Admin
  participant UI as Painel
  participant U as lib/upload/autorizar
  participant S as Storage (entregas)
  participant DB as app.arquivo_registar
  participant API as Supabase Storage API
  A->>UI: escolhe o arquivo
  UI->>U: autorizar(pedido, tipo, formato, tamanho, nome)
  U->>DB: confirma admin e estado do pedido
  U->>API: POST /storage/v1/object/upload/sign/entregas/… (Bearer com a sessão do admin)
  API-->>U: {url assinada, token}
  U-->>UI: {caminho, token}
  UI->>API: PUT {caminho}?token=…, sem header Authorization (direto, até 50 MB)
  UI->>DB: registar(pedido, tipo, formato, caminho, nome, tamanho)
  DB->>S: lê storage.objects (tamanho e tipo)
  DB->>DB: grava arquivo, publica, fecha o pedido se couber
  DB-->>UI: {arquivo_id, publicado, estado_pedido}
```

Se o `PUT` correr e o registro falhar, o objeto fica órfão e a varredura diária o exclui ao fim de 24 h (AD-9). Se o objeto não existir, o registro recusa com `objeto_ausente` e nenhuma linha nasce.

| Passo de publicação | Blueprint | Livro |
| --- | --- | --- |
| Formatos aceitos | só `pdf` | `pdf`, `epub` e `docx` |
| Quando publica | sempre que registra; a versão publicada é a mais recente | quando os três formatos existem |
| Muda no pedido | nada no estado; `arquivos.criado_em` conta o prazo | `livro_publicado_em` e, quando nada resta, `concluido` |
| Recusa | depois de `aprovado` | fora de `aprovado` |

```mermaid
stateDiagram-v2
  [*] --> pendente
  pendente --> enviado: 2xx em 10 s
  pendente --> falhou: erro, 4xx/5xx ou tempo esgotado
  falhou --> pendente: «reenviar»
  enviado --> [*]
```

Uma linha `pendente` com mais de 10 minutos não é retentada sozinha: a pílula passa a "na fila · reenviar" e o admin decide. Não há cron de envio, porque não há worker (AD-1).

| Transição do pedido | Entra por | RPC |
| --- | --- | --- |
| `em_analise → confirmado` | admin confirma o pagamento | `app.pedido_confirmar_pagamento` |
| `confirmado`, `respondendo`, `aguardando_blueprint`, `em_revisao`, `aprovado` → `concluido` | livro publicado e zero itens por entregar | `app.pedido_fechar` |
| `aguardando_blueprint` ou `em_revisao` (sem revisão aberta) → `formulario_enviado` | derivado na vista, não é transição | — |
| `aprovado` sem livro → `criacao_livro_pendente` | derivado na vista | — |

## AI and probabilistic boundaries

Não aplicável. Este épico não introduz LLM, RAG, agente ou modelo: a fila, os prazos, a publicação e o envio ao n8n são determinísticos e verificados na base de dados. Não há dependência metrada por pedido, logo não há teto de custo a fixar além do envelope do spine.

## Invariants and decisions

### AD-24 — O painel lê vistas e escreve só por RPC de admin
- **Binds:** E05
- **Prevents:** escrita direta do browser numa tabela de operação; duas verificações de papel diferentes; mensagem da base a chegar à tela.
- **Rule:** As rotas vivem em `app/(admin)/`. O layout do painel verifica `app.e_admin()` antes de renderizar dados. Toda a escrita é uma RPC `SECURITY DEFINER` que reconfirma `app.e_admin()` e falha com um código fixo. `lib/dominio/erros.ts` traduz o código. Nenhum Server Component lê com a chave de serviço.
- **Why:** INV-4; a RLS é a última linha e o guard do layout é a primeira.

### AD-25 — Uma vista de operação, uma etapa por pedido e três prazos à parte
- **Binds:** E05, E02, E03, E04
- **Prevents:** dois filtros para a mesma coisa; contagens que somam o mesmo pedido duas vezes; prazo marcado à mão; nome de vista diferente por épico.
- **Rule:** `app.pedidos_operacao` devolve uma linha por pedido com `situacao` (uma de oito etapas), `ultimo_evento_em` e três intervalos nulos quando não há atraso. O item vencido mais antigo vem em `servico_atraso_item_id` e `servico_atraso_item_nome`. Nenhuma coluna guarda atraso. Os onze filtros são a união `FiltroFila` de `lib/dominio/pedido.ts`, traduzida em `where` sobre a vista. As contagens vêm de `app.fila_contagens`.
- **Why:** AD-3 e AD-4; o UX mostra o mesmo pedido na etapa e no prazo ao mesmo tempo.

### AD-26 — A confirmação grava o fato e a outbox na mesma transação
- **Binds:** E05
- **Prevents:** link perdido quando o pedido é confirmado; chamada dupla ao n8n; estado revertido pela falha do WhatsApp; segundo deployable.
- **Rule:** `app.pedido_confirmar_pagamento` grava `estado = 'confirmado'`, `pagamento_confirmado_em`, uma linha de `pedido_eventos` e a linha de `notificacoes` do fluxo `envio_acesso`, na mesma transação, com chave única por origem e fluxo. A Server Action chama o dispatcher depois do commit. O dispatcher lê e marca a linha com o cliente de serviço, que é o segundo ponto autorizado pela AD-11. O dispatcher marca `enviado` ou `falhou` com `erro`. Não há retentativa automática: a linha `pendente` com mais de 10 minutos pede "reenviar". Reenviar repõe a linha em `pendente` e não cria outra.
- **Why:** AD-11 e R-5; uma falha do n8n não desfaz um pagamento.

### AD-27 — O payload dos três fluxos é fixo e não leva segredo
- **Binds:** E05
- **Prevents:** o n8n a receber texto de rascunho; credencial em corpo ou log; payload diferente por fluxo.
- **Rule:** O dispatcher faz `POST` JSON à URL completa de `N8N_WEBHOOK_*` do fluxo, com o header `Header-Auth-Editora-Lus` e o valor de `N8N_HEADER_AUTH`. O corpo tem `fluxo`, `pedido`, `cliente` e só os campos do fluxo. `cliente.telefone` vai sempre, em E.164, lido de `profiles.telefone`; o fluxo não procura o número. O corpo não leva o valor do header, o comprovante nem resposta do cliente. O dispatcher ignora o corpo da resposta e nunca registra o header.
- **Why:** o fluxo do n8n é a única fonte do texto da mensagem.

### AD-28 — O upload é assinado e a publicação deriva do objeto registrado
- **Binds:** E05, E03, E04
- **Prevents:** arquivo de 50 MB a passar pelo servidor; publicação marcada à mão; blueprint excluído do histórico; pedido fechado com o livro incompleto.
- **Rule:** `lib/upload/autorizar` valida extensão e tamanho e devolve `{caminho, token}` para `{pedido_id}/{tipo}/{uuid}.{ext}`. O token vem de `supabase.storage.from('entregas').createSignedUploadUrl(caminho)`, chamado no servidor com um cliente criado a partir da **sessão do admin**, não da chave de serviço: `@supabase/supabase-js` pede ao Storage a URL assinada em `POST /storage/v1/object/upload/sign/entregas/…` com o token de acesso do admin no header, e o Storage aplica a política `insert` de `storage.objects`, que só aceita admin e só no caminho do pedido. A chave de serviço não entra no upload e nenhuma política de escrita de cliente existe em `entregas`. O `PUT` do browser leva o token na URL e **não** leva o header `Authorization`: quem assina é a política, quem obedece é o token. `app.arquivo_registar` relê o objeto em `storage.objects` antes de gravar em `arquivos` e só aceita `caminho` que comece em `{pedido_id}/{tipo}/` do mesmo pedido. O blueprint aceita só `pdf`, recusa depois da aprovação e a versão publicada é a mais recente. O livro publica quando os três formatos existem. Uma versão nova nunca exclui a anterior.
- **Why:** AD-8, AD-9 e INV-14 a INV-17; o objeto é a prova e a linha é o registro.
- **Verificação obrigatória no construtor:** `createSignedUploadUrl` só aceita `upsert` falso por omissão; ligá-lo permitiria substituir um objeto já registrado e partilhar o objeto que serve de prova. Um teste negativo confirma que um cliente sem sessão de admin recebe `extensao`/`nao_admin` e que a emissão direta da URL sem sessão devolve erro de política do Storage, e não 200.

### AD-29 — A entrega do serviço e o fecho do pedido são funções únicas
- **Binds:** E05
- **Prevents:** pedido concluído com serviço por entregar; item entregue duas vezes; data-limite escrita.
- **Rule:** `app.item_entregar` exige admin, exige pedido confirmado e não cancelado, recusa item já entregue, grava `entregue_em` e uma linha de `pedido_eventos`, e chama `app.pedido_fechar`. `app.pedido_fechar` passa o pedido a `concluido` quando `(not inclui_criacao or livro_publicado_em is not null)` e nenhum item resta `a_entregar`. A data-limite não é guardada: `pedido_itens_prazo` calcula-a de `pagamento_confirmado_em + prazo_horas`.
- **Why:** AD-21; `concluido` significa "nada pendente".

### AD-30 — O catálogo muda por RPC e a secção manda no preço
- **Binds:** E05
- **Prevents:** serviço da consulta a ganhar preço; preço excluído por uma edição; histórico reescrito; nome repetido na mesma secção.
- **Rule:** `app.servico_criar` e `app.servico_editar` exigem admin e validam `secao` e `valor_centavos`: `catalogo` exige preço positivo e `consulta` exige preço nulo. `(secao, nome_chave)` é único. As duas RPCs gravam `atualizado_em` e `atualizado_por`. `app.servico_alternar` liga e desliga. `app.servico_apagar` recusa quando o serviço tem linha em `pedido_itens` ou `consulta_itens` e devolve `em_uso`. Editar não toca em pedidos.
- **Why:** AD-23 e AD-19; o histórico do que foi vendido sobrevive à mudança do catálogo.

### AD-31 — O administrador nasce com senha provisória, porque não há e-mail
- **Binds:** E05
- **Prevents:** depender do OQ-2 para criar admins; convite que nunca chega; admin a desativar-se; painel sem administrador ativo.
- **Rule:** A Server Action cria o usuário pela Admin API com a chave de serviço, `email_confirm` ligado e uma senha provisória gerada no servidor. `app.admin_registar` grava a linha de `admins` com `criado_por` e `senha_trocada_em` nulo. A senha aparece uma vez ao admin que criou e não é guardada nem registrada. O novo admin troca a senha em `/admin/primeiro-acesso`; até lá, o guard redireciona todas as outras rotas do painel. `app.senha_alterada` grava `senha_trocada_em`. `app.admin_desativar` recusa a própria conta e recusa deixar zero admins ativos. O guard nega o painel a um admin inativo e regista a tentativa.
- **Why:** AD-7; o convite por e-mail depende do OQ-2, que continua parado.

### AD-32 — O primeiro aviso de atraso é um registro e o relatório é uma vista
- **Binds:** E05
- **Prevents:** OKR-5 medido por impressão de tela; aviso reescrito a cada abertura; relatório montado à mão.
- **Rule:** `app.aviso_atraso_registar` corre quando o admin abre o papel de um pedido atrasado, grava `(pedido_id, tipo, visto_em, visto_por)` com a chave primária que a torna idempotente, e não grava nada para pedido sem atraso. **`visto_em` não contradiz a AD-25:** a AD-25 proíbe coluna que guarde *a data-limite ou a duração* do atraso — o que a vista calcula e o que mudaria sozinho. `avisos_atraso_vistos` guarda *quando um admin abriu o papel*, que é um evento passado e imutável, irmão de `pedido_eventos`. O limite continua a nascer de `pagamento_confirmado_em + prazo_horas` (dias fixos de E03/E04) e da vista; `visto_em` não o recalcula e nenhum prazo é lido dali. A prova de INV-13 procura coluna de atraso nas tabelas de operação (`pedidos`, `pedido_itens`, `revisoes`), não nas tabelas de evento. `relatorio_mensal` devolve uma linha por mês com numerador e denominador de OKR-1 a OKR-5. O denominador de OKR-1 e OKR-2 inclui só pedidos cuja janela de 24 h ou 48 h fechou dentro do mês. O numerador de OKR-5 é o número de pedidos atrasados do mês; o denominador é esse número menos os pedidos reclamados no mês, por qualquer das duas fontes — a anotação manual de `reclamacoes_pedido` e a reclamação da plataforma de E06 (AD-35).
- **Why:** AD-17. A reclamação vive em `reclamacoes_pedido` desde 2026-12-13 (AD-35): o confronto mensal deixa de ser manual e sai da base de dados.
- **Substituído a 2026-12-13:** a frase que fechava o mês "em UTC" sai. `relatorio_mensal` passa a fechar cada mês em `America/Sao_Paulo`, e o que acontece à fronteira do mês vive em AD-36 (E05-REQ-79).
- **Ampliado a 2026-12-13:** o denominador de OKR-5 passa a ler `reclamacoes_pedido` e a tabela do relatório passa a mostrar o autor da anotação (E05-REQ-58, E05-REQ-78, E05-REQ-80).
- **Ampliado de novo a 2026-12-13, com E06:** o denominador de OKR-5 desconta também a reclamação que chega pelo suporte da plataforma — a conversa do tipo `reclamacao` de `app.conversas` (AD-37 do `arch-epic` de E06) com pedido referenciado, contada no mês da sua primeira mensagem em São Paulo (E05-REQ-77, E06-REQ-27). A anotação manual continua a ser a fonte `manual`; a plataforma é a fonte `plataforma`; a vista distingue-as pela etiqueta (AD-35, AD-36).

### AD-33 — A consulta atende-se no painel e reenvia-se pela mesma outbox
- **Binds:** E05
- **Prevents:** consulta tratada como pedido; segunda outbox; consulta a contar para OKR.
- **Rule:** `app.consulta_atender` exige admin e `estado = 'aberta'`, grava `atendida_em` e `estado = 'atendida'`, e não chama o n8n. O reenvio do aviso usa `app.notificacao_reenviar`. Nenhuma consulta entra em `app.pedidos_operacao` nem em `relatorio_mensal`.
- **Why:** AD-22; a consulta não tem valor e não é venda.

### AD-34 — O comprovante é do cliente, anexado em E01, e o painel só o mostra

- **Binds:** E01, E05
- **Prevents:** comprovante no corpo do webhook; bucket público para "facilitar"; admin a anexar prova em nome do cliente; dois comprovantes a disputar qual prova o pagamento; confirmação bloqueada por falta de anexo.
- **Rule:** O cliente anexa o comprovante no aviso de pagamento de E01 (E01-REQ-51 a E01-REQ-53) e o arquivo vai para o bucket privado `comprovantes`, no caminho `{pedido_id}/comprovante/{uuid}.{ext}`, por URL assinada emitida ao dono do pedido. E05 não escreve nesse bucket: lê a linha mais recente em `app.pedidos_operacao` e mostra `comprovante_nome`, `comprovante_tamanho_bytes` e `comprovante_enviado_em` no papel do pedido, com um link que o servidor resolve para uma URL assinada de curta duração. O comprovante não bloqueia a confirmação do pagamento: sem anexo, o painel mostra "sem comprovante · pedir" e a RPC `app.pedido_confirmar_pagamento` funciona igual. O arquivo nunca entra em `notificacoes.payload` (AD-27) e nunca é copiado para `entregas`.
- **Why:** o comprovante é prova do pagamento e o cliente é quem paga; guardá-lo no bucket privado mantém a INV-1 e a INV-3, e ler a linha da vista evita que o painel tenha de conhecer o esquema do bucket. Um anexo obrigatório travaria a confirmação de um Pix que a editora já viu no extrato — o extrato continua a ser a autoridade.

| Invariante | Prova antes do release |
| --- | --- |
| INV-4 | um cliente sem papel abre `/admin`; a linha em `acessos_negados` e o painel sem dados |
| INV-11 e INV-12 | datas deslocadas para 23h59, 24h01, 47h59 e 48h01; o intervalo aparece e some onde deve |
| INV-13 | nenhuma coluna de atraso em `information_schema`; o filtro muda com o relógio |
| INV-14 e INV-15 | nenhuma RPC marca publicado; `app.arquivo_registar` é o único caminho e o upload parcial não publica |
| INV-16 e INV-17 | 51 MB e `.doc` recusados no `autorizar`, no bucket e no registro |
| AD-26 | falha forçada do n8n deixa `falhou`, o pedido continua `confirmado` e o reenvio funciona |
| AD-27 | o corpo do `POST` não contém o header; nenhum log tem o valor de `N8N_HEADER_AUTH` |
| AD-35 | dois admins anotam o mesmo pedido e mês; fica uma linha, com o autor do último; `authenticated` sem `app.e_admin()` recebe `nao_admin` e não há `insert` direto |
| AD-35 (segunda fonte, E06) | reclamação de plataforma e anotação manual no mesmo pedido e mês: o denominador desconta uma vez, e `late_orders` traz as duas etiquetas; reclamação sem pedido referenciado não muda o denominador |
| AD-36 | um pedido publicado às 21h30 de 30/11 em Brasília conta em novembro, e às 21h30 de 31/12 conta em dezembro; a consulta com `TimeZone` do host em `UTC` dá o mesmo resultado |

### AD-35 — A reclamação é uma linha por pedido e mês, anotada por qualquer admin

- **Binds:** E05
- **Prevents:** reclamação a viver só no WhatsApp; quem anotou a esconder-se numa coluna sem autor; segunda anotação a concorrer com a primeira no mesmo pedido e mês; anotação a contar para um mês que não é o do relatório; representar "sem reclamação" por ausência de linha.
- **Rule:** A tabela `reclamacoes_pedido` guarda uma linha por `(pedido_id, mes)`, com a escolha em `reclamou` (`true` para "Reclamaram", `false` para "Sem reclamação"), `not null`, `dia_mensagem`, `anotado_por` e `atualizado_em`. As duas escolhas gravam linha: "sem reclamação" é um facto anotado, não a ausência de anotação. Qualquer admin com `ativo` anota; a RPC não restringe a um dono do pedido nem ao autor anterior. `app.reclamacao_anotar` é a única escrita: exige admin, exige `reclamou` não nulo, recusa `dia_mensagem` depois de hoje em São Paulo e recusa um `mes` em que o pedido não tem nenhum dos três atrasos, e faz `insert … on conflict (pedido_id, mes) do update`. `anotado_por` recebe o autor do último `insert` ou `update`, e a RPC devolve `autor_nome` para a linha mostrar "Reclamaram · 03/12 · Luís". A RLS de `reclamacoes_pedido` é a família de admin: leitura com `app.e_admin()`, nenhuma política de `insert`, `update` ou `delete`, porque a escrita só passa pela RPC `SECURITY DEFINER` (AD-24). A remoção de `pedidos` apaga as linhas por cascata. `relatorio_mensal.late_orders` lê a linha do mês e devolve `reclamou`, `dia_mensagem`, `autor_nome` e `atualizado_em`.
- **Why:** E05-REQ-78 e E05-REQ-80 pedem a autoria guardada e visível, que nenhuma tabela existente oferecia; a chave `(pedido_id, mes)` dá idempotência e nenhuma anotação cai no mês errado quando o relatório vira ao mesmo tempo.
- **Ampliado a 2026-12-13, com E06:** `reclamacoes_pedido` deixa de ser a origem única do denominador de OKR-5. As duas fontes somam-se por desconto, não por fusão: um pedido atrasado sai do denominador se a anotação manual do mês diz `reclamou = true` **ou** se existe conversa de reclamação da plataforma (tipo `reclamacao` em `app.conversas`, AD-37 do `arch-epic` de E06) com pedido referenciado e primeira mensagem dentro do mês. As fontes mantêm-se separadas, cada uma com a sua etiqueta em `late_orders`: `manual` para a linha de `reclamacoes_pedido`, com autor e dia; `plataforma` para a conversa de E06, com a data da primeira mensagem (E06-OQ-4, E06-REQ-27). Um pedido pode ter as duas etiquetas no mesmo mês; as duas contam uma vez só no denominador. Nada muda na tabela nem na RPC desta AD: a fonte manual vive exatamente como estava.

```sql
create table if not exists app.reclamacoes_pedido (
  id            uuid        primary key default gen_random_uuid(),
  pedido_id     uuid        not null references app.pedidos (id) on delete cascade,
  mes           date        not null,
  reclamou      boolean     not null,
  dia_mensagem  date,
  anotado_por   uuid        not null references auth.users (id),
  atualizado_em timestamptz not null default now(),
  constraint reclamacoes_pedido_mes_dia check (mes = date_trunc('month', mes)::date),
  constraint reclamacoes_pedido_dia_mensagem check (dia_mensagem is null or dia_mensagem >= mes),
  constraint reclamacoes_pedido_unica unique (pedido_id, mes)
);

alter table app.reclamacoes_pedido enable row level security;

create policy reclamacoes_pedido_admin_le on app.reclamacoes_pedido
  for select to authenticated using (app.e_admin());

create or replace function public.reclamacao_anotar(
  pedido_id     uuid,
  mes           date,
  reclamou      boolean,
  dia_mensagem  date default null
)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  autor uuid := auth.uid();
  linha app.reclamacoes_pedido;
begin
  if not app.e_admin() then
    return json_build_object('ok', false, 'codigo', 'nao_admin', 'chave_i18n', 'erros.nao_admin');
  end if;

  if reclamou is null then
    return json_build_object('ok', false, 'codigo', 'escolha_obrigatoria', 'chave_i18n', 'erros.escolha_obrigatoria');
  end if;

  if dia_mensagem is not null and dia_mensagem > hoje then
    return json_build_object('ok', false, 'codigo', 'dia_futuro', 'chave_i18n', 'erros.dia_futuro');
  end if;

  if mes <> date_trunc('month', mes)::date or not exists (
    select 1
      from app.pedidos_operacao p
     where p.pedido_id = pedido_id
       and p.mes_atraso = date_trunc('month', mes)::date
  ) then
    return json_build_object('ok', false, 'codigo', 'pedido_fora_do_mes', 'chave_i18n', 'erros.pedido_fora_do_mes');
  end if;

  insert into app.reclamacoes_pedido as r
    (pedido_id, mes, reclamou, dia_mensagem, anotado_por, atualizado_em)
  values
    (pedido_id, mes, reclamou, dia_mensagem, autor, now())
  on conflict (pedido_id, mes) do update
    set reclamou     = excluded.reclamou,
        dia_mensagem = excluded.dia_mensagem,
        anotado_por  = excluded.anotado_por,
        atualizado_em = excluded.atualizado_em
  returning r.* into linha;

  return json_build_object(
    'ok', true,
    'reclamacao_id', linha.id,
    'atualizado_em', linha.atualizado_em,
    'autor_nome', (select nome from app.profiles where user_id = linha.anotado_por)
  );
end;
$$;

revoke all on function public.reclamacao_anotar(uuid, date, boolean, date) from public, anon;
grant execute on function public.reclamacao_anotar(uuid, date, boolean, date) to authenticated;
```

A decisão de desenho que a RPC leva: o mês não vem do browser. `app.reclamacao_anotar` recalcula o mês do atraso pela mesma expressão de `relatorio_mensal` (AD-36) e recusa um par que a vista não serve, para a linha não nascer num mês onde a tabela de atrasos não a mostra.

Também a decisão que fica de fora: a "memória do que ouviu" do `complaint-dialog` não ganha coluna. O UX desenha esse campo desligado, com a marca "não guardado", e E05-REQ-76 só pede a escolha, o dia e o autor. Guardar texto livre de cliente exigiria o expurgo de 90 dias de INV-8 e uma chave de idioma de retenção; fica como passo de `bmad-build` recusado, com a nota em [Open questions](#open-questions).

### AD-36 — O mês do relatório é o mês de São Paulo e a fronteira é a do calendário local

- **Binds:** E05
- **Prevents:** o mês a ser lido em UTC, onde 00h a 03h de Brasília caem no dia anterior; 21h30 de 31/12 a contar em janeiro; relatório e tabela de atrasos a escolherem meses diferentes; fuso a depender do host do Postgres.
- **Rule:** `relatorio_mensal` calcula o mês de cada evento com `(<evento> at time zone 'America/Sao_Paulo')::date` truncado ao primeiro dia do mês, e nunca com `<evento>::date` nem com `current_setting('TimeZone')`. O fuso vive na função, escrito por nome. A fronteira é a meia-noite de Brasília: um evento às 21h30 de 30/11 em Brasília, que é 00h30 de 01/12 em UTC, conta em novembro. O mesmo `at time zone 'America/Sao_Paulo'` serve `relatorio_mensal`, `app.reclamacao_anotar` e a tabela de atrasos do mês, para a linha e a anotação nunca caírem em meses diferentes. O denominador de OKR-1 e OKR-2 conta só a janela que fechou dentro do mês de São Paulo: `respostas_enviadas_em + interval '24 hours'` ou `aprovado_em + interval '48 hours'` com o mesmo truncamento. `dia_mensagem` e o "hoje" da nota são o dia de São Paulo, para o admin ver hoje o que hoje é na editora. A linha de `relatorio_mensal` é `(mes, okr_1, okr_2, okr_3, okr_5, late_orders)`; cada `late_orders` traz `pedido_id`, `numero`, `tipo`, a primeira data de atraso em São Paulo e a anotação de AD-35.

A mesma emenda manda na leitura do mês da fonte de plataforma: a conversa nasce com a primeira mensagem na mesma transação (AD-37 do `arch-epic` de E06), logo `conversas.criado_em` é a data da reclamação, e o mês é o de São Paulo, truncado pela expressão da AD-36.

```sql
create or replace view public.relatorio_mensal
with (security_invoker = true)
as
with parametros as (
  select now() as agora
),
janelas as (
  select
    p.id,
    p.numero,
    date_trunc('month', (p.respostas_enviadas_em at time zone 'America/Sao_Paulo')::date)::date as mes_respostas,
    date_trunc('month', (p.respostas_enviadas_em + interval '24 hours') at time zone 'America/Sao_Paulo')::date as mes_janela_1,
    date_trunc('month', (p.aprovado_em at time zone 'America/Sao_Paulo')::date)::date as mes_aprovacao,
    date_trunc('month', (p.aprovado_em + interval '48 hours') at time zone 'America/Sao_Paulo')::date as mes_janela_2,
    p.respostas_enviadas_em + interval '24 hours' <= (select agora from parametros) as janela_1_fechou,
    p.aprovado_em is not null and p.aprovado_em + interval '48 hours' <= (select agora from parametros) as janela_2_fechou,
    exists (
      select 1 from app.arquivos a
       where a.pedido_id = p.id
         and a.tipo = 'blueprint'
         and a.criado_em <= p.respostas_enviadas_em + interval '24 hours'
    ) as okr_1,
    exists (
      select 1 from app.arquivos a
       where a.pedido_id = p.id
         and a.tipo = 'livro'
         and a.criado_em <= p.aprovado_em + interval '48 hours'
    ) as okr_2
  from app.pedidos p
  where p.respostas_enviadas_em is not null
),
por_okr as (
  select 'okr_1' as okr, mes_janela_1 as mes, count(*) filter (where okr_1) as numerador, count(*) as denominador
    from janelas where janela_1_fechou
  union all
  select 'okr_2', mes_janela_2, count(*) filter (where okr_2), count(*) from janelas where janela_2_fechou
  union all
  select 'okr_3', mes_janela_2, count(*) filter (where okr_1 and okr_2), count(*) from janelas where janela_1_fechou and janela_2_fechou
),
atrasos as (
  select distinct
         p.id as pedido_id,
         p.numero,
         'blueprint' as tipo,
         date_trunc('month', (p.respostas_enviadas_em at time zone 'America/Sao_Paulo')::date)::date as mes_atraso
    from app.pedidos p
   where p.respostas_enviadas_em is not null
     and p.respostas_enviadas_em + interval '24 hours' <= (select agora from parametros)
     and not exists (select 1 from app.arquivos a where a.pedido_id = p.id and a.tipo = 'blueprint')
  union
  select p.id, p.numero, 'livro',
         date_trunc('month', (p.aprovado_em at time zone 'America/Sao_Paulo')::date)::date
    from app.pedidos p
   where p.aprovado_em is not null
     and p.aprovado_em + interval '48 hours' <= (select agora from parametros)
     and not exists (select 1 from app.arquivos a where a.pedido_id = p.id and a.tipo = 'livro')
  union
  select pp.pedido_id, pp.numero, 'servico',
         date_trunc('month', (pp.data_limite at time zone 'America/Sao_Paulo')::date)::date
    from app.pedido_itens_prazo pp
   where pp.data_limite is not null
     and pp.entregue_em is null
     and pp.data_limite <= (select agora from parametros)
),
reclamacoes_plataforma as (
  select c.pedido_id,
         date_trunc('month', (c.criado_em at time zone 'America/Sao_Paulo')::date)::date as mes,
         min(c.criado_em) as reclamado_em,
         count(*) as conversas
    from app.conversas c
   where c.tipo = 'reclamacao'
     and c.pedido_id is not null
   group by c.pedido_id,
         date_trunc('month', (c.criado_em at time zone 'America/Sao_Paulo')::date)
),
okr_5 as (
  select atrasos.mes,
         count(distinct atrasos.pedido_id) as numerador,
         count(distinct atrasos.pedido_id) filter (
           where r.reclamou is distinct from true
             and not exists (
               select 1 from reclamacoes_plataforma rp
                where rp.pedido_id = atrasos.pedido_id
                  and rp.mes = atrasos.mes
             )
         ) as denominador
    from atrasos
    left join app.reclamacoes_pedido r
      on r.pedido_id = atrasos.pedido_id and r.mes = atrasos.mes
   group by atrasos.mes
)
select
  coalesce(por_okr.mes, okr_5.mes) as mes,
  (select json_build_object('numerador', numerador, 'denominador', denominador) from por_okr where okr = 'okr_1' and por_okr.mes = coalesce(por_okr.mes, okr_5.mes)) as okr_1,
  (select json_build_object('numerador', numerador, 'denominador', denominador) from por_okr where okr = 'okr_2' and por_okr.mes = coalesce(por_okr.mes, okr_5.mes)) as okr_2,
  (select json_build_object('numerador', numerador, 'denominador', denominador) from por_okr where okr = 'okr_3' and por_okr.mes = coalesce(por_okr.mes, okr_5.mes)) as okr_3,
  json_build_object('numerador', okr_5.numerador, 'denominador', okr_5.denominador) as okr_5,
  (select json_agg(json_build_object(
            'pedido_id', atrasos.pedido_id,
            'numero', atrasos.numero,
            'tipo', atrasos.tipo,
            'primeiro_atraso_em', atrasos.mes_atraso,
            'reclamou', r.reclamou,
            'dia_mensagem', r.dia_mensagem,
            'autor_nome', (
               select pr.nome from app.profiles pr where pr.user_id = r.anotado_por
            ),
            'atualizado_em', r.atualizado_em,
            'reclamacao_plataforma', case
               when rp.pedido_id is not null then json_build_object(
                 'reclamado_em', rp.reclamado_em,
                 'conversas', rp.conversas
               )
             end
          ) order by atrasos.numero, atrasos.tipo)
       from atrasos
       left join app.reclamacoes_pedido r
         on r.pedido_id = atrasos.pedido_id and r.mes = atrasos.mes
       left join reclamacoes_plataforma rp
         on rp.pedido_id = atrasos.pedido_id and rp.mes = atrasos.mes
      where atrasos.mes = coalesce(por_okr.mes, okr_5.mes)) as late_orders
  from por_okr
  full join okr_5 on okr_5.mes = por_okr.mes;
```

A forma do DDL é a desta secção: `create table if not exists`, `create policy` para a leitura, `create or replace function … security definer set search_path = ''` que reconfirma `app.e_admin()` e devolve `{ok, codigo, chave_i18n}`, e o `revoke`/`grant` do passo das permissões. O `create or replace view` de `relatorio_mensal` substitui a vista de mesmo nome da tabela de migração.

**Ampliado a 2026-12-13, com E06:** os campos de topo de `late_orders` mantêm-se como estavam, para a tela de E05 não mudar; a fonte de plataforma entra no objeto novo `reclamacao_plataforma`, nulo quando não existe, e o denominador de `okr_5` desconta o pedido reclamado por qualquer das duas fontes. A tabela do relatório mostra, por linha: a anotação manual como mostra hoje — «Reclamaram · 03/12 · Luís» — e, quando existe, a pílula da segunda fonte com a data da primeira mensagem da conversa, no mesmo estilo da etiqueta CONSULTA. As duas etiquetas nunca se fundem numa coluna só.

## Stack

Nenhuma dependência nova: `@supabase/supabase-js` e `@supabase/ssr` do [spine](../../../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md#stack) cobrem Storage, sessão e Admin API. A interface usa os tokens e componentes de [DESIGN.md](../../../ux-system-plataforma-pedidos/DESIGN.md); este épico não cria token nem família tipográfica.

## Spine impact and deferred

| ID | O que muda no `arch-spine` ou nos documentos vizinhos | Dono |
| --- | --- | --- |
| SP-1 | Fechado a 2026-12-13: as quatro referências a `pedido_situacao` saíram do `arch-epic` de E01, a vista `app.pedidos_operacao` passou a ser deste épico e a nota de conflito do ticket de E01 ficou fechada | Winston |
| SP-2 | Fechado a 2026-12-13: `profiles` ganha `nome`, `sobrenome`, `email` e `telefone` (E.164), todos `not null`, mais `cadastro_completo` e `app.perfil_completar`; o ticket ganha E01-REQ-43 a E01-REQ-47, a S1 cobre-os e o `ux-epic` e o `EXPERIENCE` de E01 desenham `/completar-cadastro` | Winston e Sally |
| SP-3 | Fechado a 2026-12-13: a tabela de objetos do `arch-epic` de E01 passou a dezasseis linhas e cria `arquivos`, `revisoes`, `respostas`, `avisos_atraso_vistos` e `acessos_negados` com as colunas desta secção | Winston |
| SP-4 | Fechado a 2026-12-13: o spine passou a dizer três pontos para a chave de serviço — link público, dispatcher e criação de administrador — todos por `lib/supabase/admin.ts`, e o `arch-epic` de E01 repete o mesmo | Winston |
| SP-5 | Fechado a 2026-12-13: a linha do catálogo saiu da tabela de decisões adiadas do spine | Winston |
| SP-6 | Fechado a 2026-12-13 pela Sofia: as duas notas antigas ficaram marcadas como substituídas e o ticket tem a decisão nova — oito estados guardados em `situacao` mais três intervalos de prazo, que compõem os onze filtros do painel. O critério «o filtro cobre os onze filtros» acompanha-a | Sofia |
| SP-7 | Fechado a 2026-12-13: a tabela de adiadas do spine passou a adiar só a configuração dos nós, e o Contract index diz que o payload está fechado neste documento | Winston |
| SP-8 | Fechado a 2026-12-13: o bucket `comprovantes` saiu do adiado do spine e ganhou a sua linha na tabela de buckets; o `arch-epic` e o ticket de E01 já trazem a tabela `comprovantes` e E01-REQ-51 a E01-REQ-53; o `ux-epic`/`EXPERIENCE` de E01 desenham o anexo | Sofia e Winston |
| SP-9 | Fechado a 2026-12-13: a linha "Entrega" do spine passou a fixar a ordem — `db reset` prova, `db push --dry-run` lista, `db push` aplica, banco antes da aplicação — e remete para "A ordem de deploy" aqui | Winston |
| SP-10 | Fechado a 2026-12-13: o spine **não** mudou para a anotação manual. A AD-17 (OKR-5 lido de `avisos_atraso_vistos`) continua verdadeira: a reclamação manual entra em `reclamacoes_pedido`, o numerador de OKR-5 segue a sair do registo de avisos e a vista continua a ser `relatorio_mensal`. A tabela vive numa migração de E05 e na secção da AD-35/AD-36. A convenção "Datas" do spine já fecha a apresentação em `America/Sao_Paulo` | Winston |
| SP-11 | A decidir a 2026-12-13, com E06: o spine continua **sem reescrita**, por instrução do dono do produto, mas quatro linhas dele ficaram atrás na passagem de E06 — o Contract index sem a linha «Suporte em plataforma», a Capability map sem E06, a frase «Catorze tabelas» (passam a dezasseis) e a AD-17, que não nomeia `app.conversas` entre as fontes do denominador de OKR-5. A emenda de E05 ficou toda neste documento; a revisão do spine é uma passagem própria | Winston |

Para o `bmad-build`, ficam em aberto e não se decidem aqui: a composição exata dos componentes de `app/(admin)/`, as chaves de `lib/i18n` de cada tela, os testes de componente da fila e o texto de cada diálogo.

## Open questions

_Fechadas na atualização de 2026-12-13; o que resta em aberto está em "Continua em aberto", no fim._

| Pergunta | Resposta | Onde ficou |
| --- | --- | --- |
| O número do WhatsApp no n8n | É dinâmico: muda com o cliente e nunca é fixo. Viaja em `cliente.telefone`, em E.164, lido de `profiles.telefone` no instante do envio; o fluxo não procura o número | AD-27, AD-26 |
| Quem anexa o comprovante | O cliente, no aviso de pagamento de E01 (E01-REQ-51 a E01-REQ-53). O bucket `comprovantes` sai do adiado e nasce por migração; E05 só lê e mostra | AD-34 |
| A reclamação do cliente | Chega por WhatsApp para o admin e é **anotada no relatório**: `reclamacoes_pedido`, uma linha por pedido e mês, escrita por `app.reclamacao_anotar` por qualquer admin e lida por `relatorio_mensal`. O numerador de OKR-5 continua a vir dos avisos de atraso; o denominador desconta os pedidos com `reclamou` | AD-32, AD-35 |
| Quem anota a reclamação | Qualquer admin ativo; o autor da última anotação fica em `anotado_por` e a linha mostra "Reclamaram · 03/12 · Luís". E05-REQ-78 e E05-REQ-80 | AD-35 |
| O mês do relatório | Fechado em 2026-12-13: `America/Sao_Paulo`, não UTC. A fronteira é a meia-noite de Brasília — 21h30 de 30/11 em Brasília conta em novembro | AD-32, AD-36 |
| O nome do campo no n8n | Fechado: `cliente.telefone`. Verificar com o Luís antes da primeira confirmação real que os nós leem o campo e não um número escrito no nó — é checagem de configuração, não decisão de arquitetura | AD-27, SP-7 |
| O corte em histórias | Sugestão para Sofia: quatro histórias — painel e confirmação; upload e entrega; administração (consultas, catálogo, administradores, perfil); relatório e avisos. Dono: Sofia. |

Continua em aberto:

- **O papel de editor de catálogo.** O UX levanta a hipótese de um admin que só edita o catálogo; é um papel novo no modelo, não uma tela. Dono: dono do produto, se a operação o pedir.
- **O texto livre da reclamação ("Memória do que ouviu").** Fica de fora de `reclamacoes_pedido`, como o UX o desenha. Guardá-lo exigiria uma regra de retenção (INV-8 cobre perfis, não texto de cliente) e uma chave de idioma. Dono: dono do produto, se a operação o pedir; nesse momento a coluna entra por migração aditiva e a retenção fica decidida.

