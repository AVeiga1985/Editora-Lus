---
title: 'Responder o briefing'
type: feature
ticket: '1'
created: '2026-12-21'
status: done
baseline_revision: 'cc13ac17cb4db96b926be58cc047ac34f2a37b89'
route: full
route_source: auto
risk: medium
review: 'quick'
review_source: 'pinned'
lenses_ran: ['quick']
review_loop_iteration: 0
context:
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e02-briefing-do-autor/ux-epic-e02-briefing-do-autor.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor/arch-epic-e02-briefing-do-autor.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - _bmad-output/formulario-blueprint-22-perguntas.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16, E02-REQ-17, E02-REQ-18, E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22, E02-REQ-23, E02-REQ-24, E02-REQ-25, E02-REQ-26, E02-REQ-27, E02-REQ-28, E02-REQ-29, E02-REQ-30, E02-REQ-31, E02-REQ-32, E02-REQ-33, E02-REQ-34, E02-REQ-35, E02-REQ-36, E02-REQ-37, E02-REQ-38, INV-1, INV-2, INV-5, INV-6, INV-7

**Problem:** Orders with confirmed payment and book creation (`inclui_criacao = true`) currently render only the E01 Pix/payment panel on `/pedido/[id]`, with no briefing UI, no 22-question trilingual catalog, and no server-side persistence for author answers.

**Approach:** Add `SECURITY DEFINER` Supabase RPCs (`public.briefing_respostas_ler`, `public.briefing_resposta_gravar`) backed by the existing `app.respostas` table, a trilingual 22-question catalog in `lib/i18n/{pt,en,es}.ts` + `lib/dominio/briefing.ts`, a Server Action (`actions/briefing.ts`), and the guided single-question + 22-position ruler UI integrated into `app/(chrome)/pedido/[id]/page.tsx`.

## Boundaries & Constraints

**Always:** `INV-1` (owner-only read), `INV-2` (owner-only write via `SECURITY DEFINER` RPC checking `auth.uid()`), `INV-5` (no runtime translation of orders/answers), `INV-6` (all 22 questions, explanations, examples, and UI copy in PT/EN/ES), `INV-7` (pre-translated catalog in code). Save only on explicit submit (never on typing/blur). Preserve existing E01 payment/Pix flow for unconfirmed/non-creation orders.

