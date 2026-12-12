---
id: 1
type: story
title: "A conta e a base"
parent: epic-e01-entrar-e-pagar
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, E01-REQ-05, E01-REQ-06, E01-REQ-07, E01-REQ-08, E01-REQ-09, E01-REQ-25, E01-REQ-26, E01-REQ-27, E01-REQ-28, E01-REQ-29, E01-REQ-30, E01-REQ-31, E01-REQ-32, E01-REQ-33, E01-REQ-34, E01-REQ-35, E01-REQ-43, E01-REQ-44, E01-REQ-45, E01-REQ-46, E01-REQ-47, E01-REQ-48, E01-REQ-49, E01-REQ-50]
okrs: [OKR-4]
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5, INV-6, INV-7, INV-8, INV-9]
context: [_bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md, _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md]
after: []
refined: true
hitl: false
risk: high
---

# A conta e a base

## Description

O cliente autor cria conta ou entra, escolhe a língua e retoma o pedido pendente; a base que os outros épicos herdam — migração, RLS, papel de admin, catálogo de textos e expurgo aos 90 dias — nasce com esta história.

É a primeira história do produto: o repositório não tem aplicação, e a base que o arch-spine desenhou (tabelas, políticas, funções agendadas, semente e o catálogo de textos) entra junto com a única coisa que a prova de ponta a ponta consegue mostrar, a conta. Sem ela nem a S2 nem a S3 têm onde pousar dados nem como saber quem é o cliente.

## Requirements

- **E01-REQ-01 — Cadastro na entrada:** WHEN um visitante submete nome, e-mail e senha em `/entrar`, o sistema shall criar a conta e mostrar a composição abaixo, sem criar pedido.
- **E01-REQ-02 — E-mail já usado:** IF o e-mail já pertence a uma conta, THEN o sistema shall manter o formulário e pedir a senha com o foco nesse campo.
- **E01-REQ-03 — Google indisponível:** WHILE não existir credencial Google OAuth, o sistema shall desabilitar o botão Google com «indisponível por enquanto» e abrir nenhuma janela.
- **E01-REQ-04 — Recuperação adiada:** WHILE não houver provedor de e-mail, o sistema shall responder a «esqueci a senha» que o recurso está indisponível.
- **E01-REQ-05 — Destino guardado:** WHEN um visitante abre uma rota protegida sem sessão, o sistema shall levá-lo a `/entrar` e devolvê-lo à mesma rota depois do login.
- **E01-REQ-06 — Login obrigatório:** O sistema shall exigir login antes de mostrar um pedido a quem abrir o endereço recebido por WhatsApp.
- **E01-REQ-07 — Endereço sem credencial:** O sistema shall nunca iniciar sessão a partir de um endereço.
- **E01-REQ-08 — Retomar:** WHEN um cliente autenticado abre `/entrar`, o sistema shall mostrar o pedido pendente se existir e a composição caso contrário.
- **E01-REQ-09 — Sair:** WHEN o cliente carrega em «Sair», o sistema shall encerrar a sessão e voltar à entrada.

- **E01-REQ-25 — Leitura isolada:** O sistema shall deixar cada cliente ler apenas as linhas da sua própria conta.
- **E01-REQ-26 — Escrita isolada:** O sistema shall recusar qualquer escrita de cliente em linhas de outra conta.
- **E01-REQ-27 — Escrita por RPC:** O sistema shall aceitar escritas do cliente apenas por funções do servidor que validem dono e estado atual.
- **E01-REQ-28 — Painel do admin:** IF um utilizador sem linha de admin ativa abrir o painel, THEN o sistema shall negar o acesso e registar a tentativa.
- **E01-REQ-29 — Admin semeado:** O sistema shall semear um administrador ativo a partir de `ADMIN_INITIAL_EMAIL` e `ADMIN_INITIAL_PASSWORD` do `.env.local`.

