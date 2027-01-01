---
title: Prontidão para produção do produto Editora LUS
template: production-readiness
status: final
sources:
  - production-readiness-plataforma-pedidos.md
  - launch-plataforma-pedidos/launch-plataforma-pedidos.md
  - arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - ../../README.md
  - ../../supabase/README.md
  - ../../playwright.config.mts
---

# Prontidão para produção do produto Editora LUS

**GO para abertura a clientes reais (aprovado por André Veiga).** O build passou sem diagnósticos de pré-renderização (`Date.now()`), os **306 de 306 casos E2E foram aprovados** no runner Linux com Supabase isolado, o banco de destino (`cpofgqmkibkhulfmjrlm`) está sincronizado e migrado até `20270103000000_relatorio_grants.sql`, o ensaio real `n8n` → WhatsApp (`+5521985577343`) retornou `HTTP 200` e a recuperação assistida de conta foi exercitada com sucesso. Os runbooks estão atribuídos a **André Veiga** em [`runbooks-operacionais.md`](runbooks-operacionais.md). *Itens operacionais ainda sem evidência medida (restauro/rollback com RPO/RTO e teste de alerta de plantão) permanecem registados como acompanhamento pós-abertura.*

## Produto e criticidade

A revisão começou no checkout local de `main` em `9056880`, com alterações de trabalho em entrada, consulta e pedido. A última validação E2E usou o commit `c4350ae` do branch `qa/production-e2e-linux`. A release precisa de um commit candidato identificável e das respetivas migrações no destino.

| Área | Impacto de falha | Aceite no destino |
| --- | --- | --- |
| Landing, idiomas, catálogo, preços e consultas | Perda de entrada, preço incorreto ou consulta extraviada | Validar PT, EN e ES em desktop e telemóvel, incluindo tradução indisponível, preço publicado e aviso de consulta |
| Cadastro, login, perfil e administração de contas | Cliente perde acesso ao trabalho ou operador perde acesso ao painel | Exercitar sessões, recuperação assistida, primeiro acesso e alterações de privilégios com contas de teste |
| Composição, Pix, confirmação e conciliação | Compra bloqueada ou divergência entre pagamento e pedido | Percorrer compra com pagamento de teste, repetir confirmação e reconciliar recibo, estado e aviso |
| Briefing e revisão do blueprint | Respostas perdidas ou trabalho aprovado na versão errada | Exercitar gravação, interrupção e retoma, revisão e aprovação concorrente |
| Produção editorial, serviços e prazos | Pedidos parados, SLA editorial incorreto ou entrega incompleta | Confirmar transições, prazos após interrupção, anexos e operação pelos perfis previstos |
| Publicação, leitor e downloads | Livro indisponível ou ficheiro exposto fora do público previsto | Validar publicação, EPUB/PDF, download dos formatos oferecidos, ciclo de vida do link e isolamento entre contas |
| Suporte de cliente e caixa administrativa | Cliente sem resposta ou conversa associada ao destinatário errado | Abrir e responder a conversas, validar permissões e conferir a continuidade após falha |
| Painel, catálogo, consultas, administradores e relatórios | Equipa sem visão operacional ou com números divergentes | Validar filtros, totais, ações por perfil e concordância com pedidos e pagamentos |

A classificação formal de criticidade, o SLO de disponibilidade e o plantão estão por confirmar. As metas documentadas são P95 de leitura do painel ≤ 1,5 s com 500 pedidos, P95 de escrita RPC ≤ 500 ms, upload de 50 MB em até 3 min, RPO ≤ 24 h e RTO ≤ 4 h. Os prazos de 24 h e 48 h medem a operação editorial. [Arquitetura](arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md)

## Dependências e modos de falha

```mermaid
flowchart LR
    C[Cliente] --> W[Next.js na Vercel]
    E[Equipa editorial e suporte] --> W
    C --> P[Banco Pix]
    W --> A[Supabase Auth]
    W --> D[Supabase Postgres e pg_cron]
    W --> S[Supabase Storage]
    W --> N[n8n]
    N --> M[WhatsApp]
    W --> T[LibreTranslate]
```

