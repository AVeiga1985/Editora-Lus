---
title: "E01 — Entrar e pagar · desenho técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
status: draft
created: "2026-12-13"
updated: "2026-12-13"
parent: "plataforma-pedidos"
ticket: "_bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md"
sources:
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
companions: []
---

# E01 — Entrar e pagar · desenho técnico

## Table of Contents

- [Context and inherited spine](#context-and-inherited-spine)
- [Codebase grounding](#codebase-grounding)
- [Story seam contracts](#story-seam-contracts)
- [Data schema and migrations](#data-schema-and-migrations)
- [Component and state flows](#component-and-state-flows)
- [Invariants and decisions](#invariants-and-decisions)
- [Stack](#stack)
- [Spine impact and deferred](#spine-impact-and-deferred)
- [Open questions](#open-questions)

## Context and inherited spine

Ticket: [E01 — Entrar e pagar](_bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md). Spine: [Architecture Spine](_bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md). UX: [E01 UX](_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md).

O épico abre o produto e não tem épico antes dele: o projeto Supabase do produto está vazio, e esta é a primeira migração. Cobre CAP-1, CAP-2, CAP-7, CAP-8 e CAP-9, e responde por OKR-3 (≥ 80% dos pedidos com os prazos cumpridos) e OKR-4 (≥ 70% dos pagamentos confirmados que concluem o formulário), aqui só com o numerador: o denominador é de E02. Os invariantes INV-1 a INV-9 são provados neste épico, com os E02 a E05 herdam as políticas.

| Decisão herdada | O que obriga neste épico |
| --- | --- |
| AD-1 — um monolito modular | um só deploy Next.js; o domínio vive em `lib/dominio` e as RPCs em `supabase/migrations` |
| AD-2 — o Postgres é o dono do estado | nenhum estado de pedido em Route Handler, cookie ou cache do React; só a sessão do Supabase é transportada |
| AD-3 — a situação é derivada | a vista derivada de operação chama-se `app.pedidos_operacao` (AD-3 do `arch-spine`) e nasce no `arch-epic` de E05; não há coluna `situacao` e E01 não a cria |
| AD-5 — RLS em todas as tabelas | três famílias de política (dono, admin, anónimo) por `auth.uid()`; nenhuma tabela fica fora |
| AD-6 — o cliente escreve por RPC | a escrita do cliente passa por RPC `SECURITY DEFINER`, nunca por `insert` direto do browser |
| AD-7 — o papel de admin é uma linha | `admins` com `ativo`; a semente vem de `ADMIN_INITIAL_EMAIL` no `.env.local` |
| AD-13 — os textos vivem no código | as chaves de `lib/i18n` fecham aqui a forma; E02 a E05 acrescentam chaves, nunca estruturas |
| AD-16 — expurgo diário em SQL | das três funções agendadas, as duas que não dependem de storage ficam neste épico; a de storage fica em E04 |
| AD-18 — as migrações são o único caminho | o esquema nasce em `supabase/migrations/`, sem alterações no dashboard |
| AD-19 — o total congela na criação | `pedido_criar` e `pedido_simular` vivem aqui, com o fork do cliente em E01 |
| AD-20 — o cliente cancela antes do pagamento | `pedido_cancelar` nasce com a tabela `pedidos` |
| AD-22 — a consulta é um objeto próprio | as duas tabelas e a RPC nascem aqui; a fila de consultas é de E05 |
| AD-23 — o catálogo edita-se no painel | as tabelas e a semente nascem aqui; as RPCs de escrita são de E05 |

## Codebase grounding

O repositório não tem aplicação: o checkout só leva `doc/`, `_bmad/`, `_bmad-output/` e `.env.local`. Não há `package.json`, `app/`, `lib/` nem `supabase/`. Este épico cria tudo o que o spine desenhou e cada épico depois dele traz código, mas não traz estrutura.

| Base do spine | Estado no repositório | O que este épico tem de escrever |
| --- | --- | --- |
| `app/(cliente)/…`, `app/(admin)/…` | não existe | as rotas da entrada, do complemento e do perfil; o layout do painel fica para E05 |
| `lib/supabase/{client,server,admin}.ts` | não existe | os três clientes e o `middleware.ts` que renova a sessão |
| `lib/dominio/pedido.ts` | não existe | as uniões de estado e seção; E05 acrescenta a situação e a leitura da vista |
| `lib/i18n/{pt,en,es}.ts` | não existe | o catálogo com as chaves da entrada, do checkout, do Pix e da consulta |
| `supabase/migrations/` | não existe | a migração de base: tipos, tabelas, políticas, funções, vistas, cron e a semente |
| `e2e/` e `supabase/tests/rls.test.sql` | não existe | a suíte RLS do INV-1 a INV-4 e o E2E do caminho do dinheiro |

Ferramentas confirmadas no `.env.local`: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_JWT_SECRET`, `SUPABASE_BUCKET=entregas,comprovantes`, `PRECO_CENTAVOS=14790`, `ADMIN_INITIAL_EMAIL`, `ADMIN_INITIAL_PASSWORD`, `PIX_KEY`, `PIX_NOME`, `PIX_BANCO` e, para o dispatcher de E05, `N8N_BASE_URL`, `N8N_API_KEY`, `N8N_HEADER_AUTH` (o valor do header `Header-Auth-Editora-Lus`), os três URLs de webhook, incluindo `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO`, e `SUPABASE_SERVICE_ROLE_KEY`, que só a rota do link público (E04), o dispatcher da outbox (E05) e a criação de administrador (AD-31 de E05) importam, sempre por `lib/supabase/admin.ts`.

## Story seam contracts

Escopo antes das histórias: o épico cabe em órbita e não foi cortado em histórias no `tickets.toml`. Os contratos abaixo são as costuras que valem entre épicos, e a última coluna diz quem os herda.

| Costura | Forma | Fecha aqui para | Herda |
| --- | --- | --- | --- |
| `app.pedido_simular(boolean, uuid[])` | devolve `jsonb`: `{inclui_criacao, linhas: [{servico_id, valor_centavos, prazo_horas}], total_centavos}` | o ecrã da composição e o do Pix calculam o mesmo número | E02 a E05 |
| `app.pedido_criar(boolean, uuid[])` | devolve `{pedido_id, numero, valor_total_centavos}` | o Pix nunca mostra um número que o browser inventou | E02, E03, E04 |
| `app.pedido_cancelar(uuid)` | devolve `{estado}`; recusa depois da confirmação | o cliente desiste antes do dinheiro, e o painel vê `cancelado` | E05 |
| `app.consulta_criar(uuid[])` | devolve `{consulta_id, criado_em}`; grava a outbox | a consulta de serviços é um objeto com rasto | E05 |
| `app.perfil_completar(nome, sobrenome, telefone)` | devolve `{cadastro_completo}`; recusa campo vazio e grava em E.164 | a via Google não deixa perfil pela metade | E05 |
| `app.perfil_atualizar(nome, sobrenome, telefone, idioma)` | devolve `{atualizado_em}`; mesma validação; nunca toca em `email` | o cliente corrige o próprio cadastro | E05 |
| `pedido_itens_prazo` (vista) | uma linha por item, com `data_limite` derivada | E05 não reinventa o prazo | E05 |
| `lib/dominio/pedido.ts` | uniões `Estado` e `SecaoServico` e o tipo `Composicao`; E05 acrescenta `Situacao` e `FiltroFila` | os cinco épicos falam o mesmo vocabulário | E02 a E05 |

Contrato de payload: não há `contract.yaml`. O único consumidor das RPCs é a aplicação Next.js do mesmo repositório, como a AD-1 mandar.

## Data schema and migrations

Uma migração inicial, `supabase/migrations/<timestamp>_fundacao.sql`, aplicada por `supabase db push` (AD-18). Ela cria o que o spine desenhou, e os épicos de E02 a E05 acrescentam migrações por cima, sem editar esta.

| Ordem | Objeto | O que fica aqui |
| --- | --- | --- |
| 1 | schema `app` | funções e vistas auxiliares; o público não o lê |
| 2 | `profiles` | `user_id` (PK, FK `auth.users`), `nome`, `sobrenome`, `email`, `telefone` (E.164), todos `not null` com `check` de formato no telefone, `idioma` (`pt`, `en` ou `es`), `cadastro_completo` (gerado: os quatro preenchidos), `criado_em`; trigger `on_auth_user_created` |
| 3 | `admins` | `user_id` (PK), `ativo`, `criado_em`; `app.e_admin()` para as políticas |
| 4 | `servicos` | `id`, `secao` (`catalogo` ou `consulta`), `nome_chave`, `descricao_chave`, `valor_centavos` (nulo na consulta), `prazo_horas`, `ordem`, `ativo`, `atualizado_em`, `atualizado_por` |
| 5 | `pedidos` | `id`, `numero` (`bigint` identity), `user_id`, `estado`, `inclui_criacao`, `valor_base_centavos`, `valor_total_centavos`, datas de marco e `link_token` |
| 6 | `pedido_itens` | `pedido_id`, `servico_id`, `nome_chave` congelada, `valor_centavos`, `prazo_horas`, `estado`, `entregue_em` |
| 7 | `consultas` e `consulta_itens` | a consulta com `estado` (`aberta` ou `atendida`) e as suas linhas |
| 8 | `notificacoes` | a outbox: `origem_tipo`, `origem_id`, `fluxo`, `estado`, `tentativas`, `erro` |
| 9 | `pedido_eventos` | transições e marcos, append-only |
| 10 | `arquivos` | `id`, `pedido_id`, `tipo`, `formato`, `caminho` único, `nome_original`, `tamanho_bytes`, `criado_em`, `criado_por`; imutável (colunas do `arch-epic` de E05) |
| 11 | `revisoes`, `respostas` e `avisos_atraso_vistos` | cascas vazias com as colunas que E05 lê e as que E02 e E03 escrevem |
| 12 | `acessos_negados` | `user_id`, `rota`, `criado_em`; escrita só pela função de negar |
| 13 | vistas | `pedido_itens_prazo`, com `security_invoker`; a vista de operação é do `arch-epic` de E05 |
| 14 | RLS | políticas de dono, admin e anónimo em todas as tabelas da migração (AD-5) |
| 15 | cron | `app.expurgar_sem_pagamento()` e `app.expurgar_consultas_atendidas()`; a de storage fica em E04 |
| 16 | semente | os 11 vendáveis e as 8 consultas do guia, por SQL idempotente |

A semente tem de ser idempotente: `supabase db reset` corre-a de novo, e um `insert` repetido deixaria o catálogo duplicado. A chave natural do serviço é `(secao, nome_chave)`.

> **Correção de 2026-12-13 — a contagem de 12 estava desatualizada.** O guia (`doc/servicos_complementares_legendary_book.pdf`) anuncia "2 opções de conceito visual" e "Pacote com 3 plataformas: R$ 247,00", e a história cortou o catálogo pelo que tem preço fechado: **11 vendáveis** — 10 serviços, entre eles o **pacote de três plataformas a R$ 247,00** como linha própria, e a **criação do livro como preço base (R$ 147,90)**, e não uma linha da secção `catalogo` (AD-19). As **8 a consultar** são sinopse e descrição comercial, materiais de divulgação, áudio trailer, audiobook, tradução e os três pacotes a definir. O registo canónico desta contagem é a história S1 (S1-AS-1) e a `Assumption` de 2026-12-13 do ticket E01; onde este documento ainda disser 12, vale 11.

## Component and state flows
Este épico não tem estado próprio: a entrada lê e escreve as tabelas e a máquina de estados é a do spine, secção "Máquina de estados e situação derivada". O que aqui se fecha é a ordem em que a entrada pode escrever, e o que a vista mostra a cada passo.

```mermaid
stateDiagram-v2
    [*] --> Anonimo
    Anonimo --> Sessao: cadastro ou Google
Sessao --> Complemento: Google com o perfil incompleto
Complemento --> Sessao: perfil_completar
    Sessao --> Composicao: montar a composicao
    Composicao --> Sessao: nada escolhido (0 itens)
    Composicao --> Criando: "Criar pedido e ver o Pix"
    Criando --> Aguardando: pedido_criar gravou
    Criando --> Composicao: RPC recusou
    Aguardando --> EmAnalise: cliente clica "Pagamento realizado"
    Aguardando --> Cancelado: pedido_cancelar
    EmAnalise --> [*]
```

A composição nunca vai para o servidor com valores: o browser envia `inclui_criacao` e a lista de `servico_id`, e recebe o total. O ecrã do Pix mostra o `valor_total_centavos` que a RPC devolveu, e o mesmo valor é o que a base de dados tem.

**Fork da consulta.** Em `/consultar`, a consulta é um objeto à parte: `app.consulta_criar(uuid[])` grava a consulta e a linha da outbox `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO` na mesma transação, e o cliente vê "Consulta recebida". O dispatcher que envia é de E05, mas a linha nasce aqui, na mesma transação, como a AD-11 manda.

## Invariants and decisions

O spine levou as AD-1 a AD-23. Este épico não acrescenta decisões: as que a entrada precisa estão todas no spine, e uma AD-24 local só repetiria a AD-19 com outra roupa. O trabalho deste documento foi descobrir que a entrada cabe nas decisões existentes — e o corte de histórias é o que ficou por decidir.

| Verificação | Como prova | INV/OKR |
| --- | --- | --- |
| Isolamento da leitura | dois clientes e um admin na suíte RLS: cada um só vê as suas linhas, o admin vê todas | INV-1, INV-3 |
| Isolamento da escrita | um cliente a tentar `pedido_cancelar` do pedido de outro falha | INV-2, INV-3 |
| Autoridade do admin | um cliente a abrir `/admin` é recusado e a tentativa fica em `acessos_negados` | INV-4 |
| Total igual nos dois ecrãs | E2E compara o total da composição com o do Pix e com a linha em `pedidos` | OKR-3 |
| Catálogo público | leitura anónima da secção `catalogo` devolve os 11 sem erro; a `consulta` devolve os 8 | AD-19, AD-22 |
| Expurgo | linhas com 89 e 90 dias, com e sem pagamento confirmado | INV-8, INV-9 |

O desvio deliberado em OKR-4: aqui só se regista o numerador (pagamento confirmado); o denominador só existe em E02. O rádio fecha em E02, não em E01.

## Stack

Este épico fixa o stack: não há `package.json` e nada está instalado. As versões confirmadas estão no spine, secção Stack: Next.js 16.5.1, React 19.3.1, TypeScript 7.0.2, Tailwind 4.3.5, `@supabase/supabase-js` 2.120.0, `@supabase/ssr` 0.12.7, zod 4.6.7, CLI 3.5.0, Vitest 5.1.2 e Playwright 1.65.2, sobre Node 24.24.0. Este épico não acrescenta nenhuma dependência nova.

## Spine impact and deferred

| Contrato com o spine | Ação |
| --- | --- |
| "Esquema, RLS, vistas e bucket" | registar em E01, com o caminho `supabase/migrations/` |
| "Preço e serviços" | registar a semente do catálogo (11 vendáveis, 8 a consultar) |
| "Consulta de serviços" | a parte de dados fecha aqui; a fila e o dispatcher são de E05 |
| "Catálogo editável" | as tabelas nascem aqui; as RPCs, em E05 |

Nada amenda as decisões do spine. Duas linhas do spine ficam por reescrever, mas para benefício de E05: a nota de substituição da AD-11 ("E05 atualiza a nota") e a lista de filtros de E05, que já é de onze situações.

Deferido para `bmad-build` quando as histórias existirem: a listagem de ficheiros por história, o corte da migração em várias, os nomes de coluna de cada tabela de E02 a E05, e o predicado exacto "pagamento confirmado" que o expurgo lê.

## Open questions

- **Corte das histórias.** O épico está em órbita: nenhuma história é escrita em `tickets.toml`, e `bmad-build` não arranca sem uma. Quem decide: Sofia. Sugestão de corte, quatro histórias: fundação (migração, RLS, cron e semente), entrada (cadastro, Google e o aviso de pagamento), composição (checkout, total parcial e criação do pedido) e consulta (a lista "Serviços a consultar").
- **Fronteira da service role key.** A chave existe no `.env.local`, mas a regra que impede a sua fuga não está escrita: só a rota do link público (E04) e o dispatcher da outbox (E05) a importam, por `lib/supabase/admin.ts`, e nenhum componente de cliente pode importar esse módulo. Quem decide: um check de lint a acrescentar quando houver CI, em `bmad-build`.
- **Conta Google sem projeto OAuth.** O botão "Entrar com Google" fica visível e indisponível até haver credencial; já é um touch point do ticket.
- **Expurgo das consultas atendidas.** A AD-16 manda expurgar pedidos sem pagamento; as consultas atendidas não estão nomeadas. Aqui decide-se a função; a retenção de ficheiros ficou trancada a 2026-12-14: o comprovante de um pedido com pagamento confirmado nunca é apagado (E01-REQ-54, OQ-7 fechado) e o expurgo não ganha passo de storage.