---
title: 'A composição depois do cadastro'
type: bugfix
ticket: '6'
created: '2026-12-27'
status: ready-for-dev
baseline_revision: '1233120'
route: oneshot
route_source: auto
risk: high
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-composicao-e-o-pix-plan.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-composicao-e-o-pix.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md
  - components/compor/composicao.tsx
  - components/compor/composicao-loader.tsx
  - app/(chrome)/entrar/page.tsx
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E07-REQ-16, E07-REQ-17, E07-REQ-18, INV-8

**Problem:** Depois de a conta nascer em `/entrar`, `<ComposicaoLoader>` permanece montado sem mudança de `key` e `Composicao` mantém `useState(inicial)` preso em `null`, exibindo `data-total="compondo"` («— a calcular…») até uma recarga completa, mesmo com o servidor entregando o total.

**Approach:** Vincular a `key` de `<ComposicaoLoader>` à sessão (`consulta.sessao?.userId ?? "visitante"`) em `app/(chrome)/entrar/page.tsx` e derivar `const simulacaoAtual = simulacao ?? inicial;` em `components/compor/composicao.tsx`, cobrindo a transição com teste unitário e validando o ciclo completo autenticado sem recarga.

## Boundaries & Constraints

**Always:** `INV-8` (sem promessa de preço fora do servidor — o número exibido é sempre o devolvido por `pedido_simular` com a hora do cálculo).

**Never:** Não alterar `pedido_simular`, migrações SQL ou RPCs; não alterar o catálogo sem sessão (`e2e/entrada.spec.ts`); não adicionar contas/pedidos à suite `e2e/` (a sonda de `E07-REQ-18` corre à parte, à mão); não quebrar `onCriado` nem o pedido pendente na entrada.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E07-REQ-16 | Total após cadastro sem recarga | `/entrar`, cadastro de conta nova, sem recarregar | `[data-total]` sai de `compondo` e mostra o valor devolvido por `pedido_simular` (ex.: `R$ 147,90` no catálogo atual) com o selo «calculado no servidor» | No error expected |
| E07-REQ-17 | Documento servido com sessão | `GET /entrar` com cookie de sessão e sem `RSC` | Documento traz a composição com o total do servidor, o título e o formulário fora de `<noscript>` | No error expected |
| E07-REQ-17 | Documento servido sem sessão | `GET /entrar` sem sessão | Continua a trazer a reserva estática e nenhum `[data-total]` | No error expected |
| E07-REQ-18 | Ciclo completo sem recarga | Conta nova: criar, Pix, avisar, anexar, cancelar | Os cinco passos acontecem sem um `GET /entrar` entre eles | No error expected |
| INV-8 | Primeiro desenho com sessão | `/entrar` com sessão, no primeiro desenho | O número no ecrã é o do servidor, com a hora do cálculo | No error expected |

</frozen-after-approval>

## Code Map

- `app/(chrome)/entrar/page.tsx` -- adiciona `key={consulta.sessao?.userId ?? "visitante"}` em `<ComposicaoLoader>`.
- `components/compor/composicao.tsx` -- deriva `const simulacaoAtual = simulacao ?? inicial;` para `total`, `estado`, `podeCriar`, `nota`, `selo` e `previsto`.
- `components/compor/composicao.test.tsx` -- adiciona teste unitário da transição `apenasCatalogo: true, inicial: null` → `apenasCatalogo: false, inicial: Simulacao`.
- `e2e/entrada.spec.ts` -- verificação de não-regressão do catálogo sem sessão (`E07-REQ-17`).

## Tasks & Acceptance

**Execution:**
- [ ] `worktrees/story-7-6-e07` -- criar worktree da história a partir de `main` -- manter isolamento da história conforme regra do projeto
- [ ] `app/(chrome)/entrar/page.tsx` -- adicionar `key={consulta.sessao?.userId ?? "visitante"}` em `<ComposicaoLoader>` -- garantir remontagem limpa na transição de visitante para autenticado
- [ ] `components/compor/composicao.tsx` -- derivar `const simulacaoAtual = simulacao ?? inicial;` e usar em `total`, `estado`, `podeCriar`, `nota`, `selo` e `previsto` -- evitar estado preso em `null` quando `inicial` chega após montagem
- [ ] `components/compor/composicao.test.tsx` -- adicionar teste unitário cobrindo a transição `apenasCatalogo: true, inicial: null` → `apenasCatalogo: false, inicial: Simulacao` -- provar saída imediata de `compondo`

