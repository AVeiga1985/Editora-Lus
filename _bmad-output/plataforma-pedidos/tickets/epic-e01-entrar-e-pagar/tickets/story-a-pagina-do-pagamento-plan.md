---
title: 'A página do pagamento — confirmar o aviso, o diálogo do DESIGN, o toast e os erros vivos'
type: feature
ticket: '6'
created: '2026-12-17'
status: done
baseline_revision: '0a49407e6a0b910ee74b2aef5429198de8d2e44b'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 1
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
  - _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-62, E01-REQ-63, E01-REQ-64, E01-REQ-65 · INV-6

**Problem:** «Já fiz o pagamento» grava o aviso num clique, sem confirmação; o diálogo de cancelar usa classes ad hoc; o sucesso e a falha do aviso são texto inerte, sem região viva nem foco; e o comprovante dispara o aviso ao ser escolhido, antes de qualquer confirmação.

**Approach:** Um `<dialog>` nativo do DESIGN abre com número, valor gravado e comprovante; anexar passa a guardar o ficheiro sem enviar nada, e só «Enviar o aviso» regista o aviso e deixa o comprovante subir. O sucesso vai para um toast `role="status"` de 6 s e a falha para um `role="alert"` com foco, no mesmo sistema dos dois diálogos.

## Boundaries & Constraints

**Always:**
- INV-6 — todo o texto novo (diálogo, toast, erro) vem do catálogo `lib/i18n` nas três línguas; nenhuma string solta no componente.
- E01-REQ-62 — abrir a confirmação não faz pedido nenhum; o aviso só sai de «Enviar o aviso»; Esc e «Cancelar» fecham e devolvem o foco ao gatilho; o foco inicial é «Cancelar».
- E01-REQ-63 — a confirmação e o diálogo de cancelar usam a mesma componente `.m-dialog` (borda de tinta, sombra dura `6px 6px 0`, largura máx. 440 px, backdrop de tinta a 42 %); nenhuma classe Tailwind ad hoc no diálogo.
- E01-REQ-64 — o aviso registado e o comprovante enviado usam a **mesma** região viva `role="status"`, visível 6 s; com movimento reduzido, aparece sem transição.
- E01-REQ-65 — a falha do aviso e a do comprovante são `role="alert"`, recebem foco e não desfazem o que já ficou gravado; o controlo volta a ativo.
- Manter — o aviso é gravado antes do upload e do webhook (AD-22); o anexo continua opcional (REQ-52) e a falha do upload nunca perde o aviso (REQ-51).

**Never:**
- Fora do âmbito — migrações, RPCs, RLS, `actions/*`, `lib/dominio/*` e o dispatcher do n8n. Esta história é só UI, i18n, CSS e testes.
- Fora do âmbito — o feedback de `/perfil` e o alvo de 44 px dos botões quietos (R6); o toast fica pronto a servir o perfil, mas não se liga lá.
- Não usar `window.confirm`, nem diálogo por cima de diálogo; não enviar o aviso ao escolher o ficheiro, ao abrir a confirmação ou ao fechá-la.
- Não inventar número nem valor: usar `ficha.numero` e `ficha.valor_total_centavos`, com `pedido.ficha.numero` e `reais()`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-62 | HAPPY_PATH | Pedido `pendente`; clique em «Já fiz o pagamento» | Abre o diálogo com `#0004`, `R$ 341,90` e «Sem comprovante»; zero chamadas a `avisar`, `preparar` ou `enviar` | Nenhum erro esperado |
| E01-REQ-62 | HAPPY_PATH | Escolher `recibo.pdf` e depois «Já fiz o pagamento» | O campo diz «Escolhido: recibo.pdf»; o diálogo repete o nome; nada é enviado | Ficheiro inválido fica no campo como erro, sem rede |
| E01-REQ-62 | EDGE_CASE | Diálogo aberto; Esc ou «Cancelar» | Fecha, não faz pedido, o foco volta ao botão «Já fiz o pagamento» | — |
| E01-REQ-62 | HAPPY_PATH | «Enviar o aviso» com ou sem ficheiro armado | Fecha o diálogo, chama `avisar` uma vez e passa a `em_analise`; com ficheiro, o upload corre depois do aviso | Recusa do servidor → alerta com foco, pedido continua `pendente` |
| E01-REQ-63 | HAPPY_PATH | Ler qualquer dos dois diálogos abertos | `dialog.m-dialog`, `aria-modal="true"`, `max-width` ≤ 440 px, `box-shadow` contém `6px 6px 0` | — |
| E01-REQ-64 | HAPPY_PATH | Aviso registado ou comprovante enviado | Um `[data-toast] role="status"` mostra a chave do servidor e desaparece aos 6 s; o mesmo nó serve os dois | — |
| E01-REQ-64 | EDGE_CASE | `prefers-reduced-motion: reduce` | O toast aparece sem transição | — |
| E01-REQ-65 | ERROR_CASE | `avisar` recusa ou a rede cai | `role="alert"` com o texto, foco no alerta, botão «Já fiz o pagamento» outra vez ativo | O pedido não muda de estado |
| E01-REQ-65 | ERROR_CASE | Upload do comprovante falha depois do aviso | Alerta no campo com foco; o pedido fica `em_analise` e o campo oferece reenviar | O aviso não é desfeito |
| INV-6 | EDGE_CASE | Trocar para EN/ES antes de abrir | Título, rótulos, botões, toast e erros na língua escolhida | Nenhuma chave crua no ecrã |

