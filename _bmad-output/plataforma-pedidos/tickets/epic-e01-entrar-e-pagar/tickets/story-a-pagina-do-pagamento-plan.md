---
title: 'A pÃ¡gina do pagamento â€” confirmar o aviso, o diÃ¡logo do DESIGN, o toast e os erros vivos'
type: feature
ticket: '6'
created: '2026-12-17'
status: built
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

<frozen-after-approval reason="human-owned intent â€” do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-62, E01-REQ-63, E01-REQ-64, E01-REQ-65 Â· INV-6

**Problem:** Â«JÃ¡ fiz o pagamentoÂ» grava o aviso num clique, sem confirmaÃ§Ã£o; o diÃ¡logo de cancelar usa classes ad hoc; o sucesso e a falha do aviso sÃ£o texto inerte, sem regiÃ£o viva nem foco; e o comprovante dispara o aviso ao ser escolhido, antes de qualquer confirmaÃ§Ã£o.

**Approach:** Um `<dialog>` nativo do DESIGN abre com nÃºmero, valor gravado e comprovante; anexar passa a guardar o ficheiro sem enviar nada, e sÃ³ Â«Enviar o avisoÂ» regista o aviso e deixa o comprovante subir. O sucesso vai para um toast `role="status"` de 6 s e a falha para um `role="alert"` com foco, no mesmo sistema dos dois diÃ¡logos.

## Boundaries & Constraints

**Always:**
- INV-6 â€” todo o texto novo (diÃ¡logo, toast, erro) vem do catÃ¡logo `lib/i18n` nas trÃªs lÃ­nguas; nenhuma string solta no componente.
- E01-REQ-62 â€” abrir a confirmaÃ§Ã£o nÃ£o faz pedido nenhum; o aviso sÃ³ sai de Â«Enviar o avisoÂ»; Esc e Â«CancelarÂ» fecham e devolvem o foco ao gatilho; o foco inicial Ã© Â«CancelarÂ».
- E01-REQ-63 â€” a confirmaÃ§Ã£o e o diÃ¡logo de cancelar usam a mesma componente `.m-dialog` (borda de tinta, sombra dura `6px 6px 0`, largura mÃ¡x. 440 px, backdrop de tinta a 42 %); nenhuma classe Tailwind ad hoc no diÃ¡logo.
- E01-REQ-64 â€” o aviso registado e o comprovante enviado usam a **mesma** regiÃ£o viva `role="status"`, visÃ­vel 6 s; com movimento reduzido, aparece sem transiÃ§Ã£o.
- E01-REQ-65 â€” a falha do aviso e a do comprovante sÃ£o `role="alert"`, recebem foco e nÃ£o desfazem o que jÃ¡ ficou gravado; o controlo volta a ativo.
- Manter â€” o aviso Ã© gravado antes do upload e do webhook (AD-22); o anexo continua opcional (REQ-52) e a falha do upload nunca perde o aviso (REQ-51).

