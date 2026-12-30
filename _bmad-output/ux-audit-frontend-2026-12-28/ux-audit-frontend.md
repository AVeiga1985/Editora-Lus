---
title: "Auditoria de UX do frontend da Editora LUS"
template: ux-audit
status: final
created: "2026-12-28"
updated: "2026-12-28"
sources:
  - ../../app/
  - ../../components/
  - ../../e2e/
  - ../../doc/mesa-design-system.html
  - ../plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md
  - ../plataforma-pedidos/ux-system-plataforma-pedidos/EXPERIENCE.md
  - ../plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md
---

# Auditoria de UX do frontend da Editora LUS

## Índice

- [Placar](#placar)
- [Escopo e evidência](#escopo-e-evidência)
- [Usabilidade](#usabilidade)
- [Hierarquia visual](#hierarquia-visual)
- [Estados e casos-limite](#estados-e-casos-limite)
- [Acessibilidade e teclado](#acessibilidade-e-teclado)
- [Responsividade e consistência](#responsividade-e-consistência)
- [Backlog](#backlog)

## Placar

**Global · Friction.** Priorizar a recuperação da leitura EPUB, depois a continuidade da conversa no suporte e o retorno visual durante a abertura do painel.

| Dimensão | Nota | Evidência |
|---|---|---|
| Usabilidade | Friction | A conversa selecionada desaparece da interface estreita. |
| Hierarquia visual | Adequate | O cabeçalho do leitor usa escala, tipografia e filete do MESA. Avaliação estrutural. |
| Estados e casos-limite | Friction | Falha de renderização do EPUB tem alerta sem recuperação no componente. |
| Acessibilidade e teclado | Friction | Carregamento inicial do painel sem mensagem e paginação acionável antes de estar pronta. |
| Responsividade | Friction | A condição de largura oculta uma tarefa em andamento. |
| Consistência | Adequate | A linguagem visual é partilhada, com divergência no mínimo do botão do briefing. |

## Escopo e evidência

Revisão estática do checkout `73e5d07`, com amostragem da entrada, consulta, pedido, briefing, livro público e privado, suporte e painel administrativo. O MESA é a referência de design. Este recorte amplia a [auditoria do E01](../plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/ux-audit-no-frontend/ux-audit-no-frontend.md) e mantém o registo anterior disponível.

Verificações unitárias de consulta, leitor público e visualizador PDF passaram (52 testes). A suíte da caixa de entrada administrativa parou durante a importação de `server-only`. A revisão não incluiu sessão autenticada em navegador, medição de contraste, execução de ponta a ponta ou validação formal WCAG. As verificações do backlog indicam os cenários de navegador a executar.

## Usabilidade

A [página inicial](../../app/page.tsx#L150) oferece entrada no fluxo. O [pedido criado](../../components/compor/pedido-criado.tsx#L23) recebe os dados do QR e o [painel do pedido](../../components/pedido/painel.tsx#L343) apresenta confirmação antes do aviso. A [consulta](../../components/consulta/consulta.tsx#L115) gere o foco no recibo e no alerta. Os pontos da auditoria anterior correspondentes já têm implementação no código.

## Hierarquia visual

O [leitor público](../../components/livro/leitor-publico.tsx#L180) usa o título serifado como entrada, separa metadados em mono e agrupa os formatos junto ao leitor. A composição corresponde aos papéis tipográficos e aos filetes do [MESA](../plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md#L126). A avaliação de densidade, contraste e aparência em tema escuro depende de inspeção renderizada.

## Estados e casos-limite

| Superfície | Cobertura observada | Caso a validar |
|---|---|---|
| Consulta | Foco explícito em recibo e erro; repetição após falhas de rede confirmada em testes unitários (`components/consulta/consulta.test.tsx`) | Validado (2026-12-29) |
| Briefing | Eventos online/offline e aviso no ecrã | Reconexão durante envio |
| Livro público | Ausência de formatos, download PDF e repetição da transferência EPUB | Renderização EPUB após transferência, ficheiro inválido e primeiro carregamento |
| Suporte administrativo | Lista, seleção e indicação para escolher uma conversa | Seleção existente em janela estreita |
| Painel | Guarda de acesso e fallback ocupado | Espera prolongada e anúncio de carregamento |

## Acessibilidade e teclado

O [layout raiz](../../app/layout.tsx#L95) define o idioma do documento e inclui salto para o conteúdo. No EPUB, a paginação precisa refletir o estado de preparação. No painel, o carregamento precisa de mensagem visível e anunciável. O briefing tem uma divergência no mínimo de alvo definido pelo projeto, detalhada no backlog.

## Responsividade e consistência

O suporte quebra entre vista de lista e detalhe a 1080 px. As tabelas do [catálogo](../../components/admin/catalogo.tsx#L402) e dos [administradores](../../components/admin/administradores.tsx#L212) têm contentor com rolagem horizontal. A visibilidade das ações e o acesso por teclado a 390 px ficam por medir.

## Backlog

### 1. Recuperar a leitura em EPUB

**Alta** · `components/livro/leitor-epub.tsx:44–60, 79–109 e components/livro/leitor-publico.tsx:145–174`

Se a renderização falhar depois de o ficheiro chegar, o leitor partilhado mostra um alerta sem ação de recuperação. Durante a preparação, os botões de página já estão ativos e podem não produzir efeito.

**Correção.** Anunciar a preparação, desativar a paginação até à primeira página e disponibilizar nova tentativa e acesso ao download nos leitores público e privado.

**Verificação.** Testar um EPUB único com importação lenta e uma falha em display(). Verificar recuperação por teclado e acesso ao ficheiro.

### 2. Manter a conversa aberta ao redimensionar

**Alta** · `components/admin/suporte-inbox.tsx:195–228`

A URL ?conversa= mantém a seleção, mas o painel que mostra o fio fica oculto abaixo de 1080 px. Quem estreita a janela ou abre a mesma URL num ecrã pequeno volta a ver só a lista.

**Correção.** Apresentar a conversa selecionada também em largura estreita, com regresso à lista e foco no título. Preservar a composição lado a lado em largura suficiente.

**Verificação.** Abrir a mesma URL a 390, 1079, 1080 e 1440 px e redimensionar com uma conversa aberta. Confirmar que o fio continua acessível.

### 3. Mostrar o carregamento do painel

**Média** · `app/admin/layout.tsx:42–46`

Enquanto a guarda carrega, o fallback ocupa o ecrã inteiro com aria-busy, mas fica visualmente vazio e sem mensagem de estado.

**Correção.** Mostrar uma indicação traduzida de carregamento com semântica de estado e a moldura visual do painel.

**Verificação.** Atrasar a guarda e confirmar indicação visual e anúncio. Validar transições para sessão válida e redirecionamento.

### 4. Alinhar a ação do briefing ao MESA

**Média** · `components/briefing/briefing.tsx:543 e DESIGN.md:176`

O botão personalizado tem altura mínima de 36 px, abaixo dos 44 px definidos no MESA. A altura efetiva não foi medida no navegador.

**Correção.** Aplicar o componente de botão do MESA ou o mesmo mínimo de 44 px, preservando o foco visível.

**Verificação.** Medir o alvo a 390 px com texto em PT, EN e ES. Confirmar foco visível por teclado.

## Code Review

### 2026-12-28

**Code review complete.** 1 `decision-needed` (resolvido como Opção 1), 6 `patch`, 0 `defer`, 0 rejected.

- [x] [Review][Decision] Texto de carregamento hardcoded em pt-PT (`"A verificar sessão…"`) sem usar `@/lib/i18n` e reutilizado em páginas de dados — Opção 1 aplicada: adicionadas chaves `admin.carregando.sessao` e `admin.carregando.conteudo` em `lib/i18n/{pt,en,es}.ts` e prop `mensagem` opcional em `EstadoCarregandoAdmin`. [app/admin/layout.tsx:10]
- [x] [Review][Patch] Exportação nomeada inválida `EstadoCarregandoAdmin` em `app/admin/layout.tsx` movida para `components/admin/estado-carregando.tsx` [app/admin/layout.tsx:29-40]
- [x] [Review][Patch] Conflito de classes Tailwind `max-w-[1280px]` vs `max-w-[1120px]` resolvido com prop `maxWidth` em `EstadoCarregandoAdmin` [app/admin/relatorio/page.tsx:18]
- [x] [Review][Patch] Testes unitários adicionados para `AdminLayout`, `AdminGuard` e `EstadoCarregandoAdmin` [app/admin/layout.test.tsx:1]
- [x] [Review][Patch] Rotas irmãs `app/admin/pedido/[id]/page.tsx` e `app/admin/primeiro-acesso/page.tsx` atualizadas para usar `EstadoCarregandoAdmin` [app/admin/pedido/[id]/page.tsx:24]
- [x] [Review][Patch] Atributos `id="conteudo"` e `tabIndex={-1}` adicionados ao `<main>` de `EstadoCarregandoAdmin` [components/admin/estado-carregando.tsx:17]
- [x] [Review][Patch] Marcação `<main>` duplicada em `CarregandoPainel` substituída por `<EstadoCarregandoAdmin />` [app/admin/layout.tsx:22]