**Acceptance Criteria:**
- E07-REQ-16: WHEN a conta nascer em `/entrar`, the system shall mostrar o total do servidor sem uma recarga da página.
- E07-REQ-17: WHEN o documento for servido com sessão, the system shall entregar o carregamento que desenha a composição com sessão e nunca o da visita sem sessão.
- E07-REQ-18: WHEN a sonda Playwright autenticada da composição correr com sessão (fora da suite anônima `e2e/`), the system shall provar criar um pedido, o Pix, o aviso e o cancelamento sem recarregar a página.
- INV-8: WHEN `/entrar` for desenhado com sessão, the system shall exibir o número devolvido pelo servidor com a hora do cálculo.

## Implementation Notes

Rota `oneshot` selecionada automaticamente: alteração cirúrgica com menos de 100 linhas em 3 arquivos (`app/(chrome)/entrar/page.tsx`, `components/compor/composicao.tsx` e `components/compor/composicao.test.tsx`).

## Plan Change Log

- `2026-12-28` (Party Mode):
  - `E07-REQ-16` na matriz atualizado para validar o valor devolvido por `pedido_simular` (com `R$ 147,90` apenas como exemplo do catálogo atual), evitando acoplamento a preço congelado.
  - `E07-REQ-18` nos critérios de aceite alinhado à restrição de não adicionar contas/pedidos em `e2e/` (referencia explicitamente a sonda Playwright autenticada fora da suite anônima).
  - Decisão sobre `simulacao ?? inicial`: mantida como defesa em profundidade junto com `key={consulta.sessao?.userId ?? "visitante"}` (coberta pelo teste unitário de transição), ciente de que não se deve chamar `setSimulacao(null)` esperando voltar a `compondo`.
  - Fora de escopo deste bugfix (risco conhecido / ticket separado): falha real de `simularComposicao` no SSR retornando `inicial === null` e mantendo o estado em `compondo`.

## Review Triage Log

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck e vitest passam sem erros.
- `npm run build` -- expected: build de produção conclui sem erros.
- `npx playwright test e2e/entrada.spec.ts` -- expected: todos os testes anônimos de `/entrar` passam (sem `[data-total]` sem sessão).

**Manual checks (if no CLI):**
- Sonda Playwright autenticada fora da suite anônima `e2e/` contra `next start` cobrindo `E07-REQ-16` (total devolvido por `pedido_simular`, ex.: `R$ 147,90`, após cadastro sem recarga), `E07-REQ-17` (`GET /entrar` com cookie de sessão trazendo o total no HTML) e `E07-REQ-18` (ciclo criar → Pix → avisar → anexar → cancelar sem recarregar).

## Code Review

### 2026-12-28

Revisão completa. 1 decisão, 2 ações, 1 adiado e 2 rejeitados.

- [x] [Review][Patch] Registar no servidor a hora da simulação junto do resultado e apresentá-la desde o HTML inicial e nas atualizações, sem alterar a RPC [components/compor/composicao.tsx:128]. Opção 1 aprovada pelo utilizador.
- [x] [Review][Patch] Executar e registar a sonda autenticada para E07-REQ-16 a E07-REQ-18 [app/(chrome)/entrar/page.tsx:357]. Conferir cadastro e total sem recarga, HTML autenticado e ciclo criar → Pix → avisar → anexar → cancelar sem nova navegação de documento. A sonda corre fora de e2e/.
- [x] [Review][Patch] Verificar que a criação após a transição envia o total mostrado como previsão e sinaliza divergência quando o valor gravado muda [components/compor/composicao.test.tsx:446].
- [x] [Review][Defer] Possível desacordo entre a escolha em estado e o total recebido por props [components/compor/composicao.tsx:111] — deferred: impacto médio não confirmado. Falta reproduzir uma atualização da escolha no loader da mesma sessão, com estado de simulação ainda nulo. A mudança de sessão remonta o loader.

#### Rejected

- Recursão no stub do novo teste. O stub tem o nome simular e chama a fábrica simulacao [components/compor/composicao.test.tsx:422].
- Omissão do anexo como obrigação. A matriz e a sonda manual já o exigem. A execução da sonda está documentada em Verificação das ações.


#### Verificação das ações

- A aplicação regista a hora ao receber a simulação no servidor, tanto no carregamento inicial como na Server Action. O HTML e o cliente usam o mesmo instante no fuso da editora.
- Os 13 testes do componente Composicao passaram. O teste da transição confirma a hora no HTML, o total previsto enviado na criação e o aviso ao receber outro total gravado.
- O build de produção passou com workers em threads para evitar a restrição de loopback do Turbopack. A configuração foi reposta após o build.
- A sonda Playwright autenticada contra next start passou fora de e2e/. Comparou o valor após cadastro com pedido_simular, confirmou o total e a hora no HTML autenticado sem RSC e percorreu criação, Pix, aviso, anexo e cancelamento sem novo GET de documento a /entrar. No documento anónimo verificou ausência de total e no navegador verificou a presença do catálogo.
- Lint e typecheck passaram. A suite global mantém falhas em duas suites de administração por importação de server-only e num teste de repetição do briefing. As três falhas foram reproduzidas também no checkout principal.
- A suite anónima de entrada teve 23 de 24 sucessos contra a produção. O teste móvel do destino guardado encontrou dois campos durante o streaming na primeira execução e passou na repetição isolada. O cenário do catálogo sem total passou nos três viewports.