**Never:**
- Fora do Ã¢mbito â€” migraÃ§Ãµes, RPCs, RLS, `actions/*`, `lib/dominio/*` e o dispatcher do n8n. Esta histÃ³ria Ã© sÃ³ UI, i18n, CSS e testes.
- Fora do Ã¢mbito â€” o feedback de `/perfil` e o alvo de 44 px dos botÃµes quietos (R6); o toast fica pronto a servir o perfil, mas nÃ£o se liga lÃ¡.
- NÃ£o usar `window.confirm`, nem diÃ¡logo por cima de diÃ¡logo; nÃ£o enviar o aviso ao escolher o ficheiro, ao abrir a confirmaÃ§Ã£o ou ao fechÃ¡-la.
- NÃ£o inventar nÃºmero nem valor: usar `ficha.numero` e `ficha.valor_total_centavos`, com `pedido.ficha.numero` e `reais()`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-62 | HAPPY_PATH | Pedido `pendente`; clique em Â«JÃ¡ fiz o pagamentoÂ» | Abre o diÃ¡logo com `#0004`, `R$ 341,90` e Â«Sem comprovanteÂ»; zero chamadas a `avisar`, `preparar` ou `enviar` | Nenhum erro esperado |
| E01-REQ-62 | HAPPY_PATH | Escolher `recibo.pdf` e depois Â«JÃ¡ fiz o pagamentoÂ» | O campo diz Â«Escolhido: recibo.pdfÂ»; o diÃ¡logo repete o nome; nada Ã© enviado | Ficheiro invÃ¡lido fica no campo como erro, sem rede |
| E01-REQ-62 | EDGE_CASE | DiÃ¡logo aberto; Esc ou Â«CancelarÂ» | Fecha, nÃ£o faz pedido, o foco volta ao botÃ£o Â«JÃ¡ fiz o pagamentoÂ» | â€” |
| E01-REQ-62 | HAPPY_PATH | Â«Enviar o avisoÂ» com ou sem ficheiro armado | Fecha o diÃ¡logo, chama `avisar` uma vez e passa a `em_analise`; com ficheiro, o upload corre depois do aviso | Recusa do servidor â†’ alerta com foco, pedido continua `pendente` |
| E01-REQ-63 | HAPPY_PATH | Ler qualquer dos dois diÃ¡logos abertos | `dialog.m-dialog`, `aria-modal="true"`, `max-width` â‰¤ 440 px, `box-shadow` contÃ©m `6px 6px 0` | â€” |
| E01-REQ-64 | HAPPY_PATH | Aviso registado ou comprovante enviado | Um `[data-toast] role="status"` mostra a chave do servidor e desaparece aos 6 s; o mesmo nÃ³ serve os dois | â€” |
| E01-REQ-64 | EDGE_CASE | `prefers-reduced-motion: reduce` | O toast aparece sem transiÃ§Ã£o | â€” |
| E01-REQ-65 | ERROR_CASE | `avisar` recusa ou a rede cai | `role="alert"` com o texto, foco no alerta, botÃ£o Â«JÃ¡ fiz o pagamentoÂ» outra vez ativo | O pedido nÃ£o muda de estado |
| E01-REQ-65 | ERROR_CASE | Upload do comprovante falha depois do aviso | Alerta no campo com foco; o pedido fica `em_analise` e o campo oferece reenviar | O aviso nÃ£o Ã© desfeito |
| INV-6 | EDGE_CASE | Trocar para EN/ES antes de abrir | TÃ­tulo, rÃ³tulos, botÃµes, toast e erros na lÃ­ngua escolhida | Nenhuma chave crua no ecrÃ£ |

</frozen-after-approval>

## Code Map

- `components/pedido/painel.tsx` â€” o centro: `confirmarAviso` L94-120 chama a aÃ§Ã£o; o botÃ£o L195-207 chama-a diretamente; o aviso inline L211-215 Ã© `role="status"` para sucesso e erro; o diÃ¡logo de cancelar L239-266 usa classes Tailwind. Passa a abrir `ConfirmarAviso`, separar `erro` de `toast`, montar `Toast`, e a passar `avisoRegistado`/`onEscolhido` ao campo.
- `components/pedido/campo-comprovante.tsx` â€” L91-183 escolhe o ficheiro e chama `onAvisar()` antes do upload; L185-200 decide o rÃ³tulo; L232-241 tem um sÃ³ `role="status"` para todos os estados. Passa a: validar e **armar** o ficheiro em `escolhido`, nÃ£o falar com o servidor; fazer o upload automÃ¡tico uma vez por efeito quando `avisoRegistado` virar verdadeiro (enquanto o reenvio manual chama a funÃ§Ã£o de upload diretamente); trocar para `role="alert"` + foco em `falhou`/`recusado` e notificar o painel para fechar qualquer toast ativo.
- `components/pedido/confirmar-aviso.tsx` â€” **novo**. ConteÃºdo do diÃ¡logo: `dl` com Pedido/Valor/Comprovante, Â«CancelarÂ» com `data-foco-inicial`, Â«Enviar o avisoÂ».
- `components/chrome/dialogo.tsx` â€” **novo**. `<dialog>` nativo com `showModal()`/`close()`, `aria-modal`, `.m-dialog`, foco inicial em `[data-foco-inicial]` e devoluÃ§Ã£o ao `origem` (ref do gatilho, porque o Safari nÃ£o foca botÃµes ao clicar) se `origem.current?.isConnected`, ou a um `destinoFallback` opcional (ex.: cabeÃ§alho/bloco de estado do painel com `tabIndex={-1}` quando o gatilho desmonta na transiÃ§Ã£o para `em_analise`); `onCancel`/Esc e `onClose` sincronizam o estado do painel.
- `components/chrome/toast.tsx` â€” **novo**. NÃ³ persistente `role="status"` `aria-live="polite"`, 6 s, fecho por Esc e por botÃ£o; `data-aberto` para o CSS. NÃ£o usar `display:none` no repouso: a regiÃ£o tem de existir antes da mensagem.
- `app/globals.css` â€” acrescentar `.m-dialog`/`::backdrop`/`.m-dialog__linhas|rotulo|valor|acoes` e `.m-toast`/`.m-toast__fechar`; o `@media (prefers-reduced-motion)` L1032 jÃ¡ zera transiÃ§Ãµes. NÃ£o tocar em `.m-button--quiet` (R6).
- `lib/i18n/pt.ts`, `en.ts`, `es.ts` â€” chaves `pedido.confirmar.*` e `comum.cancelar`, `comum.fechar`; `lib/i18n/index.ts` L358-436 acrescenta-as a `CHAVES_DO_PEDIDO`.
- `components/pedido/painel.test.tsx` â€” o molde dos testes do painel: `montar()` conta aÃ§Ãµes, `HTMLDialogElement` jÃ¡ tem polyfill L5-12. Atualizar os testes que clicavam Â«JÃ¡ fizÂ» e esperavam envio imediato.
- `components/chrome/dialogo.test.tsx`, `components/chrome/toast.test.tsx` â€” **novos** testes de foco/6 s; o teste do diÃ¡logo lÃª tambÃ©m `app/globals.css` para provar a largura e a sombra do DESIGN.
- `e2e/pagamento.spec.ts` â€” **novo**: guarda sem sessÃ£o; casos autenticados em `test.fixme` com o motivo, como `e2e/pix.spec.ts` L62-67, porque o projeto nÃ£o tem fixture de sessÃ£o.

