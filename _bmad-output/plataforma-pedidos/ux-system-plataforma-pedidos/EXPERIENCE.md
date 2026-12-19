---
name: Sistema Editorial LUS — Plataforma de Pedidos
description: "Comportamento compartilhado das duas superfícies: Espaço do autor (cliente) e painel do administrador."
status: final
updated: "2026-12-10"
sources:
  - "../../prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md"
  - "../../../doc/mesa-design-system.html"
---

# Sistema Editorial LUS — Plataforma de Pedidos · EXPERIENCE.md

Comportamento compartilhado sob o MESA. O visual mora em `DESIGN.md`; este documento é a experiência: IA, voz, padrões de componente, estados, primitivas de interação, acessibilidade e os fluxos das jornadas do PRD. `DESIGN.md#components` cuida da aparência; aqui só comportamento. Em conflito, este par vence qualquer prova visual.

## Foundation

Duas superfícies, um alicerce:

- **Espaço do autor** (painel do cliente): onde o autor acompanha o próprio pedido — paga o Pix, responde 22 perguntas, lê e aprova o blueprint, recebe o livro. Mobile-first: o cliente chega por WhatsApp usando o telemóvel.
- **Painel do administrador**: onde a editora opera o dia — fila com filtro por situação, confirmação de pagamento, leitura de respostas e comentários, uploads, alertas de atraso, administradores e perfil. Desktop-first.

Decisões fundamentais do dono do produto, agora contrato:

1. **Acesso fechado até o pagamento confirmar.** O cliente só entra no Espaço do autor depois da confirmação no painel do admin. Antes disso, a tela mostra o pagamento e a mensagem "Aguardando a confirmação do pagamento."
2. **O aviso é um clique do cliente.** O cliente copia a chave, paga no banco e clica em "Já fiz o pagamento"; o aviso chega como alerta na fila do admin.
3. **A confirmação é humana.** O admin confere o extrato e confirma; só então o painel do cliente abre e o WhatsApp (n8n) leva o link de acesso.
4. **O logotipo no topo, variante por modo** (claro/escuro), e o painel inteiro com cara de "espaço do autor": página de prova, papel, ficha da obra.
5. **Interface trilíngue escolhível** (PT/EN/ES, pré-traduzida) em todas as superfícies.

## Information Architecture

### Superfícies

| Superfície | Chega‑se por | Serve para |
|---|---|---|
| Entrar / criar conta | Botão da landing | Conta por e-mail e senha ou Google (E01) |
| Tela Pix = estado "aguardando pagamento" | Entrar | Chave, favorecido, valor, copiar, aviso, aguardar |
| Espaço do autor (pedido) | Link da landing / WhatsApp após confirmação | Acompanhar o pedido: briefing, blueprint, livro |
| Painel do admin: fila | Login do admin | Tabela de pedidos, filtros por situação, alertas de atraso |
| Painel do admin: papel do pedido | Linha da fila | Respostas, comentários, uploads, confirmação |
| Painel do admin: administradores | Trilha lateral | Criar administrador, desativar |
| Painel do admin: perfil | Trilha lateral | Nome, troca de senha |

### Chrome / navegação

- **Cliente:** chrome fixo com logotipo por modo + rótulo "Espaço do autor" + idioma. Sem menu: uma página de pedido organiza o conteúdo por etapa (régua de 4 etapas no topo); a lista de pedidos do comprador é acessível pelo próprio nome no chrome.
- **Admin:** chrome com logotipo + trilha lateral de filtros por situação (nomes do PRD: pendente de pagamento, pagamento realizado, formulário enviado, em revisão, criação de livro pendente, livro concluído, blueprint atrasado, criação de livro atrasado) + topo com perfil e idioma.
- **Fronteiras fora do sistema:** o WhatsApp e o LUSNE ficam fora; o disparo ao n8n é ato do admin (R-5); o painel nunca é canal de reembolso na v1.

### Rotas e modais

