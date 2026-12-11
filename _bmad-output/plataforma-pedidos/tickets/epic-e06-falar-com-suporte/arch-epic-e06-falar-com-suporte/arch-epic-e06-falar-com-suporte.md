---
title: "E06 — Falar com suporte · desenho técnico"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
category: delivery
description: "Epic tech design de E06 contra os contratos de E01 e E05: a conversa na conta, as mensagens dos dois lados, as RPCs de cliente e de admin, o não lida por lado, o encerrar e reabrir, as fronteiras e a segunda fonte do OKR-5."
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
sources:
  - _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido/arch-epic-e05-operar-o-pedido.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md
  - .env.local
companions: []
---

# E06 — Falar com suporte · desenho técnico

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

PRD: [Epic PRD — E06: Falar com suporte](../prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md), final a 2026-12-13. Spine: [Architecture Spine](../../../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md). O ticket do épico não existe ainda (E06-OQ-7, dono Sofia); este documento nasce do PRD e não o reabre. UX: nenhum `ux-epic` de E06 ainda (E06-OQ-8, dono Sally); o tom e a pílula herdam o que o [UX de E05](../../../ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md) fixou para o grupo «Fora do pedido».

E06 constrói depois de E01 e em paralelo com E05: depende da conta, do painel do cliente e do modelo de pedido, e entrega a entrada «Suporte» dentro do grupo «Fora do pedido» do painel de E05. A conversa vive na conta, não no pedido (E06-OQ-1); o pedido é referência opcional (E06-REQ-06, E06-REQ-07).

| Métrica | Banda | O que este épico faz para caber |
| --- | --- | --- |
| OKR-5 — atraso visto antes da reclamação | Passable ≥ 80%, Good ≥ 95% | a reclamação da plataforma é a segunda fonte do denominador; nasce etiquetada, referenciada e com o mês fechado em São Paulo (AD-43) |

| Invariante | Onde este épico a impõe |
| --- | --- |
| INV-1 e INV-3 — leitura isolada, sem acesso cruzado | lista por política de dono; abrir por RPC que confirma propriedade e regista a tentativa cruzada (AD-39) |
| INV-2 e INV-4 — escrita isolada, autoridade do admin | os dois lados escrevem só por RPC; cada RPC de admin reconfirma `app.e_admin()`; tentativa negada grava `acessos_negados` (AD-38) |
| INV-6 e INV-7 — trilíngue | chaves `suporte.*` em `lib/i18n`, nenhuma string solta (E06-REQ-26) |
| INV-9 — expurgo sem pagamento | a conversa segue o cadastro na função agendada de E01; a referência ao pedido some antes da conversa (AD-37, AD-42) |

| Decisão herdada | O que obriga neste épico |
| --- | --- |
| AD-1 — um monolito modular | a aba e a caixa de entrada são módulos de `app/`; nada de serviço próprio, fila ou tempo real |
| AD-2 — o Postgres é dono do estado | `conversas.estado` muda só dentro de RPC; nenhuma mensagem toca `pedidos.estado` |
| AD-3 — derivado, nunca guardado | «não lida» e «nova» são derivados de datas, não colunas (AD-40) |
| AD-5 — RLS em todas as tabelas | as políticas de dono e admin de `conversas` e `conversas_mensagens` |
| AD-6 — o cliente escreve por RPC e lê por política | as RPCs de cliente confirmam sessão e propriedade |
| AD-7 — o papel é uma linha | `app.e_admin()` em cada RPC de admin; `acessos_negados` nas negações (E06-REQ-22) |
| AD-13 — textos em catálogos de código | o espaço `suporte.*` nasce nos três ficheiros (E06-REQ-26) |
| AD-16 e AD-18 — expurgo e migrações | a conversa é apagada pela função agendada de E01; este épico chega como migração aditiva |
| AD-24 de E05 — o painel lê vistas e escreve por RPC de admin | a caixa de entrada é mais uma rota de `app/(admin)/` com o mesmo guard |
| AD-35 e AD-36 de E05 — reclamação e mês de São Paulo | a segunda fonte do OKR-5 conta no mês da mensagem, fechado em `America/Sao_Paulo` (AD-43) |