## Tasks & Acceptance

**Execution:**
- [x] `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts` + `lib/i18n/index.ts` â€” acrescentar `pedido.confirmar.titulo`, `.numero`, `.valor`, `.comprovante`, `.comprovante.sem`, `.comprovante.enviado`, `.enviar` e `comum.cancelar`; `comum.fechar` jÃ¡ existe mas entra em `CHAVES_DO_PEDIDO` â€” sem elas o diÃ¡logo mostra chaves cruas e o INV-6 falha.
- [x] `components/chrome/dialogo.tsx` â€” componente nativa `<dialog>` com `showModal`, `aria-modal`, foco inicial e devoluÃ§Ã£o ao gatilho (`origem.current?.isConnected`) ou a `destinoFallback` (`tabIndex={-1}`) se o gatilho desmontar; usada pelos dois diÃ¡logos â€” fecha E01-REQ-63 e a mecÃ¢nica de foco da REQ-62.
- [x] `components/chrome/toast.tsx` â€” host persistente `role="status"`, temporizador de 6 s, fecho por Esc/botÃ£o â€” fecha E01-REQ-64 e evita o anÃºncio duplicado.
- [x] `components/pedido/confirmar-aviso.tsx` â€” linhas Pedido/Valor/Comprovante, Â«CancelarÂ» Ã  esquerda com foco, Â«Enviar o avisoÂ» Ã  direita â€” o diÃ¡logo que a EXPERIENCE desenha.
- [x] `components/pedido/campo-comprovante.tsx` â€” `escolhido` como estado novo; `onEscolhido(nome)` para o painel; upload automÃ¡tico por efeito uma vez quando `avisoRegistado` vira verdadeiro e reenvio manual direto; `role="alert"` + foco em erro (fechando o toast ativo); `aria-live` sÃ³ nos estados que precisam â€” anexar deixa de avisar e o comprovante do diÃ¡logo passa a ser verdadeiro.
- [x] `components/pedido/painel.tsx` â€” `botaoAvisar` ref, `estadoFallback` ref (`tabIndex={-1}`), `confirmarAberto`/`cancelarAberto`, `erro` e `toast` separados; o botÃ£o sÃ³ abre o diÃ¡logo; Â«Enviar o avisoÂ» chama `confirmarAviso`; `onEstadoMudou("enviado")` pÃµe Â«Comprovante enviado.Â» no toast e `onEstadoMudou("falhou")` limpa o toast; passar `avisoRegistado` e `onEscolhido` ao campo â€” a orquestraÃ§Ã£o do fluxo.
- [x] `app/globals.css` â€” `.m-dialog` com largura 440 px, borda de tinta, sombra `6px 6px 0`, `::backdrop` de tinta a 42 %; `.m-toast` fixo no pÃ©, tinta/papel, mono 11 px, transiÃ§Ã£o curta e sem transiÃ§Ã£o no movimento reduzido â€” o sistema em vez de classes ad hoc.
- [x] `components/pedido/painel.test.tsx` â€” provar: abrir nÃ£o chama `avisar`; o diÃ¡logo mostra nÃºmero/valor/comprovante; Esc/Cancel devolve foco; confirmar chama uma vez, anuncia e move foco para o fallback quando o gatilho desmonta; recusa Ã© alerta com foco e botÃ£o ativo; escolher ficheiro nÃ£o avisa, confirmar avisa e envia; upload falhado mantÃ©m `em_analise`, fecha o toast ativo e o reenvio manual funciona diretamente; diÃ¡logo de cancelar tem `m-dialog`.
- [x] `components/chrome/dialogo.test.tsx` e `components/chrome/toast.test.tsx` â€” foco inicial/devoluÃ§Ã£o (incluindo fallback quando `origem` sai do DOM) e temporizador de 6 s; o teste do diÃ¡logo afirma `max-width: 440px` e `box-shadow: 6px 6px 0` no CSS.
- [x] `e2e/pagamento.spec.ts` â€” `/pedido/<uuid>` sem sessÃ£o vai a `/entrar?destino=â€¦`; os casos com sessÃ£o (rede vazia, foco, toast, erros) ficam `test.fixme` com o motivo, provados em jsdom.

