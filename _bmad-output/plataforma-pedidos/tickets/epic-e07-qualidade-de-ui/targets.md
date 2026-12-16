---
type: companion
title: "E07 — Alvos medidos pelo e2e"
parent: "epic-e07-qualidade-de-ui"
status: final
created: "2026-12-14"
updated: "2026-12-14"
sources:
  - epic-e07-qualidade-de-ui.md
  - ../../ux-system-plataforma-pedidos/EXPERIENCE.md
  - ../../ux-system-plataforma-pedidos/DESIGN.md
  - ../epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
---

# E07 — Alvos medidos pelo e2e

`e2e/alvos.spec.ts` mede `getBoundingClientRect()` na janela do projeto `telemovel-390` do `playwright.config.mts` (390×844) e falha abaixo de 44×44. Este ficheiro é a lista declarada, e a lista é o contrato: cada seletor com o seu alvo e cada exceção com a razão de existir.

## Como o teste lê a lista

A varredura é geral — o teste recolhe cada `a`, `button`, `input`, `select`, `textarea` e `[tabindex]` visível da rota e mede-o —, por isso uma ação nova que apareça sem linha aqui **falha o teste em vez de passar despercebida**. Uma linha desta tabela só acrescenta o alvo próprio (`44×44` em vez de `44` de altura) ou a exceção com razão.

As rotas varridas crescem com as histórias: a S1 mede o chrome, `/entrar` com as ligações e o comprovante, e `/perfil`; na S4 a mesma varredura passa a cobrir `/consultar` e `/entrar` inteiras.

## Ações medidas

| Superfície | Seletor | Alvo | Requisito |
| --- | --- | --- | --- |
| Chrome | `.m-lang__botao` | 44×44 | E07-REQ-03 |
| `/entrar` | `.m-button:not(.m-button--quiet)` | 44 px de altura | E07-REQ-01 |
| `/perfil`, `/entrar` | `.m-button--quiet` | 44 px de altura | E07-REQ-01 |
| `/entrar` | `[data-comprovante="escolher"]` | 44 px de altura | E07-REQ-02 |
| `/entrar` sem sessão | textos «Já tenho conta» e «Esqueci minha senha» | 44 px de altura | E07-REQ-04 |
| `/entrar` | `[data-ponte]` | 44 px de altura | E07-REQ-04 |
| `/entrar`, `/consultar` | `label.m-caixa` | 44 px de altura | verificado em 2026-12-14, o e2e só mede |
| `/consultar`, a partir da S4 | `.m-consulta__barra .m-button` e o «Entrar» da barra sem sessão | 44 px de altura | E07-REQ-08, criado na S3 e varrido na S4 |

## Exceções declaradas

| Elemento | O que fica abaixo de 44 | Razão |
| --- | --- | --- |
| `.m-lang__bandeira` | O desenho da bandeira dentro do botão | É decorativa (`aria-hidden`); o alvo é o botão de 44×44 que a contém. O `DESIGN.md` ainda diz «alvo 26px com espaçamento (deriva do E01)» e o `EXPERIENCE` do E01 diz «26 px nas bandeiras»; a S1 corrige as duas linhas para o botão de 44 e o desenho decorativo, e a auditoria (linhas 141 e 195) já contava as bandeiras como defeito. |
| `input[type="text"]`, `input[type="email"]`, `input[type="password"]`, `input[type="tel"]` | A altura, ~36 px | Campos de texto entram pela largura da coluna e não são ações de toque isoladas; a folha `EXPERIENCE.md#accessibility-floor` não lhes fixa alvo. |
| `input[type="checkbox"]` | A caixa, 20 px | A linha inteira (`label.m-caixa`) é o alvo de 44 px que a mede e que o `EXPERIENCE` do E01 nomeia. |

## O que o teste não mede

- Contraste: nenhuma amostragem, por decisão de 2026-12-14.
- Leitor de ecrã: o nome acessível prova-se por atributo nos testes de cada história, não por locutor.
- Alvos de superfícies que ainda não existem (lista de pedidos, painel do admin): entram na lista quando os épicos delas os criarem.