## Codebase grounding

O repositório não tem aplicação: não há `package.json`, `app/`, `lib/` nem `supabase/`. E06 desenha-se contra os contratos escritos de E01 e de E05, porque E01 constrói primeiro e E05 constrói a trilha onde «Suporte» entra.

| Base deixada por E01 e E05 | Uso em E06 |
| --- | --- |
| `supabase/migrations/<ts>_fundacao.sql` de E01 | `profiles` (dono da conversa), `pedidos` (referência opcional), `acessos_negados` (E06-REQ-19, E06-REQ-22), o cron de expurgo (AD-16) e `app.e_admin()` |
| `lib/supabase/{client,server,admin}.ts` e `middleware.ts` | a sessão dos dois lados; o guard do painel; E06 não toca na chave de serviço |
| `lib/i18n/{pt,en,es}.ts` | o espaço `suporte.*` e as chaves de erro em `lib/dominio/erros.ts` |
| `lib/dominio/pedido.ts` | E06 acrescenta as uniões `TipoConversa`, `EstadoConversa` e `LadoConversa` |
| Grupo «Fora do pedido» da trilha de E05 | a entrada «Suporte» ao lado de Consultas, Catálogo e Relatório do mês (E06-REQ-11) |
| Padrão de vistas `security_invoker` e de RPC `{ok, codigo, chave_i18n}` de E05 | a lista de conversas e as cinco RPCs deste épico |
| `relatorio_mensal` de E05 (AD-36) | lê `app.conversas` como segunda fonte do OKR-5 (AD-43); a leitura vive no `arch-epic` de E05, já emendado |

`.env.local` relido a 2026-12-13: este épico não usa nenhuma chave nova. Não há fluxo n8n (E06-REQ-23, E06-OQ-3), não há bucket, não há segredo novo; a sessão usa as chaves de fundação já listadas no spine, só por nome. Nenhum valor aparece em documento, log ou prova.

**Lacuna que este épico não tapa:** a migração de E01 não cria as tabelas de suporte — elas nascem na migração aditiva de E06, como `reclamacoes_pedido` nasceu na de E05. A entrada «Suporte» na trilha é uma linha de navegação no layout de E05 e não exige migração.

## Story seam contracts

Escopo antes das histórias: o épico não está cortado no `tickets.toml` (E06-OQ-7). Estas são as costuras que valem entre as duas histórias de E06 e entre E06 e os épicos vizinhos.

| Costura | Forma | Recusa com | Herda |
| --- | --- | --- | --- |
| `public.suporte_conversa_criar(assunto, tipo, pedido_id, texto)` | devolve `{conversa_id, mensagem_id, criado_em}`; grava conversa e primeira mensagem na mesma transação | `assunto_obrigatorio`, `texto_obrigatorio`, `pedido_alheio` | E06 S1 |
| `public.suporte_conversa_abrir(conversa_id)` | devolve `{conversa, mensagens}`; marca a leitura do lado que chamou; regista tentativa cruzada | `acesso_negado` | E06 S1, S2 |
| `public.suporte_mensagem_enviar(conversa_id, texto)` | devolve `{mensagem_id, estado_conversa}`; do cliente; reabre conversa encerrada | `acesso_negado`, `texto_obrigatorio` | E06 S1 |
| `public.suporte_mensagem_admin_enviar(conversa_id, texto)` | devolve `{mensagem_id, estado_conversa}`; do admin, com autor gravado; reabre conversa encerrada | `nao_admin`, `texto_obrigatorio` | E06 S2 |
| `public.suporte_conversa_encerrar(conversa_id)` | devolve `{estado}`; não exclui mensagem; idempotente | `nao_admin` | E06 S2 |
| `app.conversas_lista` | vista `security_invoker`: uma linha por conversa, com cliente, pedido referenciado, tipo, estado, última mensagem e os dois selos de «nova» | — | E06 S1, S2 |
| `app.suporte_contagens` | vista `security_invoker`: uma linha com `novas_para_admin`, a contagem da trilha | — | E06 S2 |
| Sessão de E01 | a conta dos dois lados | o suporte não abre | E01 |
| Trilha de E05 | o grupo «Fora do pedido», onde entra «Suporte» | a entrada não aparece; as RPCs continuam a funcionar | E05 |
| `relatorio_mensal` de E05 | lê `app.conversas` como segunda fonte do OKR-5; E06 só fornece a fonte | o OKR-5 volta a contar só o WhatsApp | E05 |