**Acceptance Criteria:**
- E01-REQ-62: WHEN o cliente carrega em Â«JÃ¡ fiz o pagamentoÂ», the system shall abrir a confirmaÃ§Ã£o com nÃºmero, valor gravado e comprovante sem enviar pedido nenhum.
- E01-REQ-62: WHEN a confirmaÃ§Ã£o abre, the system shall pÃ´r o foco em Â«CancelarÂ».
- E01-REQ-62: WHEN o cliente carrega em Esc ou em Â«CancelarÂ», the system shall fechar a confirmaÃ§Ã£o e devolver o foco ao botÃ£o de origem.
- E01-REQ-62: WHILE a confirmaÃ§Ã£o estÃ¡ aberta, the system shall nÃ£o enviar o aviso de pagamento.
- E01-REQ-62: WHEN o cliente carrega em Â«Enviar o avisoÂ», the system shall enviar o aviso uma vez e fechar a confirmaÃ§Ã£o.
- E01-REQ-63: WHEN qualquer dos diÃ¡logos abre, the system shall usar `.m-dialog` com `aria-modal="true"`, largura mÃ¡xima de 440 px, sombra dura `6px 6px 0` e backdrop de tinta a 42 %.
- E01-REQ-64: WHEN o aviso ou o comprovante Ã© registado, the system shall anunciar a resposta numa Ãºnica regiÃ£o `role="status"` que desaparece aos 6 s.
- E01-REQ-64: WHILE o sistema pedir menos movimento, the system shall mostrar o toast sem transiÃ§Ã£o.
- E01-REQ-65: IF o aviso ou o comprovante falhar, THEN the system shall anunciar o erro em `role="alert"` e receber o foco nesse alerta.
- E01-REQ-65: IF o aviso ou o comprovante falhar, THEN the system shall deixar o controlo outra vez ativo sem desfazer o que ficou gravado.
- INV-6: WHEN a lÃ­ngua Ã© EN ou ES, the system shall mostrar todo o diÃ¡logo, toast e erro nessa lÃ­ngua, sem chaves cruas.

## Implementation Notes

## Plan Change Log

- **2026-12-17 (party mode):**
  - Foco pÃ³s-sucesso no `Dialogo`: se `origem.current?.isConnected` (cancelamento ou falha), devolve o foco ao gatilho; se o gatilho desmontou na transiÃ§Ã£o para `em_analise`, usa `destinoFallback` (`tabIndex={-1}` no cabeÃ§alho/estado do painel).
  - Toast vs. erro de upload: quando o upload do comprovante falha apÃ³s o aviso, o `role="alert"` do campo fecha qualquer toast ativo antes de receber foco, evitando anÃºncios concorrentes.
  - Reenvio de comprovante: o efeito de `avisoRegistado` dispara o upload automÃ¡tico apenas uma vez para o ficheiro armado; o botÃ£o de reenvio chama a funÃ§Ã£o de upload diretamente.

