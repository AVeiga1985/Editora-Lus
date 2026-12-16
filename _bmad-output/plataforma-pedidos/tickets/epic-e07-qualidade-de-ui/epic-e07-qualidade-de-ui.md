---
type: epic
title: "E07 — Qualidade de UI"
parent: "plataforma-pedidos"
covers: []
okrs: []
invariants: ["INV-1", "INV-2", "INV-3", "INV-6", "INV-7"]
sources:
  - _bmad-output/plataforma-pedidos/plataforma-pedidos.md
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
companions:
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/targets.md
after: ["epic-e01-entrar-e-pagar"]
refined: true
risk: "high"
---

# E07 — Qualidade de UI

## Description

Leva ao fim as duas últimas frentes da auditoria de UX que o E01 adotou: a consulta de serviços até ao recibo, com entrada própria e erro anunciado, e os alvos e o teclado ao tamanho que o design system promete, medidos por um teste que fica no repositório. A R1 a R4 já vivem nas histórias 1.4, 1.5 e 1.6 do E01; este épico não as refaz.

## Outcome

Nenhuma ação da plataforma fica abaixo de 44 px no telemóvel, o catálogo fechado continua alcançável só com o teclado, e quem pede um orçamento sem sessão chega ao recibo sem perder a escolha — com o critério de alvo do MESA provado por medição em vez de prometido em documento.

## OKRs

Nenhum. Este épico não move nenhum OKR: mede-se pelo «Alvo» das folhas de acessibilidade — 44 px em toda a ação tocável, com as bandeiras incluídas — e não por uma banda de OKR. Esse critério está no `Done when` e não em `okrs`.

## Invariants

- **INV-1 — Leitura isolada:** Um cliente shall ler somente as próprias linhas.
- **INV-2 — Escrita isolada:** Um cliente shall escrever somente as próprias linhas.
- **INV-3 — Sem acesso cruzado:** Nenhum cliente shall aceder a dados de outro cliente.
- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface em português, inglês ou espanhol conforme a escolha do utilizador.
- **INV-7 — Traduções revistas:** As traduções da interface shall ser mantidas no código e revistas.

## Requirements

