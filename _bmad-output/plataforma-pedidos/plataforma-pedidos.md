---
type: initiative
title: "Plataforma de Pedidos de Blueprint — Editora LUS"
okrs: ["OKR-1", "OKR-2", "OKR-3", "OKR-4", "OKR-5"]
sources:
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
  - _bmad-output/brief-plataforma-blueprint.md
  - _bmad-output/formulario-blueprint-22-perguntas.md
  - doc/mesa-design-system.html
companions:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md
risk: high
---

# Plataforma de Pedidos de Blueprint — Editora LUS

## Description

O cliente compra o livro personalizado pela landing e percorre cadastro, Pix, briefing de 22 perguntas, blueprint e livro sem falar com ninguém; o administrador da editora opera tudo por um painel que diz o que espera por ele e o que já estourou o prazo. Sem este sistema o processo continua a ser conversa de WhatsApp, e a promessa de 24h e 48h da landing não tem lastro.

## Outcome

O administrador da editora vê num só ecrã o que está pendente e o que está atrasado, e cumpre os prazos prometidos em pelo menos 80% dos pedidos do primeiro mês de operação real (OKR-3, banda Passable).

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | Blueprint publicado nas 24h após o envio das respostas | não existe | ≥ 85% dos pedidos | ≥ 95% | 100% e mediana ≤ 12h | Envio final da 22ª resposta × upload do blueprint, lida mensalmente | E02, E03, E05 |
| OKR-2 | Livro publicado nas 48h após a aprovação | não existe | ≥ 85% | ≥ 95% | 100% e mediana ≤ 24h | Aprovação × upload do livro, lida mensalmente | E03, E04, E05 |
| OKR-3 | Pedidos com todos os prazos cumpridos no mês | não existe | ≥ 80% | ≥ 92% | 100% | Pedidos do mês em que o blueprint saiu até 24h após a 22ª resposta e o livro até 48h após a aprovação | E01, E05, E02, E03, E04 |
| OKR-4 | Clientes com pagamento confirmado que concluem o formulário sem pedir ajuda | não existe | ≥ 70% | ≥ 85% | ≥ 95% | Cadastros confirmados × envio final do formulário, lida mensalmente | E01, E02 |
| OKR-5 | Pedidos atrasados vistos pelo admin antes de o cliente reclamar | não existe | ≥ 80% | ≥ 95% | 100% | Primeiro aviso interno de atraso × primeira mensagem do cliente, lida mensalmente | E05 |

Contra-métricas que impedem subir o prazo à custa de outra coisa:

- **CM-1 contra OKR-3:** pedidos com pagamento feito e sem confirmação em mais de 24h.
- **CM-2 contra OKR-1 e OKR-2:** aprovações feitas sem comentário e sem leitura.
- **CM-3 contra OKR-4:** respostas repetidas ou genéricas em vários pedidos.

## Capabilities

| ID | Capability / Workstream | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| CAP-1 | Conta do autor: cadastro, login, Google e recuperação de senha | E01 | OKR-3, OKR-4 |
| CAP-2 | Pedido pago: chave Pix, aviso de pagamento e confirmação | E01, E05 | OKR-3 |
| CAP-3 | Briefing guiado de 22 perguntas | E02 | OKR-1, OKR-4 |
| CAP-4 | Ciclo do blueprint: publicação, revisão e aprovação | E03 | OKR-1, OKR-5 |
| CAP-5 | Entrega do livro: visualização, download e link público | E04 | OKR-2, OKR-3 |
| CAP-6 | Operação do pedido pelo admin | E05 | OKR-1, OKR-2, OKR-5 |
| CAP-7 | Estado do pedido como fonte única de progresso | E01, E05, E02, E03, E04 | OKR-1, OKR-2, OKR-3, OKR-4, OKR-5 |
| CAP-8 | Interface trilíngue pré-traduzida | E01 (fundação), E05, E02, E03, E04 | OKR-4 |
| CAP-9 | Retenção e expurgo de cadastros sem pagamento | E01 | OKR-3 |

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

## Done when

- Num mês com pedidos reais, OKR-3 atinge a banda Passable (≥ 80%), com OKR-1 e OKR-2 lidos na mesma janela (≥ 85% cada).
- OKR-4 chega a ≥ 70% e OKR-5 a ≥ 80%: o cliente conclui o formulário sem pedir ajuda e o admin vê o atraso antes da reclamação.
- As contra-métricas CM-1, CM-2 e CM-3 são medidas no mesmo relatório mensal e não sobem junto com os prazos.
- INV-1 a INV-17 provadas por teste ou verificação registada, com atenção a INV-8 e INV-9 (expurgo), INV-13 (atraso derivado de datas) e INV-14 e INV-15 (publicação só por upload).
- O cliente percorre E01, E02, E03 e E04 sem contacto externo, e o admin opera E05 do login ao livro publicado.