Não há `contract.yaml`: o único consumidor das RPCs é a aplicação Next.js do mesmo repositório, como a AD-1 manda. Os erros que a interface traduz são códigos, não mensagens: `lib/dominio/erros.ts` mapeia cada código novo para uma chave de `lib/i18n`. Nenhuma `message` da base chega à tela.

## Data schema and migrations

Uma migração aditiva, `supabase/migrations/<ts>_suporte.sql`, aplicada por `supabase db push`. Não altera nenhuma migração anterior, não cria o que E01 já cria e não tem `down`: o caminho é para a frente e `supabase db reset` prova o esquema do zero (AD-18).

| Ordem | Objeto | O que fica aqui |
| --- | --- | --- |
| 1 | tipos `app.tipo_conversa`, `app.estado_conversa`, `app.lado_conversa` | `ajuda`, `duvida`, `reclamacao`; `aberta`, `encerrada`; `cliente`, `admin` |
| 2 | tabela `app.conversas` | a conversa na conta, com tipo, assunto, estado, referência opcional e as quatro datas que derivam os selos |
| 3 | tabela `app.conversas_mensagens` | as mensagens, append-only, com autor e lado |
| 4 | índices | `conversas (user_id, ultima_mensagem_em desc)`; `conversas_mensagens (conversa_id, criado_em)` |
| 5 | vistas `app.conversas_lista` e `app.suporte_contagens` | `security_invoker = true` |
| 6 | funções | as cinco RPCs da tabela de costuras, todas `SECURITY DEFINER` |
| 7 | permissões | `revoke all on … from anon, public`; `grant execute … to authenticated`; `conversas` e `conversas_mensagens` sem `insert`, `update` nem `delete` para `authenticated` |

| Tabela | Colunas | Regra |
| --- | --- | --- |
| `app.conversas` | `id`, `user_id` (not null, FK `app.profiles (user_id)` on delete cascade), `pedido_id` (nulo, FK `app.pedidos (id)` on delete set null), `tipo` (`app.tipo_conversa`, not null), `assunto` (not null, 1 a 120 carateres), `estado` (`app.estado_conversa`, not null, default `aberta`), `ultima_mensagem_de` (`app.lado_conversa`, not null), `ultima_mensagem_em` (`timestamptz`, not null), `vista_pelo_cliente_em` (nulo), `vista_pelo_admin_em` (nulo), `encerrada_em` (nulo), `criado_em` (not null, default `now()`) | a conversa nasce com a primeira mensagem: `ultima_mensagem_de = 'cliente'` e `ultima_mensagem_em = criado_em` (AD-37) |
| `app.conversas_mensagens` | `id`, `conversa_id` (not null, FK `app.conversas (id)` on delete cascade), `autor_de` (`app.lado_conversa`, not null), `autor_id` (not null, FK `auth.users (id)`), `texto` (not null, 1 a 10 000 carateres), `criado_em` (not null, default `now()`) | append-only: nenhuma RPC edita ou apaga mensagem; encerrar não exclui nada (AD-41) |