### 2026-12-28 — Segunda revisão após as correções

Revisão completa. 0 decisões, 4 ações, 1 adiado já registado e 3 rejeitados.

- [x] [Review][Patch] Guardar uma versão reproduzível da sonda autenticada fora de e2e/ e documentar o resultado completo do HTML autenticado, incluindo título e formulário fora de noscript. Atualizar a nota anterior sobre a falta de prova [story-a-composicao-depois-do-cadastro-plan.md:120].
- [x] [Review][Patch] Testar que a leitura inicial no servidor acrescenta a hora à resposta antes de passar a simulação à composição [lib/pedido/leitura.ts:132].
- [x] [Review][Patch] Testar que a Server Action acrescenta a hora e que uma ressimulação apresenta a nova hora com o novo total [actions/compor.ts:112] [components/compor/composicao.test.tsx:178].
- [x] [Review][Patch] Verificar o total confirmado no HTML do teste unitário e alinhar a base da fixture com o total devolvido [components/compor/composicao.test.tsx:424] [components/compor/composicao.test.tsx:459].
- [x] [Review][Defer] Possível desacordo entre escolha e simulação em atualizações da mesma sessão [components/compor/composicao.tsx:115] — deferred: já registado na primeira revisão. Falta reproduzir uma atualização que entregue outra escolha sem remontar o loader.

#### Rejected

- Hora opcional como falha ativa. Os dois produtores usados pela composição acrescentam a hora; os testes em falta foram registados.
- Separação física dos chunks como requisito. A tabela de verificação define o comportamento pelo documento com e sem sessão.
- Hora de receção da RPC como desvio à decisão. A hora é registada no servidor da aplicação, conforme a opção aprovada sem mudanças na RPC.

#### Verificação da segunda revisão

- Os 23 testes das três suites afetadas passaram. Cobrem a hora no produtor inicial, a hora na Server Action, a atualização do selo de 09:34 para 09:35 com o novo total e o total confirmado no HTML inicial. Lint dos quatro ficheiros alterados nesta ronda e typecheck passaram.
- A sonda guardada em scripts/sonda-composicao-autenticada.mjs passou contra next start. O HTML anónimo continha a reserva e nenhum total. O HTML autenticado sem RSC continha o total da RPC, a hora, o título e o formulário fora de noscript. O cadastro e o percurso de pedido, Pix, aviso, anexo e cancelamento decorreram sem novo GET de documento a /entrar.

Para repetir a sonda manualmente, execute a partir do worktree, com o build de produção feito e o mesmo .env.local nos dois processos. Aqui o ficheiro está no checkout principal. A sonda cria uma conta, um pedido e um anexo na base indicada. Ao concluir o percurso, cancela o pedido.

```powershell
node --env-file=../../.env.local node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3196
# Noutra sessão PowerShell, com Chromium do Playwright já instalado:
node --env-file=../../.env.local scripts/sonda-composicao-autenticada.mjs
# Ou indicar um executável Chromium existente com --chromium "C:/caminho/chrome.exe".
```


## Code Review

### 2026-12-28

**Code review complete.** 0 `decision-needed`, 2 `patch`, 0 `defer`, 7 rejected.

- [x] [Review][Patch] Missing automated test for `/entrar` authenticated composition and session-keyed remount (`E07-REQ-16`, `E07-REQ-17`) [app/(chrome)/entrar/page.tsx:358]
- [x] [Review][Patch] Env-var mismatch (`SUPABASE_ANON_KEY` vs `SUPABASE_PUBLISHABLE_KEY`) and unguarded `entry.ok()` in manual probe [scripts/sonda-composicao-autenticada.mjs:18]

**Rejected:**
- Mojibake em `scripts/sonda-composicao-autenticada.mjs` (`false` — arquivo é UTF-8 íntegro; artefato da geração do diff em PowerShell 5.1).
- Estado stale em `simulacao ?? inicial` em `components/compor/composicao.tsx:113-115` (`low` — protegido em `/entrar` pela `key={consulta.sessao?.userId ?? "visitante"}`).
- Cleanup de usuário/anexo em `scripts/sonda-composicao-autenticada.mjs` (`low` — comportamento intencional documentado na sonda manual).
- Tipagem opcional `calculado_em?: string` em `lib/dominio/pedido.ts:146-147` (`low` — compatibilidade intencional com fixtures existentes).
- Duplicação de `calculado_em` entre `actions/compor.ts` e `lib/pedido/leitura.ts` (`low` — refatoração fora do escopo do bugfix).