- Cliente: `/entrar`, `/pedidos` (lista), `/pedido/{id}` (só o próprio).
- Admin: `/admin` (fila), `/admin/pedido/{id}`, `/admin/administradores`, `/admin/perfil`.
- Detalhe de pedido do admin abre na mesma página por painel lateral quando cabe; em telas estreitas vira rota própria. Modal empilha **um nível** — dialog de confirmação nunca abre dialog.
- **Link nunca abre sessão:** toda rota protegida aberta sem sessão leva à entrada com destino guardado e devolve a pessoa ao mesmo ponto depois do login — vale para qualquer link enviado por WhatsApp (E01). A URL nunca carrega credencial.

### Casos-limite da arquitetura

- Breakpoints verificados na prova: 390, 728, 1140+. Tabela do admin vira ficha a 620px do contêiner (container query); trilha do admin colapsa a 860px; split do cliente a 900px.
- Sem rolagem horizontal de página. Fichas rolam dentro de wrapper focável.

## Voice and Tone

Voz da editora: encoraja sem vender, informa sem jargão. Estados primeiro; ação sempre um verbo. Microcopy de cada campo fica no `ux-epic`; o sistema fixa o tom:

| Faça | Não faça |
|---|---|
| "Aguardando a confirmação do pagamento." | "Seu pagamento foi recebido!" |
| "Copie a chave, pague no seu banco e volte aqui para avisar." | "Prossiga com a transação PIX para prosseguir." |
| "Já fiz o pagamento" (botão) | "CONFIRMAR PAGAMENTO ✅" |
| "Não conseguimos registrar seu aviso agora. Tente outra vez — seu pagamento não foi afetado." | "Erro 502: falha de backend" |
| "Seu blueprint está pronto para leitura." | "Blueprint v1.0 disponível para consumo" |
| "Restam 2 revisões." / "As 2 revisões foram usadas. Você pode aprovar ou falar com a equipe por WhatsApp." | "Limite de revisões excedido (INV-10)" |

- Frases curtas e completas; o tom está no texto do catálogo, nunca no ornamento.
- Sem promessa que o sistema não controla: nada de "cronômetro" ao cliente (escopo), nada de "confirmado" antes de o admin confirmar.
- As três línguas compartilham estrutura; strings nascem no catálogo (E01) e são revistas (INV-7).

## Component Patterns

Regras de comportamento; aparência em `DESIGN.md#components`.

