---
title: Plano de lançamento da Plataforma de Pedidos
template: launch
version: 1.3.0
status: final
created: "2026-12-31"
updated: "2026-12-31"
sources:
  - ../plataforma-pedidos.md
  - ../production-readiness-plataforma-pedidos.md
---

# Plano de lançamento da Plataforma de Pedidos

## Índice

- [Responsáveis](#responsáveis)
- [Objetivo](#objetivo)
- [Contexto](#contexto)
- [Público](#público)
- [Métricas de sucesso](#métricas-de-sucesso)
- [Decisão de lançamento](#decisão-de-lançamento)
- [Mensagens](#mensagens)
- [Preço](#preço)
- [Atividades e canais](#atividades-e-canais)
- [Prontidão](#prontidão)

## Responsáveis

Coordenação do lançamento e aprovação final por confirmar.

## Objetivo

Abrir a Plataforma de Pedidos a um grupo de cinco clientes reais convidados com o percurso completo, do pagamento por Pix à entrega do livro. A data fica por confirmar e só será marcada depois de registada a evidência de fecho de todos os bloqueios de prontidão.

## Contexto

A [Plataforma de Pedidos](../plataforma-pedidos.md#description) reúne a compra do livro personalizado, o briefing, a revisão do blueprint e a entrega do livro. A equipa editorial acompanha o estado e os prazos pelo painel.

## Público

Convidar cinco clientes reais que já demonstraram interesse no livro personalizado e aceitem dar feedback sobre o percurso completo, do pagamento por Pix à entrega do livro. Os destinatários de aviso antecipado ficam por confirmar.

## Métricas de sucesso

A [iniciativa](../plataforma-pedidos.md#done-when) estabelece que pelo menos 80% dos pedidos do primeiro mês de operação real cumpram os dois prazos. O blueprint deve ser publicado até 24 horas após o envio do briefing e o livro até 48 horas após a aprovação do blueprint. Para a abertura por convite, apurar quantos dos cinco pedidos cumprem ambos os prazos e quantas falhas críticas ocorrem no percurso.

## Decisão de lançamento

A [revisão de prontidão](../production-readiness-plataforma-pedidos.md#bloqueios-de-lançamento) registou NO-GO para abrir a clientes reais. O fecho de todos os bloqueios registados na revisão é condição para marcar a data. Cada bloqueio permanece em aberto até que a evidência de fecho esteja registada. Quem valida essa evidência fica por confirmar.

Só avançar para uma abertura mais ampla se pelo menos quatro dos cinco pedidos cumprirem ambos os prazos e não ocorrer nenhuma falha crítica.

Conta como falha crítica qualquer uma destas ocorrências.

- Pagamento perdido ou duplicado.
- Perda de dados.
- Acesso indevido a dados de outro cliente.
- Bloqueio que impeça concluir o pedido ou aceder ao livro.

## Mensagens

No convite por WhatsApp, informar cada cliente de que faz parte do primeiro grupo a usar a plataforma e de que receberá um questionário curto após a entrega do livro.

## Preço

Os cinco clientes convidados pagam o preço normal do livro, sem desconto nem condição comercial especial.

## Atividades e canais

| Atividade | Canal | Momento | Responsável |
| --- | --- | --- | --- |
| Enviar o convite aos cinco clientes selecionados | WhatsApp | Após o fecho dos bloqueios, na data de abertura a definir | Por confirmar |
| Enviar a cada cliente o link do questionário curto sobre o percurso completo | WhatsApp | Após a entrega do respetivo livro | Por confirmar |

## Prontidão

Marcar cada item como concluído apenas depois de registar a evidência exigida junto do respetivo item. A regressão está fechada e quatro bloqueios estão em aberto. A verificação documental abrangeu o checkout de `main` em `9056880` e o histórico Git disponível localmente.

- [x] **Regressão.** Registar o resultado da suíte completa no commit candidato, com o identificador do commit e a execução aprovada. O relatório deve mostrar que os testes do briefing passam e que a suíte de administração arranca e passa.

  **Evidência encontrada.** A [revisão](../production-readiness-plataforma-pedidos.md#verificações-locais), baseada em `d93242e`, registou 501 testes aprovados, duas falhas no briefing e uma suíte de administração que não arrancou. Os commits `b63d03c` e `ba51385` alteraram o briefing e os testes afetados. Execução completa em 2026-12-31, no commit `9056880f5ae5a4e8f0d822bcefa66a970cb575f9`, com `npm run test -- --reporter=dot` (Vitest 5.1.2). Resultado: **75 de 75 ficheiros e 508 de 508 testes aprovados**, código de saída 0, duração de 101,65 s. A execução emitiu avisos de React e do ambiente de teste.
- [ ] **Release no ambiente de destino.** Registar o build do commit candidato e a aplicação das migrações num ambiente isolado. Anexar o resultado do ensaio Pix → briefing → aprovação → publicação → download, incluindo a verificação de isolamento entre contas e a entrega do aviso pela integração real a um destinatário de teste.

  **Evidência encontrada.** A [revisão](../production-readiness-plataforma-pedidos.md#verificações-locais) registou um build de produção bloqueado localmente e deixou os ensaios E2E, SQL e de integração no destino por executar. Nova verificação local no commit `9056880`:

  - **Build padrão, falhou.** `npm run build` terminou com código 1. O worker do PostCSS recebeu `EACCES` ao ligar-se ao Turbopack em loopback.
  - **Build alternativo, falhou.** `npm run build -- --webpack` compilou e terminou com código 1 na validação TypeScript. As páginas de consulta, entrada e pedido exportam, respetivamente, `ConsultaDoCliente`, `ColunaDoPedido` e `PedidoDoCliente`, rejeitados pelos tipos de rota gerados.
  - **Reverificação após a correção dos exports.** No checkout de `9056880` com a correção local, `npm run build -- --webpack` terminou com código 0. A validação TypeScript passou, as 22 páginas previstas foram geradas e as rotas de consulta, entrada e pedido constam do resultado. Os 17 testes das três páginas passaram. O build padrão `npm run build` continuou a falhar com `EACCES` na ligação local entre o PostCSS e o Turbopack.
  - **Pré-verificação do ambiente isolado.** Docker e Podman não estão disponíveis. As portas locais de API e Postgres definidas em [supabase/config.toml](../../../supabase/config.toml) (54321 e 54322) não responderam. O checkout não identifica um projeto separado de homologação. O procedimento local está documentado no [guia da base de dados](../../../supabase/README.md#aplicar-procedimento-do-dono).
  - **Preparação do ensaio.** Confirmar um projeto de homologação separado e configurar nele a aplicação, a base, o Auth e o Storage. Preparar um administrador, dois clientes de teste, dados Pix de teste, ficheiros de blueprint e livro e um destinatário de teste para a integração real de aviso. Aplicar e registar as migrações em ordem. Validar o percurso com o primeiro cliente e verificar o isolamento com o segundo. Registar o identificador da versão, o alvo, o resultado de cada etapa e a confirmação de entrega do aviso.
  - **Migrações, por executar.** O procedimento local exige Docker, indisponível nesta máquina. Não foi identificado um projeto Supabase de homologação isolado. Nenhuma migração foi aplicada à base configurada.
  - **Ensaio Pix à entrega, por executar.** Continua pendente num ambiente isolado migrado, incluindo o isolamento entre contas e a confirmação de entrega do aviso a um destinatário de teste.
- [ ] **Restauro e rollback.** Registar um ensaio de restauro do Postgres e dos ficheiros do Storage, com perda de dados de até 24 horas (RPO) e recuperação em até 4 horas (RTO). Anexar a validação do pedido, do download e do link público após o restauro, bem como o resultado do rollback da aplicação com o esquema migrado.

  **Evidência encontrada.** A [revisão](../production-readiness-plataforma-pedidos.md#recuperação-e-segurança) documenta as verificações a executar. Faltam resultados do restauro de dados e ficheiros, medições de RPO e RTO e um ensaio registado do rollback com o esquema migrado.
- [ ] **Operação e capacidade.** Registar a escala de plantão, as instruções de resposta e o resultado de um alerta de teste que permita localizar o pedido afetado. Anexar as medições de latência e saturação sob a carga prevista para a abertura.

  **Evidência encontrada.** A [revisão](../production-readiness-plataforma-pedidos.md#capacidade) contém estimativas de carga. A secção de [observabilidade](../production-readiness-plataforma-pedidos.md#observabilidade) regista meios de triagem pontual. Faltam medições sob carga, escala de plantão, instruções de resposta e resultado de alerta de teste.
- [ ] **Recuperação de conta.** Registar a aprovação e as instruções da via de recuperação. Anexar o resultado de um teste que comprove a verificação da identidade e o restabelecimento do acesso à conta.

  **Evidência encontrada.** A [revisão](../production-readiness-plataforma-pedidos.md#recuperação-e-segurança) registou a recuperação autónoma indisponível. Falta registo de aprovação, instruções e teste de uma via de recuperação com verificação de identidade.

Os responsáveis e a validação da evidência ficam por confirmar. Os critérios de origem constam da [revisão de prontidão](../production-readiness-plataforma-pedidos.md#bloqueios-de-lançamento).