**Never:** Do not implement Story S2 (final submission confirmation dialog, locking to `aguardando_blueprint`, `respostas_enviadas_em` write, or n8n webhook). Do not validate answer content or suggest answers. Do not modify existing `app.respostas` admin/consulta columns (`consulta_id`, `autor_id`, `corpo`). Do not alter `app.estado_pedido` outside `confirmado -> respondendo`.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|---|---|---|---|---|
| E02-REQ-01 | Briefing aberto | `inclui_criacao = true`, `estado = 'confirmado'` | Estado do pedido visível e briefing aberto na pergunta 1 | No error expected |
| E02-REQ-02 | Pagamento não confirmado | `estado = 'pendente'` ou `'em_analise'` | Mostra estado do pagamento (E01), sem briefing | No error expected |
| E02-REQ-03 | Pedido sem criação | `inclui_criacao = false` | Não mostra o briefing | No error expected |
| E02-REQ-04 | Sem sessão | Utilizador sem sessão acede `/pedido/[id]` | Redireciona para `/entrar?destino=/pedido/[id]` | No error expected |
| E02-REQ-05 / INV-1 | Pedido alheio | Utilizador autenticado acede pedido de outro | `notFound()` sem dados do pedido | 404 neutra |
| E02-REQ-06 | Briefing em leitura | `estado = 'aguardando_blueprint'` | Mostra briefing em leitura, sem campos editáveis | No error expected |
| E02-REQ-07 | Briefing em andamento | `estado = 'respondendo'` | Mostra pergunta atual (primeira sem resposta) e régua | No error expected |
| E02-REQ-15 | Pergunta sem explicação | Pergunta sem texto de explicação no catálogo | Mostra apenas pergunta e exemplos, sem espaço vazio | No error expected |
| E02-REQ-20 | Só feita reabre | Clique em posição futura na régua | Sem ação de clique; mantém pergunta atual | No error expected |
| E02-REQ-22 | Resposta vazia | Envio com `""` ou só espaços | Mantém pergunta atual e indica resposta obrigatória | Mensagem de campo obrigatório |
| E02-REQ-24..29 | Salvar e avançar | Envio de resposta válida em `confirmado` ou `respondendo` | Grava 1 linha por `(pedido_id, pergunta_numero)` (upsert), passa `confirmado -> respondendo` na 1ª, avança para seguinte | No error expected |
| E02-REQ-30 / E02-REQ-31 | Falha ao gravar | Erro de rede ou servidor ao enviar resposta | Mantém pergunta atual, texto digitado e estado do pedido | Anuncia «Não conseguimos falar com o servidor. Tente outra vez.» com tentar de novo |
| E02-REQ-32 / E02-REQ-33 | Sem conexão | `navigator.onLine === false` / evento `offline` | Mostra «Sem conexão — suas respostas salvas continuam aqui.» e mantém anteriores visíveis | Não dá nenhuma resposta por gravada |
| E02-REQ-34 | Fechar e reabrir browser | Recarrega `/pedido/[id]` após respostas parciais | Lê do servidor, marca respondidas como feitas na régua e abre na 1ª sem resposta | No error expected |
| E02-REQ-35..38 | Reabrir e regravar feita | Clique em posição feita da régua e novo envio | Reabre com texto gravado; ao regravar substitui apenas essa resposta, mantém outras intactas e volta à 1ª sem resposta | No error expected |
| INV-2 | Escrita isolada | Chamada RPC `briefing_resposta_gravar` por não-dono | Rejeita escrita sem alterar `app.respostas` nem `app.pedidos` | Erro de permissão / não encontrado |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261222000100_operacao.sql` -- já adiciona `pergunta_numero` (1..22), `texto` e índice único `respostas_pedido_pergunta_unico` em `app.respostas`
- `supabase/migrations/20261226000000_briefing_rpcs.sql` -- nova migração com `public.briefing_respostas_ler` e `public.briefing_resposta_gravar` (`SECURITY DEFINER`, upsert + transição `confirmado -> respondendo`)
- `lib/dominio/briefing.ts` -- tipos de domínio (`RespostaDoBriefing`, `PerguntaDoBriefing`, `EstadoDaRegua`) e metadados das 22 perguntas
- `lib/i18n/pt.ts`, `lib/i18n/en.ts`, `lib/i18n/es.ts`, `lib/i18n/index.ts` -- chaves `briefing.*` e `briefing.q01`..`q22` nos três idiomas + `CHAVES_DO_BRIEFING`
- `lib/briefing/leitura.ts` -- helper `"server-only"` que chama `public.briefing_respostas_ler`
- `actions/briefing.ts` -- Server Action `"use server"` `gravarRespostaDoBriefing`
- `components/briefing/briefing.tsx` e `components/briefing/regua.tsx` -- componentes client da pergunta única e da régua de 22 posições
- `app/(chrome)/pedido/[id]/page.tsx` -- ramificação por `ficha.inclui_criacao` e `ficha.estado` (`confirmado`/`respondendo` -> `<BriefingDoAutor>`, `aguardando_blueprint` -> leitura, restantes -> fluxo E01)

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/20261226000000_briefing_rpcs.sql` -- criar RPCs `public.briefing_respostas_ler` e `public.briefing_resposta_gravar` com validação `auth.uid()` + `inclui_criacao = true`, estado permitido (`confirmado` ou `respondendo`), faixa `1..22`, normalização de `\r\n` → `\n` + `char_length(texto) <= 1000`, checagem do índice único real `respostas_pedido_pergunta_unico` (incluindo cláusula `WHERE` se parcial) e transição `confirmado -> respondendo` -- garante persistência segura (INV-1, INV-2)
- [x] `lib/dominio/briefing.ts` -- definir tipos, constante `LIMITE_CARACTERES_RESPOSTA = 1000` (e limiar de alerta `850`) e catálogo estrutural das 22 perguntas -- base tipada para leitura, escrita e régua
- [x] `lib/i18n/{pt,en,es}.ts` e `lib/i18n/index.ts` -- adicionar textos da UI (incluindo mensagens de limite atingido, briefing já enviado e aviso discreto de retorno após edição) e das 22 perguntas (rótulo, pergunta, explicação quando existir, exemplos Ficção/Não-Ficção) + `CHAVES_DO_BRIEFING` -- cumpre INV-6 e INV-7
- [x] `lib/briefing/leitura.ts` e `actions/briefing.ts` -- implementar leitura server-only e Server Action `gravarRespostaDoBriefing` (com validação de texto não vazio, normalização `\r\n` → `\n`, limite `<= 1000` com espaço e erros distintos: vazia / acima do limite / briefing já enviado / falha de rede) -- liga UI ao Supabase
- [x] `components/briefing/regua.tsx` e `components/briefing/briefing.tsx` -- implementar régua de 22 posições (feita + foco atual ao reabrir) e formulário pergunta-a-pergunta com tokens MESA, mapa em memória por número de pergunta (sem `localStorage`), `maxLength={1000}` nativo, contador regressivo em IBM Plex Mono (vermelho a partir de 850 caracteres usados), mensagem ao atingir/ultrapassar 1000 caracteres, aviso discreto ao retornar da edição («Resposta da X atualizada. De volta à Y.») e offline/erro -- cumpre requisitos UX e acessibilidade
- [x] `app/(chrome)/pedido/[id]/page.tsx` -- integrar briefing condicional para `inclui_criacao` em `confirmado`/`respondendo`/`aguardando_blueprint` preservando E01 -- entrega fluxo completo na rota do pedido
- [x] `actions/briefing.test.ts` e `components/briefing/briefing.test.tsx` -- testes unitários e de componente cobrindo a matriz I/O, limite de 1000 caracteres, recusa por estado, mapa em memória ao navegar/falhar/offline e retorno após edição -- prova comportamento sem regressões