- **Régua das 22 perguntas (E02):** uma pergunta liberada por vez; resposta salva ao enviar; régua lateral mostra 22 posições (feita em tinta, atual em vermelho, futura em papel-3); clicar em pergunta anterior reabre em edição; ao enviar a 22ª, OK envia e trava o formulário e Cancelar devolve a livre escolha (regra do epic E02).
- **Ciclo do blueprint (E03):** cliente lê o blueprint publicado na própria página; comentário abre revisão (máx. 2). Com duas revisões usadas, o campo fica desabilitado com explicação e a única ação é Aprovar (INV-10). Aprovar é confirmado em dialog e vira "criação de livro pendente".
- **Bloco Pix (E01) — três caminhos:** QR Code do BR Code à esquerda (imagem sobre papel branco fixo, `alt` com valor e favorecido), chave em mono grande com "Copiar chave" e, abaixo, o "Pix copia e cola" completo com botão próprio "Copiar código". Quem escaneia, quem cola e quem digita chegam ao mesmo favorecido; nenhum caminho esconde o outro. Instruções em 4 passos curtos logo abaixo.
- **Comprovante (E01):** campo opcional depois do bloco Pix, antes dos passos — "anexe o recibo do Pix, é opcional, mas acelera a conferência". Aceita JPG, PNG e PDF até 10 MB; o mesmo `<label>` é o seletor de arquivo e a zona de arrastar; estado anexado mostra nome, peso, miniatura tipográfica e "Remover"; erro de tipo/tamanho é anunciado em `role="alert"` e limpa o anexo. O arquivo vai para o bucket próprio do comprovante (`comprovantes`, na lista de `SUPABASE_BUCKET`, separado de `entregas` do blueprint e do livro) e fica legível só pelo admin. O comprovante nunca é exigido para aceitar o aviso.
- **Aviso de pagamento (E01):** o botão "Já fiz o pagamento" abre dialog que repete valor, pedido e comprovante; ao confirmar, a fila do admin é gravada **antes** de o n8n ser chamado (ordem que garante o alerta mesmo com WhatsApp fora), o botão desabilita com a hora registrada ("Aviso enviado 04/12 · 14:32") e uma linha discreta informa o canal ("WhatsApp dos administradores avisado às 14:32"). O webhook é o de `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO`, autenticado por `N8N_HEADER_AUTH` — a interface nunca cita o nome do fluxo nem a credencial, só o canal e a hora. Sem reenvio dentro do sistema; liberado de novo apenas se o registro falhar.
- **Confirmação de pagamento (E05):** o aviso entra como fila com contagem quente; a linha mostra aviso + espera, o comprovante ("abrir · 214 KB" ou "sem comprovante") e o estado da notificação ("enviado 14:32" / "falhou · reenviar"). Admin abre o papel do pedido, vê o comprovante em cartão com nome, peso, hora e "abrir em nova aba", confere o extrato e confirma em dialog ("Confirme após conferir o extrato"). Confirmar dispara o n8n pelo `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO` (mesmo Header Auth). Se o webhook falhar, o pedido continua sem confirmar, o cliente segue "em análise" e o admin vê o alerta com ação de reenvio (R-5); nada trava.
- **Upload (E05):** aceita as extensões declaradas (PDF/DOCX/EPUB para o livro; as do blueprint conforme o epic) até 50 MB (INV-16, INV-17); arquivo recusado explica o que foi e por quê, sem cancelar o que já estava certo. Publicação só existe por upload (INV-14, INV-15) — nunca botão de "marcar publicado".
- **Downloads e compartilhamento (E04):** PDF, EPUB e DOCX com baixa direta (não abre documento no lugar da página); link público permanente copiável com o mesmo feedback do Pix (OQ-1 decide o domínio).
- **Filtro por situação (E05):** rótulos = estados do pedido como no PRD (OQ-6 decide derivação); contagem vermelha é o alerta visual de pendência; atrasos calculados pelo sistema (INV-11, INV-12, INV-13) nunca marcados à mão.
- **Administradores e perfil (E05):** admin inicial semeado entra e troca senha obrigatoriamente; criação de novo administrador pede e-mail e confirmação; desativar pede confirmação e nunca afeta o próprio admin.
- **Idioma (todas):** seletor no chrome; troca a interface na hora, sem recarregar a leitura; guarda a escolha do usuário.

## State Patterns

Estados do pedido (fonte do progresso — CAP-7) e o respectivo tratamento:

| Estado do pedido | Cliente vê | Admin vê |
|---|---|---|
| aguardando pagamento | Tela Pix ativa + "Aguardando a confirmação do pagamento." | Linha em "pendente de pagamento" |
| em análise (avisou) | Mesma mensagem, botão desabilitado com hora do aviso e linha de canal ("WhatsApp avisado às 14:32"); comprovante anexado nomeado | Alerta na fila "pagamento realizado" (contagem quente) com comprovante e estado da notificação |
| confirmado | Espaço do autor abre; briefing disponível | Linha sai da fila; WhatsApp disparado via n8n |
| respondendo | Pergunta atual + régua; respostas anteriores editáveis | Nada pendente na fila; sem filtro dedicado |
| aguardando blueprint | "Recebemos suas 22 respostas. Seu blueprint sai em até 24h." | Fila "formulário enviado" com tempo decorrido |
| em revisão | Blueprint publicado para leitura; comentário com "Restam 2/1 revisões" | Fila "em revisão"; texto do comentário legível na íntegra |
| aprovado | Carimbo "aprovado"; próxima parada: livro em até 48h | Fila "criação de livro pendente" |
| concluído | Livro: PDF/EPUB/DOCX + link público para copiar | Fila "livro concluído" |