```sql
create table if not exists app.conversas (
  id                    uuid                 primary key default gen_random_uuid(),
  user_id               uuid                 not null references app.profiles (user_id) on delete cascade,
  pedido_id             uuid                 references app.pedidos (id) on delete set null,
  tipo                  app.tipo_conversa    not null,
  assunto               text                 not null check (char_length(assunto) between 1 and 120),
  estado                app.estado_conversa  not null default 'aberta',
  ultima_mensagem_de    app.lado_conversa    not null,
  ultima_mensagem_em    timestamptz          not null default now(),
  vista_pelo_cliente_em timestamptz,
  vista_pelo_admin_em   timestamptz,
  encerrada_em          timestamptz,
  criado_em             timestamptz          not null default now()
);

create table if not exists app.conversas_mensagens (
  id          uuid              primary key default gen_random_uuid(),
  conversa_id uuid              not null references app.conversas (id) on delete cascade,
  autor_de    app.lado_conversa not null,
  autor_id    uuid              not null references auth.users (id),
  texto       text              not null check (char_length(texto) between 1 and 10000),
  criado_em   timestamptz       not null default now()
);

alter table app.conversas enable row level security;
alter table app.conversas_mensagens enable row level security;

create policy conversas_dono_le on app.conversas
  for select to authenticated using (user_id = auth.uid());
create policy conversas_admin_le on app.conversas
  for select to authenticated using (app.e_admin());
create policy conversas_mensagens_dono_le on app.conversas_mensagens
  for select to authenticated using (
    exists (select 1 from app.conversas c
             where c.id = conversas_mensagens.conversa_id
               and c.user_id = auth.uid())
  );
create policy conversas_mensagens_admin_le on app.conversas_mensagens
  for select to authenticated using (app.e_admin());
```

Nenhuma política de `insert`, `update` ou `delete` existe para `authenticated`: a escrita só passa pelas RPCs `SECURITY DEFINER`, como em `reclamacoes_pedido` (AD-35 de E05) e na AD-24 de E05. O `on delete cascade` em `user_id` é o que liga a conversa ao cadastro no expurgo de E01 (AD-16, INV-9); o `on delete set null` em `pedido_id` é o que limpa a referência sem tocar na conversa (E06-REQ-25).

| Vista | Linha | Colunas que os painéis leem |
| --- | --- | --- |
| `app.conversas_lista` | uma por conversa | `conversa_id`, `assunto`, `tipo`, `estado`, `cliente_user_id`, `cliente_nome`, `pedido_numero` (nulo sem referência), `ultima_mensagem_texto`, `ultima_mensagem_em`, `ultima_mensagem_de`, `nova_para_cliente`, `nova_para_admin`, `criado_em` |
| `app.suporte_contagens` | uma só | `novas_para_admin`: conversas com `nova_para_admin` verdadeiro (E06-REQ-12) |

Os dois selos são derivados, nunca guardados (AD-40):

- `nova_para_cliente` = `ultima_mensagem_de = 'admin'` e (`vista_pelo_cliente_em` é nulo ou `ultima_mensagem_em > vista_pelo_cliente_em`) — E06-REQ-09.
- `nova_para_admin` = `ultima_mensagem_de = 'cliente'` e (`vista_pelo_admin_em` é nulo ou `ultima_mensagem_em > vista_pelo_admin_em`) — E06-REQ-12.

A vista junta `profiles` para o nome do cliente e `pedidos` para o número; com `security_invoker`, um cliente só vê as linhas que a política de dono deixa, e o admin vê todas (AD-5). O `pedido_numero` lê `pedidos.numero` por `left join`: sem referência a coluna é nula, e a conversa nunca deixa de existir por isso (E06-REQ-07).

```mermaid
erDiagram
  PROFILES ||--o{ CONVERSAS : abre
  PEDIDOS |o--o{ CONVERSAS : "referencia, sem pertencer"
  CONVERSAS ||--o{ CONVERSAS_MENSAGENS : guarda
  AUTH_USERS ||--o{ CONVERSAS_MENSAGENS : assina
```

