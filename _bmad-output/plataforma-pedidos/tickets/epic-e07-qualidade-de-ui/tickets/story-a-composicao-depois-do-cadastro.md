---
id: 6
type: story
title: "A composição depois do cadastro"
parent: epic-e07-qualidade-de-ui
covers: ["E07-REQ-16", "E07-REQ-17", "E07-REQ-18"]
okrs: []
invariants: ["INV-8"]
context:
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-composicao-e-o-pix-plan.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-composicao-e-o-pix.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - components/compor/composicao.tsx
  - components/compor/composicao-loader.tsx
  - "app/(chrome)/entrar/page.tsx"
after: [5]
refined: true
hitl: false
risk: high
---

# A composição depois do cadastro

## Description

Depois de a conta nascer em `/entrar`, a composição fica presa a «— a calcular…» até a pessoa recarregar a página, embora o servidor lhe tenha entregado o total. O multiplicador que a calcula é derivado do `React.lazy` do Next e o router volta a apresentar a cópia da visita sem sessão, por isso o React não vê a simulação que lhe chegou: o defeito é do carregamento preguiçoso das páginas nesta versão, não da história 1.2 do E01. Esta história põe a composição no primeiro desenho do servidor e ganha um e2e que prova o ciclo inteiro sem uma recarga.

## Requirements

- **E07-REQ-16 — O total depois do cadastro:** WHEN a conta nascer em `/entrar`, o sistema shall mostrar o total do servidor sem uma recarga da página.
- **E07-REQ-17 — O chunk da casca e o da sessão:** WHEN o documento for servido com sessão, o sistema shall entregar o carregamento que desenha a composição com sessão e nunca o da visita sem sessão.
- **E07-REQ-18 — O ciclo provado sem recarga:** WHEN o e2e da composição correr com sessão, o sistema shall provar criar um pedido, o Pix, o aviso e o cancelamento sem recarregar a página.

## Invariants & Boundaries

- Binding invariants: `INV-8` (sem promessa de preço fora do servidor) — um total preso em «a calcular…» é o servidor a calcular e a tela a não o mostrar.
- Must not change: `pedido_simular` e o total que o servidor devolve; esta história não toca a base, a migração nem nenhuma RPC.
- Must not change: o catálogo sem sessão — quem não tem conta continua a ver os preços de tabela e o caminho para `/entrar` (`E01-REQ-10`), e `e2e/entrada.spec.ts` continua a proibir-lhe o total.
- Must not change: a suite `e2e/` continua só de leitura, sem contas nem pedidos; o ciclo da REQ-18 corre numa sonda à parte, à mão, como o da 1.2.
- Must not change: o `onCriado` de `composicao.tsx` e o pendente que a entrada desenha (`E01-REQ-10`, `E01-REQ-19`, e a decisão 2 da 1.2) — um novo desenho da página não pode voltar com a simulação por resolver.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E07-REQ-16 | `/entrar`, cadastro de uma conta nova, sem recarregar | `[data-total]` sai de `compondo` e mostra `R$ 147,90` com o selo «calculado no servidor» | sonda Playwright autenticada, à mão |
| E07-REQ-17 | `GET /entrar` com o cookie de sessão e sem `RSC` | O documento traz a composição com o total do servidor, o título e o formulário de entrada fora do `<noscript>` | `Invoke-WebRequest` com o cookie, ou `curl` |
| E07-REQ-17 | `GET /entrar` sem sessão | Continua a trazer a reserva estática e nenhum `[data-total]` | `e2e/entrada.spec.ts` |
| E07-REQ-18 | Conta nova: criar, Pix, avisar, anexar, cancelar | Os cinco passos acontecem sem um `GET /entrar` entre eles | sonda Playwright autenticada, à mão |
| INV-8 | `/entrar` com sessão, no primeiro desenho | O número no ecrã é o do servidor, com a hora do cálculo | sonda Playwright autenticada, à mão |

Verify: criar uma conta em `/entrar` e confirmar que o total aparece sem recarregar; pedir `/entrar` com o cookie de sessão e confirmar que o HTML traz o total.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e07-qualidade-de-ui/epic-e07-qualidade-de-ui.md, section Requirements
- tickets — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-composicao-e-o-pix-plan.md, sections Verification e Implementation Notes
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, section Estados da composição
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, AD-2 e AD-20
- code — components/compor/composicao.tsx, `estado` do bloco do total
- code — components/compor/composicao-loader.tsx, o fio entre a página de servidor e a composição de cliente

## Notes

- Decision: 2026-12-15 — história própria do E07 e não um ajuste à 1.2 do E01: a 1.2 entregou a composição com o total do servidor e o e2e anónimo continua verde, e o defeito que sobra é do carregamento das páginas, que atravessa `/entrar`, `/consultar` e `/pedido/[id]`. Consertá-lo na 1.2 obrigaria a reescrever o carregamento preguiçoso de três rotas dentro de uma história já revisada.
- Decision: 2026-12-15 — a 1.2 fecha com o que provou (E01-REQ-10 .. E01-REQ-17) e o resto (E01-REQ-19, REQ-21 e REQ-51 .. REQ-53 no browser) passa a depender desta história, que é o que a REQ-18 prova. O aceite da 1.2 fica registado no plano dela com esta dependência à vista.
- Diagnosis: 2026-12-15 — depois do cadastro, o componente corre com `inicial` a 14 790 e um `useEffect` lê `estado` «confirmado» ao lado de um DOM que diz `data-total="compondo"`: o React comita o *chunk* preguiçoso antigo. A mesma página, pedida numa navegação de documento inteiro, mostra `data-total="confirmado"` e «R$ 147,90».
- Measured: 2026-12-15, `next build` + `next start` — o sintoma separa-se em dois. (1) O documento com cookie de sessão válido traz a composição com o total: `data-total="confirmado"`, «R$ 147,90» e o selo «calculado no servidor» no HTML do servidor (a leitura anterior que dizia «a casca sem composição» usou um cookie já caducado — retirada). (2) O ciclo sem recarga reproduz-se: cadastro no browser e, 20 s depois, o total continua `data-total="compondo"` com valor «—», sem navegação. A resposta à pergunta aberta é: aparece no build de produção, mas só no caminho sem recarga — o que resta consertar é a transição depois do cadastro, não o documento servido.
- Assumption: o `next build` de produção pode comportar-se de outra maneira; a história mede as duas formas antes de escolher o mecanismo, em vez de trocar o carregamento às cegas.
- Open question (respondida a 2026-12-15): reproduz-se no build de produção — medido, ver «Measured» abaixo. A história segue com o mecanismo em aberto entre `React.lazy` e `dynamic(..., { ssr: false })`, agora circunscrito à transição depois do cadastro; o documento servido com sessão já entrega o total.
- Parked: `E01-REQ-18` (a divergência entre o total visto e o gravado) não foi provada no browser e continua por provar à mão; não é desta história.
- Parked: o `textos` da composição viaja em linha e o cromo viaja em fluxo (*flight*). Não foi provado que seja a causa, mas a assimetria fica anotada para quem investigue o carregamento.