**Acceptance Criteria:**
- E02-REQ-12: O sistema shall mostrar apenas uma pergunta de cada vez, com sua explicação e exemplo.
- E02-REQ-13: O sistema shall mostrar a pergunta na voz Fraunces 24px, número e metadados em IBM Plex Mono 14px cinza.
- E02-REQ-14: O sistema shall mostrar a explicação e exemplo em corpo menor e cinza.
- E02-REQ-16: O sistema shall mostrar em cada pergunta um campo de resposta em texto com rótulo visível.
- E02-REQ-17 / E02-REQ-18 / E02-REQ-19: O sistema shall mostrar uma régua lateral com 22 posições, marcando a atual em vermelho com `aria-current="step"`, as respondidas em tinta e as não respondidas em papel-3.
- E02-REQ-21: O sistema shall manter a régua e a pergunta sem rolagem horizontal da página a 390 px de largura.
- E02-REQ-23: O sistema shall não validar o conteúdo das respostas nem sugerir respostas ao cliente.
- E02-REQ-28: O sistema shall gravar a resposta apenas quando o cliente a envia, nunca a meio da digitação.

## Implementation Notes

- **Rascunho em memória (sem `localStorage`):** manter um mapa em memória `{ [perguntaNumero]: texto }` enquanto a aba estiver aberta, preservando o texto digitado em caso de falha de request, queda de rede (`offline`) ou navegação ida/volta na régua (ex.: checar a 4 tendo rascunho na 12). Não persiste ao fechar a aba e mantém a regra de gravar no servidor apenas no envio explícito.
- **Travas obrigatórias na RPC `public.briefing_resposta_gravar`:** (1) validar dono (`auth.uid()`) e `inclui_criacao = true` (erro neutro se não bater); (2) aceitar escrita **apenas** em `estado IN ('confirmado', 'respondendo')`, recusando `aguardando_blueprint`, `pendente`, `em_analise` e `cancelado`; (3) validar `pergunta_numero BETWEEN 1 AND 22`, normalizar `\r\n` → `\n` e exigir `char_length(texto) <= 1000` (após checagem de não vazio); (4) conferir a definição exata do índice único `respostas_pedido_pergunta_unico` na migração existente antes de escrever o `ON CONFLICT` (incluindo cláusula `WHERE` se for parcial); (5) executar transição `confirmado -> respondendo` na mesma transação do upsert.
- **Reabertura de pergunta feita:** na régua, a posição reaberta mantém a marcação de feita **e** o indicador de foco atual (`aria-current="step"`). Ao salvar a edição, substitui apenas essa resposta e volta diretamente para a primeira pergunta sem resposta com um aviso discreto inline (ex.: *«Resposta da X atualizada. De volta à Y.»*), sem toast temporário e sem roubar foco de teclado.
- **Limite de 1000 caracteres com espaço:** usar `maxLength={1000}` nativo no campo de texto, contador regressivo no rodapé em IBM Plex Mono (`1000 - length`), mudando de cor para vermelho a partir de `850` caracteres usados (`<= 150` restantes) e exibindo mensagem informativa quando atingir/ultrapassar `1000` caracteres (cobrindo também tentativa de `onPaste` acima do limite). Normalizar `\r\n` → `\n` no servidor/RPC e distinguir erros de resposta vazia, acima do limite, briefing já enviado (*«Este briefing já foi enviado e não pode mais ser alterado.»*) e falha de rede.

