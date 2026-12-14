---
type: epic
title: "E01 — Entrar e pagar"
parent: "plataforma-pedidos"
covers: ["CAP-1", "CAP-2", "CAP-7", "CAP-8", "CAP-9"]
okrs: ["OKR-3", "OKR-4"]
invariants: ["INV-1", "INV-2", "INV-3", "INV-4", "INV-5", "INV-6", "INV-7", "INV-8", "INV-9"]
sources:
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
companions:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
after: []
refined: true
risk: "high"
---

# E01 — Entrar e pagar

## Description

É a porta de entrada do produto e a fundação que os outros quatro épicos herdam: autenticação por e-mail e senha ou Google, RLS por papel, o modelo do pedido com o seu estado, o catálogo de textos em três idiomas e a regra de expurgo de 90 dias. Sem este épico, nenhum outro tem onde pousar dados nem como saber quem é o cliente.

## Outcome

O cliente autor vem da landing e chega ao aviso de pagamento sem falar com ninguém, e o administrador passa a ver pedidos em vez de conversas.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-3 | Pedidos com todos os prazos cumpridos no mês | não existe | ≥ 80% | ≥ 92% | 100% | Pedidos do mês em que o blueprint saiu até 24h após a 22ª resposta e o livro até 48h após a aprovação | S2 |
| OKR-4 | Clientes com pagamento confirmado que concluem o formulário sem pedir ajuda | não existe | ≥ 70% | ≥ 85% | ≥ 95% | Cadastros confirmados × envio final do formulário, lida mensalmente | S2 |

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

## Requirements

