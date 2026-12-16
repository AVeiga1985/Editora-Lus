---
id: 1
type: story
title: "Os alvos ao tamanho prometido"
parent: epic-e07-qualidade-de-ui
covers: ["E07-REQ-01", "E07-REQ-02", "E07-REQ-03", "E07-REQ-04", "E07-REQ-05"]
okrs: []
invariants: ["INV-6", "INV-7"]
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/targets.md
  - playwright.config.mts
after: []
refined: true
hitl: false
risk: high
---

# Os alvos ao tamanho prometido

## Description

Fecha a primeira metade da R6 da auditoria de UX, a frente que o E01 deixou em aberto: o botão quieto do design system, o botão de idioma, as ligações secundárias da entrada, a ponte dos oito serviços e o rótulo do comprovante passam a ter 44 px de alvo no telemóvel. A prova é um teste e2e que fica no repositório e mede os alvos em vez de os prometer, com a lista declarada em [`targets.md`](../targets.md).

## Requirements

- **E07-REQ-01 — O botão quieto ao alvo:** O sistema shall dar ao botão quieto do design system uma altura de alvo igual ou superior a 44 px.
- **E07-REQ-02 — O comprovante como botão quieto:** O sistema shall desenhar o rótulo do comprovante como o botão quieto, com 44 px de altura medida a 390 px.
- **E07-REQ-03 — O alvo do seletor de idioma:** O sistema shall dar alvo de 44×44 ao botão de cada bandeira, decorativa dentro dele.
- **E07-REQ-04 — As ligações secundárias:** O sistema shall dar alvo de 44 px a «Já tenho conta», «Esqueci minha senha» e à ponte dos oito serviços.
- **E07-REQ-05 — A medição no repositório:** WHEN a suite e2e correr, o sistema shall falhar sempre que uma ação tocável visível, a 390 por 844, ficar abaixo de 44 por 44.

## Invariants & Boundaries

- Binding invariants: `INV-6` (interface trilíngue), `INV-7` (traduções revistas)
- Must not change: a aparência do botão principal de 44 px, o desenho da bandeira aos 26 px e a marcação da escolha na URL (`?servicos=`).
- Must not change: o catálogo fechado — as caixas continuam a não mudar a escolha e o teclado do catálogo é a S2, que não vem antes desta.
- Must not change: nada da composição do pedido, do total, do Pix ou do aviso de pagamento; a ponte dos oito serviços continua a levar a `/consultar` sem gravar nada.
- Not in this story: a coluna de 720 px de `/consultar` e o `<Image>` do logotipo já estão certos no código de 2026-12-14 — medidos por outro agente no mesmo dia — e não ganham requisito nem linha na tabela de verificação.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-01 | Telemóvel a 390×844, `/entrar` e `/perfil` | O botão quieto mede 44 px de altura ou mais | `e2e/alvos.spec.ts`, `getBoundingClientRect` |
| E07-REQ-02 | Pedido com o bloco de comprovante aberto a 390×844 | O rótulo do comprovante mede 44 px de altura ou mais e o `setInputFiles` carrega o PDF | `e2e/alvos.spec.ts` e `e2e/entrada.spec.ts` |
| E07-REQ-03 | Chrome a 390×844 nas três línguas | Cada botão de bandeira mede 44×44 ou mais e a bandeira dentro dele é decorativa | `e2e/alvos.spec.ts` e `e2e/idioma.spec.ts` |
| E07-REQ-04 | `/entrar` sem sessão e `/entrar` com sessão | «Já tenho conta», «Esqueci minha senha» e a ponte medem 44 px de altura ou mais | `e2e/alvos.spec.ts` |
| E07-REQ-05 | O e2e de alvos sobre as rotas com ações | Cada ação visível é varrida, cada exceção declarada tem razão e uma ação abaixo do alvo falha e é nomeada | `npx playwright test e2e/alvos.spec.ts --project=telemovel-390` |
| INV-6, INV-7 | As três línguas, em `/entrar`, `/consultar` e `/perfil` | Os textos da barra, das ligações, do seletor de idioma e dos rótulos do comprovante aparecem traduzidos | `e2e/idioma.spec.ts` |

Verify: Correr `npx playwright test e2e/alvos.spec.ts --project=telemovel-390` e abrir `/entrar` num telemóvel de 390 px para tocar no idioma, em «Já tenho conta» e no rótulo do comprovante.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/epic-e07-qualidade-de-ui.md, section Requirements
- companion — _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/targets.md, sections Ações medidas e Exceções declaradas
- ux-audit — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md, section R6 — Alvos e teclado ao tamanho prometido (Medium)
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, section Components
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md, section Accessibility Floor
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, section Alvo
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, AD-22

## Notes

- Decision: 2026-12-14 — risco alto porque a história chega ao caminho que cria o pedido: a ponte dos oito serviços e o rótulo do comprovante estão na composição e no aviso de pagamento. Uma medição além dos critérios: abrir `/entrar` com sessão e um pedido pendente numa janela de 320 px de largura e confirmar que nenhum alvo fica abaixo de 44×44 e que a coluna não corta.
- Decision: 2026-12-14 — o `DESIGN.md` passa a dizer 44 px de altura no botão quieto, e não 36 px, e o `lang-pick` deixa de dizer «alvo 26px»: o alvo do botão de bandeira é 44×44 e a bandeira dentro dele é decorativa. O «Alvo» do `EXPERIENCE` do E01 acompanha, porque a auditoria já contava as bandeiras de 43×26 entre os alvos pequenos.
- Decision: 2026-12-14 — a varredura do `e2e/alvos.spec.ts` é geral e não uma lista fechada: uma ação nova que apareça sem linha em [`targets.md`](../targets.md) falha o teste.
- Decision: 2026-12-14 — a história fica só com os alvos: o teclado do catálogo fechado saiu daqui para a S2 e a varredura do repositório para a S4, a pedido do dono do produto. Esta história cria o `e2e/alvos.spec.ts` sobre as superfícies que já existem e a S4 acrescenta-lhe as rotas do catálogo e da consulta.
- Assumption: o rótulo «Escolher arquivo» mede hoje 44 px por usar o botão principal; a história converte-o no botão quieto, mede outra vez e registra o resultado.