## Plan Change Log

- **2026-12-21 (party-mode):** Registradas 4 decisões refinadas: (1) rascunho em memória por número de pergunta (sem `localStorage`); (2) 3 travas explícitas de backend + checagem de `ON CONFLICT` parcial na RPC `briefing_resposta_gravar`; (3) UX de retorno discreto após editar pergunta feita; (4) limite de 1000 caracteres **com espaço**, `maxLength={1000}` nativo, contador regressivo vermelho a partir de 850 caracteres usados e mensagem ao atingir/ultrapassar 1000.

## Review Triage Log

- **Verdict: `medium` -> `patch`** | `components/briefing/briefing.tsx:150-171` — `aoAlterarTexto` limpava `avisoLimiteColagem` incondicionalmente logo após `aoColar`. Corrigido para limpar apenas quando `valor.length < LIMITE_CARACTERES_RESPOSTA`.
- **Verdict: `medium` -> `patch`** | `supabase/migrations/20261226000000_briefing_rpcs.sql:160` — chave `pedido.evento.briefing_iniciado` ausente em `lib/i18n/{pt,en,es}.ts`. Adicionada nos três idiomas.
- **Verdict: `medium` -> `patch`** | `app/(chrome)/pedido/[id]/page.tsx:169-214` — `ColunaDoBriefing` não exibia `ficha.estado` (E02-REQ-01). Adicionado rótulo de estado `pedido.estado.${estadoBriefing}`.
- **Verdict: `low` -> `patch`** | `lib/i18n/pt.ts:804` — grafia PT-PT `"registada"` em `briefing.leitura.vazia`. Corrigida para `"registrada"`.
- **Verdict: `low` -> `defer`** | `components/briefing/briefing.test.tsx:161-172` — cobertura adicional de evento `offline`, retry de rede e `onPaste` > 1000 chars pode ser expandida numa passagem futura de QA/E2E.

## Design Notes