- **E07-REQ-01 — O botão quieto ao alvo:** O sistema shall dar ao botão quieto do design system uma altura de alvo igual ou superior a 44 px.
- **E07-REQ-02 — O comprovante como botão quieto:** O sistema shall desenhar o rótulo do comprovante como o botão quieto, com 44 px de altura medida a 390 px.
- **E07-REQ-03 — O alvo do seletor de idioma:** O sistema shall dar alvo de 44×44 ao botão de cada bandeira, decorativa dentro dele.
- **E07-REQ-04 — As ligações secundárias:** O sistema shall dar alvo de 44 px a «Já tenho conta», «Esqueci minha senha» e à ponte dos oito serviços.
- **E07-REQ-05 — A medição no repositório:** WHEN a suite e2e correr, o sistema shall falhar sempre que uma ação tocável visível, a 390 por 844, ficar abaixo de 44 por 44.
- **E07-REQ-06 — O catálogo fechado com teclado:** WHILE o visitante estiver sem sessão, o sistema shall manter as caixas do catálogo focáveis e marcadas como indisponíveis para leitores de ecrã.
- **E07-REQ-07 — O motivo na caixa fechada:** WHILE o catálogo estiver fechado, o sistema shall ligar a cada caixa o motivo de estar fechada por `aria-describedby`.
- **E07-REQ-08 — Entrar a partir da consulta:** IF um visitante sem sessão abrir `/consultar`, THEN o sistema shall mostrar na barra «Entrar e pedir o orçamento» em vez do botão que envia.
- **E07-REQ-09 — A escolha atravessa a entrada:** WHEN o visitante carregar em «Entrar e pedir o orçamento», o sistema shall levá-lo a `/entrar?destino=/consultar` com os identificadores na URL.
- **E07-REQ-10 — O regresso à consulta:** WHEN o cliente entrar depois desse desvio, o sistema shall devolvê-lo a `/consultar` com a escolha anterior marcada.
- **E07-REQ-11 — O retorno anunciado:** WHEN o cliente regressar a `/consultar` com a escolha da URL, o sistema shall anunciar a escolha reposta numa região viva.
- **E07-REQ-12 — O foco no recibo:** WHEN a consulta ficar gravada, o sistema shall pôr o foco no título do recibo.
- **E07-REQ-13 — O erro anunciado:** IF o servidor recusar a consulta, THEN o sistema shall anunciar o motivo em `role="alert"`.
- **E07-REQ-14 — O foco no erro:** WHEN o alerta do erro aparecer, o sistema shall pôr-lhe o foco.
- **E07-REQ-15 — O erro de rede:** IF a consulta falhar por rede, THEN o sistema shall mostrar o alerta de erro na mesma rota.
- **E07-REQ-16 — O total depois do cadastro:** WHEN a conta nascer em `/entrar`, o sistema shall mostrar o total do servidor sem uma recarga da página.
- **E07-REQ-17 — O chunk da casca e o da sessão:** WHEN o documento for servido com sessão, o sistema shall entregar o carregamento que desenha a composição com sessão e nunca o da visita sem sessão.
- **E07-REQ-18 — O ciclo provado sem recarga:** WHEN o e2e da composição correr com sessão, o sistema shall provar criar um pedido, o Pix, o aviso e o cancelamento sem recarregar a página.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **S1** — Os alvos ao tamanho prometido | Toda a ação tocável do chrome, da entrada e do comprovante chega a 44 px no telemóvel, e um e2e próprio no repositório varre os alvos e falha abaixo do piso | E07-REQ-01 … E07-REQ-05 | INV-6, INV-7 | — |
| **S2** — O catálogo fechado aberto ao teclado | Sem sessão, as caixas do catálogo de `/entrar` ficam focáveis, anunciam-se indisponíveis, dizem por que estão fechadas e continuam a não aceitar a marcação | E07-REQ-06, E07-REQ-07 | INV-6, INV-7 | — |
| **S3** — Quem chega à consulta sem conta entra ali | Sem sessão, a barra de `/consultar` oferece «Entrar e pedir o orçamento» e leva a `/entrar` com a escolha no destino; o regresso devolve a pessoa à lista marcada | E07-REQ-08 … E07-REQ-10 | INV-1, INV-2, INV-3, INV-6, INV-7 | — |
| **S4** — Quem volta vê o que escolheu | No regresso a `/consultar` com a escolha da URL, uma região viva anuncia os serviços repostos; a medição de alvos passa a cobrir a consulta e a entrada | E07-REQ-11 | INV-1, INV-2, INV-3, INV-6, INV-7 | — |
| **S5** — A consulta fecha a resposta | O recibo leva o foco ao título e a recusa do servidor, seja qual for o motivo, fica anunciada em `role="alert"` com foco e com a escolha intacta | E07-REQ-12 … E07-REQ-15 | INV-6, INV-7 | — |
| **S6** — A composição depois do cadastro | O total do servidor aparece em `/entrar` sem recarga, o documento com sessão entrega o carregamento certo e um e2e prova criar, Pix, aviso e cancelamento sem recarregar | E07-REQ-16 … E07-REQ-18 | INV-8 | — |

## Done when

- O botão quieto, o rótulo do comprovante, o botão de cada bandeira e as ligações secundárias chegam a 44 px de alvo a 390 px de largura (E07-REQ-01 … E07-REQ-04).
- O botão de cada bandeira mede 44×44 e a bandeira dentro dele é decorativa; o `Alvo` do `EXPERIENCE` do E01 e o `lang-pick` do `DESIGN.md` deixam de pedir 26 px como alvo (E07-REQ-03).
- O catálogo de `/entrar` sem sessão atravessa-se com Tab e a barra de espaço sem clique, sem mudar a escolha, e cada caixa fechada diz por que está fechada (E07-REQ-06, E07-REQ-07).
- `e2e/alvos.spec.ts` corre na suite, varre cada ação tocável visível a 390 por 844 — chrome, entrada, consulta e perfil — e falha abaixo de 44 por 44, com as exceções declaradas em [`targets.md`](./targets.md) (E07-REQ-05).
- Um visitante sem sessão abre `/consultar`, escolhe dois serviços, carrega em «Entrar e pedir o orçamento», entra e volta a `/consultar` com os dois serviços marcados e anunciados, sem ver a barra de envio antes de entrar (E07-REQ-08 … E07-REQ-11).
- Depois de enviada, a consulta mostra o recibo com o foco no título; uma recusa do servidor fica anunciada em `role="alert"` com o foco no alerta e a escolha ainda marcada; uma falha de rede fica no alerta e na rota (E07-REQ-12 … E07-REQ-15).
- O critério de alvo do MESA provado por medição de `getBoundingClientRect`, e não amostrado: sem leitor de ecrã nem amostragem de contraste no aceite.
- Uma conta nova cruza a entrada até ao cancelamento sem recarregar a página: o total do servidor aparece depois do cadastro, o pedido e o Pix nascem, o aviso é confirmado e o pedido cancela-se (E07-REQ-16 … E07-REQ-18).
- O documento que o servidor entrega com o cookie de sessão é o que desenha a composição com o total, e o da visita sem sessão não traz total nenhum (E07-REQ-17).
- A interface do épico abre em português, inglês e espanhol, com os textos no código (INV-6, INV-7).