## Review Triage Log

Lente `quick` (revisor sem contexto, sobre o diff desde `0a49407`), iteraÃ§Ã£o 1 â€” 5 achados, todos aceites:

- **E01-REQ-65 â€” o `close` do diÃ¡logo roubava o foco ao alerta de falha.** `Dialogo` focava o gatilho em todo `close`, e o `close` nativo corre como tarefa depois do efeito que foca o alerta. Corrigido em `components/chrome/dialogo.tsx`: no `close`, se o foco jÃ¡ estÃ¡ num alerta fora do diÃ¡logo (`[data-erro-painel]`, `[role='alert']`), nÃ£o se mexe; caso contrÃ¡rio vale o gatilho ou o `destinoFallback`. Teste novo em `dialogo.test.tsx` (Â«nÃ£o rouba o foco de um alerta que jÃ¡ o recebeu fora do diÃ¡logoÂ»).
- **E01-REQ-64 â€” em `/entrar` o `router.refresh()` desmontava o toast antes dos 6 s.** A secÃ§Ã£o `pendente` de `app/(chrome)/entrar/page.tsx` sÃ³ existe com o pedido `pendente` (a RPC `app.pedido_pendente()` filtra por `estado = 'pendente'`), e o aviso passava o pedido a `em_analise`. CorreÃ§Ã£o: `components/pedido/painel.tsx` lÃª `usePathname()`; em `/entrar` o refresh do aviso e do cancelamento espera pelo fecho do toast (6 s, Esc ou botÃ£o), nas outras pÃ¡ginas continua imediato. Teste novo (Â«em /entrar o refresh espera o toast fecharÂ»).
- **E01-REQ-64 â€” Â«Comprovante enviado.Â» em duas regiÃµes vivas.** O parÃ¡grafo de estado do campo continuava `role="status"` no sucesso, e o toast repetia a chave. CorreÃ§Ã£o em `components/pedido/campo-comprovante.tsx`: no estado `enviado` o texto fica visÃ­vel mas fora da regiÃ£o viva; quem anuncia Ã© o toast. AsserÃ§Ã£o acrescentada ao teste do fluxo armar â†’ confirmar.
- **E01-REQ-62 â€” fechar a confirmaÃ§Ã£o a meio do envio deixava o foco no `body`.** Quando o sucesso desmonta o gatilho depois de o diÃ¡logo jÃ¡ estar fechado, nÃ£o hÃ¡ segundo `close` para usar o fallback. CorreÃ§Ã£o: `Dialogo` ganhou `fechavel` (por ref, para nÃ£o re-registar os ouvintes no mesmo commit do fecho) e `ConfirmarAviso` desativa Â«CancelarÂ» e ignora Esc enquanto `aEnviar`. Teste novo (Â«enquanto o aviso corre, Â«CancelarÂ» fica desativado e Esc nÃ£o fechaÂ»).
- **E01-REQ-64 â€” Â«Aviso registadoÂ» cedia o lugar ao anÃºncio do comprovante.** Ã‰ consequÃªncia do desenho decidido no plano (uma sÃ³ regiÃ£o viva, a mensagem mais recente vence) e da ordem anexar â†’ confirmar do passo 9 do Fluxo 1: o toast do aviso dÃ¡ lugar ao do comprovante quando o upload termina, e cada um fica montado o tempo inteiro em que Ã© a mensagem corrente. Aceite como estÃ¡, sem alteraÃ§Ã£o de cÃ³digo.

Nota de mÃ©todo: o primeiro corte da guarda de foco no `close` era largo demais (qualquer foco fora do diÃ¡logo) e quebrou o fallback do painel â€” um teste vermelho apanhou-o; a guarda final olha sÃ³ para alertas.

## Design Notes

