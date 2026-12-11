---
title: "Plataforma de Pedidos de Blueprint — Editora LUS"
template: brief
label: "Product Brief"
version: 1.4.0
status: final
mode: freeform
updated: 2026-12-07
---

# Plataforma de Pedidos de Blueprint — Editora LUS

## Executive summary

A Editora LUS vende, pela landing page, a criação de livros personalizados com a tecnologia LUSNE. Hoje a landing não tem para onde levar o cliente: não há cadastro, cobrança, coleta do briefing nem entrega. Este projeto constrói o sistema web que fica atrás do botão da landing.

O cliente se cadastra, paga por Pix, responde a um formulário guiado de 22 perguntas e recebe no próprio painel o blueprint do livro (em até 24 horas) e, depois de aprová-lo, o livro pronto (em até 48 horas depois da aprovação). Nessas 48 horas o livro e o manuscrito são a mesma entrega. O texto da landing passa a declarar esses prazos. A equipe opera tudo por um painel de administração: confirma pagamentos, acompanha prazos e publica os arquivos produzidos no LUSNE.

A v1 organiza um processo que continua manual em dois pontos, por decisão: a conferência do Pix e a produção do blueprint e do livro. O sistema nasce em português, inglês e espanhol, e será ampliado depois.

## Problem

A landing promete prazo curto e escopo claro, mas não existe um caminho único entre o clique do cliente e a entrega. Sem sistema, cadastro, pagamento, briefing, revisões e entrega teriam de acontecer por conversa, o que impede cumprir prazos de 24 e 48 horas com mais de poucos pedidos simultâneos e deixa a equipe sem visão do que está pendente ou atrasado.

*Suposição a confirmar: a dor descrita acima é inferida do pedido; o volume atual de pedidos e como eles são atendidos hoje não foram informados.*

## Solution

Um sistema web com dois painéis, ligado à landing existente.

```mermaid
flowchart LR
  A[Landing] --> B[Cadastro]
  B --> C[Tela Pix]
  C --> D[Cliente clica<br>Pagamento realizado]
  D --> E[Admin confere extrato<br>e confirma]
  E --> F[WhatsApp via n8n<br>com link de acesso]
  F --> G[Formulário<br>22 perguntas]
  G --> H[Blueprint<br>até 24h]
  H --> I{Aprova?}
  I -- comentário, até 2x --> H
  I -- sim --> J[Livro pronto<br>até 48h]
  J --> K[Visualizar, baixar<br>e compartilhar]
```

**Cadastro e pagamento.** O cliente informa nome, sobrenome, WhatsApp, e-mail e senha, ou entra com Google e completa nome, sobrenome e WhatsApp (o e-mail é o da conta Google). Em seguida vê a chave Pix, com Nome: Luis Carlos de Oliveira e Banco: Bradesco para conferência.

**Painel do cliente.** O login é por e-mail e senha ou Google, com o botão "Esqueceu a senha" que envia o link de recuperação para o e-mail usado no cadastro (no caso do Google, o e-mail da conta Google). O que o cliente vê depende do estado do pedido:

| Estado | O que o cliente vê |
|---|---|
| Cadastrado, sem aviso de pagamento | Painel desativado, "Aguardando confirmação do pagamento." e botão "Pagamento realizado" |
| Avisou que pagou | "Pagamento em análise" |
| Pagamento confirmado | Formulário de 22 perguntas, uma liberada por vez; cada resposta é salva ao enviar |
| Respondendo | Barra lateral com o progresso das perguntas; clicar em qualquer pergunta anterior volta para ela e permite editar a resposta |
| Formulário completo | Aguardando o blueprint |
| Blueprint publicado | Visualização do blueprint, campo de comentário (até 2 revisões) e aprovação. Situação "revisão" enquanto houver comentário aberto |
| Duas revisões usadas | Campo de comentário desabilitado; resta aprovar |
| Aprovado | "Criação de livro pendente": aguardando o livro |
| Livro publicado | "Livro concluído": visualizar, baixar em PDF, EPUB ou DOCX, e compartilhar por link público |

No formulário, a explicação e os exemplos de cada pergunta aparecem em fonte menor e cinza. Ao enviar a 22ª resposta, o sistema pede confirmação do envio do formulário: em "OK" o formulário é enviado e não pode mais ser editado; em "Cancelar" o cliente continua livre para escolher a pergunta que quer editar. O conteúdo das perguntas está em `formulario-blueprint-22-perguntas.md`.

