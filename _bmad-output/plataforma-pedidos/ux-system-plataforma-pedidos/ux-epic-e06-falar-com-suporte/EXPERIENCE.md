---
name: "UX do Epic E06 — Falar com suporte"
description: "Comportamento da aba do cliente e da caixa de entrada do admin: a lista de conversas, a criação com tipo e referência opcional, o fio de mensagens com autor e hora, os selos de nova por lado, o encerrar sem excluir e a reabertura ao responder."
status: final
updated: "2026-12-13"
sources:
  - "../../tickets/epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md"
  - "../../tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md"
  - "../DESIGN.md"
  - "../EXPERIENCE.md"
  - "../ux-epic-e01-entrar-e-pagar/EXPERIENCE.md"
  - "../ux-epic-e05-operar-o-pedido/EXPERIENCE.md"
  - "../../../../doc/mesa-design-system.html"
---

# UX do Epic E06 — Falar com suporte

Este documento cobre **só o que o E06 acrescenta** ao [sistema](../EXPERIENCE.md). Tokens, tipografia e a anatomia das peças vêm do [`DESIGN.md`](../DESIGN.md) e não se repetem aqui. Em conflito entre prova, este documento e o `ux-system`, o par `DESIGN.md` + `EXPERIENCE.md` do sistema vence.

Requisitos citados do [PRD de E06](../../tickets/epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte/prd-epic-e06-falar-com-suporte.md): **E06-REQ-01** a **E06-REQ-17** (as duas superfícies) e **E06-REQ-23** a **E06-REQ-26** (fronteiras); e do [arch-epic de E06](../../tickets/epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte/arch-epic-e06-falar-com-suporte.md): **AD-37** a **AD-43**. Requisitos de isolamento e autoridade (**E06-REQ-18** a **E06-REQ-22**) não têm tela: vivem nas RPCs e políticas; a interface mostra só a consequência — página neutra e recusa sem dados alheios.

## Information Architecture

| Superfície | Rota | Sessão | Regra |
|---|---|---|---|
| Falar com Suporte (lista) | `/suporte` | cliente | Lista as conversas da conta com assunto, tipo, estado, referência e última mensagem; botão "Nova conversa" |
| Fio da conversa (cliente) | `/suporte/{id}` | cliente | Todas as mensagens em ordem, com autor e hora; responder. Abrir marca lida para o cliente (E06-REQ-10) |
| Suporte (caixa de entrada) | `/admin/suporte` | admin | Lista todas as conversas com cliente, assunto, tipo, referência e última mensagem; contagem quente na trilha (E06-REQ-12) |
| Fio da conversa (admin) | painel lateral em `/admin/suporte`; rota própria `/admin/suporte/{id}` em telas estreitas | admin | O mesmo fio; responder (E06-REQ-15) e encerrar (E06-REQ-16). Abrir marca lida para o admin |

**A aba do cliente.** O chrome do Espaço do autor, que o [E01](../ux-epic-e01-entrar-e-pagar/EXPERIENCE.md) desenha sem menu, ganha uma linha de abas depois do login: `Meus pedidos · Falar com Suporte`. O nome no chrome continua a abrir `/perfil`. As abas são o mesmo `nav` nas duas rotas, com `aria-current="page"` na ativa; quem não tem sessão nunca as vê (o destino guardado devolve à `/entrar`).

**A entrada do admin.** «Suporte» entra no grupo «Fora do pedido» da trilha de E05, ao lado de Consultas, Catálogo e Relatório do mês — o grupo passa a ter quatro itens. A contagem do Suporte é quente: vermelho de texto, `role="status"`, o número de conversas com mensagem nova do cliente (`app.suporte_contagens`, E06-REQ-12). A de Consultas continua neutra. Nenhum dos dois números sai da vista de pedidos; a fila não muda de contagem.

**O tom herda Consultas.** A caixa de entrada não se parece com a fila: não tem valor, Pix, comprovante nem pílula de etapa. O aviso do topo diz uma vez: conversa não é venda nem etapa de pedido. O estado da conversa nunca muda o estado de um pedido referenciado (E06-REQ-24), e nada na tela promete aviso por WhatsApp ou e-mail — a plataforma é o único aviso (E06-REQ-23).

## Component Patterns

### `suporte-lista` — a lista dos dois lados

Lista de folhas (`{components.ficha}`), ordenada por `ultima_mensagem_em` desc — a conversa que falou por último vem primeiro, nos dois painéis. Cada folha mostra:

- **Assunto** em Fraunces, uma linha, sem truncar a menos de 40 carateres.
- **Pílula de tipo** (`etiqueta-tipo`): `Ajuda`, `Dúvida` ou `Reclamação`, em mono, a mesma família da etiqueta CONSULTA.
- **Estado** em mono: `aberta` ou `encerrada · 11/12` (a data do encerramento; a conversa encerrada nunca some da lista).
- **Referência**: `pedido 12` em mono, ou nada quando a conversa não referencia pedido — a ausência não vira "sem pedido" repetido em cada linha; o campo fica vazio.
- **Última mensagem** truncada a uma linha, com autor e `<time>` em mono.
- **Selo de nova** (`selo-nova`), por lado: o cliente vê "resposta nova" quando `nova_para_cliente`; o admin vê o dot quente quando `nova_para_admin`. O selo é do lado que tem de ler — o que o admin vê não muda o que o cliente vê (AD-40).

No admin, a folha abre com o nome do cliente no topo; no cliente, com o assunto. A linha inteira é o alvo (mínimo 44 px) e recebe foco.

### `etiqueta-tipo` — a pílula dos três tipos

`{components.tag}` em mono: filete de 1 px, raio 1 px, caixa alta por CSS — as palavras são sempre Ajuda, Dúvida, Reclamação. Ajuda e Dúvida usam filete `--rule-2` e texto `--ink-2`. Reclamação usa a variante quente do `tag` (filete e texto `--signal-text`): a única cor que a etiqueta pode levar é a que o sistema já tem, porque a reclamação é a fonte da plataforma no OKR-5 (AD-43) e o admin precisa de a achar na lista. Nenhuma cor nova nasce; a pílula repete-se na lista e no fio, nos dois painéis (E06-REQ-05).

### `fio` — o fio de mensagens

Uma folha com as mensagens em ordem, do início ao fim. Cada mensagem é um bloco:

- Cabeçalho em mono: nome do autor, lado (`Cliente` / `Equipe`) e `<time datetime>` com data e hora — autor e hora são obrigatórios (E06-REQ-08, E06-REQ-14).
- Texto em Fraunces, 16 px, sem truncar — a conversa lê-se inteira, como as 22 respostas no papel de E05.
- O lado da equipe leva filete esquerdo de tinta (2 px, `--ink`); o do cliente fica sem filete. Não há bolhas, balões nem alinhamento oposto: é uma prova, não um chat.

**Encerrada mantém o histórico.** O estado `encerrada` aparece como tag mono junto ao assunto e a frase "A editora encerrou esta conversa em {data}." no fio. Nenhuma mensagem sai, nenhum bloco colapsa (E06-REQ-16). Do lado do admin, a nota completa: "Responder reabre a conversa e conta de novo como nova." O cliente pode responder; a resposta reabre (E06-REQ-17).

### `nova-conversa` — o formulário da primeira mensagem

Um passo na própria coluna do cliente, não um dialog: "Nova conversa" troca a lista pelo formulário e "Cancelar" devolve. Quatro campos:

1. **Assunto** — obrigatório, até 120 carateres. Erro: "Dê um assunto à conversa."
2. **Tipo** — três botões de rádio com as palavras exatas: Ajuda, Dúvida, Reclamação. A reclamação vem marcada por omissão? Não: nenhuma vem marcada; o erro "Escolha o tipo da conversa." aparece só depois da interação (`:user-invalid`, nunca ao carregar).
3. **Pedido para referenciar** — `<select>` opcional com os pedidos da conta. Sem pedidos, o campo mostra "sem pedido para referenciar" e fica desabilitado — a conversa nunca é travada por isso. Com pedidos, a primeira opção é "Nenhum pedido".
4. **Primeira mensagem** — `textarea`, obrigatória, até 10 000 carateres, com a contagem restante em mono. Erro: "Escreva a primeira mensagem."

O botão primário "Enviar" desabilita durante o envio ("A enviar…"). A RPC recusar, o texto digitado permanece e o erro sobe em `role="alert"`: "Não conseguimos abrir a conversa. Sua mensagem continua aqui; tente outra vez." Nunca se mostra "enviada" sem a RPC responder.

### `responder` — o compositor dos dois lados

Um `textarea` e um botão primário na base do fio. Do cliente: "Responder". Do admin: "Responder" mais o botão quieto "Encerrar conversa" ao lado. As regras são as mesmas: texto obrigatório, alvo de 44 px, envio desabilita com "A enviar…", falha mantém o texto. A resposta de qualquer lado reabre conversa encerrada — não existe botão "reabrir"; a reabertura é interna ao enviar (AD-41).

### `encerrar-dialog` — fechar sem excluir

`<dialog>` nativo de um nível: "Encerrar a conversa de {cliente}?" com o corpo "A conversa fica marcada como encerrada. O histórico continua guardado e visível; se o cliente responder, ela reabre." Cancelar à esquerda; "Encerrar conversa" grava e a lista mostra `encerrada · {data}`. Encerrar duas vezes não faz nada de novo (idempotente). O foco volta ao botão que abriu.