## Boundaries

- Non-goal: a R1 a R4 não voltam aqui — vivem nas histórias 1.4, 1.5 e 1.6 do E01 e este épico não as refaz.
- Non-goal: não há leitor de ecrã nem amostragem de contraste no aceite; o critério de alvo prova-se por medição e o teclado por rota.
- Non-goal: nenhum token novo, nenhuma componente de aparência nova; o que muda é composição e comportamento, e o `DESIGN.md` acompanha.
- Non-goal: nada aqui toca a composição do pedido, o total, o Pix ou o aviso de pagamento; a consulta é um objeto próprio (AD-22) e não tem preço.
- Non-goal: o desvio de quem não tem sessão continua a ser o de `E01-REQ-39`; o E07 muda o que a barra mostra e o que se anuncia, não a regra do desvio.
- Touch point: `lib/i18n` — os textos novos entram nas três línguas no catálogo; fundação de E01.
- Touch point: E01 — a entrada e a consulta de que este épico se ocupa nascem nas histórias 1.1 a 1.6; owner: epic-e01-entrar-e-pagar.

## References

- parent — _bmad-output/plataforma-pedidos/plataforma-pedidos.md, section Notes
- ux-audit — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, sections R5 — A consulta até ao fim (High) e R6 — Alvos e teclado ao tamanho prometido (Medium)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, section Components
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md, section Accessibility Floor
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, sections Consulta de serviços, Storyboard C e Alvo
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, AD-22
- prd — _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md, section Epic map
- parent — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md, section Requirements E01-REQ-39

## Notes