</frozen-after-approval>

## Code Map

- `components/pedido/painel.tsx` — o centro: `confirmarAviso` L94-120 chama a ação; o botão L195-207 chama-a diretamente; o aviso inline L211-215 é `role="status"` para sucesso e erro; o diálogo de cancelar L239-266 usa classes Tailwind. Passa a abrir `ConfirmarAviso`, separar `erro` de `toast`, montar `Toast`, e a passar `avisoRegistado`/`onEscolhido` ao campo.
- `components/pedido/campo-comprovante.tsx` — L91-183 escolhe o ficheiro e chama `onAvisar()` antes do upload; L185-200 decide o rótulo; L232-241 tem um só `role="status"` para todos os estados. Passa a: validar e **armar** o ficheiro em `escolhido`, não falar com o servidor; fazer o upload automático uma vez por efeito quando `avisoRegistado` virar verdadeiro (enquanto o reenvio manual chama a função de upload diretamente); trocar para `role="alert"` + foco em `falhou`/`recusado` e notificar o painel para fechar qualquer toast ativo.
- `components/pedido/confirmar-aviso.tsx` — **novo**. Conteúdo do diálogo: `dl` com Pedido/Valor/Comprovante, «Cancelar» com `data-foco-inicial`, «Enviar o aviso».
- `components/chrome/dialogo.tsx` — **novo**. `<dialog>` nativo com `showModal()`/`close()`, `aria-modal`, `.m-dialog`, foco inicial em `[data-foco-inicial]` e devolução ao `origem` (ref do gatilho, porque o Safari não foca botões ao clicar) se `origem.current?.isConnected`, ou a um `destinoFallback` opcional (ex.: cabeçalho/bloco de estado do painel com `tabIndex={-1}` quando o gatilho desmonta na transição para `em_analise`); `onCancel`/Esc e `onClose` sincronizam o estado do painel.
- `components/chrome/toast.tsx` — **novo**. Nó persistente `role="status"` `aria-live="polite"`, 6 s, fecho por Esc e por botão; `data-aberto` para o CSS. Não usar `display:none` no repouso: a região tem de existir antes da mensagem.
- `app/globals.css` — acrescentar `.m-dialog`/`::backdrop`/`.m-dialog__linhas|rotulo|valor|acoes` e `.m-toast`/`.m-toast__fechar`; o `@media (prefers-reduced-motion)` L1032 já zera transições. Não tocar em `.m-button--quiet` (R6).
- `lib/i18n/pt.ts`, `en.ts`, `es.ts` — chaves `pedido.confirmar.*` e `comum.cancelar`, `comum.fechar`; `lib/i18n/index.ts` L358-436 acrescenta-as a `CHAVES_DO_PEDIDO`.
- `components/pedido/painel.test.tsx` — o molde dos testes do painel: `montar()` conta ações, `HTMLDialogElement` já tem polyfill L5-12. Atualizar os testes que clicavam «Já fiz» e esperavam envio imediato.
- `components/chrome/dialogo.test.tsx`, `components/chrome/toast.test.tsx` — **novos** testes de foco/6 s; o teste do diálogo lê também `app/globals.css` para provar a largura e a sombra do DESIGN.
- `e2e/pagamento.spec.ts` — **novo**: guarda sem sessão; casos autenticados em `test.fixme` com o motivo, como `e2e/pix.spec.ts` L62-67, porque o projeto não tem fixture de sessão.