**Atraso (derivado, nunca manual):** blueprint sem envio 24h após a 22ª resposta = "blueprint atrasado" (INV-11); livro sem upload 48h após aprovação = "criação de livro atrasado" (INV-12). Só o admin vê atraso como alerta; o cliente nunca vê cronômetro.

**Estados globais (qualquer superfície):**

| Estado | Tratamento |
|---|---|
| Carregando | Esqueleto estático do mesmo bloco (sem pulso); nunca página em branco |
| Vazio | Uma frase + o próximo passo ("Nenhum pedido ainda. O botão da landing é o começo.") |
| Erro de rede | "Não conseguimos falar com o servidor. Tente outra vez." + botão de tentar de novo; dados digitados permanecem |
| Offline | Barra fina no chrome: "Sem conexão — suas respostas salvas continuam aqui." (respostas no servidor, não local) |
| Sem permissão | Página neutra sem dados; tentativa de abrir painel de admin sem papel registra-se (INV-4); cliente não vê link do admin (INV-3) |
| Falha do aviso de pagamento | Botão volta a funcionar; mensagem "não conseguimos registrar seu aviso" (prova E4) |
| Falha do comprovante | Erro de tipo/tamanho anunciado em `role="alert"`, anexo limpo, o resto do bloco Pix intacto (prova E5) |
| Falha do webhook n8n | Alerta continua na fila; a coluna de notificação diz "falhou · reenviar"; cliente não vê erro de infraestrutura (prova E6, R-5) |
| Expurgo (90 dias sem pagamento, INV-9) | Cadastro some do banco sem cerimônia; a tela não promete retenção |

## Interaction Primitives

- **Toque primeiro:** alvos ≥ 44px nas ações principais (O telemóvel é o lugar do cliente). Hover é aprimoramento — tudo funciona sem hover.
- **Foco visível de 2px** (tinta no claro, papel no escuro); foco volta ao invocador ao fechar dialog (nativo).
- **Uma intervenção vermelha por tela** (MESA): o vermelho é a caneta do editor — estado atual, atraso, botão primário. Nunca decoração.
- **Ações determinantes pedem confirmação** em dialog nativo: enviar as 22 respostas (OK trava / Cancelar volta), aprovar o blueprint, confirmar pagamento (admin), desativar administrador.
- **Copiar sempre com feedback anunciado** (bubble `role="status"` + troca do rótulo); igual para chave Pix, código copia e cola e link público do livro. O texto copiado é o conteúdo completo, nunca a versão truncada na tela.
- **Aviso de pagamento é otimista na ordem certa:** gravar a fila primeiro, chamar o n8n depois; o sucesso da tela não depende do WhatsApp.
- **Aviso ao vivo em toda variância assíncrona:** fila do admin anuncia incremento (contagem quente) com `role="status"`; datas em `<time datetime>`; contagem de dias em `role="status"`.
- **Proibido:** contagem regressiva para o cliente; reenvio automático de aviso; skeleton pulsante; modal em cima de modal; confirmação com foco já no botão destrutivo; toast como único lugar do erro; tooltips essenciais (dica vira texto visível); sons; animação de entrada além de fade 150ms.

## Accessibility Floor

Postura: WCAG 2.2 AA, herdada do MESA §07 como régua de implementação aprovada — não cerimônia acrescentada.