- **E01-REQ-01 — Cadastro na entrada:** WHEN um visitante submete nome, sobrenome, e-mail, WhatsApp e senha em `/entrar`, o sistema shall criar a conta e mostrar a composição, sem criar pedido.
- **E01-REQ-02 — E-mail já usado:** IF o e-mail já pertence a uma conta, THEN o sistema shall manter o formulário e pedir a senha com o foco nesse campo.
- **E01-REQ-03 — Google indisponível:** WHILE não existir credencial Google OAuth, o sistema shall desabilitar o botão Google com «indisponível por enquanto» e abrir nenhuma janela.
- **E01-REQ-04 — Recuperação adiada:** WHILE não houver provedor de e-mail, o sistema shall responder a «esqueci a senha» que o recurso está indisponível.
- **E01-REQ-05 — Destino guardado:** WHEN um visitante abre uma rota protegida sem sessão, o sistema shall levá-lo a `/entrar` e devolvê-lo à mesma rota depois do login.
- **E01-REQ-06 — Login obrigatório:** O sistema shall exigir login antes de mostrar um pedido a quem abrir o endereço recebido por WhatsApp.
- **E01-REQ-07 — Endereço sem credencial:** O sistema shall nunca iniciar sessão a partir de um endereço.
- **E01-REQ-08 — Retomar:** WHEN um cliente autenticado abre `/entrar`, o sistema shall mostrar o pedido pendente se existir e a composição caso contrário.
- **E01-REQ-09 — Sair:** WHEN o cliente carrega em «Sair», o sistema shall encerrar a sessão e voltar à entrada.
- **E01-REQ-10 — Catálogo público:** O sistema shall mostrar nome, descrição e preço de cada serviço vendável a qualquer visitante, com ou sem sessão.
- **E01-REQ-11 — Escolha na URL:** WHEN o cliente marca ou desmarca um item, o sistema shall guardar a escolha no endereço e não gravar nenhuma linha.
- **E01-REQ-12 — Total do servidor:** WHEN a escolha muda, o sistema shall mostrar o total parcial devolvido pelo servidor, marcado como calculado no servidor.
- **E01-REQ-13 — Pedido vazio:** IF o cliente desmarcar a criação do livro e nenhum serviço, THEN o sistema shall mostrar zero e desabilitar «Criar pedido» com o motivo.
- **E01-REQ-14 — Serviço a consultar fora:** O sistema shall excluir da composição, do total e do pedido qualquer serviço da secção de consulta.
- **E01-REQ-15 — Serviço que saiu:** IF um serviço escolhido sair do catálogo antes da criação, THEN o sistema shall nomeá-lo, recalcular o total e não criar pedido.
- **E01-REQ-16 — Criação do pedido:** WHEN o cliente confirma a composição, o sistema shall criar um pedido, reler cada preço do catálogo e congelar itens e total.
- **E01-REQ-17 — Pix do valor gravado:** O sistema shall mostrar no bloco Pix o total gravado na criação e nunca o número simulado.
- **E01-REQ-18 — Total divergente:** IF o total gravado diferir do ecrã, THEN o sistema shall mostrar o valor gravado com «Seguir com este total» e «Cancelar este pedido».
- **E01-REQ-19 — Um pedido pendente:** IF o cliente já tiver um pedido aguardando pagamento, THEN o sistema shall mostrar esse pedido em vez de criar outro.
- **E01-REQ-20 — Aviso de pagamento:** WHEN o cliente confirma o aviso de pagamento, o sistema shall passar o pedido a `em_analise` e gravar a data do aviso.
- **E01-REQ-21 — Cancelamento:** WHEN o cliente cancela um pedido sem pagamento confirmado, o sistema shall passá-lo a `cancelado` e manter itens e total.
- **E01-REQ-22 — Cancelamento recusado:** IF o pagamento já estiver confirmado, THEN o sistema shall recusar o cancelamento e manter o pedido inalterado.
- **E01-REQ-23 — Pacote:** O sistema shall tratar cada pacote como uma linha do catálogo com preço próprio, nunca como soma de outros serviços.
- **E01-REQ-24 — Situação derivada:** O sistema shall derivar a situação de cada pedido do estado gravado e das datas registadas, sem coluna própria.
- **E01-REQ-25 — Leitura isolada:** O sistema shall deixar cada cliente ler apenas as linhas da sua própria conta.
- **E01-REQ-26 — Escrita isolada:** O sistema shall recusar qualquer escrita de cliente em linhas de outra conta.
- **E01-REQ-27 — Escrita por RPC:** O sistema shall aceitar escritas do cliente apenas por funções do servidor que validem dono e estado atual.
- **E01-REQ-28 — Painel do admin:** IF um utilizador sem linha de admin ativa abrir o painel, THEN o sistema shall negar o acesso e registar a tentativa.
- **E01-REQ-29 — Admin semeado:** O sistema shall semear um administrador ativo a partir de `ADMIN_INITIAL_EMAIL` e `ADMIN_INITIAL_PASSWORD` do `.env.local`.
- **E01-REQ-30 — Três idiomas:** O sistema shall apresentar todos os textos de interface em português, inglês ou espanhol, conforme a língua escolhida.
- **E01-REQ-31 — Textos no código:** O sistema shall ler todos os textos de interface do catálogo em código e nunca de uma tradução em tempo de pedido.
- **E01-REQ-32 — Idioma guardado:** WHEN um cliente autenticado escolhe a língua, o sistema shall gravá-la no perfil e aplicá-la na página seguinte.
- **E01-REQ-33 — Expurgo aos 90 dias:** IF um perfil tiver 90 dias e nenhum pedido com pagamento confirmado, THEN a tarefa diária shall apagar esse perfil.
- **E01-REQ-34 — Pagamento confirmado sobrevive:** O sistema shall nunca apagar um perfil com um pedido de pagamento confirmado.
- **E01-REQ-35 — Expurgo silencioso:** WHEN um cliente expurgado tentar entrar, o sistema shall responder «Não encontramos um pedido em análise. Crie outro quando quiser.»
- **E01-REQ-36 — Consulta gravada:** WHEN o cliente confirma serviços a consultar, o sistema shall gravar a consulta e a linha de aviso aos admins na mesma transação.
- **E01-REQ-37 — Secção certa:** IF o pedido de consulta incluir um serviço vendável, THEN o sistema shall recusar a consulta e não gravar nada.
- **E01-REQ-38 — Sem preço:** O sistema shall mostrar a consulta sem preço, sem total e sem bloco de pagamento.
- **E01-REQ-39 — Consulta sem sessão:** IF um visitante sem sessão confirmar a consulta, THEN o sistema shall levá-lo a `/entrar` e devolver a escolha depois do login.
- **E01-REQ-40 — Consulta recebida:** WHEN a consulta ficar gravada, o sistema shall mostrar «Consulta recebida» qualquer que seja o estado do aviso.
- **E01-REQ-41 (OKR-4) — Data do pagamento:** O sistema shall gravar a data de confirmação do pagamento no pedido para o relatório mensal contar o numerador de OKR-4.
- **E01-REQ-42 (OKR-3) — Datas do mês:** O sistema shall gravar em UTC as datas de criação e de aviso de pagamento que o relatório mensal lê.
- **E01-REQ-43 — WhatsApp do cliente:** WHEN o cliente conclui o cadastro, o sistema shall exigir um WhatsApp válido e gravá-lo no perfil antes de mostrar qualquer pedido.
- **E01-REQ-44 — Complemento na via Google:** WHEN um cliente entra com Google e o perfil está incompleto, o sistema shall levá-lo a `/completar-cadastro` e mostrar só esse ecrã.
- **E01-REQ-45 — Três dados do complemento:** WHEN o cliente completa nome, sobrenome e WhatsApp, o sistema shall gravar os três no perfil e abrir a composição.
- **E01-REQ-46 — Perfil completo por contrato:** O sistema shall gravar nome, sobrenome, e-mail e WhatsApp como obrigatórios no perfil, sem nulo em nenhum dos quatro.
- **E01-REQ-47 — Nome obrigatório:** WHEN o cadastro na entrada chega sem nome ou sobrenome, o sistema shall recusar a criação e manter o formulário.
- **E01-REQ-48 — Corrigir o perfil:** WHEN o cliente abre `/perfil`, o sistema shall mostrar nome, sobrenome, WhatsApp e língua editáveis, e o e-mail em leitura.
- **E01-REQ-49 — Gravar o perfil:** WHEN o cliente grava o perfil com os campos preenchidos, o sistema shall gravar os quatro dados e mostrar «Suas alterações foram guardadas.».
- **E01-REQ-50 — Perfil sem vazios:** IF o cliente gravar o perfil com um campo vazio ou um WhatsApp inválido, THEN o sistema shall recusar e não alterar nenhum dado.
- **E01-REQ-51 — Anexo do comprovante:** WHEN o cliente confirma o aviso de pagamento, o sistema shall oferecer o anexo do comprovante. O envio usa URL assinada no bucket `comprovantes`.
- **E01-REQ-52 — Aviso sem anexo:** IF o cliente confirmar o aviso sem anexar comprovante, THEN o sistema shall registrar o aviso e deixar o pedido em `em_analise`.
- **E01-REQ-53 — Comprovante que não entra:** IF o arquivo não for PDF, JPG ou PNG, ou passar de 10 MB, THEN o sistema shall recusar o anexo e mostrar o motivo.
- **E01-REQ-55 — Entrada pública (R1):** WHEN um visitante sem sessão abre `/`, o sistema shall mostrar o que a plataforma faz e um botão que o leva a `/entrar`.
- **E01-REQ-56 — Salto para o conteúdo (R1):** WHEN o visitante com chrome carregar em Tab primeiro, o sistema shall focar «Ir para o conteúdo», que fica fora do écran em repouso.
- **E01-REQ-57 — Idioma do documento (R1):** WHEN o visitante escolher a língua, o sistema shall gravar o idioma do documento com o mesmo valor que o chrome usa.
- **E01-REQ-58 — Erro em português (R1):** IF o visitante abrir uma rota inexistente, THEN o sistema shall mostrar a página de erro na língua escolhida, com logotipo e ligação a `/entrar`.
- **E01-REQ-59 — Pix com QR (R2):** WHEN o pedido criado em `/entrar` mostrar o bloco Pix, o sistema shall mostrar também o QR desenhado a partir do mesmo BR Code.
- **E01-REQ-60 — QR sobre branco (R2):** O sistema shall mostrar o QR sobre papel branco fixo nos dois temas e anunciá-lo pelo código do pedido.
- **E01-REQ-61 — Chave legível (R2):** O sistema shall mostrar a chave Pix na tipografia de dado do DESIGN.
- **E01-REQ-62 — Confirmar antes do aviso (R3):** WHEN o cliente carregar em «Já fiz o pagamento», o sistema shall abrir uma confirmação com número, valor gravado e comprovante, sem enviar nada.
- **E01-REQ-63 — Os dois diálogos (R3):** O sistema shall desenhar a confirmação e o diálogo de cancelar com a componente de diálogo do DESIGN.
- **E01-REQ-64 — O que o servidor responde (R4):** WHEN o servidor responder a um aviso de pagamento ou a um comprovante, o sistema shall anunciar a resposta numa região viva.
- **E01-REQ-65 — Falha anunciada (R4):** IF o envio do aviso ou do comprovante falhar, THEN o sistema shall anunciar o erro em `role="alert"`.
## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** — A conta e a base | O cliente cria conta, entra, escolhe a língua e vê o pedido; a base que sustenta os outros épicos nasce com ela: migração, RLS, papel de admin, catálogo de textos e expurgo aos 90 dias | E01-REQ-01 … E01-REQ-09, E01-REQ-25 … E01-REQ-35, E01-REQ-43 … E01-REQ-50 | INV-1, INV-2, INV-3, INV-4, INV-5, INV-6, INV-7, INV-8, INV-9 | OKR-4 |
| **S2** — A composição e o Pix | O cliente escolhe a criação e os serviços, vê o total do servidor, cria um pedido com Pix do valor gravado, cancela antes de pagar e avisa o pagamento | E01-REQ-10 … E01-REQ-24, E01-REQ-41, E01-REQ-42 | INV-1, INV-2, INV-3, INV-8 | OKR-3, OKR-4 |
| **S3** — A consulta de serviços | O cliente escolhe serviços sem preço em `/consultar`, pede orçamento e recebe o recibo, sem preço, sem total e sem Pix | E01-REQ-36 … E01-REQ-40 | INV-1, INV-2, INV-3 | — |
| **S4** — A porta de entrada (R1) | O visitante que chega por um link encontra em `/` a frase da editora, o prazo de 24h e 48h, o preço de entrada e o botão para `/entrar`; o salto para o conteúdo, a língua do documento e os erros na língua escolhida servem todas as rotas. A Endpoint Cover de Sally está fechada | E01-REQ-55 … E01-REQ-58 | INV-6, INV-7 | — |
| **S5** — O Pix inteiro (R2) | O bloco Pix do pedido criado na entrada mostra os três caminhos do DESIGN — QR, chave e copia e cola — sobre branco nos dois temas | E01-REQ-59 … E01-REQ-61 | INV-6 | — |
| **S6** — A página do pagamento (R3, R4) | O aviso de pagamento pede confirmação com número, valor e comprovante antes de sair; o sucesso é anunciado e a falha é um alerta com foco | E01-REQ-62 … E01-REQ-65 | INV-6 | — |