- **Anexar primeiro, confirmar depois.** A escolha do ficheiro deixa de chamar `onAvisar`: valida, guarda o `File` no campo e passa o nome ao painel. O aviso sÃ³ sai do Â«Enviar o avisoÂ» do diÃ¡logo; quando `avisou` vira verdadeiro, o campo vÃª `avisoRegistado` e corre o upload que jÃ¡ tinha. Ã‰ o passo 9 do Fluxo 1 (`ux-epic-e01â€¦md` L301: Â«Anexa o comprovante (opcional) e clica â€œJÃ¡ fiz o pagamentoâ€Â»), mantÃ©m o aviso antes do upload (AD-22) e torna a linha Â«ComprovanteÂ» do diÃ¡logo verdadeira. Cancelar deixa o ficheiro armado, sem rede; reabrir mostra-o outra vez.
- **Um sÃ³ toast, sempre montado.** O host vive no painel e nunca desmonta; a mensagem entra num nÃ³ `role="status"` que jÃ¡ existe. Se o nÃ³ nascesse com o texto, os leitores de ecrÃ£ podiam perder o anÃºncio (a liÃ§Ã£o do recibo da consulta). O CSS esconde-o por `transform`/`opacity`, nÃ£o por `display:none`.
- **O foco volta ao gatilho por referÃªncia, nÃ£o por `document.activeElement`.** O Safari nÃ£o foca botÃµes ao clicar; o `Dialogo` recebe o `ref` do botÃ£o que o abriu e devolve-lhe o foco no `close` quando `origem.current?.isConnected` Ã© verdadeiro. Se o gatilho tiver saÃ­do do DOM (sucesso que muda o pedido para `em_analise`), o foco cai num `destinoFallback` opcional (`tabIndex={-1}` no cabeÃ§alho/bloco de estado do painel). O foco inicial Ã© explÃ­cito (`data-foco-inicial`), nÃ£o o primeiro elemento do DOM.
- **Erro Ã© alerta, nÃ£o toast.** O toast Ã© sÃ³ para o que o servidor confirmou; a falha fica num `role="alert"` com `tabIndex={-1}` e foco, como o aviso de sistema de `components/entrada/formulario.tsx` L253-255. O erro do comprovante vive no campo, para o reenvio ficar ao lado, e fecha qualquer toast ativo para nÃ£o haver dois anÃºncios em simultÃ¢neo.
- **Sem dependÃªncias novas.** `<dialog>` nativo, `reais()` e `pedido.ficha.numero` jÃ¡ existem; `Dialogo` Ã© partilhado pelos dois diÃ¡logos, mas nÃ£o se cria uma abstraÃ§Ã£o genÃ©rica de formulÃ¡rio.

## Verification

**Commands:**
- `npm run check` â€” esperado: lint sem erros, `tsc --noEmit` limpo, vitest todo verde, incluindo `painel.test.tsx`, `dialogo.test.tsx` e `toast.test.tsx`.
- `npm run e2e` â€” esperado: verde nos trÃªs viewports; os casos autenticados de `e2e/pagamento.spec.ts` ficam `fixme` e os restantes (guarda de sessÃ£o) correm.
- `npm run lint` â€” esperado: verde; o `npm run check` jÃ¡ o inclui.

**Manual checks (se nÃ£o houver sessÃ£o no browser):**
- Abrir `/pedido/<id>` de um pedido `pendente`: o clique em Â«JÃ¡ fiz o pagamentoÂ» nÃ£o cria pedido na aba Network; o diÃ¡logo mostra `#`, `R$` e Â«Sem comprovanteÂ»; Esc devolve o foco.
- Anexar um PDF, confirmar, ver o toast Â«Aviso registadoÂ» 6 s e o campo passar a Â«Comprovante enviado.Â»; repetir com `prefers-reduced-motion: reduce` e confirmar que o toast nÃ£o desliza.
- Simular falha de rede no envio: o alerta recebe o foco, o botÃ£o volta a ativo e o pedido continua `pendente`; no comprovante, o pedido fica `em_analise`.
## Code Review

### 2026-12-17

> **Code review complete.** 0 `decision-needed`, 2 `patch`, 0 `defer`, 0 rejected.

- [x] [Review][Patch] E01-REQ-65 — Repeated failure with the same error key does not move focus to `role="alert"` [components/pedido/painel.tsx:129]
- [x] [Review][Patch] Focus lost to `document.body` if the cancel dialog is closed mid-request [components/pedido/painel.tsx:355]