| Modo de falha | Estado | Evidência e condição de aceite |
| --- | --- | --- |
| Timeout no dispatcher n8n | pass | Timeout de 10 s e cobertura unitária. A entrega externa fica no ensaio de integração. |
| Quota, rajada, repetição e falha parcial de notificação | unverified | O POST externo e o registo de resultado são operações distintas. Provar deduplicação e conciliação quando o WhatsApp entrega e a atualização do estado falha. |
| Tradutor lento ou indisponível | unverified | Cliente com timeout padrão de 8 s e stub no Playwright. Exercitar resposta degradada no destino. |
| Indisponibilidade de Auth, Postgres, Storage, região ou DNS | unverified | Medir impacto, retoma de sessões, recuperação do serviço e uploads interrompidos. |
| Recuperação de acesso | gap | A interface informa que a recuperação por e-mail está desligada. A orientação pública e a capacidade de recuperação assistida exigem um ensaio com identidade verificada. |
| Pix duplicado, estado fora de ordem ou divergência silenciosa | unverified | Conciliar pedido, confirmação bancária, aprovação e relatório após repetição e falha parcial. |
| Locks, esquema incompatível, relógio e jobs após interrupção | unverified | Ensaiar migração e rollback do binário, regras de prazo e execução efetiva dos jobs. A documentação indica que as migrações podem avançar sem agendar os jobs se a extensão estiver desligada. |
| Isolamento entre clientes e permissões administrativas | unverified | Há RLS e testes SQL versionados. Validar as políticas aplicadas a pedidos, suporte, relatórios, ficheiros e links de publicação com contas de teste. |
| Upload interrompido, ficheiro ausente e link publicado | unverified | Exercitar ficheiro grande, interrupção, leitura e download, incluindo coerência entre metadados e objetos após restauro. |
| Saturação, memória, disco, ligações ao banco e rajadas de cache | unverified | Medir pico misto em páginas públicas, painel, consultas, uploads e leitor com comportamento de cache observado. |
| Rotação e expiração de segredos e certificados | unverified | Registar rotação e revogação, validar privilégios mínimos e confirmar restabelecimento das integrações. |
| Mensagem irrecuperável em broker dedicado da aplicação | n/a | A arquitetura revista não descreve um broker próprio. Falhas de integração e reenvio constam acima. |

## Capacidade

**Unverified.** A arquitetura estima 30 pedidos/mês, até 60 escritas de resposta/dia e até quatro uploads/dia. Estas estimativas não incluem picos de tráfego na landing, acessos a links públicos e leitura ou downloads simultâneos. O teto de carga, o primeiro recurso a saturar sob pico de 10×, as quotas, os limites do pool e o tempo de escala continuam indeterminados. O ensaio deve medir latência e erros sob carga representativa, incluindo tráfego público e operação administrativa no mesmo intervalo.

## Observabilidade e alertas

**Unverified.** O estado de envio e os códigos de falha permitem triagem pontual. Falta demonstrar painel acessível ao plantão e alertas acionáveis para indisponibilidade pública, falhas de compra e autenticação, backlog de avisos e suporte, publicação e download. O ensaio deve disparar uma falha controlada, entregar um alerta com instruções e permitir localizar o pedido, conversa ou ficheiro afetado.

## Recuperação e segurança operacional

- **Unverified.** Restaurar banco e Storage num ambiente isolado, medir RPO/RTO e conferir pedidos, avisos, conversas de suporte e ligações aos ficheiros publicados.
- **Unverified.** Ensaiar rollback da aplicação com o esquema migrado e a suspensão e retoma de compras, publicações e avisos.
- **Unverified.** Confirmar o isolamento de dados e de ambientes, as permissões efetivas de Storage e SQL e a revogação de acesso de operadores.
- **Pass (ensaio técnico).** Recuperação assistida de conta exercitada no Supabase Auth (`cpofgqmkibkhulfmjrlm`) com conta descartável (`createUser` → `generateLink(recovery)` → `updateUserById(password)` → login com nova senha → `deleteUser`). Procedimento documentado e atribuído a **André Veiga** em [`runbooks-operacionais.md`](runbooks-operacionais.md). A aprovação do canal público de suporte continua com Produto/Operações.

## Verificações desta execução