- **E01-REQ-30 — Três idiomas:** O sistema shall apresentar todos os textos de interface em português, inglês ou espanhol, conforme a língua escolhida.
- **E01-REQ-31 — Textos no código:** O sistema shall ler todos os textos de interface do catálogo em código e nunca de uma tradução em tempo de pedido.
- **E01-REQ-32 — Idioma guardado:** WHEN um cliente autenticado escolhe a língua, o sistema shall gravá-la no perfil e aplicá-la na página seguinte.

- **E01-REQ-33 — Expurgo aos 90 dias:** IF um perfil tiver 90 dias e nenhum pedido com pagamento confirmado, THEN a tarefa diária shall apagar esse perfil.
- **E01-REQ-34 — Pagamento confirmado sobrevive:** O sistema shall nunca apagar um perfil com um pedido de pagamento confirmado.
- **E01-REQ-35 — Expurgo silencioso:** WHEN um cliente expurgado tentar entrar, o sistema shall responder «Não encontramos um pedido em análise. Crie outro quando quiser.»
- **E01-REQ-54 — Comprovante sem expurgo:** WHILE um pedido tem pagamento confirmado, o sistema shall recusar toda a escrita em `comprovantes` desse pedido.

## Invariants & Boundaries

- **INV-1 — Leitura isolada:** Um cliente shall ler somente as próprias linhas.
- **INV-2 — Escrita isolada:** Um cliente shall escrever somente as próprias linhas.
- **INV-3 — Sem acesso cruzado:** Nenhum cliente shall aceder a dados de outro cliente.
- **INV-4 — Autoridade do admin:** IF um utilizador sem papel de administrador tentar abrir o painel do admin, THEN o sistema shall negar o acesso e registar a tentativa.
- **INV-5 — Sem tradução em pedido:** O sistema shall não traduzir textos durante cada pedido.
- **INV-6 — Interface trilíngue:** O sistema shall apresentar toda a interface em português, inglês ou espanhol conforme a escolha do utilizador.
- **INV-7 — Traduções revistas:** As traduções da interface shall ser mantidas no código e revistas.
- **INV-8 — Pagamento confirmado sobrevive:** Um cadastro com pagamento confirmado shall nunca ser expurgado.
- **INV-9 — Expurgo sem pagamento:** IF um cadastro estiver sem pagamento confirmado 90 dias após a data do cadastro, THEN o sistema shall excluir esse cadastro do banco.
- **Decisão vinculativa — AD-18:** o esquema nasce só de `supabase/migrations/`, aplicado por `supabase db reset` e `supabase db push`; nada se cria ou altera no dashboard.
- **Decisão vinculativa — AD-5:** três famílias de política (dono, admin por `app.e_admin()`, serviço) em todas as tabelas com dados de cliente; o anónimo não lê linhas.
- **Decisão vinculativa — AD-13:** os textos vivem em `lib/i18n`, em três catálogos com as mesmas chaves; os épicos seguintes acrescentam chaves, nunca estruturas.
- **Não muda:** a criação do livro é o preço base e não uma linha de `servicos` (AD-19); esta história semeia o catálogo e não tem ecrã que o mostre.
- **Fora do âmbito:** composição, criação do pedido, Pix e cancelamento (S2); a consulta (S3); troca de senha, perfil e gestão de administradores (E05).
- **Touch point:** troca da senha provisória do admin — a rota `/admin/primeiro-acesso` existe aqui só para negar e registar; a tela é de E05.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01 | Visitante submete nome, e-mail e senha novos em `/entrar` | Conta criada, composição aparece abaixo e nenhuma linha nasce em `pedidos` | E2E Playwright |
| E01-REQ-02 | Submeter o e-mail de uma conta que já existe | Formulário mantém os dados, foco na senha e caminho «Entrar» | Teste de componente |
| E01-REQ-03 | `/entrar` sem credencial Google no ambiente | Botão Google desabilitado com «indisponível por enquanto», nenhuma janela abre | Teste de componente |
| E01-REQ-04 | Carregar em «esqueci a senha» sem provedor de e-mail | Aviso de recurso indisponível, nenhum e-mail enviado | E2E |
| E01-REQ-05 | Abrir `/pedido/{id}` sem sessão, entrar e voltar | A pessoa aterra em `/pedido/{id}`, não na lista | E2E |
| E01-REQ-06 e E01-REQ-07 | Abrir o endereço recebido por WhatsApp sem sessão | Pede entrada, mostra o pedido só depois e nenhum cookie de sessão nasce do endereço | E2E + inspeção de cookies |
| E01-REQ-08 | Cliente autenticado com e sem pedido pendente abre `/entrar` | Com pedido vai a `/pedido/{id}`; sem pedido, fica na composição | E2E |
| E01-REQ-09 | Carregar em «Sair» | Sessão terminada e entrada mostrada | E2E |
| E01-REQ-25, E01-REQ-26 e E01-REQ-27 | Dois clientes e um admin na suíte; um cliente lê e escreve a linha do outro | Cada um lê só as suas, a escrita cruzada é recusada e o admin lê todas | `supabase/tests/rls.test.sql` |
| E01-REQ-28 | Cliente sem papel de admin abre `/admin` | Acesso negado e uma linha nova em `acessos_negados` | Teste de integração |
| E01-REQ-29 | `supabase db reset` com `.env.local` preenchido | Uma linha ativa em `admins` com o e-mail semeado, e o login dessa conta funciona | `supabase db reset` |
| E01-REQ-30, E01-REQ-31 e E01-REQ-32 | Trocar de bandeira nas três línguas, com e sem sessão | Interface muda de língua, `profiles.idioma` grava a escolha e nenhum pedido de tradução aparece na rede | E2E + inspeção de rede |
| E01-REQ-33 e E01-REQ-34 | Perfis com 89 e 90 dias, com e sem `pagamento_confirmado_em` | O de 90 dias sem pagamento desaparece; os outros três ficam | Função agendada chamada à mão na base local |
| E01-REQ-54 | Cliente tenta anexar outro comprovante a um pedido com pagamento confirmado | A política de `comprovantes` recusa a escrita e o anexo original fica | Teste de RLS negativa |
| E01-REQ-35 | Entrar com o e-mail do cliente expurgado | «Não encontramos um pedido em análise. Crie outro quando quiser.» e conta nova com o mesmo e-mail | E2E |
**Verify:** Um cliente novo cria conta em `/entrar` e vê a composição vazia, troca de língua e é recusado no painel do admin; o admin semeado pelo `.env.local` entra; um cadastro com 90 dias sem pagamento some do banco e outro com pagamento confirmado fica.