**A ordem de deploy é a do `arch-epic` de E05**, secção «A ordem de deploy»: `db reset` prova do zero, `db push --dry-run` lista, `db push` aplica, banco antes da aplicação. A aplicação de E06 chama RPCs novas (`public.suporte_*`) que só existem depois do push; um banco novo com uma aplicação antiga não dá erro, porque nada do código antigo usa os objetos novos. A migração é idempotente (`create or replace function`, `create or replace view`, `create type` guardado por consulta a `pg_type`), e repetir o `push` não pode falhar. O seed de E01 não corre aqui: suporte não tem catálogo nem semente.

## Component and state flows

```mermaid
sequenceDiagram
  actor C as Cliente
  participant DB as Postgres (RPC)
  actor A as Admin
  C->>DB: suporte_conversa_criar(assunto, tipo, pedido_id?, texto)
  DB->>DB: confirma sessão e pedido; grava conversa + 1.ª mensagem (1 transação)
  DB-->>A: conversa nova conta em app.suporte_contagens
  A->>DB: suporte_conversa_abrir(conversa_id)
  DB->>DB: confirma app.e_admin(); grava vista_pelo_admin_em
  DB-->>A: {conversa, mensagens}
  A->>DB: suporte_mensagem_admin_enviar(conversa_id, texto)
  DB->>DB: grava mensagem com autor; ultima_mensagem_de = admin
  DB-->>C: selo «nova resposta» (nova_para_cliente na vista)
  C->>DB: suporte_conversa_abrir(conversa_id)
  DB->>DB: confirma propriedade; grava vista_pelo_cliente_em
  DB-->>C: {conversa, mensagens}
```

A tentativa cruzada em qualquer RPC de conversa nomeada devolve `{ok: false, codigo: 'acesso_negado'}` e grava uma linha em `acessos_negados` com `user_id = auth.uid()` e `rota = 'suporte.<nome_da_rpc>'` (E06-REQ-19, E06-REQ-22, AD-7). A lista nunca precisa de negar: a política de dono filtra em silêncio e o cliente não vê id de conversa alheia.

| Transição da conversa | Entra por | RPC |
| --- | --- | --- |
| nasce `aberta` | `suporte_conversa_criar` | a primeira mensagem entra na mesma transação |
| `aberta → encerrada` | `suporte_conversa_encerrar`, só admin | grava `encerrada_em`; nenhuma mensagem sai |
| `encerrada → aberta` | nova mensagem de qualquer lado | `suporte_mensagem_enviar` ou `suporte_mensagem_admin_enviar` |

```mermaid
stateDiagram-v2
  [*] --> aberta: criar
  aberta --> encerrada: suporte_conversa_encerrar (admin)
  encerrada --> aberta: nova mensagem de qualquer lado
  encerrada --> encerrada: encerrar de novo (idempotente)
```

Dois admins na mesma conversa não competem: cada `suporte_mensagem_admin_enviar` grava uma mensagem nova com o seu autor, e a última mensagem manda nos selos. Não há dono de conversa (E06-OQ-6). Um admin desativado recebe `nao_admin` e a tentativa fica em `acessos_negados`; a conversa fica à espera de um admin ativo. Não há tempo real nem notificação fora do painel: cada lado lê o selo quando entra (E06-REQ-23, E06-OQ-3).

## AI and probabilistic boundaries

Não aplicável. O épico não introduz LLM, RAG, agente ou modelo: conversas, mensagens, selos e a contagem são determinísticos e verificados na base de dados. Não há dependência metrada, logo não há teto de custo a fixar além do envelope do spine.

## Invariants and decisions

As ADs locais continuam acima do topo em jogo — AD-36 do `arch-epic` de E05 — e começam em AD-37.