### `selo-nova` — o selo que abre e apaga

`{components.status}` com dot e texto: "resposta nova" para o cliente, dot quente na folha do admin. A contagem da trilha é `role="status"`: quando muda, o admin ouve "2 conversas novas". Abrir a conversa marca lida para o lado que abriu — o selo apaga ao voltar à lista, sem apagar o do outro lado (E06-REQ-10, AD-40).

## State Patterns

| Superfície | Carregando | Vazio | Erro de ação | Erro do sistema | Sem rede | Permissão |
|---|---|---|---|---|---|---|
| Lista do cliente | Esqueleto de 3 folhas | "Sem conversas. Quando escrever para a editora, a conversa aparece aqui." (E06-UJ-1) | — | "Não conseguimos ler suas conversas. Tente outra vez." | A última leitura fica com "desatualizada às 09:12" | Página neutra; sem sessão vai à `/entrar` com destino guardado |
| Fio do cliente | Cabeçalho e mensagens juntos, sem salto | Não existe: nunca há conversa sem primeira mensagem | Resposta recusada mantém o texto | "Não conseguimos abrir esta conversa. Tente outra vez." | Mantém o que estava | Conversa alheia: 404 neutro, sem dados; a tentativa fica registada (E06-REQ-19) |
| Nova conversa | Campos vazios, botão ativo | — | Erro no campo, ligado por `aria-describedby`, primeiro campo com foco | "Não conseguimos abrir a conversa. Sua mensagem continua aqui; tente outra vez." | "Sem conexão. Sua mensagem continua aqui." | — |
| Lista do admin | Esqueleto de 6 folhas | "Nenhuma conversa. Quando um cliente escrever, aparece aqui." | — | "Não conseguimos ler as conversas. Tente outra vez." | "desatualizada às 09:12" | Página neutra sem dados; a tentativa fica registada (INV-4) |
| Fio do admin | Cabeçalho e mensagens juntos | Não existe | Encerrar idempotente não avisa; resposta recusada mantém o texto | "Não conseguimos abrir esta conversa. Tente outra vez." | Mantém o que estava | Conversa inexistente: 404 neutro; `nao_admin` = página neutra com registo |

**Storyboard S — abrir uma conversa com resposta nova (cliente).** `S0` a folha mostra "resposta nova" · `S1` abre o fio; as mensagens da equipe entram com o resto, sem salto · `S2` a RPC marca lida; ao voltar, a folha já não tem selo — e o selo do admin continua intacto do outro lado · `S3` ela responde; a conversa segue aberta. Com `prefers-reduced-motion`, os passos aparecem direto.

**O que nunca acontece.** A lista não separa "encerradas" noutra aba — encerrada continua na lista, no seu lugar por data. O fio não esconde mensagens por paginar a prova: as RPCs devolvem o conjunto completo. Nenhum ecrã de suporte cita WhatsApp, e-mail ou cronómetro; a resposta chega quando o cliente entra, e a tela não promete hora.

## Accessibility Floor

| Requisito | Como se cumpre |
|---|---|
| Contraste | herdado do sistema: a pílula de Reclamação usa `--signal-text` (6,28:1) e nunca é a única informação — a palavra está escrita, não só colorida |
| Teclado | a folha inteira é alvo e recebe foco; Enter abre o fio; Esc fecha o dialog e devolve o foco ao botão; a trilha é um `<nav>` com `aria-current` |
| Abas do cliente | `<nav>` com lista de links; "Falar com Suporte" tem `aria-current="page"` quando ativa; o nome acessível não muda com o selo — o selo é texto na folha, não no link |
| Leitor de tela | a contagem quente da trilha é `role="status"`; o selo "resposta nova" é texto lido como tal; cada mensagem do fio lê "autor, lado, data e hora" no cabeçalho antes do texto; `<time datetime>` em toda hora |
| Formulário | rótulos visíveis com `for`/`id`; erros em `role="alert"` ligados por `aria-describedby`; o `select` de pedido diz "opcional" no rótulo; `:user-invalid` só depois da interação |
| Foco | ao abrir o formulário, foco no título "Nova conversa"; ao abrir o fio, no cabeçalho da conversa; ao fechar dialog, no invocador |
| Alvos | folha e compositor ≥ 44 px; o botão "Encerrar" é quieto (36 px) mas com espaçamento que garante 24 px de alvo |
| Zoom 200% | uma coluna no cliente; no admin, o fio empilha sob a lista antes de cortar (o painel lateral vira rota própria a 860 px) |
| Movimento | só fade de 180 ms na troca lista/fio; nada de animação essencial para entender estado |
| Idioma | todas as strings de `suporte.*` nos três ficheiros de `lib/i18n` (E06-REQ-26); nenhuma frase nasce solta no código |