## Boundaries

- Non-goal: o sistema não gera blueprint nem livro; o LUSNE continua externo.
- Non-goal: o sistema não vende capa, diagramação, ISBN ou publicação.
- Non-goal: o sistema não cobra excedente nem bloqueia upload acima das 100 páginas contratadas; o excedente resolve-se por WhatsApp.
- Non-goal: o sistema não edita o livro publicado; correção é um novo upload do admin.
- Touch point: landing — botão de entrada e texto de prazo; owner: E01.
- Touch point: webhook n8n — dois fluxos, ambos com `N8N_HEADER_AUTH`: o `N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO` avisa os administradores quando o cliente anuncia o pagamento, e o link de acesso ao cliente sai no `N8N_WEBHOOK_WHATSAPP_ENVIO_ACESSO`, quando o admin confirma o pagamento; owner: E05.
- Touch point: projeto Supabase "Editora Lus" — Auth, tabelas, RLS e bucket `entregas`; owner: `arch-spine`.
- Touch point: Google OAuth e provedor de e-mail — login social e recuperação de senha; owner: E01.
- Touch point: domínio do link público permanente do livro; owner: E04.

## References

- prd — _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md, sections OKRs, Invariants, Capabilities Matrix, Epic map
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-system-plataforma-pedidos.md, sections DESIGN e EXPERIENCE
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/ux-epic-e01-entrar-e-pagar.md
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e05-operar-o-pedido/ux-epic-e05-operar-o-pedido.md
- design-system — doc/mesa-design-system.html

## Notes