### AD-37 — A conversa vive na conta, com referência opcional ao pedido
- **Binds:** E06
- **Prevents:** conversa presa a um pedido que ainda não existe; reclamação perdida quando o pedido é expurgado; segunda tabela de mensagens por épico.
- **Rule:** `app.conversas` guarda o dono em `user_id`, referência a `app.profiles` com `on delete cascade`, e a referência opcional em `pedido_id`, nula, a `app.pedidos` com `on delete set null`. O tipo é um de `ajuda`, `duvida`, `reclamacao` (E06-REQ-04) e a etiqueta «Reclamação» é derivada de `tipo` — não há coluna de etiqueta nem tabela de etiquetas (E06-REQ-05). As mensagens vivem em `app.conversas_mensagens`, append-only, ligadas por `conversa_id` com `on delete cascade`. A conversa nasce com a primeira mensagem na mesma transação de `suporte_conversa_criar`; nunca existe conversa vazia. O texto da mensagem aceita até 10 000 carateres, sem anexos (fora do épico, decisão do PRD).
- **Why:** E06-OQ-1 e E06-REQ-06; dúvidas de pagamento nascem antes de pedido, e o expurgo do pedido não pode apagar a conversa (E06-REQ-25).

### AD-38 — Os dois lados escrevem por RPC, sem dono de conversa
- **Binds:** E06
- **Prevents:** cliente a escrever direto na tabela; admin a responder sem papel; a tentativa sem autoridade a passar em silêncio; um admin «dono» a bloquear outro.
- **Rule:** O cliente escreve só por `suporte_conversa_criar` e `suporte_mensagem_enviar`, que confirmam a sessão e a propriedade da conversa (E06-REQ-20). O admin responde só por `suporte_mensagem_admin_enviar` e encerra por `suporte_conversa_encerrar`, RPCs `SECURITY DEFINER` que reconfirmam `app.e_admin()` em cada chamada e gravam `autor_id` na mensagem (E06-REQ-21). Qualquer admin ativo responde; não existe coluna de responsável nem atribuição de conversa (E06-OQ-6). Toda a RPC falha com `{ok: false, codigo, chave_i18n}` e, quando a falha é de autoridade ou de posse, grava uma linha em `acessos_negados` com `user_id` e `rota = 'suporte.<nome_da_rpc>'` (E06-REQ-22). Nenhuma tabela de suporte aceita `insert` ou `update` direto de `authenticated`.
- **Why:** INV-2 e INV-4; AD-6 e AD-7; o padrão de `reclamacao_anotar` (AD-35 de E05) repetido sem variação.

### AD-39 — A lista é política; abrir é uma RPC que marca lida e regista a negação
- **Binds:** E06
- **Prevents:** leitura cruzada sem registo; conversa aberta sem marcar lida; vista a contornar a RLS.
- **Rule:** As listas de ambos os painéis leem `app.conversas_lista`, com `security_invoker = true`: a política de dono filtra o cliente, a de admin mostra tudo (E06-REQ-02, E06-REQ-13, E06-REQ-18). Abrir uma conversa nomeada passa por `suporte_conversa_abrir`, que confirma posse ou papel, grava `vista_pelo_{lado}_em` e devolve as mensagens em ordem, com autor, lado e hora (E06-REQ-10, E06-REQ-14). Uma conversa que existe e não pertence a quem chamou devolve `acesso_negado` e grava `acessos_negados` (E06-REQ-19). A RPC não substitui a RLS: as políticas continuam a ser a última linha; a RPC existe porque abrir é também escrever (marcar lida) e negar com registo, o que um `select` de política não faz.
- **Why:** INV-1 e INV-3; a leitura por RPC é mais estrita que a AD-6, nunca mais frouxa.

### AD-40 — «Não lida» é derivado por lado, nunca guardado
- **Binds:** E06
- **Prevents:** coluna de selo a divergir entre painéis; a leitura de um lado a apagar o selo do outro; segunda contagem de novas.
- **Rule:** `app.conversas` guarda só factos: `ultima_mensagem_de`, `ultima_mensagem_em`, `vista_pelo_cliente_em` e `vista_pelo_admin_em`. `nova_para_cliente` e `nova_para_admin` são expressões de `app.conversas_lista` (AD-39). O selo do cliente não sobrevive à abertura dele; o do admin não sobrevive à abertura dele; os dois são independentes (E06-REQ-09, E06-REQ-10). A contagem da trilha vem de `app.suporte_contagens`, que conta as linhas com `nova_para_admin` (E06-REQ-12); a contagem recalcula a cada gravação, e nenhuma mensagem se perde quando admin lê enquanto o cliente escreve, porque as mensagens são append-only e o selo compara datas.
- **Why:** AD-3; um selo guardado é uma segunda verdade que ninguém sabe quando limpar.