- Decision: 2026-12-14 — épico standalone criado ao lado do E06 e fora do E01, por pedido do dono do produto: o E01 está fatiado em seis histórias e as 1.4, 1.5 e 1.6 ainda não estão construídas. Os identificadores E01-REQ-66 a E01-REQ-74 ficam livres e nunca são reutilizados; este épico usa E07-REQ-01 a E07-REQ-15.
- Decision: 2026-12-14 — o épico não declara `CAP` e `covers` fica vazio: o PRD não tem capacidade para qualidade de interface. O critério de alvo entra no `Done when`, declarado em [`EXPERIENCE.md`](../ux-system-plataforma-pedidos/EXPERIENCE.md), e não como invariante novo: o épico não altera a matriz de invariantes do pai. A R5 liga INV-1 a INV-3 e a R6 liga INV-6 e INV-7.
- Decision: 2026-12-14 — a R5 não toca a composição do pedido e não sobe a matriz de invariantes: `/consultar` só grava `consultas` e `consulta_itens` (AD-22) e não tem preço, total, Pix nem estado de pedido. O que chega ao caminho do pedido é o alvo da ponte dos oito serviços, contado no risco alto da S1.
- Decision: 2026-12-14 — o E07 não contradiz `E01-REQ-39`: o desvio de quem não tem sessão continua a ser o da 1.3 do E01, que o código já cumpre, mandando a pessoa a `/entrar?destino=/consultar` pelo botão de envio. A S3 muda a barra para dizer «Entrar e pedir o orçamento»; a S4 acrescenta o anúncio do retorno; a história 1.3 do E01 fica como está porque o comportamento dela é preservado.
- Decision: 2026-12-14 — a ordem das histórias é a ordem de build e foi escolhida pelo dono do produto: S1 «Os alvos ao tamanho prometido», S2 «O catálogo fechado aberto ao teclado», S3 «Quem chega à consulta sem conta entra ali», S4 «Quem volta vê o que escolheu» e S5 «A consulta fecha a resposta». O dono pediu o teclado do catálogo separado dos alvos numa história própria: a S2 mexe na composição das caixas e tem aceite de teclado, a S1 é só medida.
- Decision: 2026-12-14 — o anúncio do regresso é a S4 e não a S3: a região viva que ele usa é a mesma que serve o retorno vindo de `/entrar`, e o dono do produto preferiu a resposta da consulta a fechar o épico, com a S3 a tratar só da barra e da escolha preservada.
- Decision: 2026-12-14 — a varredura do `e2e/alvos.spec.ts` cresce com as histórias e não nasce completa: a S1 mede o chrome, a entrada, o comprovante e o perfil; a S4 acrescenta-lhe `/consultar` e `/entrar` com a varredura geral da rota, e uma ação nova que apareça sem linha em `targets.md` falha o teste.
- Decision: 2026-12-14 — o aviso ao vivo do erro de envio entra na S5, junto do foco no recibo, porque o erro só existe depois de haver envio.
- Decision: 2026-12-14 — o `DESIGN.md` passa a dizer 44 px no botão quieto, e não 36 px, e o `lang-pick` deixa de dizer «alvo 26px»: o alvo do botão de bandeira é 44×44 e a bandeira dentro dele é decorativa. O «Alvo» do `EXPERIENCE` do E01 acompanha, porque a auditoria já contava as bandeiras de 43×26 entre os alvos pequenos. As três linhas mudam no commit da S1.
- Decision: 2026-12-14 — as histórias ficam refinadas em ticket completo neste mesmo commit, e não deixadas finas: a S1 e a S2 medem e consertam defeitos concretos que a auditoria já localizou e a S3, a S4 e a S5 mudam o comportamento de `/consultar`, por isso um construtor não teria como escrever o aceite só a partir da entrada.
- Decision: 2026-12-14 — a S2 («O catálogo fechado aberto ao teclado») espera pela S1 e a S3 pela S2 porque a barra da consulta leva a `/entrar` e o regresso passa pelo catálogo que a S2 tornou focável; a S4 espera pela S3 porque o anúncio só tem sentido quando já há escolha para repor.
- Decision: 2026-12-14 — a varredura de `/consultar` e `/entrar` entra na S4 e não na S1: só depois de a S3 mexer na barra da consulta é que as duas rotas ficam completas. A S1 varre o chrome, a entrada com as ligações, o comprovante e o perfil.
- Decision: 2026-12-14 — o `e2e/alvos.spec.ts` varre a rota e não só a lista: qualquer `a`, `button`, `input`, `select`, `textarea` ou `[tabindex]` visível é medido, e uma ação nova que apareça sem linha em `targets.md` falha o teste em vez de passar despercebida. A lista declara os alvos próprios (44×44) e as exceções com razão.
- Decision: 2026-12-14 — o «Ir para o conteúdo» de `E01-REQ-56` também é uma ação tocável e passa a ser medido quando a história 1.4 do E01 o construir; até lá a S1 mede as superfícies que existem.
- Assumption: o rótulo «Escolher arquivo» mede hoje 44 px por usar o botão principal; a S1 converte-o no botão quieto, mede outra vez e registra o resultado.
- Decision: 2026-12-15 — a S6 nasce da verificação da 1.2 do E01: num browser, depois do cadastro, `[data-total]` fica em «compondo» com o selo «calculando» e o React comita o *chunk* da composição antiga, embora o servidor tenha entregado 14 790 ¢ — a mesma página pedida numa navegação de documento inteiro mostra «confirmado». O defeito é do carregamento das páginas e atravessa `/entrar`, `/consultar` e `/pedido/[id]`, por isso não cabe numa história do E01 já revisada.
- Decision: 2026-12-15 — a S6 cobre E07-REQ-16 a E07-REQ-18 e é o que destranca, no browser, E01-REQ-19 e E01-REQ-51 a E01-REQ-53 do épico vizinho; E01-REQ-18 (total divergente) continua por provar à mão e não entra aqui.
- Decision: 2026-12-15 — a S6 liga INV-8 e não INV-6 nem INV-7: o que está em causa é o número do servidor a chegar ou não ao ecrã, não a língua nem as traduções.
- Open question: o sintoma foi medido com `React.lazy` e com um `dynamic(..., { ssr: false })`, e também fora do browser: pedir `/entrar` com o cookie de sessão devolve a casca da visita sem sessão, sem título e sem composição. A S6 mede antes de escolher o mecanismo.
- Parked: `E01-REQ-54` (o comprovante de um pedido com pagamento confirmado nunca é apagado) está no memlog do E01 e ainda não entrou no épico; não pertence ao E07 e não entra aqui.