## Tasks & Acceptance

**Execution:**
- [x] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts` + `lib/i18n/index.ts` — acrescentar `pedido.confirmar.titulo`, `.numero`, `.valor`, `.comprovante`, `.comprovante.sem`, `.comprovante.enviado`, `.enviar` e `comum.cancelar`; `comum.fechar` já existe mas entra em `CHAVES_DO_PEDIDO` — sem elas o diálogo mostra chaves cruas e o INV-6 falha.
- [x] `components/chrome/dialogo.tsx` — componente nativa `<dialog>` com `showModal`, `aria-modal`, foco inicial e devolução ao gatilho (`origem.current?.isConnected`) ou a `destinoFallback` (`tabIndex={-1}`) se o gatilho desmontar; usada pelos dois diálogos — fecha E01-REQ-63 e a mecânica de foco da REQ-62.
- [x] `components/chrome/toast.tsx` — host persistente `role="status"`, temporizador de 6 s, fecho por Esc/botão — fecha E01-REQ-64 e evita o anúncio duplicado.
- [x] `components/pedido/confirmar-aviso.tsx` — linhas Pedido/Valor/Comprovante, «Cancelar» à esquerda com foco, «Enviar o aviso» à direita — o diálogo que a EXPERIENCE desenha.
- [x] `components/pedido/campo-comprovante.tsx` — `escolhido` como estado novo; `onEscolhido(nome)` para o painel; upload automático por efeito uma vez quando `avisoRegistado` vira verdadeiro e reenvio manual direto; `role="alert"` + foco em erro (fechando o toast ativo); `aria-live` só nos estados que precisam — anexar deixa de avisar e o comprovante do diálogo passa a ser verdadeiro.
- [x] `components/pedido/painel.tsx` — `botaoAvisar` ref, `estadoFallback` ref (`tabIndex={-1}`), `confirmarAberto`/`cancelarAberto`, `erro` e `toast` separados; o botão só abre o diálogo; «Enviar o aviso» chama `confirmarAviso`; `onEstadoMudou("enviado")` põe «Comprovante enviado.» no toast e `onEstadoMudou("falhou")` limpa o toast; passar `avisoRegistado` e `onEscolhido` ao campo — a orquestração do fluxo.
- [x] `app/globals.css` — `.m-dialog` com largura 440 px, borda de tinta, sombra `6px 6px 0`, `::backdrop` de tinta a 42 %; `.m-toast` fixo no pé, tinta/papel, mono 11 px, transição curta e sem transição no movimento reduzido — o sistema em vez de classes ad hoc.
- [x] `components/pedido/painel.test.tsx` — provar: abrir não chama `avisar`; o diálogo mostra número/valor/comprovante; Esc/Cancel devolve foco; confirmar chama uma vez, anuncia e move foco para o fallback quando o gatilho desmonta; recusa é alerta com foco e botão ativo; escolher ficheiro não avisa, confirmar avisa e envia; upload falhado mantém `em_analise`, fecha o toast ativo e o reenvio manual funciona diretamente; diálogo de cancelar tem `m-dialog`.
- [x] `components/chrome/dialogo.test.tsx` e `components/chrome/toast.test.tsx` — foco inicial/devolução (incluindo fallback quando `origem` sai do DOM) e temporizador de 6 s; o teste do diálogo afirma `max-width: 440px` e `box-shadow: 6px 6px 0` no CSS.
- [x] `e2e/pagamento.spec.ts` — `/pedido/<uuid>` sem sessão vai a `/entrar?destino=…`; os casos com sessão (rede vazia, foco, toast, erros) ficam `test.fixme` com o motivo, provados em jsdom.

**Acceptance Criteria:**
- E01-REQ-62: WHEN o cliente carrega em «Já fiz o pagamento», the system shall abrir a confirmação com número, valor gravado e comprovante sem enviar pedido nenhum.
- E01-REQ-62: WHEN a confirmação abre, the system shall pôr o foco em «Cancelar».
- E01-REQ-62: WHEN o cliente carrega em Esc ou em «Cancelar», the system shall fechar a confirmação e devolver o foco ao botão de origem.
- E01-REQ-62: WHILE a confirmação está aberta, the system shall não enviar o aviso de pagamento.
- E01-REQ-62: WHEN o cliente carrega em «Enviar o aviso», the system shall enviar o aviso uma vez e fechar a confirmação.
- E01-REQ-63: WHEN qualquer dos diálogos abre, the system shall usar `.m-dialog` com `aria-modal="true"`, largura máxima de 440 px, sombra dura `6px 6px 0` e backdrop de tinta a 42 %.
- E01-REQ-64: WHEN o aviso ou o comprovante é registado, the system shall anunciar a resposta numa única região `role="status"` que desaparece aos 6 s.
- E01-REQ-64: WHILE o sistema pedir menos movimento, the system shall mostrar o toast sem transição.
- E01-REQ-65: IF o aviso ou o comprovante falhar, THEN the system shall anunciar o erro em `role="alert"` e receber o foco nesse alerta.
- E01-REQ-65: IF o aviso ou o comprovante falhar, THEN the system shall deixar o controlo outra vez ativo sem desfazer o que ficou gravado.
- INV-6: WHEN a língua é EN ou ES, the system shall mostrar todo o diálogo, toast e erro nessa língua, sem chaves cruas.

## Implementation Notes

## Plan Change Log

- **2026-12-17 (party mode):**
  - Foco pós-sucesso no `Dialogo`: se `origem.current?.isConnected` (cancelamento ou falha), devolve o foco ao gatilho; se o gatilho desmontou na transição para `em_analise`, usa `destinoFallback` (`tabIndex={-1}` no cabeçalho/estado do painel).
  - Toast vs. erro de upload: quando o upload do comprovante falha após o aviso, o `role="alert"` do campo fecha qualquer toast ativo antes de receber foco, evitando anúncios concorrentes.
  - Reenvio de comprovante: o efeito de `avisoRegistado` dispara o upload automático apenas uma vez para o ficheiro armado; o botão de reenvio chama a função de upload diretamente.

## Review Triage Log

Lente `quick` (revisor sem contexto, sobre o diff desde `0a49407`), iteração 1 — 5 achados, todos aceites:

- **E01-REQ-65 — o `close` do diálogo roubava o foco ao alerta de falha.** `Dialogo` focava o gatilho em todo `close`, e o `close` nativo corre como tarefa depois do efeito que foca o alerta. Corrigido em `components/chrome/dialogo.tsx`: no `close`, se o foco já está num alerta fora do diálogo (`[data-erro-painel]`, `[role='alert']`), não se mexe; caso contrário vale o gatilho ou o `destinoFallback`. Teste novo em `dialogo.test.tsx` («não rouba o foco de um alerta que já o recebeu fora do diálogo»).
- **E01-REQ-64 — em `/entrar` o `router.refresh()` desmontava o toast antes dos 6 s.** A secção `pendente` de `app/(chrome)/entrar/page.tsx` só existe com o pedido `pendente` (a RPC `app.pedido_pendente()` filtra por `estado = 'pendente'`), e o aviso passava o pedido a `em_analise`. Correção: `components/pedido/painel.tsx` lê `usePathname()`; em `/entrar` o refresh do aviso e do cancelamento espera pelo fecho do toast (6 s, Esc ou botão), nas outras páginas continua imediato. Teste novo («em /entrar o refresh espera o toast fechar»).
- **E01-REQ-64 — «Comprovante enviado.» em duas regiões vivas.** O parágrafo de estado do campo continuava `role="status"` no sucesso, e o toast repetia a chave. Correção em `components/pedido/campo-comprovante.tsx`: no estado `enviado` o texto fica visível mas fora da região viva; quem anuncia é o toast. Asserção acrescentada ao teste do fluxo armar → confirmar.
- **E01-REQ-62 — fechar a confirmação a meio do envio deixava o foco no `body`.** Quando o sucesso desmonta o gatilho depois de o diálogo já estar fechado, não há segundo `close` para usar o fallback. Correção: `Dialogo` ganhou `fechavel` (por ref, para não re-registar os ouvintes no mesmo commit do fecho) e `ConfirmarAviso` desativa «Cancelar» e ignora Esc enquanto `aEnviar`. Teste novo («enquanto o aviso corre, «Cancelar» fica desativado e Esc não fecha»).
- **E01-REQ-64 — «Aviso registado» cedia o lugar ao anúncio do comprovante.** É consequência do desenho decidido no plano (uma só região viva, a mensagem mais recente vence) e da ordem anexar → confirmar do passo 9 do Fluxo 1: o toast do aviso dá lugar ao do comprovante quando o upload termina, e cada um fica montado o tempo inteiro em que é a mensagem corrente. Aceite como está, sem alteração de código.

Nota de método: o primeiro corte da guarda de foco no `close` era largo demais (qualquer foco fora do diálogo) e quebrou o fallback do painel — um teste vermelho apanhou-o; a guarda final olha só para alertas.

## Design Notes

- **Anexar primeiro, confirmar depois.** A escolha do ficheiro deixa de chamar `onAvisar`: valida, guarda o `File` no campo e passa o nome ao painel. O aviso só sai do «Enviar o aviso» do diálogo; quando `avisou` vira verdadeiro, o campo vê `avisoRegistado` e corre o upload que já tinha. É o passo 9 do Fluxo 1 (`ux-epic-e01…md` L301: «Anexa o comprovante (opcional) e clica “Já fiz o pagamento”»), mantém o aviso antes do upload (AD-22) e torna a linha «Comprovante» do diálogo verdadeira. Cancelar deixa o ficheiro armado, sem rede; reabrir mostra-o outra vez.
- **Um só toast, sempre montado.** O host vive no painel e nunca desmonta; a mensagem entra num nó `role="status"` que já existe. Se o nó nascesse com o texto, os leitores de ecrã podiam perder o anúncio (a lição do recibo da consulta). O CSS esconde-o por `transform`/`opacity`, não por `display:none`.
- **O foco volta ao gatilho por referência, não por `document.activeElement`.** O Safari não foca botões ao clicar; o `Dialogo` recebe o `ref` do botão que o abriu e devolve-lhe o foco no `close` quando `origem.current?.isConnected` é verdadeiro. Se o gatilho tiver saído do DOM (sucesso que muda o pedido para `em_analise`), o foco cai num `destinoFallback` opcional (`tabIndex={-1}` no cabeçalho/bloco de estado do painel). O foco inicial é explícito (`data-foco-inicial`), não o primeiro elemento do DOM.
- **Erro é alerta, não toast.** O toast é só para o que o servidor confirmou; a falha fica num `role="alert"` com `tabIndex={-1}` e foco, como o aviso de sistema de `components/entrada/formulario.tsx` L253-255. O erro do comprovante vive no campo, para o reenvio ficar ao lado, e fecha qualquer toast ativo para não haver dois anúncios em simultâneo.
- **Sem dependências novas.** `<dialog>` nativo, `reais()` e `pedido.ficha.numero` já existem; `Dialogo` é partilhado pelos dois diálogos, mas não se cria uma abstração genérica de formulário.

## Verification

**Commands:**
- `npm run check` — esperado: lint sem erros, `tsc --noEmit` limpo, vitest todo verde, incluindo `painel.test.tsx`, `dialogo.test.tsx` e `toast.test.tsx`.
- `npm run e2e` — esperado: verde nos três viewports; os casos autenticados de `e2e/pagamento.spec.ts` ficam `fixme` e os restantes (guarda de sessão) correm.
- `npm run lint` — esperado: verde; o `npm run check` já o inclui.

**Manual checks (se não houver sessão no browser):**
- Abrir `/pedido/<id>` de um pedido `pendente`: o clique em «Já fiz o pagamento» não cria pedido na aba Network; o diálogo mostra `#`, `R$` e «Sem comprovante»; Esc devolve o foco.
- Anexar um PDF, confirmar, ver o toast «Aviso registado» 6 s e o campo passar a «Comprovante enviado.»; repetir com `prefers-reduced-motion: reduce` e confirmar que o toast não desliza.
- Simular falha de rede no envio: o alerta recebe o foco, o botão volta a ativo e o pedido continua `pendente`; no comprovante, o pedido fica `em_analise`.
## Code Review

### 2026-12-17

> **Code review complete.** 0 `decision-needed`, 2 `patch`, 0 `defer`, 0 rejected.

- [x] [Review][Patch] E01-REQ-65 � Repeated failure with the same error key does not move focus to `role="alert"` [components/pedido/painel.tsx:129]
- [x] [Review][Patch] Focus lost to `document.body` if the cancel dialog is closed mid-request [components/pedido/painel.tsx:355]