- Todo par texto/fundo registrado em `DESIGN.md#colors` com contraste verificado; nada entra sem régua.
- Semântica: `<table>` com `caption`/`th scope`; régua de etapas `aria-current="step"`; dialog nativo (sem trap manual nem `role="dialog"`); labels visíveis `for/id`; live region fora do botão.
- Ordem de foco = ordem de leitura em toda superfície; "Ir para o conteúdo" como primeiro elemento.
- `prefers-reduced-motion` troca deslizes por fade; nada de animação essencial para entender estado.
- Idioma do documento acompanha o seletor (`lang` no `<html>`); o seletor anuncia os três idiomas com `aria-label` próprio.
- Imagens decorativas `aria-hidden`; logotipo tem `alt="Editora LUS"`. O QR do Pix **não** é decorativo: `alt` descreve valor, favorecido e aponta chave e copia e cola como alternativa equivalente.
- Upload de comprovante é um `<label for>` focável com foco visível; o erro usa `role="alert"`; a zona tracejada mantém alvo ≥ 44px.
- Alvos WCAG 2.5.8 ≥ 24px; ações principais ≥ 44px.

## Inspiration and Anti-patterns

- **Lifted do MESA:** a prova como ornamento — carimbo, ficha, timestamp, tabela de escopo são o sistema decorativo; a régua de 24h/48h vive na ficha, nunca vira countdown.
- **Lifted de provas de gráfica:** o "espaço do autor" — página de prova com régua de perguntas como régua de imposição; o cliente lê o próprio livro em produção.
- **Rejected — dashboard genérico de SaaS:** sidebar escura, cards coloridos, gráficos de pizza, avatar colorido. O painel da editora é papel, tinta e mono.
- **Rejected — semáforo de estados:** verde/âmbar/vermelho por prioridade. Aqui: tinta (feito) e vermelho (intervenção) — o resto é texto sutil.
- **Rejected — email de confirmação de Pix:** a fila do admin é o alerta; a confirmação é humana; o WhatsApp leva o link, não a confirmação.
- **Rejected — feedback de "engaged animation"** (confete, pulsos, skeletons brilhantes): prova editorial é silenciosa.

## Key Flows

*Mesma ficha, duas mãos. Cliente = autor de 30–70 anos, quase sempre no telemóvel, chegando pelo WhatsApp; admin = Luís, no desktop, julgando o dia.*

### Flow 1 — Comprar e entrar · `UJ-1`

1. O cliente clica no botão da landing e cria conta (e-mail e senha ou Google) — em PT/EN/ES escolhível.
2. Entra no Espaço do autor; a tela mostra "Aguardando a confirmação do pagamento." e o bloco Pix com três caminhos: QR, chave em mono grande e copia e cola — mais favorecido/banco no rodapé do bloco.
3. Escaneia o QR ou toca "Copiar chave"/"Copiar código" ("Chave copiada"/"Código copiado"); paga no app do banco.
4. Opcional: anexa o comprovante (JPG, PNG ou PDF até 10 MB) — some o aviso "é opcional, mas acelera" e o arquivo aparece nomeado com "Remover".
5. Toca **"Já fiz o pagamento"** → dialog de confirmação com valor, pedido e comprovante.
6. O aviso entra na fila **antes** do n8n; o WhatsApp alcança os administradores, a tela do cliente trava o botão ("Aviso enviado 04/12 · 14:32") e mostra o canal; a mensagem de espera permanece.
7. No admin, a linha traz comprovante e notificação; o admin abre o pedido, vê o recibo e confirma contra o extrato — o n8n dispara o WhatsApp com o link de acesso.
8. **Climax:** a mesma URL, reaberta, abre o Espaço do autor com o briefing pronto — o cliente nunca precisou perguntar (OKR-4).

*Falha:* aviso não registra → botão volta, "não conseguimos registrar seu aviso. Tente outra vez — seu pagamento não foi afetado."; WhatsApp falha → aviso continua na fila com "falhou · reenviar" e o cliente não vê erro; 24h sem confirmação → CM-1 acende no admin, cliente não vê nada.

### Flow 2 — Responder o briefing · `UJ-2`