- Decision: 2026-12-09 — épicos fatiados verbatim do `Epic map` do PRD: E01, E02, E03, E04 e E05, com os mesmos nomes, os mesmos `CAP-N` e as mesmas fronteiras; nenhum épico inventado, nenhum renumerado.
- Decision: 2026-12-09 — ordem de build no `tickets.toml`: E01 → E05 → E02 → E03 → E04. O primeiro release mínimo fecha o caminho do dinheiro (E01 + E05) antes de abrir o formulário, para haver pagamentos reais a confirmar enquanto o resto é construído.
- Decision: 2026-12-09 — os cinco épicos ficam `refined: false`. As histórias exigem o `arch-epic` de cada um, e a Sofia não fatia histórias sem contrato de schema e de estado.
- Decision: 2026-12-09 — a pasta do container mantém o nome `plataforma-pedidos` em vez de `initiative-plataforma-pedidos` porque os runs de `ux-system` e `ux-epic` já vivem aqui e todos os documentos ligam por caminho relativo.
- Source conflict: o PRD guarda a semeadura do admin inicial e a troca de senha no primeiro acesso para E01 (`Epic map`, E01, Saved for this epic), e ao mesmo tempo lista "gestão de administradores, perfil e troca de senha" no escopo v1 do painel, que é E05. As duas linhas são do mesmo documento final.
- Decision: 2026-12-09 — divisão adotada: E01 cria o papel de administrador e o mecanismo de semeadura a partir de `.env.local`; E05 entrega a gestão de administradores, o perfil, a troca de senha e o primeiro acesso. Assim o papel existe quando E05 começa e não há segundo fluxo de conta em E01.
- Parked: recuperação de senha por e-mail — o PRD a mantém na v1, mas sem provedor (OQ-2) o botão responde indisponível; entra depois do primeiro cliente real.
- Parked: reembolso ou crédito pelo blueprint, contagem de prazo visível ao cliente e conferência automática de Pix — os três têm gatilho declarado na seção Scope and non-goals do PRD e não entram na v1.
- Open question: OQ-1 — ~~domínio, formato e base do link público permanente do livro~~ — **fechado a 2026-12-20** na inception de E04: `/l/[token]` no domínio próprio da plataforma, com token aleatório não adivinhável mantido em re-upload (`AD-10`, `AD-53`).
- Open question: OQ-2 — provedor de e-mail para recuperação de senha; owner dono do produto, antes do primeiro cliente real.
- Decision: 2026-12-09 — contrato do webhook n8n fechado pelo `ux-system`: dois fluxos no host de `N8N_BASE_URL`, autenticados por `N8N_HEADER_AUTH`, com o valor da credencial fora de documentos, logs e provas; o call site usa a variável do webhook quando existe e cai em base mais caminho quando não. Dono da chamada: E05; do nome do header no n8n: Winston.
- Decision: 2026-12-09 — o header de autenticação no n8n é `Header-Auth-Editora-Lus`; o valor da credencial continua fora de documentos, logs e provas, e vive só nas variáveis de ambiente.
- Source conflict: a tabela de OKRs do PRD atribui OKR-2 a E03, OKR-3 a E02 e E03, e OKR-5 só a E05; o `Epic map` dá a E03 OKR-1 e OKR-5, e nenhum OKR-2 ou OKR-3.
- Decision: 2026-12-09 — em conflito entre a tabela de OKRs e o `Epic map`, ganha a tabela: é o contrato de medição, lida mensalmente contra os prazos. Os `okrs` dos cinco épicos passam a citar exatamente o que a coluna `Épicos` lhes dá, e o `Epic map` fica como narrativa de entrega.
- Waits on `arch-spine` because: os cinco épicos ficam `refined: false` até o spine fechar, e ele entra em `companions:` quando existir.
- Decision: 2026-12-09 — o aviso de blueprint publicado e o de livro publicado ficam só no estado do painel, sem WhatsApp. O webhook n8n serve dois momentos e mais nenhum: o aviso do pagamento aos administradores e o link de acesso ao cliente.
- Open question: OQ-5 — endereços de e-mail permanentes da editora para o admin; owner dono do produto, antes do primeiro release.
- Open question: OQ-6 — "situação" do filtro derivada do estado do pedido ou campo explícito; ~~owner E05~~ — **fechado**: é derivada, na vista `app.pedidos_operacao` (AD-3), e o `pedido_situacao` do `arch-epic` de E01 era lapso de escrita.
- Open question: OQ-7 ~~retenção dos ficheiros de storage de um pedido expurgado~~ — **fechado a 2026-12-14** por E01: o comprovante de um pedido com pagamento confirmado nunca é apagado nem substituído (E01-REQ-54); o bucket `entregas` só ganha escrita em E05, depois da confirmação; o expurgo não tem passo de storage e a cascata de `storage.objects` apaga o resto.
- Open question: OQ-8 — modelo de dados, políticas RLS e buckets, já que o projeto Supabase está vazio; owner Winston, no `arch-spine`.
- Decision: 2026-12-13 — correção de 2026-12-13 do PRD de E05 aplicada: o n8n avisa os administradores no anúncio do pagamento pelo cliente e envia o link de acesso ao cliente na confirmação pelo admin — o contrário dizia o texto antigo do pai e daqui. O touch point acima fica corrigido.
- Decision: 2026-12-14 — épico E05 «Operar o pedido» fatiado em quatro histórias, refinadas com tabelas de verificação: S1 (painel, trilha de dez filtros e confirmação do pagamento), S2 (upload assinado do blueprint e do livro, entrega dos serviços), S3 (relatório do mês e primeiro aviso de atraso, OKR-5) e S4 (consultas, catálogo e administradores). A ordem da `tickets.toml` é a ordem de build; a E06 refina depois e corre em paralelo.
- Decision: 2026-12-13 — épico E06 «Falar com suporte» adotado no quadro do PRD de E06 (CAP-10, OKR-5): corre depois de E01, em paralelo com E05, sem depender dele; duas histórias (S1 conversa do cliente, S2 caixa de entrada do admin) ficaram `refine = true` para a próxima sessão de refinamento.
- Decision: 2026-12-14 — épico E07 «Qualidade de UI» criado standalone, ao lado do E06 e fora do E01, a partir da [auditoria de UX que o E01 adotou](tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md): a R5 «A consulta até ao fim» e a R6 «Alvos e teclado ao tamanho prometido», com a R1 a R4 já nas histórias 1.4, 1.5 e 1.6 do E01. O E01 já está fechado em seis histórias. O E07 corre depois de E01, em paralelo com E05 e E06.
- Decision: 2026-12-14 — o E07 não declara `CAP` e tem `covers` e `okrs` vazios: o PRD não tem capacidade para qualidade de interface e o épico não move um OKR. O critério de alvo do MESA — 44 px em toda a ação tocável, já declarado no `EXPERIENCE` do E01 e na auditoria — entra no `Done when` do épico, medido por `e2e/alvos.spec.ts`, sem leitor de ecrã nem amostragem de contraste no aceite. O épico não altera a matriz de invariantes: a R5 liga INV-1 a INV-3 e a R6 liga INV-6 e INV-7.
- Decision: 2026-12-14 — o E07 fica fatiado em cinco histórias, refinadas no mesmo commit e nesta ordem de build: 7.1 «Os alvos ao tamanho prometido» (R6; o botão quieto, o botão de cada bandeira, as ligações secundárias e o rótulo do comprovante a 44 px, com o e2e de alvos), 7.2 «O catálogo fechado aberto ao teclado» (R6; focável, indisponível e com o motivo por `aria-describedby`), 7.3 «Quem chega à consulta sem conta entra ali» (R5; «Entrar e pedir o orçamento» na barra sem sessão e a escolha preservada no regresso), 7.4 «Quem volta vê o que escolheu» (R5; o retorno anunciado numa região viva) e 7.5 «A consulta fecha a resposta» (R5; foco no recibo e erro anunciado com foco). O dono do produto pediu o teclado do catálogo separado dos alvos.