- A tabela `app.respostas` já possui `pergunta_numero` (1..22), `texto` e o índice único `respostas_pedido_pergunta_unico`; portanto não se cria `app.briefing_respostas`, reutilizando-se o esquema existente via RPCs `SECURITY DEFINER`.
- Em `app/(chrome)/pedido/[id]/page.tsx`, pedidos com `inclui_criacao = false` ou em estados de pagamento (`pendente`, `em_analise`, `cancelado`) mantêm exatamente o fluxo E01 existente.

## Verification

**Commands:**
- `npm run check` -- expected: lint, typecheck e vitest passam sem erros
- `npm run build` -- expected: build Next.js conclui com código 0

**Manual checks (if no CLI):**
- Abrir `/pedido/[id]` em 390px e 1440px, confirmar ausência de scroll horizontal, responder perguntas, reabrir uma respondida pela régua, simular offline e recarregar o browser.

## Code Review

### 2026-12-21
0 `decision-needed`, 18 `patch`, 0 `defer`, 0 rejected.

- [x] [Review][Patch] Remover chaves `briefing.q01/q04/q05/q07/q08/q09.explanation` vazias de `pt.ts`/`en.ts`/`es.ts` e `CHAVES_DO_BRIEFING` [lib/i18n/textos.test.ts:48-52]
- [x] [Review][Patch] Envolver `gravarRespostaDoBriefing` em `try/catch` dentro de `iniciarTransicao` [components/briefing/briefing.tsx:212-227]
- [x] [Review][Patch] Adicionar `entrar.erro.sessao` a `CHAVES_DO_BRIEFING` [lib/i18n/index.ts:462]
- [x] [Review][Patch] Adicionar `pedido.evento.briefing_iniciado` a `CHAVES_DO_PEDIDO` e `CHAVES_DO_BRIEFING` [lib/i18n/index.ts:371]
- [x] [Review][Patch] Bloquear `abrirPergunta` enquanto `pendente === true` [components/briefing/briefing.tsx:145-156]
- [x] [Review][Patch] Validar `typeof entrada.texto === "string"` antes de `normalizarQuebrasDeLinha` [actions/briefing.ts:69]
- [x] [Review][Patch] Adicionar testes pgTAP para `briefing_respostas_ler` e `briefing_resposta_gravar` [supabase/tests/rls.test.sql:1874]
- [x] [Review][Patch] Adicionar teste de roteamento E02 vs E01 em `/pedido/[id]` [app/(chrome)/pedido/[id]/page.test.tsx:1]
- [x] [Review][Patch] Testar falha de rede/servidor e clique em «Tentar de novo» [components/briefing/briefing.test.tsx:195]
- [x] [Review][Patch] Testar `aria-current="step"` e posições futuras não clicáveis na régua [components/briefing/briefing.test.tsx:177]
- [x] [Review][Patch] Testar bloqueio de envio offline e preservação do texto digitado [components/briefing/briefing.test.tsx:154]
- [x] [Review][Patch] Remover `aria-disabled` e `aria-label` de `<span>` genérico na régua [components/briefing/regua.tsx:83-88]
- [x] [Review][Patch] Completar `briefing.q21.explanation` em EN/ES e adicionar `+55` em `briefing.q10.explanation` [lib/i18n/en.ts:867]
- [x] [Review][Patch] Focar `textareaRef` em erro de validação [components/briefing/briefing.tsx:203]
- [x] [Review][Patch] Combinar `briefing-erro briefing-contador` em `aria-describedby` [components/briefing/briefing.tsx:355]
- [x] [Review][Patch] Evitar duplicação da mensagem offline entre banner e erro [components/briefing/briefing.tsx:194]
- [x] [Review][Patch] Aumentar alvo tátil mobile da régua para `44×44px` [components/briefing/regua.tsx:56]
- [x] [Review][Patch] Remover prop `somenteLeitura` não utilizada de `ReguaDoBriefing` [components/briefing/regua.tsx:11]