## References

- parent — _bmad-output/plataforma-pedidos/tickets/epic-e01-entrar-e-pagar/epic-e01-entrar-e-pagar.md
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/DESIGN.md, sections Tokens e Componentes
- design — _bmad-output/plataforma-pedidos/ux-system-plataforma-pedidos/ux-epic-e01-entrar-e-pagar/EXPERIENCE.md, sections Information Architecture, Component Patterns e Accessibility Floor
- architecture — _bmad-output/plataforma-pedidos/arch-spine-plataforma-pedidos/arch-spine-plataforma-pedidos.md (AD-2, AD-5, AD-6, AD-7, AD-13, AD-16, AD-18)
- architecture — _bmad-output/plataforma-pedidos/arch-epic-e01-entrar-e-pagar/arch-epic-e01-entrar-e-pagar.md, sections Codebase grounding e Data schema and migrations

## Notes

- Assumption (S1-AS-1): a semente grava **onze** linhas vendáveis em `servicos` (dez serviços e o pacote de três plataformas a R$ 247,00) e oito a consultar; a criação do livro é o preço base e não uma linha do catálogo (AD-19). O `arch-epic` de E01 dizia 12 vendáveis: a contagem certa é esta, e o `arch-epic` ficou marcado como desatualizado em 2026-12-13.
- Assumption: o cadastro usa e-mail e senha com confirmação desligada, porque a `E01-REQ-01` mostra a composição na mesma página logo depois de criar a conta.
- Decision: 2026-12-13 — a migração que abre o produto é uma só, por isso cria todas as tabelas do arch-spine, incluindo `pedidos`, `pedido_itens`, `consultas` e `consulta_itens`; as RPCs e os ecrãs chegam nas S2 e S3.