## Done when

- Um cliente novo percorre cadastro (com WhatsApp), escolha de serviços, chave Pix e aviso de pagamento, e o pedido aparece como "em análise" no painel do admin.
- O cliente inclui ou exclui a criação do livro e escolhe os serviços complementares; o pedido exige pelo menos um item, de criação ou de serviço, e o total é a soma dos escolhidos.
- O checkout mostra o total parcial a cada serviço acrescentado ou retirado, e o valor que o Pix mostra vem de `pedido_criar`, nunca do browser.
- Acrescentar ou retirar um serviço antes de confirmar não grava nada; o total parcial é calculado pelo servidor e o preço de cada linha é relido do catálogo no momento da criação.
- Os serviços de preço fixo entram no pedido; os pacotes são serviços com preço próprio e uma linha só, não a soma de outros.
- Os serviços sem preço vivem numa lista própria, "Serviços a consultar": o cliente escolhe um ou mais, carrega em "Fazer consulta" e isso cria um pedido de consulta e avisa os administradores por WhatsApp; nada disso vira pedido, Pix ou venda.
- O cliente cancela o próprio pedido enquanto o pagamento não está confirmado; o pedido passa a `cancelado`, deixa de aceitar blueprint e o painel mostra-o com o valor que deixou de entrar.
- O papel de administrador existe e a conta inicial é semeada por `.env.local`; um utilizador com esse papel entra (a gestão e a troca de senha são de E05).
- Banda alvo: OKR-4 ≥ 70% no primeiro mês de operação real, medida pela instrumentação que este épico entrega.
- INV-1, INV-2 e INV-3 provadas por teste de acesso com dois clientes e um pedido de cada.
- INV-4 provada: um utilizador sem papel de admin é recusado no painel e a tentativa fica registada.
- INV-8 e INV-9 provadas por teste com data recuada: o cadastro sem pagamento expira aos 90 dias, o cadastro com pagamento confirmado nunca.
- A interface do épico abre em português, inglês e espanhol, com os textos no código (INV-6, INV-7).
- Quem chega em `/` por um link encontra o que a plataforma faz e um botão que leva a `/entrar`; com Tab, o primeiro foco em qualquer rota com chrome é «Ir para o conteúdo»; a 404 de uma rota inexistente aparece na língua escolhida com o logotipo.
- O bloco Pix do pedido criado em `/entrar` mostra o QR sobre branco nos dois temas, com o mesmo BR Code do «Pix copia e cola», e a chave na tipografia de dado.
- «Já fiz o pagamento» abre uma confirmação com número, valor e comprovante antes de enviar; o aviso registado é anunciado numa região viva e a falha é um alerta com foco.
- A instrumentação de OKR-4 regista o numerador do rácio (cadastro com pagamento confirmado); o denominador, o envio final, é de E02. A instrumentação de OKR-3 regista as datas que o mês vai medir.