**Painel do admin.** A aba Clientes lista os cadastrados, com filtro por situação: pendente de pagamento, pagamento realizado, formulário enviado, revisão, criação de livro pendente, livro concluído, blueprint atrasado e criação de livro atrasado. As duas últimas são calculadas, não marcadas à mão: **blueprint atrasado** é o pedido sem blueprint publicado 24 horas depois da 22ª resposta, e **criação de livro atrasado** é o pedido sem livro publicado 48 horas depois da aprovação. Ao abrir um cliente, o admin vê os dados, o aviso de pagamento e o botão que confirma o pagamento. A confirmação dispara o webhook do n8n, que envia o link de acesso pelo WhatsApp. O admin lê as respostas e os comentários, faz upload do blueprint e do livro gerados fora do sistema (LUSNE) e recebe alertas de pendências e de prazos estourados. Há ainda cadastro de outros administradores e tela de perfil com troca de senha.

**Retenção.** Cadastro que não conclui o pagamento é mantido por 90 dias contados da data do cadastro e, passado esse prazo, excluído do banco. Quem pagou e teve o pagamento confirmado não entra nessa regra.

## What makes it different

Para o cliente, a diferença em relação a contratar por conversa é saber sempre em que etapa está e ter briefing, revisões e arquivo final em um só lugar, nos três idiomas da landing. Para a editora, é ter prazos de 24 e 48 horas visíveis e cobráveis. Não foi feita comparação com concorrentes; o brief não afirma vantagem de mercado.

## Who it serves

- **Cliente autor.** Pessoa com uma ideia de livro, de ficção ou não ficção, que chegou pela landing. Não é necessariamente técnica nem escritora experiente, por isso as perguntas trazem explicação e exemplos. Quer ver o projeto avançar sem precisar perguntar.
- **Administrador da editora.** Confere pagamentos, produz no LUSNE e publica as entregas. Precisa saber, ao abrir o painel, o que está esperando por ele e o que está atrasado.

## Scope

**Dentro da v1**

- Botão de entrada na landing que abre o cadastro.
- Recuperação de senha por e-mail, com o botão "Esqueceu a senha" no login.
- Expurgo automático de cadastros sem pagamento após 90 dias contados do cadastro.
- Filtro por situação na lista de clientes do admin.
- Ajuste do texto de prazo da landing: blueprint em até 24h, livro em até 48h após a aprovação.
- Cadastro e login por e-mail e senha ou Google.
- Tela Pix com chave estática e confirmação manual pelo admin.
- Envio do link de acesso pelo WhatsApp por meio do webhook n8n existente.
- Formulário sequencial de 22 perguntas com salvamento por resposta, navegação lateral entre perguntas, edição de respostas anteriores e confirmação antes do envio final.
- Interface em português, inglês e espanhol.
- Publicação, visualização, comentário (as 2 revisões) e aprovação do blueprint.
- Publicação, visualização, download (PDF, EPUB, DOCX) e compartilhamento por link público do livro.
- Painel admin: clientes, confirmação de pagamento, uploads, alertas de prazo e pendência, gestão de administradores, perfil com troca de senha.

**Fora da v1**

- Conferência automática de Pix ou outro meio de pagamento.
- Geração do blueprint ou do livro pelo sistema (o LUSNE continua externo).
- Contagem de prazo visível para o cliente.
- Reformulação da landing além de dois pontos: o botão de entrada e o texto de prazo da oferta.
- Capa, diagramação, ISBN e publicação, que a landing já declara como serviços à parte.

**Restrições**

- Banco e autenticação no projeto Supabase já criado, com RLS ativo e políticas por papel: o cliente lê e grava apenas as próprias linhas; o admin lê tudo.
- O envio do link de recuperação de senha depende de um provedor de e-mail configurado no Supabase; o provedor ainda não foi escolhido.
- Admin inicial criado a partir de credenciais em `.env.local`, arquivo que não entra no repositório. O e-mail `admin@gmail.com` é provisório e será substituído pelos endereços permanentes da editora; a senha inicial é trocada no primeiro acesso.

## Vision

O projeto básico será ampliado. Caminhos naturais, nenhum comprometido: pagamento com confirmação automática, integração direta com o LUSNE e venda dos serviços à parte (capa, diagramação, ISBN, publicação) dentro do mesmo painel.