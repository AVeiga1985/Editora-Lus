---
title: Runbooks operacionais — Editora LUS
status: draft
related:
  - production-readiness-produto-inteiro.md
  - launch-plataforma-pedidos/launch-plataforma-pedidos.md
---

# Runbooks operacionais — Editora LUS

> [!IMPORTANT]
> Este documento define os procedimentos propostos para fechar os bloqueios operacionais de `production-readiness-produto-inteiro.md`. Os **ensaios reais**, a **atribuição nominal do plantão** e o **aceite de Produto/Operações** permanecem pendentes de execução.

---

## 1. Recuperação assistida de conta

### Contexto
A recuperação automática por e-mail está desligada na interface atual. Clientes sem sessão precisam de um caminho assistido seguro.

### Canal e triagem
1. Cliente entra em contato pelo canal oficial de suporte (WhatsApp / e-mail institucional definido por Produto).
2. Operador registra a solicitação com data, hora e canal de entrada.

### Verificação de identidade (obrigatória antes de qualquer ação)
Confirmar **pelo menos 2** itens compatíveis com o cadastro em `app.profiles` / `app.pedidos`:
- E-mail cadastrado na conta.
- Telefone/WhatsApp cadastrado (formato E.164).
- Número de um pedido recente ou data aproximada do último pagamento.

### Ação técnica (admin autorizado)
1. Acessar o painel do Supabase Auth (`cpofgqmkibkhulfmjrlm`) ou usar a API administrativa (`auth.admin.generateLink` / `auth.admin.updateUserById`).
2. Gerar link temporário de recuperação ou redefinir senha com obrigação de troca imediata pelo cliente.
3. Enviar o link **somente** pelo canal verificado (nunca em grupo ou para contato não confirmado).
4. Confirmar com o cliente o acesso restaurado e registrar o fechamento do atendimento.

### Critério de aceite (pendente de ensaio)
- Executar 1 simulação completa com conta de teste sem sessão, validando verificação de identidade, envio pelo canal acordado e login bem-sucedido.

---

## 2. Ensaio de restauro e rollback (RPO ≤ 24 h / RTO ≤ 4 h)

### Restauro de banco e Storage
1. Criar/selecionar um ambiente isolado descartável (nunca restaurar sobre produção).
2. Restaurar o backup mais recente do Postgres do Supabase no ambiente isolado.
3. Conferir:
   - Contagem e integridade de `app.pedidos`, `app.notificacoes`, `app.conversas`, `app.arquivos`.
   - Existência dos objetos correspondentes no Supabase Storage (comprovantes, blueprints e livros publicados).
4. Registrar os horários reais:
   - **Início do incidente simulado** → **timestamp do backup restaurado** = **RPO medido** (meta ≤ 24 h).
   - **Início do restauro** → **aplicação funcional no ambiente isolado** = **RTO medido** (meta ≤ 4 h).

### Rollback de aplicação com esquema migrado
1. Identificar o deployment anterior estável na Vercel.
2. Promover o deployment anterior (rollback do binário sem reverter migrações destrutivamente).
3. Validar smoke tests básicos: landing (`/`), login (`/entrar`), consulta (`/consultar`) e painel (`/admin`).

### Critério de aceite (pendente de ensaio)
- Evidência datada com RPO e RTO medidos, integridade banco↔Storage confirmada e rollback de aplicação testado.

---

## 3. Alertas acionáveis e plantão

### Sinais mínimos a monitorar
| Sinal | Origem | Severidade | Ação imediata |
| --- | --- | --- | --- |
| Queda da aplicação / HTTP 5xx persistente | Vercel / Uptime monitor | Alta | Acionar plantão, verificar logs e considerar rollback |
| Falhas de autenticação ou criação de pedido | Logs Next.js / Supabase | Alta | Verificar status do Supabase Auth/Postgres e Pool |
| Backlog de notificações `n8n` / falhas de webhook | `app.notificacoes` (`estado = 'falhou'`) | Média | Verificar `n8n`, `N8N_HEADER_AUTH` e reenviar pendências |
| Falha no upload/download de livro ou comprovante | Supabase Storage / logs API | Média | Verificar quotas, permissões e integridade do bucket |

### Fluxo de resposta
1. Receber alerta com rota/fluxo afetado e horário.
2. Localizar o pedido, conversa ou arquivo afetado via `app.notificacoes` / `app.pedidos_operacao` / logs Vercel.
3. Comunicar o status ao canal de plantão e registrar causa raiz e mitigação após normalização.

### Atribuição nominal (pendente de preenchimento)
- **Responsável primário (Engenharia):** _a definir_
- **Responsável secundário (Operações):** _a definir_
- **Aprovador de abertura (Produto):** _a definir_

### Critério de aceite (pendente de ensaio)
- Disparar 1 falha controlada em ambiente de teste, confirmar recebimento do alerta acionável e localizar o registro afetado em menos de 15 minutos.