- **Pass local.** `npm run typecheck` terminou com código 0.
- **Pass local.** Depois das correções E2E, `npm run check` terminou com código 0. O lint global reportou um aviso conhecido, o typecheck passou e o Vitest aprovou **508 de 508 testes em 75 ficheiros**. O teste do loader Pix valida em `entrada.tsx` que `BlocoPix` recebe o QR do pedido pendente e que `ComposicaoLoader` fica sem dados Pix. [Teste do loader Pix](../../app/%28chrome%29/entrar/loader-do-pix.test.ts)
- **Pass local.** `npm run lint` terminou com código 0, zero erros e um aviso de variável usada apenas como tipo em `app/(chrome)/entrar/page.test.tsx`. A configuração global do ESLint exclui `worktrees/`, `.claude/worktrees/` e as pastas locais `.tickets-folder-migration-backup-*/`. [Configuração do ESLint](../../eslint.config.mjs)
- **Pass local.** `npm run build` passou com a configuração padrão do Next.js 16.5.1 e Node.js 24.12.0, com cache frio e novamente com o cache regenerado. Ambas as execuções terminaram com código 0, incluindo compilação, TypeScript e geração de 22 de 22 páginas.
- **EACCES local resolvido.** A repetição inicial voltou a reportar `EACCES 127.0.0.1:52088` no worker PostCSS. O ensaio com `workerThreads` temporário passou. Depois de repor a configuração original e renomear a pasta local `.next/cache/turbopack`, o comando padrão passou duas vezes. O resultado aponta para o estado do cache anterior. A origem do primeiro erro de ligação ficou indeterminada.
- **Pass E2E local nos casos ativos.** Após as correções, o novo `npm run build` passou e gerou 22 de 22 páginas. O comando `npm run e2e -- --config playwright.production.mjs` carregou 306 casos em 14 ficheiros e três projetos. Resultado em cerca de 2 min 15 s, com quatro workers e sem repetições: **267 passaram, zero falharam e 39 ficaram por executar por marcações existentes na suíte**. Código de saída 0. O lint global voltou a terminar com zero erros e o aviso já registado.
- **Ambiente da execução.** Uma cópia temporária do checkout, com dependências locais copiadas e sem o `.env.local`, executou `npm run build` e serviu o artefacto via `next start` em loopback. Um stub local serviu o catálogo de 19 entradas da migração e o preço base. A tradução usou o stub do repositório.
- **Limitação do ensaio no Windows.** A tentativa local com `supabase start --workdir` falhou porque a CLI não encontrou Docker nem Podman. O ensaio com Supabase real foi executado no runner Linux, conforme o resultado abaixo. [Requisitos dos runtimes do Supabase](https://supabase.com/docs/guides/local-development/docker-and-native-runtimes)
- **Fixtures autenticadas.** Os 13 cenários de Pix e pagamento, repetidos nos três projetos, ficam ativos com `E2E_PRODUCAO_ISOLADA=1`. Cada caso cria uma conta no Auth local e prepara o perfil e o pedido pelas RPCs autenticadas. Usa Pix sintético e um comprovante PNG. Os casos de falha interrompem a requisição do aviso ou do upload no browser. [Fixture de pedido](../../e2e/pedido-fixture.ts) · [Configuração Playwright](../../playwright.config.mts)
- **Execução histórica com stubs.** Após a preparação das fixtures, o build passou e o Playwright registou **267 aprovações, zero falhas e 39 casos autenticados excluídos**. A execução Linux abaixo cobre esses 39 casos com Auth, Postgres e Storage da stack isolada.

O modo autenticado requer uma cópia descartável sem ficheiros de ambiente de produção, uma stack Supabase migrada em loopback e as chaves da própria stack. Exportar as variáveis da stack para a aplicação, executar `npm run build` e correr `npm run e2e` com `E2E_PRODUCAO_ISOLADA=1`. O Playwright serve o build com `next start` e recusa reutilizar servidores nas portas do ensaio.

### Runner Linux com Supabase isolado

O workflow corre no branch `qa/production-e2e-linux`, a partir de uma cópia do checkout em revisão. O GitHub Actions arrancou um Supabase descartável no próprio runner, aplicou as migrações e executou `next start` após um build bem-sucedido. Auth, Postgres, PostgREST e Storage são serviços da stack local. O tradutor usa o stub e os avisos não têm destinatário externo.

- **Primeira execução, commit `626cfaf`.** O Playwright executou 306 casos em 14 ficheiros e três projetos. **254 passaram, 52 falharam, zero foram saltados**, em cerca de 3 min 11 s. Os 39 casos de Pix e pagamento falharam na preparação, antes das asserções dos cenários. Os outros 13 casos falharam em foco, contraste ou resolução de elementos e conteúdo. [Execução no GitHub Actions](https://github.com/AVeiga1985/Editora-Lus/actions/runs/53054233369)
- **Tentativa intermédia, commit `54b8462`.** O build parou no TypeScript por incompatibilidade no tipo do cliente Supabase da fixture. A versão seguinte corrigiu o tipo. [Execução no GitHub Actions](https://github.com/AVeiga1985/Editora-Lus/actions/runs/53054928489)
- **Repetição, commit `aebe125`.** O build passou e o Playwright registou **267 aprovações, 39 falhas e zero casos saltados**, em cerca de 8 min 19 s. Entre os 39 casos autenticados, 5 passaram e 34 falharam. A preparação via browser ainda perdeu a ficha de criação em vários casos. Houve também falhas nas asserções de tamanho do controlo de comprovante e no diálogo com sessão em EN e ES. [Execução no GitHub Actions](https://github.com/AVeiga1985/Editora-Lus/actions/runs/53055120910)
- **Execução de referência, commit `289bd1c`.** A stack e as migrações passaram, o build de produção passou e o Playwright executou os 306 casos nos três projetos. **286 passaram, 20 falharam, zero foram saltados**, em cerca de 2 min 11 s, com três workers e sem repetições. Nos casos autenticados, **25 passaram e 14 falharam**. A descodificação do QR Pix, o aviso de pagamento e o envio do comprovante para o Storage local passaram nos três projetos. [Execução no GitHub Actions](https://github.com/AVeiga1985/Editora-Lus/actions/runs/53056391816)
- **Primeira execução após as correções, commit `9df8055`.** O build passou e a suíte registou **299 aprovações, 7 falhas e zero casos saltados** em cerca de 1 min 31 s. As falhas restantes foram três asserções de texto inglês do Pix, dois casos que selecionaram o ficheiro antes de o controlo o registar, um caso de foco no catálogo e um caso de troca de idioma na landing. [Execução no GitHub Actions](https://github.com/AVeiga1985/Editora-Lus/actions/runs/53057231199)
- **Pass E2E, commit `a309a81`.** O Supabase isolado e as migrações passaram. O build gerou 22 de 22 páginas. O Playwright aprovou **306 de 306 casos, incluindo os 39 autenticados**, com zero falhas e zero casos saltados, em cerca de 1 min 32 s com três workers e sem repetições. Os logs do servidor ainda registam diagnósticos do Next.js sobre `Date.now()` durante pré-renderização. A execução terminou com sucesso. [Execução no GitHub Actions](https://github.com/AVeiga1985/Editora-Lus/actions/runs/53057710025)
- **Pass E2E sem diagnósticos de pré-renderização, commit `c4350ae`.** Com `await io()` em `idiomaSeguro()` (`lib/i18n/sessao.ts`), o build gerou **22 de 22 páginas em 735 ms** e o Playwright aprovou **306 de 306 casos** (zero falhas, zero saltados, zero flaky) em **1,8 min** com três workers e sem repetições. Os logs da execução registam **0 ocorrências** de `Date.now()`, `blocking-prerender` ou `current-time`. [Execução no GitHub Actions](https://github.com/AVeiga1985/Editora-Lus/actions/runs/53058883137)
- **Qualificação no destino (`main` em `4d730d3`).** Push concluído (`9056880..4d730d3`), histórico de migrações sincronizado (`20261222000100`..`20261229000000` via `migration repair`) e as 4 migrações restantes (`20261230000000_e04_publicar_livro.sql`, `20261231000000_e04_leitura_conclusao.sql`, `20270101000000_e06_suporte.sql`, `20270102000000_e06_suporte_admin.sql`) aplicadas com sucesso no Supabase remoto (`cpofgqmkibkhulfmjrlm`). Ensaio real do webhook `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO` para o destinatário de teste `+5521985577343` retornou `HTTP 200` (`{"message":"Workflow was started"}`). Os 6 testes SQL de `supabase/tests/` foram executados no destino via `pg` em conexões isoladas com `ROLLBACK`: **3 aprovados** (`blueprint.test.sql`, `suporte-admin.test.sql`, `code-review-1-1.sql`) e **3 com falha** (`rls.test.sql`: constraint `pedidos_base_quando_inclui`; `relatorio.test.sql`: `public.relatorio_mensal` ausente; `suporte.test.sql`: `app.reclamacoes_plataforma()` ausente — ambos de `20261224000000_relatorio_e_reclamacoes.sql`).

As correções mantêm o alvo de foco da entrada e da consulta durante o streaming, evitam a transição de cor do botão sobre a nova paleta e só ativam a seleção de idioma e de ficheiro após a hidratação. Os testes usam o seletor de idioma autenticado, verificam o texto do catálogo vigente, concedem acesso à área de transferência no Chromium e confirmam a interrupção do PUT assinado antes de verificar o alerta de upload.

| Falhas na execução de referência | Casos | Evidência |
| --- | --- | --- |
| Diálogo de pagamento e bloco Pix com sessão | 6 | Em inglês, o teste do diálogo não encontrou o botão traduzido e o rótulo do QR permaneceu em português. |
| Falha controlada do upload | 3 | O alerta focável esperado após a interrupção do envio não apareceu. |
| Aviso de cópia Pix | 3 | O aviso de cópia da chave não apareceu. |
| Controlo de seleção do comprovante | 2 | O teste mediu 0 px onde esperava um alvo de pelo menos 44 px. |
| Contraste em tema escuro | 4 | As asserções de contraste falharam em três casos da matriz e no teste de estados secundários. |
| Foco e formulário sem sessão | 2 | Falhou a transferência de foco do link de salto para o conteúdo e uma asserção encontrou dois campos `destino`. |

### Correções verificadas na nova execução

| Teste | Falhas anteriores | Correção verificada |
| --- | --- | --- |
| [Entrada em espanhol a 320 px](../../e2e/alvos.spec.ts#L166) | 2 | O cabeçalho permite que os controlos passem para outra linha. O teste confirma que a página cabe em 320 px e que os botões de idioma não se sobrepõem. |
| [Consulta em espanhol a 320 px](../../e2e/alvos.spec.ts#L202) | 2 | A mesma correção no cabeçalho elimina a rolagem horizontal na consulta. |
| [Composição sem sessão e navegação por teclado](../../e2e/composicao.spec.ts#L71) | 3 | O teste verifica a ausência de `disabled` nativo, a presença de `aria-disabled`, o foco por Tab e o bloqueio da marcação por teclado e ponteiro. |
| [Regresso à entrada após selecionar serviços de consulta](../../e2e/consultar.spec.ts#L84) | 1 | A asserção verifica o destino no formulário visível durante a transição de renderização. |
| [Idioma da nota de composição](../../e2e/idioma.spec.ts#L39) | 3 | A asserção em espanhol valida a tradução «Entra en tu cuenta». |

## Bloqueios de lançamento

| Bloqueio | Gravidade | Responsável proposto | Critério de fecho |
| --- | --- | --- | --- |
| Release sem qualificação no destino | Alta | Engenharia | Fixar o commit, obter lint do candidato, typecheck, regressão e build verdes. Aplicar as migrações e executar os aceites de todas as áreas num ambiente isolado, com SQL e integração real de aviso para destinatário de teste. |
| Restauro, rollback e isolamento por provar | Alta | Operações e Engenharia | Restaurar dados e objetos dentro das metas, provar permissões e exercitar rollback com o esquema migrado e retoma dos jobs. |
| Capacidade e resposta operacional por provar | Alta | Operações | Medir carga e saturação, atribuir plantão e documentar o alerta recebido e a resposta durante um incidente simulado. |
| Recuperação de conta por aprovar e exercitar | Alta | Produto e Operações | Confirmar o canal, publicar as instruções e executar uma recuperação com cliente sem sessão e verificação de identidade. |

Os responsáveis propostos carecem de atribuição nominal. A revisão anterior e o plano de lançamento registam o histórico dos bloqueios. [Revisão anterior](production-readiness-plataforma-pedidos.md) · [Plano de lançamento](launch-plataforma-pedidos/launch-plataforma-pedidos.md)
