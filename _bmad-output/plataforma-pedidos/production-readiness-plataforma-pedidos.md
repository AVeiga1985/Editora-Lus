---
title: Prontidão para produção da Plataforma de Pedidos
template: production-readiness
status: final
sources:
  - arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - .memlog.md
  - ../../README.md
  - ../../supabase/README.md
  - ../../playwright.config.mts
  - ../../lib/n8n/dispatcher.ts
  - ../../lib/traducao/servicos.ts
  - ../../components/entrada/formulario.tsx
---

# Prontidão para produção da Plataforma de Pedidos

**NO-GO para abertura a clientes reais.** O ensaio da release no ambiente de destino, o restauro de dados e ficheiros e a operação de incidentes continuam sem evidência suficiente para aprovar o lançamento.

## Índice

- [Serviço e criticidade](#serviço-e-criticidade)
- [Dependências e modos de falha](#dependências-e-modos-de-falha)
- [Capacidade](#capacidade)
- [Observabilidade](#observabilidade)
- [Recuperação e segurança](#recuperação-e-segurança)
- [Verificações locais](#verificações-locais)
- [Bloqueios de lançamento](#bloqueios-de-lançamento)

## Serviço e criticidade

Revisão do checkout de `main` em `d93242e`, incluindo a documentação local. O escopo assumido é a abertura pública do fluxo de pedidos, desde o Pix até à publicação do livro, incluindo conta, administração e suporte. A indisponibilidade interrompe pedidos e entregas. Uma perda de estado pode obrigar à reconciliação manual de pagamentos e ao reenvio de ficheiros. A classificação formal de criticidade e a escala de plantão estão por confirmar.

A [arquitetura](arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md) fixa P95 de leitura do painel ≤ 1,5 s com 500 pedidos, P95 de escrita RPC ≤ 500 ms e upload de 50 MB em até 3 minutos. RPO ≤ 24 h e RTO ≤ 4 h são metas de recuperação. Meta de disponibilidade e janela de medição por confirmar. Os prazos comerciais de 24 h e 48 h medem a operação editorial.

## Dependências e modos de falha

```mermaid
flowchart LR
    U[Cliente e equipa editorial] --> V[Next.js na Vercel]
    V --> A[Supabase Auth]
    V --> D[Supabase Postgres e pg_cron]
    V --> S[Supabase Storage]
    V --> N[n8n]
    N --> W[WhatsApp]
    V --> T[LibreTranslate]
    U --> P[Banco Pix]
    U -->|Aviso de pagamento| V
```

| Modo | Estado | Evidência e fecho |
| --- | --- | --- |
| Timeout no envio de confirmação de pagamento ao n8n | pass | O dispatcher limita o POST a 10 s e tem teste unitário de timeout. A entrega e o reenvio no destino exigem ensaio separado. |
| Quotas, reenvio concorrente e WhatsApp entregue antes de falhar a atualização de estado | unverified | O POST e a atualização da notificação ocorrem em operações distintas. Testar falha parcial e verificar deduplicação no destino. |
| Indisponibilidade do tradutor | unverified | Há timeout no cliente de tradução e stub no Playwright. Exercitar o fallback com a integração do destino. |
| Falha de Auth, Postgres, Storage ou região | unverified | Exercitar perda de conexão, saturação do pool, indisponibilidade regional, interrupção de upload e recuperação. Limites e isolamento no destino por confirmar. |
| Migração com locks, versões desencontradas, relógios e eventos fora de ordem | unverified | Há migrações e testes SQL. Ensaiar aplicação sobre esquema representativo, compatibilidade com a versão anterior e comportamento de prazos e jobs após interrupção. |
| Perda ou divergência silenciosa entre pedido, pagamento, ficheiro e notificação | unverified | Exercitar reconciliação Pix, download e ligação pública após falha parcial e restauro. |
| Pressão de memória, disco, armazenamento ou rajadas de leituras | unverified | Medir upload e leitura de livros, execução da aplicação e pool em carga. |
| Expiração e rotação de segredos e certificados | unverified | Exercitar rotação, revogação e restabelecimento de acesso no destino. |
| Cache stampede e mensagem irrecuperável numa fila dedicada da aplicação | n/a | O desenho revisto não descreve cache partilhada nem broker dedicado da aplicação. Falhas de notificação e rajadas estão cobertas acima. |

## Capacidade

A arquitetura estima 30 pedidos por mês, até 60 escritas de resposta por dia e até quatro uploads por dia. O teto medido, perfil de pico, limites do pool e tempo de escalar estão **unverified**. O primeiro recurso a saturar num pico de 10× permanece indeterminado. Medir painel, RPC e Storage sob a mesma carga, com quotas do n8n e do WhatsApp conhecidas.

## Observabilidade

**Unverified.** O estado de envio e os códigos de falha do dispatcher permitem triagem pontual. Faltam evidências de painel operacional, rastreio entre aplicação e integrações, alertas de impacto, responsável de plantão e instruções de resposta. O aceite exige gerar uma falha controlada, receber o alerta e localizar o pedido afetado.

## Recuperação e segurança

- **Unverified.** Restaurar Postgres e ficheiros do Storage em ambiente isolado. Medir RPO e RTO e validar a ligação entre pedido, download e link público.
- **Unverified.** Ensaiar rollback da aplicação com o esquema migrado e documentar como suspender novas compras e envios durante um incidente.
- **Unverified.** Há políticas RLS e testes SQL versionados. Confirmar os grants, o isolamento entre clientes, a publicação e a separação de credenciais no destino.
- **Gap.** A recuperação autónoma de senha está indisponível na interface. Aprovar e testar uma via de recuperação para clientes antes da abertura.

## Verificações locais

- **Gap.** Vitest registou 501 testes aprovados, duas falhas no briefing (banner offline duplicado e repetição de envio) e uma suíte de administração que nem arrancou devido à importação de `server-only`.
- **Pass no escopo.** O typecheck passou na repetição após o build. O lint dos ficheiros JavaScript e TypeScript versionados terminou sem erros e com um aviso. O lint global parou por permissões em diretórios locais.
- **Unverified.** O build de produção continuou bloqueado na ligação local do Turbopack mesmo após a repetição com acesso de rede. E2E, SQL e integrações no destino ficaram por executar nesta revisão.
- O catálogo BMAD não executou por falta de PyYAML no Python disponível. A revisão aplicou diretamente o modelo local e a respetiva orientação.

## Bloqueios de lançamento

| Bloqueio | Gravidade | Responsável proposto | Critério de fecho |
| --- | --- | --- | --- |
| Suíte de regressão vermelha | Alta | Engenharia | Resolver as falhas de briefing e a inicialização da suíte de administração e obter uma execução verde no commit candidato. |
| Release sem prova no destino | Alta | Engenharia e Operações | Registar build do commit candidato, aplicar migrações em ambiente isolado e executar o percurso Pix → briefing → aprovação → publicação → download, com teste de acesso entre contas e integração real de aviso com destinatário de teste. |
| Restauro e rollback por provar | Alta | Operações | Restaurar dados e ficheiros dentro das metas e executar rollback com o esquema migrado. |
| Operação e capacidade por provar | Alta | Operações | Atribuir plantão, disparar alertas de teste com runbook e medir latência e saturação sob carga de lançamento. |
| Recuperação de conta indisponível | Alta | Produto e Operações | Aprovar, documentar e testar uma via de recuperação com verificação de identidade. |

A assinatura do lançamento cabe aos responsáveis de Produto e Operações, com evidência técnica de Engenharia. Os papéis são propostas e carecem de atribuição nominal.