### AD-41 — Encerrar não apaga; responder reabre
- **Binds:** E06
- **Prevents:** histórico perdido no fecho; conversa encerrada a engolir a resposta do cliente; segundo mecanismo de reabertura.
- **Rule:** `suporte_conversa_encerrar` é só de admin, passa `estado` a `encerrada`, grava `encerrada_em` e não exclui nem esconde mensagem nenhuma (E06-REQ-16). A conversa encerrada continua a ler-se nos dois painéis, com o histórico completo. Uma nova mensagem de qualquer lado — a resposta do cliente (E06-REQ-17) e também a resposta tardia de um admin — passa `estado` a `aberta`, limpa `encerrada_em` e volta a contar nos selos e na contagem. Encerrar uma conversa já encerrada é um no-op bem-sucedido. A reabertura é interna à RPC de enviar; não existe RPC «reabrir» separada.
- **Why:** E06-OQ-5 fechado pelo dono do produto; a simetria evita um caso especial: se um admin responde depois de encerrar, o cliente precisa de ver a conversa viva para voltar a responder.

### AD-42 — A plataforma é o único aviso, e a conversa não toca o pedido
- **Binds:** E06
- **Prevents:** fluxo n8n de suporte; mensagem de suporte a mudar estado de pedido; referência órfã a apagar a conversa; conversa a sobreviver ao cadastro expurgado.
- **Rule:** Nenhuma RPC de suporte grava em `notificacoes`, chama o dispatcher ou escreve e-mail: os avisos são os selos e a contagem dentro da plataforma (E06-REQ-23, E06-OQ-3). Nenhuma RPC de suporte escreve em `pedidos`, `pedido_itens` ou `pedido_eventos`: a conversa com pedido referenciado não muda o estado dele (E06-REQ-24, CAP-7). Quando o pedido referenciado é removido, o `on delete set null` limpa `pedido_id` e a conversa fica na conta, com etiqueta e histórico (E06-REQ-25). Quando o cadastro é expurgado, `app.expurgar_sem_pagamento()` de E01 apaga o perfil e o `on delete cascade` leva as conversas e as mensagens na mesma transação do expurgo (AD-16, INV-9). E06 não acrescenta função de cron.
- **Why:** o suporte é uma superfície de leitura e escrita própria; tudo o que ele partilha com o pedido é a referência, e a referência é descartável.

### AD-43 — A reclamação da plataforma é a segunda fonte do OKR-5
- **Binds:** E06, E05
- **Prevents:** reclamação do painel a contar fora do mês; reclamação sem pedido a entrar na medição; a etiqueta a perder-se na soma das fontes.
- **Rule:** A conversa do tipo `reclamacao` com `pedido_id` não nulo é a fonte de plataforma do OKR-5 (E06-REQ-27). O mês de contagem é o mês de `criado_em` da conversa — que é o momento da primeira mensagem, gravado na mesma transação — truncado com `(<criado_em> at time zone 'America/Sao_Paulo')::date`, a mesma expressão da AD-36 de E05. Reclamação sem pedido referenciado não entra na medição, e responde-se a ela como a qualquer conversa (E06-REQ-28). A leitura das duas fontes, a soma e a etiqueta que distingue `manual` de `plataforma` vivem em `relatorio_mensal`, no `arch-epic` de E05, já emendado a 2026-12-13 (AD-35 e AD-36 de E05). E06 não cria vista de relatório e não soma nada sozinho.
- **Why:** E05-REQ-77 e E06-REQ-27; uma fonte que soma onde nasce e uma vista que soma as duas é o caminho mais curto sem segunda verdade.

