---
type: epic
title: "E06 — Falar com suporte"
parent: "plataforma-pedidos"
covers: ["CAP-10"]
okrs: ["OKR-5"]
invariants: ["INV-1", "INV-2", "INV-3", "INV-4", "INV-6", "INV-7", "INV-9"]
sources:
  - _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md
companions:
  - _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md
  - _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/ux-epic-e06-falar-com-suporte.md
  - _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/EXPERIENCE.md
after: ["epic-e01-entrar-e-pagar"]
refined: true
risk: "high"
---

# E06 — Falar com suporte

## Description

O cliente fala com a editora por conversa dentro da sua conta — sem WhatsApp e sem conta à mão — com assunto, um de três tipos (Ajuda, Dúvida, Reclamação) e referência opcional a um pedido; o admin lê e responde na caixa de entrada «Suporte» do grupo «Fora do pedido» do painel, encerra e reabre. A conversa vive na conta, não no pedido, e nunca muda o estado do pedido referenciado (CAP-10).

## Outcome

O cliente escreve para a editora dentro da plataforma e tem resposta no painel dele; a reclamação feita na plataforma passa a ser a segunda fonte do OKR-5, ao lado da anotação manual do WhatsApp de E05 (Passable ≥ 80%).

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-5 | Pedidos atrasados vistos pelo admin antes de o cliente reclamar | não existe | ≥ 80% | ≥ 95% | 100% | Primeiro aviso interno de atraso × primeira mensagem do cliente, lida mensalmente — o denominador soma as duas fontes: a anotação manual de `reclamacoes_pedido` (E05) e a conversa de reclamação de `app.conversas` (E06-REQ-27) | S1 (fonte); a leitura das duas fontes vive no relatório mensal de E05 |

## Invariants

- **INV-1 — Leitura isolada:** Um cliente shall ler somente as próprias linhas.
- **INV-2 — Escrita isolada:** Um cliente shall escrever somente as próprias linhas.
- **INV-3 — Sem acesso cruzado:** Nenhum cliente shall aceder a dados de outro cliente.
- **INV-4 — Autoridade do admin:** IF um utilizador sem papel de administrador tentar abrir o painel do admin, THEN o sistema shall negar o acesso e registar a tentativa.
- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface em português, inglês ou espanhol conforme a escolha do utilizador.
- **INV-7 — Traduções revistas:** As traduções da interface shall ser mantidas no código e revistas.
- **INV-9 — Expurgo sem pagamento:** IF um cadastro estiver sem pagamento confirmado 90 dias após a data do cadastro, THEN o sistema shall excluir esse cadastro do banco.

## Done when

- Um cliente sem pedido cria a conta, abre a aba «Falar com Suporte», cria uma conversa de dúvida sem referência e a mensagem fica gravada com autor e hora, sem sair da plataforma (E06-REQ-01..10, E06-REQ-23).
- Um cliente com pedido atrasado cria uma conversa do tipo «Reclamação» referenciando o pedido; a etiqueta aparece nos dois painéis, o estado do pedido não muda e a conversa conta no OKR-5 do mês da reclamação (E06-REQ-05, E06-REQ-24, E06-REQ-27).
- O admin vê «Suporte» no grupo «Fora do pedido» com a contagem de novas, responde, encerra e o cliente reabre ao responder de volta (E06-REQ-11..17).
- A leitura e a escrita ficam isoladas: lista por política de dono, escrita só por RPC, tentativa cruzada ou sem autoridade registada em `acessos_negados` (INV-1..INV-4).
- Uma conversa de cadastro expurgado é apagada com o cadastro; um pedido referenciado expurgado deixa a conversa na conta, sem a referência (INV-9, E06-REQ-25).
- Toda a superfície de suporte fala as três línguas de `lib/i18n` (INV-6, INV-7, E06-REQ-26).

## Boundaries

- Non-goal: sem anexos nas mensagens.
- Non-goal: sem aviso por WhatsApp nem por e-mail — os avisos são os selos e a contagem dentro da plataforma (E06-REQ-23).
- Non-goal: nenhuma mensagem de suporte muda o estado do pedido referenciado (E06-REQ-24).
- Non-goal: sem chat em tempo real — a conversa é assíncrona, lida quando cada lado entra.
- Touch point: trilha do admin de E05 — o grupo «Fora do pedido», onde entra «Suporte»; owner: epic-e05-operar-o-pedido.
- Touch point: expurgo de E01 (AD-16) — apaga as conversas do cadastro expurgado pela função agendada; owner: epic-e01-entrar-e-pagar.
- Touch point: n8n — nada; decisão E06-OQ-3, nenhum fluxo de suporte sai da plataforma.
- Touch point: `lib/i18n` — o espaço `suporte.*` nasce nos três ficheiros; fundação de E01.

## References

- parent — _bmad-output/prd-plataforma-pedidos-blueprint/prd-plataforma-pedidos-blueprint.md, section Capabilities Matrix (CAP-10), Epic map
- prd — _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md
- architecture — _bmad-output/plataforma-pedidos/tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/ux-epic-e06-falar-com-suporte.md
- ux — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e06-falar-com-suporte/EXPERIENCE.md

## Notes

- Decision: 2026-12-13 — épico adotado verbatim do `Chunky story slice map` do PRD de E06: duas histórias, S1 «A conversa do cliente» primeiro e S2 «A caixa de entrada do admin» depois, com a cobertura de requisitos copiada da matriz de cobertura do PRD, sem re-slicing.
- Decision: 2026-12-13 — E06 depende de E01 (conta, painel do cliente e modelo de pedido) e corre em paralelo com E05, sem depender dele; a entrada «Suporte» na trilha de E05 é uma linha de navegação, e as RPCs funcionam sem ela.
- Decision: 2026-12-13 — CAP-10 entrou na Capabilities Matrix do pai com «OKRs Moved: OKR-5» (fonte de plataforma do denominador, E06-REQ-27); a linha do OKR-5 no pai ficou como estava.
- Open question: E06-OQ-7 — fechado nesta adoção: entrada no epic map, no `tickets.toml` e ticket próprio criados; fatiamento em duas histórias feito.
- Decision: 2026-12-14 — épico refinado: as duas histórias ficaram com requisitos em EARS, `Verify:` e tabela de verificação, e `refined: true`. A S1 traz a migração de suporte, as duas tabelas, as três RPCs do cliente, as duas vistas e a fonte do OKR-5; a S2 traz as duas RPCs do admin, a contagem quente da trilha e o encerrar. A ordem da `tickets.toml` é a ordem de build.
- Deferred: SP-E06-1 — três linhas do `arch-spine` ficam atrás do `arch-epic` de E06 (a linha «Suporte em plataforma» da secção de dados, a linha do épico no mapa e a AD-17, cujo denominador de OKR-5 lê também `app.conversas`); nenhuma contradiz uma decisão, são adições para o Winston na revisão seguinte.