## Boundaries

- Non-goal: recuperação de senha por e-mail fica para o final do projeto (OQ-2); o botão responde que o recurso está indisponível.
- Non-goal: o épico não confirma pagamentos nem publica nada — isso é E05.
- Non-goal: acrescentar serviços a um pedido já criado; quem se lembrou de mais um serviço cancela e cria outro pedido.
- Non-goal: serviços sob consulta não são vendidos pelo checkout; o cliente pede consulta e o valor combina-se fora do sistema.
- Non-goal: o pedido de consulta não tem preço, total nem Pix, e não conta para os OKRs de venda.
- Touch point: landing — botão de entrada e texto de prazo de 24h e 48h.
- Touch point: Google Cloud — OAuth do login social; conta e credenciais a criar.
- Touch point: provedor de e-mail — recuperação de senha; último na fila.

## References

- parent — _bmad-output/plataforma-pedidos/plataforma-pedidos.md, section Capabilities
- prd — _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md, section Epic map, E01: Entrar e pagar
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
- architecture — _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md, sections Story seam contracts, Data schema and migrations, Component and state flows
- ux-audit — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, sections Remediation backlog (R1–R6) e Perguntas abertas

## Notes

- Decision: 2026-12-09 — risco alto porque o projeto Supabase do produto está vazio: o `arch-spine` cria tabelas, RLS e buckets do zero, e tudo o que E02 a E05 fazem assenta nesse contrato.
- Open question: OQ-7 — retenção dos ficheiros de storage de um pedido expurgado; decidir na inception.
- Decision: 2026-12-09 — OQ-8 fechada pelo `arch-spine`: tabelas, políticas RLS, bucket privado e a vista derivada de operação estão em arch-spine-plataforma-pedidos.md, secção "Dados: tabelas, políticas e buckets (fecha o OQ-8)"; hoje são 14 tabelas.
- Decision: 2026-12-09 — preço é a criação do livro mais os serviços escolhidos (AD-19); depois de criado, o pedido não muda de valor nem de itens.
- Decision: 2026-12-09 — cancelamento só antes da confirmação do pagamento (AD-20); depois disso é reembolso, ainda sem desenho.
- Decision: 2026-12-11 — o checkout com escolha de serviços e total parcial está desenhado no ux-epic, secção "A composição do pedido"; a AD-19 fica coberta.
- Decision: 2026-12-11 — a criação do livro é opcional: quem já tem livro tira-a do pedido e compra só serviços complementares. O pedido exige pelo menos um item.
- Decision: 2026-12-11 — o catálogo é o de doc/servicos_complementares_legendary_book.pdf: 15 serviços em seis grupos, mais três pacotes. Preço fixo em dez deles (97, 197 e 297 reais); os outros, incluindo os três pacotes, ficam sob consulta e fora do checkout até terem preço.
- Decision: 2026-12-11 — os serviços aparecem na página pública desde a v1, com nome e descrição do guia.
- Decision: 2026-12-11 — os serviços sem preço saem do catálogo e passam a uma lista "Serviços a consultar": seleção múltipla e botão "Fazer consulta" que chama `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONSULTA_SERVICO` e deixa a consulta no painel (AD-22).
- Decision: 2026-12-11 — os pacotes são um serviço cada, com desconto já no preço; não há composição automática de itens (AD-19).
- Decision: 2026-12-11 — o catálogo passa a ser editável no painel: criar, editar, apagar, ativar e desativar (AD-23, entrega de E05).
- Decision: 2026-12-11 — pedido só de serviços não passa por briefing nem blueprint; depois do pagamento confirmado, o admin entrega os serviços um a um e fecha o pedido à mão.
- Open question: OQ-2 — provedor de e-mail para recuperação de senha; owner dono do produto, antes do primeiro cliente real.
- Decision: 2026-12-13 — o épico fica `refined: true`: 50 requisitos `E01-REQ-xx` derivados do PRD (Epic map E01), das AD-2 a AD-22 do spine, do arch-epic e do ux-epic. Só ficam abertas a OQ-2 e a OQ-7, que não bloqueiam nenhuma história.
- Decision: 2026-12-13 — fatiado em três histórias, e não nas quatro que o arch-epic sugeria: a fundação (migração, RLS, cron, semente e catálogo de textos) não tem resultado observável sozinha, por isso entra na primeira história que a usa, como o `slice.md` manda. A toca a conta e a base, a S2 o caminho do dinheiro e a S3 a consulta.
- Source conflict (fechado a 2026-12-13): a vista derivada dos pedidos tem dois nomes — a AD-3 do arch-spine chama-lhe `pedidos_operacao` e o arch-epic de E01 chamava-lhe `pedido_situacao`. A vista é `app.pedidos_operacao` e nasce no `arch-epic` de E05; E01 não a cria e nenhum requisito de E01 a lê.
- Decision: 2026-12-13 — o WhatsApp do cliente entra no cadastro: `profiles` ganha `email` e `telefone` (E.164), `/entrar` recolhe o número e quem entra por Google completa-o antes de ver qualquer pedido (E01-REQ-43 a E01-REQ-47). É o número para onde o n8n envia o link de acesso (AD-27 do `arch-epic` de E05).
- Decision: 2026-12-13 — todos os campos do cadastro são obrigatórios, nome e sobrenome incluídos, e a base recusa um perfil com qualquer um dos quatro em falta (E01-REQ-46). Quem entra por Google passa por `/completar-cadastro` com nome, sobrenome e WhatsApp antes de ver qualquer outra rota (E01-REQ-44, E01-REQ-45).
- Decision: 2026-12-13 — o comprovante do pagamento passa a ser anexado pelo cliente no aviso de pagamento, e não mostrado 'sem comprovante' no painel (E01-REQ-51 a E01-REQ-53). O bucket `comprovantes` sai da lista de adiadas do spine: nasce por migração, privado, com PDF, JPG e PNG até 10 MB, e o caminho é `{pedido_id}/comprovante/{uuid}.{ext}`. O anexo não condiciona a confirmação: o extrato continua a ser a autoridade (AD-34 do `arch-epic` de E05).
- Decision: 2026-12-13 — o `/perfil` do cliente nasce no E01 (E01-REQ-48 a E01-REQ-50): sem provedor de e-mail, um nome mal escrito não se corrigia sem o painel de E05. O e-mail fica em leitura e depende do OQ-2.
- Decision: 2026-12-13 — o utilizador aprovou as três histórias com as suas tabelas de verificação; ficam `refined: true` e prontas a construir, com a S2 depois da S1 e a S3 em paralelo com a S2.
- Assumption: a semente grava onze linhas vendáveis em `servicos` (dez serviços e o pacote de R$ 247,00) e oito a consultar; a criação do livro é o preço base, não uma linha do catálogo (AD-19).
- Decision: 2026-12-14 — a auditoria de UX é adotada e o E01 passa de três para seis histórias: 1.4 A porta de entrada (R1), 1.5 O Pix inteiro (R2) e 1.6 A página do pagamento (R3+R4), depois da 1.3, na ordem 1.4 → 1.5 → 1.6 escolhida pelo utilizador.
- Decision: 2026-12-14 — R5 e R6 (E01-REQ-66 a E01-REQ-74) saem do E01 para um novo épico de qualidade de UI, que começa com esta auditoria e é fatiado numa conversa nova.
- Decision: 2026-12-14 — a recuperação de senha fica para o final do projeto e não entra no E01.
- Decision: 2026-12-14 — «Copiado» dura 2,8 s com feedback por alvo, como o DESIGN fixa, e o `DESIGN.md` acompanha; a WCAG 2.2 AA é o piso declarado do EXPERIENCE, guardado pela R6 no épico de UI, sem leitor de ecrã nem amostragem de contraste no aceite.
- Decision: 2026-12-14 — a 1.5 e a 1.6 ficam `refined: true` com o sim do utilizador; a 1.4 ficou à espera da Endpoint Cover da `/`; a entrega de Sally, registada abaixo junto à Open question fechada, fecha-a.
- Decision: 2026-12-14 — Sally entregou a Endpoint Cover da `/`: a landing é superfície do E01, com título, frase, prazo de 24h e 48h, total parcial e botão para `/entrar`, nas três línguas, e a 1.4 fica `refined: true`. As duas contradições da auditoria fecham a favor do `DESIGN.md` e a revisão vai a commit.
- Decision: 2026-12-14 — as novas fatias partem de E01-REQ-55: a E01-REQ-54 (comprovante nunca apagado) está no memlog desde 2026-12-14 e ainda não entrou no épico; volta na próxima derivação.
- Decision: 2026-12-14 — a R1 exige só a 404: nenhuma página do Next devolveu 500 na auditoria, por isso não há critério para a 500.
- Decision: 2026-12-14 — o recibo do comprovante e o feedback de `/perfil` não entram em nenhuma história: a auditoria nomeia-os como já existentes.
- Decision: 2026-12-14 — a 2.2 (upload das entregas) passa a esperar pela 1.5: o Pix que falta ao cliente está no pedido que ela dá por existente.
- Open question: fechada a 2026-12-14 — a frase da `/` e a Endpoint Cover de Sally existem em `ux-epic-e01-entrar-e-pagar/EXPERIENCE.md`, secção `landing`; a 1.4 passa a `refined: true`.
- Decision: 2026-12-14 — «Copiado» passa a 2,8 s com feedback por alvo («Chave copiada» / «Código copiado»), como o DESIGN fixa; a 1.5 leva a mudança e o `EXPERIENCE.md` do E01 acompanha.
- Boundary: recuperação de senha fica para o final do projeto; o painel de `/entrar` continua a dizer que não está ligada (OQ-2).
- Boundary: R5 e R6 vivem no épico de qualidade de UI; nenhuma história do E01 as constrói e os identificadores E01-REQ-66 a E01-REQ-74 ficam livres.
- Assumption: o QR do pedido criado em `/entrar` gera-se no servidor pelo caminho de `/pedido/{id}` e chega ao bloco Pix como `qrSvg`; o teste lê as âncoras do SVG contra o Pix copia e cola.
- Assumption: o rótulo do comprovante sobe a 44 px com o botão quieto do épico de UI, e não numa mudança própria da 1.6; a 1.4 desenha o salto com `position: absolute` e `left` negativo em repouso e usa uma moldura partilhada para a 404.