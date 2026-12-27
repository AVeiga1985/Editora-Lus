- source_plan: `_bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/tickets/story-a-consulta-de-servicos-plan.md`
  summary: As provas do Pix (verificar-migracao.mjs e a secção do Pix em rls.test.sql) foram adaptadas para a base gerida já semeada e perderam força — o verificador já não prova ao nível dos dados que a migração não semeia, e o primeiro `is` da secção Pix torna-se vago numa base semeada.
  evidence: Real — o diff substituiu `config[0].pix_chave === null` pela verificação de catálogo, e o `case when … else 'ok'` torna o primeiro assert vago na base semeada. Foi o que permitiu a suíte correr contra a base gerida (Pix gravado desde a 1.2). Repor as provas ao nível dos dados exige um ambiente de base fresca (ex.: CI com `db push` em base nova) — aí o caminho `configuracao_semear → 'ok'` volta a provar a semente.

## Deferred from: code review of story-a-conta-e-a-base-plan (2026-12-17)

- **F7 Preço de serviço inconsistente** — o check `servicos_preco_por_secao` deixa uma consulta ter preço e `servico_atualizar` não consegue limpar o valor; as RPCs de catálogo são de E05.
- **F8 Fila de `acessos_negados` sem porta** — `app` não está exposto e não existe vista/RPC pública para o painel ler a fila; o consumidor é E05.
- **F15 Total do pedido sem vínculo aos itens** — `pedidos.valor_total_centavos` não é amarrado à soma dos itens; quem congela o total é a RPC da 1.2.
- **F30 Superfície e âmbito da história** — a intenção pede Playwright de conta/destino/sair e exclui o perfil; o diff prova a conta por mocks e inclui `/perfil` pelo frontmatter. Resolver por `bmad-correct-course`, editando a intenção do plano.
- **F31 Verificação da REQ-29 passou a projeto gerido** — o `supabase db reset` local da intenção foi trocado por `db push` no projeto gerido; exige editar a intenção do plano.
- **F36 `atualizado_em` sem trigger** — colunas existem mas nada as mantém; sem consumidor hoje.
- **F37 Campos `text` sem limite de comprimento** — validação só na RPC; risco baixo.
- **F42 Dois logos com `priority`** — a banda larga desperdiçada é de E07.
- **F43 Tema sem estado acessível** — `aria-pressed` do alternador é de E07.
- **F45 Metadata das páginas de conta** — títulos fixos e `noindex` são de E07.
- **F47 Tema reposto após revalidação** — depende do sistema de tema de E07.

## Deferred from: code review of story-a-consulta-de-servicos-plan (2026-12-18)

- **F48 Rollback da outbox nunca é forçado** (REQ-40, «seja qual for o estado do aviso») — a consulta, os itens e a linha de `notificacoes` nascem na mesma função, mas nenhum teste faz a inserção falhar para provar que a consulta não fica gravada. Precisa de injetar a falha (um `check` temporário ou um `pgtap` com `exception`). Verificação-gap.
- **F49 A prova do Pix deixou de ler o valor** — `verificar-migracao.mjs` só confirma que a coluna é `text` nula sem omissão; uma migração que escrevesse a chave passaria. O `seed:check` não cobre a migração.
- **F50 A semente do Pix não corre em base já semeada** — em `rls.test.sql` o primeiro `is` compara o literal `'ok'` quando a chave já existe; só a segunda chamada exercita `ja_semeada`. Mesma raiz do F49.
- **F51 O caminho autenticado de `/consultar` nunca é exercitado por teste** — se a decisão R15 for «aceitar a prova manual», esta linha fica como o registo disso: o recibo do dono, o recibo de outro cliente e o `notFound()` só têm a sonda manual do plano.
- **F52 O REQ-37 só tem prova numa das situações** — a nota conta ids que já não se consultam, mas a prova automática cobre apenas «mais ids do que serviços» no RPC; as restantes são do mesmo desenho e não têm teste próprio.

## Deferred from: code review of story-a-porta-de-entrada-plan (2026-12-18)

- **F53 Pix sem prova de ponta a ponta** — `e2e/pix.spec.ts` tem os cinco testes autenticados em `test.fixme`, incluindo o único que descodifica o QR contra o `pix_codigo`. A prova viva do Pix é manual.
- **F54 A matriz do QR inteira vai no payload** — `modulos` (até 31 329 números) é serializada para o browser para desenhar um SVG de 172 px; devia ser gerada no cliente a partir da cadeia, ou o SVG servido como ficheiro.
- **F55 `criarGlobal` descarta o `qrDados` quando os totais divergem** — o ramo `Divergente` não desenha `BlocoPix`; a resposta traz o código e o código deixa-o cair.
- **F56 Alvos de 44 px nas bandeiras do chrome** — logo e bandeiras públicas medem 51×26 e 43×26 a 390 px; é do E07, que é dono do alvo, como na 1.1.


## Deferred from: code review of story-o-relatorio-do-mes-e-o-aviso-de-atraso-plan (2026-12-20)

- **F18 `bp_first` usa `min(arquivos.criado_em)` em OKR-1** — `supabase/migrations/20261224000000_relatorio_e_reclamacoes.sql:58-65`: verificar se `arquivos.criado_em` para `tipo='blueprint'` coincide sempre com o momento da primeira publicação do blueprint.


## Deferred from: code review of story-publicar-o-livro-e-gerar-link-permanente-plan (2026-12-22)

- Missing validation for `p_nome_original` in `app.arquivo_registar` (`supabase/migrations/20261230000000_e04_publicar_livro.sql:146`) — pre-existing pattern from E05 `app.arquivo_registar`.
- Fragile `LIKE` path validation in `app.arquivo_registar` (`supabase/migrations/20261230000000_e04_publicar_livro.sql:71`) — pre-existing path validation pattern from E05 `app.arquivo_registar`.
- Unrelated agent memory file modified in working tree (`_bmad-output/party-mode/memories/installed/memory.md`) — non-production memory file; exclude from story commit.
- Duplicated `servico_criar` drop workaround in SQL verification scripts (`scripts/_testes-sql.mjs`, `scripts/verificar-migracao.mjs`) — pre-existing migration-replay workaround across SQL runners.

## Deferred from: code review of story-a-quem-volta-ve-o-que-escolheu-plan (2026-12-26)

- E2E checks E07-REQ-11 without session whereas ticket Verification table specifies "com sessão" (`e2e/consultar.spec.ts`) — deferred: component logic is session-agnostic and already unit-tested with `comSessao: true`.

## Deferred from: code review of story-a-consulta-fecha-a-resposta-plan (2026-12-27)

- `consulta.erro.invalido` tests omit `nomeDoServico` suffix branch (`components/consulta/consulta.tsx:408`) — pre-existing optional suffix branch not modified by this diff.
- Unmapped error key fallback branch untested (`components/consulta/consulta.tsx:407`) — pre-existing defensive fallback not modified by this diff.