| Invariante | Prova antes do release |
| --- | --- |
| INV-1 e INV-3 | suíte RLS com dois clientes: a lista de um não mostra conversa do outro; `suporte_conversa_abrir` e `suporte_mensagem_enviar` com id alheio devolvem `acesso_negado` e gravam `acessos_negados` |
| INV-2 e INV-4 | cliente sem papel e admin desativado recebem `nao_admin`/`acesso_negado` com linha em `acessos_negados`; nenhum `insert` direto em `conversas` |
| INV-6 e INV-7 | fluxo completo nos três idiomas; nenhuma string solta fora de `suporte.*` |
| INV-9 | cadastro com 90 dias e sem pagamento expurgado leva as conversas; pedido referenciado removido deixa a conversa com `pedido_id` nulo |
| AD-40 | resposta do admin acende o selo do cliente e não o do admin; abrir apaga só o selo do lado que abriu |
| AD-41 | encerrar com mensagens mantém o histórico; resposta de cliente a conversa encerrada reabre e volta à contagem |
| AD-43 (OKR-5) | reclamação de plataforma às 21h30 de 30/11 em Brasília conta em novembro; sem pedido referenciado não conta em mês nenhum |

## Stack

Nenhuma dependência nova: `@supabase/supabase-js`, `@supabase/ssr` e o resto do [spine](../../../arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md#stack) cobrem sessão, RPC e vistas. A interface usa os tokens e componentes de [DESIGN.md](../../../ux-system-plataforma-pedidos/DESIGN.md); este épico não cria token nem família tipográfica.

## Spine impact and deferred

| ID | O que muda no `arch-spine` ou nos documentos vizinhos | Dono |
| --- | --- | --- |
| SP-E06-1 | O spine **não foi reescrito** nesta passagem, por instrução do dono do produto. Quando a revisão do spine correr, três linhas dele ficam atrás: o Contract index não tem a linha «Suporte em plataforma» (tabelas `conversas`/`conversas_mensagens` e RPCs `suporte_*`), a Capability map não tem a linha E06, e a frase «Catorze tabelas» da secção de dados passa a dezasseis. A AD-17 do spine diz que `relatorio_mensal` calcula os OKRs «dessas datas, de `arquivos.criado_em` e de `avisos_atraso_vistos`» — com a segunda fonte, o denominador de OKR-5 lê também `app.conversas`. Nenhuma das quatro linhas contradiz uma decisão: são adições | Winston, na próxima revisão do spine |
| SP-E06-2 | O `arch-epic` de E05 foi emendado a 2026-12-13: AD-32, AD-35 e AD-36 emendadas no sítio, com a segunda fonte do OKR-5, a etiqueta por fonte e o SQL de `relatorio_mensal` atualizado | Winston, feito |
| SP-E06-3 | O `ux-epic` de E05 ganha, quando a Sally desenhar, uma entrada: a trilha «Fora do pedido» passa a ter quatro itens, e a regra «só Consultas mostra contagem» muda, porque Suporte tem contagem quente (E06-REQ-12) | Sally |

Para o `bmad-build`, ficam em aberto e não se decidem aqui: a composição dos componentes de `app/(cliente)/suporte` e `app/(admin)/suporte`, a lista exata de chaves `suporte.*` e `erros.*`, os testes de componente das duas telas e o texto dos estados vazios. A paginação da lista e do fio de mensagens é decisão de build; as RPCs devolvem o conjunto completo, porque o envelope do spine (30 pedidos/mês) não paga cursor.

## Open questions

Nenhuma pergunta técnica em aberto. As duas que o PRD deixa moram fora deste documento: E06-OQ-7 (lugar no mapa e no quadro, dono Sofia) e E06-OQ-8 (as duas telas, dono Sally, antes da S1). As decisões técnicas que este documento tomou sem o PRD nomear — qualquer mensagem reabre a conversa encerrada, `vista_pelo_*_em` guardados sempre à abertura, texto até 10 000 carateres, encerrar idempotente — estão fechadas nas AD-37 a AD-43 e não esperam resposta de ninguém.