1. Vem do link do WhatsApp (ou do aviso no painel): o briefing abre na pergunta 1, com explicação e exemplo em fonte menor e cinza.
2. Responde uma a uma; cada resposta salva ao enviar; a régua avança.
3. Volta a uma anterior, edita, segue.
4. Na 22ª, dialog: "Enviar as 22 respostas?" — OK envia e trava; Cancelar devolve a navegação livre.
5. **Climax:** a régua fecha, a ficha atualiza o estado e o prazo de 24h do blueprint fica declarado na ficha (não como cronômetro).

*Falha:* rede cai no meio → barra discreta de offline; resposta digitada permanece; ao voltar a responder, retoma da pergunta em aberto.

### Flow 3 — Revisar e aprovar o blueprint · `UJ-3`

1. Aviso de blueprint publicado (estado no painel, sem WhatsApp — AD-12): o cliente lê o blueprint na própria página.
2. Escreve um comentário → o pedido fica "em revisão" para o admin, "Restam 1 revisão".
3. Recebe a versão corrigida, comenta a segunda vez.
4. Na terceira tentativa, o campo aparece desabilitado com a explicação e a única ação é Aprovar (INV-10).
5. Aprova → dialog de confirmação → carimbo "aprovado" na ficha.
6. **Climax:** aprovação sem comentário é possível, mas o painel do admin lê o histórico e julga (CM-2: aprovação sem leitura).

*Falha:* admin publica correção errada → nova publicação por upload substitui (correção é novo upload); o cliente reabre e vê a versão corrigida.

### Flow 4 — Receber o livro · `UJ-4`

1. Aviso de livro publicado: o pedido fica "concluído" com o bloco de entrega.
2. O cliente abre o EPUB no leitor do telemóvel (R-4: verificar no primeiro pedido real).
3. Baixa PDF, EPUB e DOCX.
4. Copia o link público permanente e abre em outro navegador sem sessão.
5. **Climax:** O livro saiu da gaveta para a vitrine — o cliente compartilha sem pedir nada.

*Falha:* arquivo > 50 MB não existe (INV-16 recusa antes); link público seguido de revogação não é prometido (OQ-1/R-3 registados); download não abre em branco: sempre baixa com nome do livro.

### Flow 5 — Operar o dia · `UJ-5`

1. Luís abre a fila; a trilha mostra onde há pendência (contagem vermelha) e atrasos calculados pelo sistema.
2. Filtra "pagamento realizado": dois avisos esperando; abre o de maior espera.
3. Confere o extrato, confirma o pagamento; o pedido muda de estado e o WhatsApp sai.
4. Passa pelos "blueprint atrasado" e "criação de livro atrasado"; cada caso mostra quando estourou (datas dos próprios registros, INV-13).
5. **Climax:** fila de avisos zerada e nenhum cliente reclamando antes do admin (OKR-5).

*Falha:* webhook não responde → alerta no painel, pedido permanece em análise; tentar de novo não duplica mensagens.

### Flow 6 — Produzir o blueprint · `UJ-6`

1. Luís filtra "formulário enviado"; abre o papel do pedido.
2. Lê as 22 respostas na íntegra, na ordem do formulário.
3. Produz o blueprint no LUSNE (fora do sistema).
4. Faz upload do ficheiro; a publicação é o upload (INV-14).
5. **Climax:** o pedido saiu da fila "formulário enviado" e o cliente vê o blueprint — a régua de 24h cumpre OKR-1.

*Falha:* arquivo com extensão fora da lista → recusa com razão; sem marcação manual de publicado (INV-15).

### Flow 7 — Produzir o livro · `UJ-7`

1. Luís filtra "criação de livro pendente" (pedidos aprovados).
2. Produz o livro no LUSNE (fora do sistema); acima das 100 páginas, o excedente segue por WhatsApp, fora do sistema (R-6).
3. Faz upload de PDF, EPUB e DOCX; o pedido vira "concluído".
4. **Climax:** o estado final fecha a promessa de 48h da landing (OKR-2/OKR-3).

*Falha:* EPUB que não abre no Android → acende R-4 antes da próxima promessa da landing; admin corrige com novo upload (o publicado nunca se edita no lugar).
