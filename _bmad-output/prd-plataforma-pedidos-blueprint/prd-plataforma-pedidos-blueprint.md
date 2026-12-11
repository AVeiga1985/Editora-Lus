---
title: "Plataforma de Pedidos de Blueprint — Editora LUS"
template: prd
label: "Initiative PRD"
version: 1.6.0
description: "Outcomes, guardrails and the epic map for work with several capabilities."
agents: [bmad-agent-pm]
facilitation_order: [problem-and-users, journeys, scope-and-non-goals, okrs, invariants, shared-nouns-and-seams, capabilities-matrix, epic-map, deferred-decisions-and-risks]
guidance: C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/.agents/skills/bmod-method/doc-templates/guidance-method.md
rubric: C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/.agents/skills/bmod-method/doc-templates/rubric-planning.md
forbid_id_prefixes: [FR, REQ]
lint: uv run "{project-root}/_bmad/method/scripts/spec_lint.py" "{doc}"
status: final
created: "2026-12-07"
updated: "2026-12-14"
view: offer
mode: freeform
sources:
  - ../brief-plataforma-blueprint.md
  - ../formulario-blueprint-22-perguntas.md
  - ../../doc/mesa-design-system.html
---

# Plataforma de Pedidos de Blueprint — Editora LUS

## Table of Contents
- [Problem and users](#problem-and-users)
- [Journeys](#journeys)
- [Scope and non-goals](#scope-and-non-goals)
- [OKRs](#okrs)
- [Invariants](#invariants)
- [Shared nouns and seams](#shared-nouns-and-seams)
- [Capabilities Matrix](#capabilities-matrix)
- [Epic map](#epic-map)
- [Deferred decisions and risks](#deferred-decisions-and-risks)

## Problem and users
Este documento serve o dono do produto, a construção e os agentes que trabalham no repositório. Baseia-se no [brief do produto](../brief-plataforma-blueprint.md) (v1.4), no [formulário das 22 perguntas](../formulario-blueprint-22-perguntas.md) e no [design system](../../doc/mesa-design-system.html).

**O problema.** A landing vende um livro personalizado com blueprint em 24 horas e livro em 48 horas, mas o botão não leva a nenhum caminho: não há cadastro, cobrança, recolha do briefing nem entrega. Hoje isso só existe por conversa. Com 30 pedidos por mês — um por dia, com dois prazos encadeados — o processo conversacional deixa de caber: ninguém sabe o que está pendente, o que vence hoje e o que já estourou.

**Quem sofre pior.** A equipa da editora. O cliente espera; a editora carrega o risco de falhar um prazo prometido na landing. O custo é a promessa descumprida, não o pedido perdido.

**O que é.** Um sistema web com dois painéis ligados à landing. O cliente paga por Pix, responde a 22 perguntas e recebe no painel o blueprint e, após a aprovação, o livro. A equipa opera por um painel de administração. O blueprint é uma etapa do pedido; o produto comprado é o livro.

**Para quem**

- **Cliente autor.** Tem uma ideia de livro, veio pela landing e não é necessariamente técnico nem escritor experiente. Quer ver o projeto avançar sem perguntar.
- **Administrador da editora.** Confirma pagamentos, produz no LUSNE e publica as entregas. Ao abrir o painel precisa saber o que espera por ele e o que está atrasado. **É quem julga o sucesso desta iniciativa.**

**Fora do alcance da v1.** O cliente não vê contagem de prazo, não compra capa, diagramação, ISBN ou publicação, e não abre reivindicação de reembolso pelo blueprint dentro do sistema.

## Journeys
```mermaid
flowchart TD
  A[Cliente chega pela landing] -->|E01| B[Cadastra ou entra com Google]
  B -->|E01| C[Vê chave Pix e paga]
  C -->|E01| D[Clique em Pagamento realizado]
  D -->|E05| E[Admin confere e confirma]
  E -->|E05| F[WhatsApp com link de acesso]
  F -->|E02| G[Responde as 22 perguntas]
  G -->|E03| H[Recebe o blueprint em até 24h]
  H -->|E03| I{Aprova ou comenta}
  I -->|E03| J[Admin publica o livro em até 48h]
  J -->|E04| K[Lê, baixa e compartilha]
```

**UJ-1 — Comprar e entrar.** O cliente autor, vindo da landing, cria conta ou entra com Google, vê a chave Pix e avisa que pagou. *Começa:* no botão da landing. *Muda:* passa a aguardar confirmação. *Capacidades:* E01, E05.

**UJ-2 — Responder o briefing.** O cliente autor, com o pagamento confirmado, responde as 22 perguntas uma a uma. *Começa:* no link recebido por WhatsApp. *Muda:* o pedido fica em "aguardando blueprint". *Capacidades:* E02.

**UJ-3 — Revisar e aprovar o blueprint.** Com o blueprint publicado pelo admin, o cliente autor lê, pede alterações até duas vezes e aprova. *Começa:* no aviso de blueprint publicado. *Muda:* ao aprovar, o pedido fica em "criação de livro pendente". *Capacidades:* E03.

**UJ-4 — Receber o livro.** O cliente autor recebe o livro, lê em PDF ou EPUB no seu dispositivo, baixa ou compartilha por link público. *Começa:* no aviso de livro publicado. *Muda:* pedido concluído. *Capacidades:* E04.

**UJ-5 — Operar o dia.** O administrador abre o painel, vê o que está pendente e atrasado, confirma pagamentos, lê respostas e comentários e publica as entregas produzidas no LUSNE. *Começa:* no login do admin. *Muda:* os estados dos pedidos avançam. *Capacidades:* E05, com os estados publicados por E02, E03 e E04.

**UJ-6 — Produzir o blueprint.** O administrador vê na lista os pedidos com o formulário concluído, produz cada blueprint no LUSNE e publica-o por upload. *Começa:* no filtro "formulário enviado". *Muda:* o pedido fica à espera da leitura do cliente. *Capacidades:* E05.

**UJ-7 — Produzir o livro.** O administrador vê os pedidos aprovados, produz cada livro no LUSNE e publica-o por upload. *Começa:* no filtro "criação de livro pendente". *Muda:* o pedido fica concluído. *Capacidades:* E05.

## Scope and non-goals
**Dentro da v1**

- Botão de entrada na landing e ajuste do texto de prazo: 24h para o blueprint, 48h para o livro após a aprovação.
- Cadastro e login por e-mail e senha ou Google; recuperação de senha por e-mail.
- Tela Pix com chave estática, confirmação manual pelo admin e aviso "Pagamento realizado".
- Aviso por WhatsApp pelo webhook n8n existente (texto livre, Header Auth): o n8n avisa os administradores quando o cliente anuncia o pagamento e envia o link de acesso ao cliente quando o admin confirma o pagamento.
- Formulário sequencial de 22 perguntas, salvamento por resposta, navegação lateral, edição e confirmação do envio final.
- Blueprint: publicação pelo admin, visualização, até 2 revisões por comentário e aprovação.
- Livro: publicação, visualização, download em PDF, EPUB e DOCX e link público permanente.
- Livro contratado de 100 páginas; acima disso o excedente resolve-se por WhatsApp, fora do sistema.
- Painel do admin no primeiro release: filtros por situação, confirmação de pagamento, leitura de respostas e comentários, uploads, alertas de atraso, gestão de administradores, perfil e troca de senha.
- Interface em português, inglês e espanhol, pré-traduzida e selecionável.

**Depois, com o gatilho**

| Item | Traz quando |
|---|---|
| Reembolso ou crédito pelo blueprint antes do briefing | O primeiro cliente desistir depois de ver o preço e pedir devolução. |
| Contagem de prazo visível ao cliente | O cliente perguntar quanto falta na primeira semana de operação. |
| Conferência automática de Pix | Os 30 pedidos por mês deixarem de caber numa conferência manual diária. |

**Nunca**

- O sistema não gera blueprint nem livro: o LUSNE continua externo.
- O sistema não vende capa, diagramação, ISBN ou publicação; a landing já os trata como serviços à parte.
- O sistema não cobra excedente nem bloqueia o upload de um livro acima das 100 páginas contratadas: o excedente resolve-se por WhatsApp.
- O sistema não edita o livro publicado; correção é um novo upload do admin.

**Herdado de produto existente.** Não há código anterior: o repositório só tem documentos. A landing muda em dois pontos apenas, o botão e o texto de prazo. Todo o resto é aditivo.

## OKRs
**O1 — A promessa da landing é cumprida todo dia.** Julgado pelo administrador da editora ao final do primeiro mês com pedidos reais.

| ID | Medida | Hoje | Passable | Good | Excellent | Como se mede | Épicos |
|---|---|---|---|---|---|---|---|
| OKR-1 | Blueprint publicado nas 24h após o envio das respostas | não existe | ≥ 85% dos pedidos | ≥ 95% | 100% e mediana ≤ 12h | Envio final da 22ª resposta × upload do blueprint, lida mensalmente | E02, E03, E05 |
| OKR-2 | Livro publicado nas 48h após a aprovação | não existe | ≥ 85% | ≥ 95% | 100% e mediana ≤ 24h | Aprovação × upload do livro, lida mensalmente | E03, E04, E05 |
| OKR-3 | Pedidos com todos os prazos cumpridos no mês | não existe | ≥ 80% | ≥ 92% | 100% | Pedidos do mês em que o blueprint saiu até 24h após a 22ª resposta **e** o livro até 48h após a aprovação | E01..E05 |

**O2 — O cliente não precisa perguntar em que etapa está.** Julgado pelo administrador ao rever o volume de contatos fora do sistema.

| ID | Medida | Hoje | Passable | Good | Excellent | Como se mede | Épicos |
|---|---|---|---|---|---|---|---|
| OKR-4 | Clientes com pagamento confirmado que concluem o formulário sem pedir ajuda | não existe | ≥ 70% | ≥ 85% | ≥ 95% | Cadastros confirmados × envio final do formulário, lida mensalmente | E01, E02 |
| OKR-5 | Pedidos atrasados vistos pelo admin antes de o cliente reclamar | não existe | ≥ 80% | ≥ 95% | 100% | Primeiro aviso interno de atraso × primeira mensagem do cliente, lida mensalmente | E05 |

**Contra-métricas**

- **CM-1 contra OKR-3:** pedidos com pagamento feito e sem confirmação em mais de 24h. Impede que prazos cumpridos subam à custa de cadastros parados na tela Pix.
- **CM-2 contra OKR-1 e OKR-2:** aprovações feitas sem comentário e sem leitura. Impede que o prazo suba porque tudo é aprovado sem olhar.
- **CM-3 contra OKR-4:** respostas repetidas ou genéricas em vários pedidos. Impede que a conclusão do formulário suba com respostas vazias em série.

## Invariants
- **INV-1 — Leitura isolada:** Um cliente shall ler somente as próprias linhas.
- **INV-2 — Escrita isolada:** Um cliente shall escrever somente as próprias linhas.
- **INV-3 — Sem acesso cruzado:** Nenhum cliente shall aceder a dados de outro cliente.
- **INV-4 — Autoridade do admin:** IF um utilizador sem papel de administrador tentar abrir o painel do admin, THEN o sistema shall negar o acesso e registar a tentativa.
- **INV-5 — Sem tradução em pedido:** O sistema shall não traduzir textos durante cada pedido.
- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface em português, inglês ou espanhol conforme a escolha do utilizador.
- **INV-7 — Traduções revistas:** As traduções da interface shall ser mantidas no código e revistas.
- **INV-8 — Pagamento confirmado sobrevive:** Um cadastro com pagamento confirmado shall nunca ser expurgado.
- **INV-9 — Expurgo sem pagamento:** IF um cadastro estiver sem pagamento confirmado 90 dias após a data do cadastro, THEN o sistema shall excluir esse cadastro do banco.
- **INV-10 — Integridade do blueprint:** IF o pedido já tiver usado as duas revisões do blueprint, THEN o sistema shall impedir novo comentário e aceitar apenas a aprovação.
- **INV-11 — Blueprint atrasado:** O sistema shall calcular "blueprint atrasado" como o pedido sem blueprint 24h após a 22ª resposta.
- **INV-12 — Livro atrasado:** O sistema shall calcular "criação de livro atrasado" como o pedido sem livro 48h após a aprovação.
- **INV-13 — Prazos sem marcação manual:** Os atrasos shall decorrer das datas registadas no sistema, nunca de marcação manual do admin.
- **INV-14 — Publicação pelo upload:** O sistema shall registar a publicação do blueprint e do livro somente por upload do admin.
- **INV-15 — Publicação sem marcação manual:** O sistema shall não aceitar marcação manual de "publicado" em blueprint ou livro.
- **INV-16 — Upload limitado:** O sistema shall recusar ficheiros acima de 50 MB.
- **INV-17 — Extensões declaradas:** O sistema shall aceitar apenas as extensões declaradas para blueprint e livro.

## Shared nouns and seams
```mermaid
erDiagram
  CLIENTE ||--o| PEDIDO : abre
  PEDIDO ||--o| RESPOSTAS : recolhe
  PEDIDO ||--o{ BLUEPRINT : recebe
  BLUEPRINT ||--o{ REVISAO : tem
  PEDIDO ||--o{ LIVRO : entrega
  ADMIN }o--o| PEDIDO : opera
```

| Nome | O que é | Estados | Onde vive |
|---|---|---|---|
| **Cliente** | A conta do autor, criada por e-mail e senha ou Google | ativo | Supabase Auth + perfil |
| **Pedido** | A compra de um livro personalizado por um cliente | aguardando pagamento → em análise → confirmado → respondendo → aguardando blueprint → em revisão → aprovado → livro pendente → concluído | tabela `pedidos` (fonte do estado) |
| **Respostas** | As 22 respostas do formulário de um pedido | em preenchimento → enviado | tabela de respostas, uma por pergunta |
| **Blueprint** | O documento gerado no LUSNE e publicado pelo admin | publicado → aprovado | bucket de storage + registo |
| **Revisão** | Um comentário do cliente sobre o blueprint | aberta → atendida | tabela de revisões (máximo 2) |
| **Livro** | O arquivo final em PDF, EPUB e DOCX | publicado | bucket de storage + registo |
| **Admin** | Utilizador com papel de administrador | ativo | tabela de administradores |
| **Arquivo** | Um ficheiro publicado, do blueprint ou do livro | — | Supabase Storage |

Um pedido pertence a exatamente um cliente; um cliente abre vários pedidos ao longo do tempo. O estado do pedido é a única fonte de progresso que o cliente vê.

```mermaid
flowchart LR
  S[Sistema] -->|auth, tabelas, RLS| SB[Supabase sa-east-1]
  S -->|upload até 50 MB| ST[Supabase Storage]
  S -->|POST com Header Auth| N8N[n8n]
  N8N -->|texto livre| WA[WhatsApp do cliente]
  S -->|link público permanente| PUB[Livro em URL pública]
  S -->|recuperação de senha| EM[Provedor de e-mail]
  OP[Equipa da editora] -->|produz fora do sistema| LUSNE[LUSNE]
  LUSNE -->|ficheiros| OP
```

| Costura | O que cruza | Dono do outro lado | Estado |
|---|---|---|---|
| Supabase (sa-east-1, `cpofgqmkibkhulfmjrlm`) | Auth, tabelas, RLS | Editora LUS | Projeto existe; **schema público vazio**, nenhuma tabela criada |
| Supabase Storage, bucket `entregas` | Upload até 50 MB e leitura de blueprint e livro | Editora LUS | A criar |
| n8n, host do `N8N_BASE_URL`, Header Auth `Header-Auth-Editora-Lus` | `POST /webhook/cliente_confirma_pagamento` avisa os administradores quando o cliente anuncia o pagamento; `POST /webhook/envio_mensagem_acesso` envia o link de acesso quando o admin confirma o pagamento | Editora LUS | Existente, texto livre |
| Link público do livro | URL permanente, sem revogação | Editora LUS | Domínio a decidir |
| Provedor de e-mail | Recuperação de senha | Terceiro | **Último na fila** |
| Google OAuth | Login social | Google Cloud | **Trabalho novo** |
| LUSNE | Produção dos ficheiros | Equipa da editora | Fora do sistema |
| Landing | Botão de entrada e texto de prazo | Editora LUS | Ajuste de texto |

Passar do tamanho contratado resolve-se por WhatsApp, fora do sistema. O sistema não rastreia crédito nem excedente.

## Capabilities Matrix
| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 | Conta do autor: cadastro, login, Google e recuperação de senha | E01 | OKR-3, OKR-4 |
| CAP-2 | Pedido pago: chave Pix, aviso de pagamento e confirmação | E01, E05 | OKR-3 |
| CAP-3 | Briefing guiado de 22 perguntas | E02 | OKR-1, OKR-4 |
| CAP-4 | Ciclo do blueprint: publicação, revisão e aprovação | E03 | OKR-1, OKR-5 |
| CAP-5 | Entrega do livro: visualização, download e link público | E04 | OKR-2, OKR-3 |
| CAP-6 | Operação do pedido pelo admin | E05 | OKR-1, OKR-2, OKR-5 |
| CAP-7 | Estado do pedido como fonte única de progresso | E01..E05 | OKR-1..OKR-5 |
| CAP-8 | Interface trilíngue pré-traduzida | E01 (fundação), herdada por E02..E05 | OKR-4 |
| CAP-9 | Retenção e expurgo de cadastros sem pagamento | E01 | OKR-3 |
| CAP-10 | Suporte em plataforma: conversas do cliente com resposta do admin | E06 | OKR-5 |

## Epic map
```mermaid
flowchart LR
  E01[E01 Entrar e pagar] --> E05[E05 Operar o pedido]
  E01 --> E06[E06 Falar com suporte]
  E01 --> E02[E02 Briefing do autor]
  E02 --> E03[E03 Revisar e aprovar]
  E03 --> E04[E04 Receber o livro]
```

### E01: Entrar e pagar
- **CAP:** CAP-1, CAP-2, CAP-7, CAP-8, CAP-9 · **OKR:** OKR-3, OKR-4
- Entrega ao cliente autor o caminho da landing até o aviso de pagamento.
- Verificável: um cliente novo percorre cadastro, Pix e aviso, e o pedido aparece como "em análise", com a interface em português, inglês e espanhol.
- Fundação: autenticação, RLS por papel, modelo de pedido, catálogo de textos e regra de expurgo de 90 dias.
- **Necessita:** nada.

Saved for this epic:
- Recuperação de senha fica por último; enquanto não houver provedor, o botão responde que o recurso está indisponível.
- Google OAuth é trabalho novo.
- Admin inicial semeado por `.env.local`, com troca de senha no primeiro acesso.
- E-mail `admin@gmail.com` é provisório.

### E02: Briefing do autor
- **CAP:** CAP-3, CAP-7, CAP-8 · **OKR:** OKR-1, OKR-4
- Entrega ao cliente autor com pagamento confirmado o formulário de 22 perguntas, uma por vez, com explicação e exemplo em fonte menor e cinza, progresso lateral, edição de respostas anteriores e confirmação antes do envio final.
- Verificável: o cliente responde as 22, volta a uma anterior, edita, confirma e o formulário fica enviado e travado.
- **Necessita:** E01 (sessão e pedido) e E05 (pagamento confirmado libera o formulário).

Saved for this epic:
- Uma pergunta liberada por vez; resposta salva ao enviar.
- Clicar em qualquer pergunta anterior volta para ela e permite editar.
- Ao enviar a 22ª resposta, OK envia e trava; Cancelar devolve a livre escolha de pergunta.

### E03: Revisar e aprovar o blueprint
- **CAP:** CAP-4, CAP-7, CAP-8 · **OKR:** OKR-1, OKR-5
- Entrega ao cliente autor o blueprint publicado, a leitura, o comentário com até 2 revisões e a aprovação; entrega ao admin a leitura das respostas e dos comentários e o upload do blueprint.
- Verificável: após o upload, o cliente lê, comenta uma vez, recebe a correção, comenta a segunda vez e na terceira tentativa já não consegue comentar, só aprovar.
- Termina na aprovação: a produção do livro acontece fora do sistema, depois desta etapa.
- **Necessita:** E02 (respostas enviadas), E05 (upload do blueprint) e o admin, que produz no LUSNE.

Saved for this epic:
- Situação "revisão" enquanto houver comentário aberto.
- Com as duas revisões usadas, o campo de comentário fica desabilitado.

### E04: Receber o livro
- **CAP:** CAP-5, CAP-7, CAP-8 · **OKR:** OKR-2, OKR-3
- Entrega ao cliente autor o livro publicado para visualizar no painel, baixar em PDF, EPUB ou DOCX e compartilhar por link público permanente.
- Verificável: com o livro publicado, o cliente abre o EPUB no leitor do seu telemóvel, baixa os três formatos e o link público abre noutro navegador sem sessão.
- **Necessita:** E03 (aprovação), E05 (upload do livro) e o admin, que produz no LUSNE.

Saved for this epic:
- Link público permanente e não revogável.
- O EPUB é a versão de leitura: precisa renderizar nos leitores comuns de Android.

### E05: Operar o pedido
- **CAP:** CAP-2, CAP-6, CAP-7, CAP-8 · **OKR:** OKR-1, OKR-2, OKR-5
- Entrega ao administrador da editora a lista de clientes com filtro por situação, a confirmação de pagamento que dispara o WhatsApp via n8n, o upload das entregas, os alertas de atraso, a gestão de administradores e o perfil com troca de senha.
- Verificável: o admin abre o painel, filtra por "pagamento realizado", confirma um pedido, o webhook responde e o pedido muda de estado; um pedido sem blueprint há 25h aparece como "blueprint atrasado".
- **Necessita:** E01 (contas e modelo de pedido).

Saved for this epic:
- Filtros: pendente de pagamento, pagamento realizado, formulário enviado, revisão, criação de livro pendente, livro concluído, blueprint atrasado, criação de livro atrasado.
- Confirmação do pagamento dispara o webhook do n8n.
- Upload disponível para blueprint e livro.

### E06: Falar com suporte
- **CAP:** CAP-10 · **OKR:** OKR-5
- Entrega ao cliente autor a conversa com a editora dentro da sua conta — aba «Falar com Suporte», com assunto, um de três tipos (Ajuda, Dúvida, Reclamação), referência opcional a pedido e etiqueta de reclamação — e entrega ao admin a caixa de entrada «Suporte» no grupo «Fora do pedido» do painel, com contagem de novas, resposta, encerrar e reabrir, sem WhatsApp e sem sair da plataforma.
- A conversa vive na conta, não no pedido, e nunca muda o estado do pedido referenciado; a reclamação etiquetada da plataforma é a segunda fonte do OKR-5, ao lado da anotação manual do WhatsApp de E05.
- **Necessita:** E01 (conta, painel do cliente e modelo de pedido). Corre em paralelo com E05.

**Primeiro:** E01, logo seguido de E05 — o admin nasce no primeiro release e sem ele não existe confirmação de pagamento. E01 e E05 formam o primeiro release mínimo.

**Menos seguro:** E04. A leitura do EPUB no telemóvel do cliente depende de o LUSNE produzir ficheiros que abram nos leitores comuns, algo ainda não testado contra essa promessa.

## Deferred decisions and risks
| Questão | Dono ou épico que decide | Quando |
|---|---|---|
| OQ-1 — Domínio, formato e base do link público permanente do livro | E04 | Inception de E04 |
| OQ-2 — Provedor de e-mail para recuperação de senha | Dono do produto | Antes do primeiro cliente real |
| OQ-3 — Formato do payload e credencial Header Auth do webhook n8n | E05 | Inception de E05 |
| OQ-5 — Endereços de e-mail permanentes da editora para o admin | Dono do produto | Antes do primeiro release |
| OQ-6 — "Situação" do filtro derivada do estado do pedido ou campo explícito | E05 | Inception de E05 |
| OQ-7 — Retenção dos ficheiros de storage de um pedido expurgado | E01 | Inception de E01 |
| OQ-9 — A correção da referência Supabase no PRD (era `uifnrksmcziljspqilbz`, ficou `cpofgqmkibkhulfmjrlm`) e a dos três fluxos n8n atuais (aviso do pagamento, link de acesso e consulta de serviço) **não** foram propagadas aos documentos já fechados: `arch-spine` (Open questions), `plataforma-pedidos.md` (Notes) e `arch-epic` de E01 e E06 ainda citam o valor antigo | Sofia, próximo replan do container | Antes da inception de E01 |
| OQ-8 — Modelo de dados, políticas RLS e buckets, já que o projeto Supabase está vazio | Winston | `arch-spine` |

| Risco | O que se está a fazer |
|---|---|
| R-1 — O cliente paga o livro inteiro antes de dizer o que quer e não há reembolso do blueprint na v1. | Registado como "nunca"; reavaliar quando o primeiro cliente desistir. |
| R-2 — Cada pedido é produzido manualmente no LUSNE dentro de 24h e 48h; um atraso trava a fila. | Acompanhado por OKR-1 e OKR-2 e pelos alertas do E05. |
| R-3 — O link público permanente expõe o livro para sempre. | Decisão do dono, registada. |
| R-4 — O EPUB é a versão de leitura e depende do LUSNE produzir ficheiros que abram nos leitores do Android; ainda não verificado. | Verificar no primeiro pedido real antes de prometer. |
| R-5 — O webhook n8n usa texto livre e Header Auth; uma credencial trocada corta o envio do link sem erro visível. | Verificação no E05 e alerta no admin. |
| R-6 — O excedente resolvido por WhatsApp não aparece no sistema, então o admin pode aceitar um livro muito acima das 100 páginas e sobrecarregar a produção. | Limite de 100 páginas registado no escopo; decisão comercial depois do primeiro caso. |
| R-7 — O brief assumia RLS e políticas por papel já ativas; o projeto Supabase do produto ("Editora Lus", ref `cpofgqmkibkhulfmjrlm`) está vazio: sem tabelas, políticas, migrações ou buckets. | O `arch-spine` cria tabelas, políticas e buckets do zero. O projeto "Legendary Book" é de outro produto e não se toca. |

**Portões**

| Portão | Dono | Data |
|---|---|---|
| PRD aprovado | Dono do produto | sem data-alvo |
| `ux-system` fechado | Sally | sem data-alvo |
| `arch-spine` fechado | Winston | sem data-alvo |
| Primeiro release em operação com clientes reais | Dono do produto | sem data-alvo |