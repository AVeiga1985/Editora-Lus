/**
 * Catálogo de textos da interface (CAP-8, INV-7, AD-13).
 *
 * Todos os textos nascem aqui, em código, e são revistos: nenhuma tradução
 * acontece em tempo de pedido (INV-5). O `pt` é o original e define a forma —
 * `Textos` deriva dele, por isso uma chave que falte numa das outras duas
 * línguas não compila.
 *
 * As chaves usadas pelas RPCs (`chave_i18n` que vem do SQL) têm de existir
 * aqui com o mesmo nome: `entrar.erro.sessao`, `entrar.erro.nome`,
 * `entrar.erro.telefone`, `entrar.erro.sistema`, `cadastro.sucesso` e
 * `perfil.sucesso`.
 */

export const pt = {
  "site.nome": "Editora LUS",
  "site.rodape": "Editora LUS · Plataforma de pedidos",
  "chrome.espaco": "Espaço do autor",
  "chrome.tema": "Tema escuro",
  "chrome.tema.claro": "Tema claro",
  "chrome.idioma": "Idioma",
  "chrome.idioma.pt": "Português",
  "chrome.idioma.en": "Inglês",
  "chrome.idioma.es": "Espanhol",
  "chrome.sair": "Sair",
  "chrome.perfil": "Meus dados",
  "chrome.senha": "Trocar senha",
  "chrome.inicio": "Início",
  "chrome.pediaLogin": "Entre na sua conta",
  "chrome.tema.rotulo": "Trocar o tema",
  "chrome.tema.sistema": "Sistema",

  "entrar.titulo": "Seu pedido começa aqui",
  "entrar.apoio":
    "Crie a conta para guardar o pedido e acompanhar cada etapa. O pagamento é por Pix e o briefing abre depois que a equipe confirma.",
  "entrar.rotulo": "Editora LUS · pedido de blueprint",
  "entrar.form.legenda": "Criar conta",
  "entrar.form.entrar.legenda": "Entrar na conta",
  "entrar.form.nome": "Nome",
  "entrar.form.sobrenome": "Sobrenome",
  "entrar.form.email": "E-mail",
  "entrar.form.whatsapp": "WhatsApp",
  "entrar.form.whatsapp.nota": "É para este número que enviamos o link do seu pedido.",
  "entrar.form.senha": "Senha",
  "entrar.form.senha.nota": "Pelo menos 8 caracteres.",
  "entrar.form.criar": "Criar conta",
  "entrar.form.criando": "Criando conta…",
  "entrar.form.entrar": "Entrar",
  "entrar.form.entrando": "Entrando…",
  "entrar.form.ou": "ou",
  "entrar.form.google": "Continuar com Google",
  "entrar.form.google.indisponivel": "Indisponível por enquanto — entre por e-mail e senha.",
  "entrar.form.jaTenho": "Já tenho conta",
  "entrar.form.esqueci": "Esqueci minha senha",
  "entrar.form.esqueci.titulo": "Recuperar o acesso",
  "entrar.form.esqueci.pedido":
    "A recuperação de senha por e-mail ainda não está ligada. Se tem um pedido em andamento, fale com a equipe pela página do pedido: a conta é reaberta com uma senha nova.",
  "entrar.form.esqueci.semPedido":
    "Se não há pedido em andamento, crie uma conta nova com outro e-mail: não ficou nada por recuperar.",
  "entrar.form.esqueci.fechar": "Fechar",
  "entrar.form.idioma": "A interface segue a bandeira escolhida.",
  "entrar.erro.nome": "Informe o nome e o sobrenome.",
  "entrar.erro.sobrenome": "Informe o sobrenome.",
  "entrar.erro.email": "Confira o e-mail: falta o formato nome@domínio.",
  "entrar.erro.senha": "A senha precisa de pelo menos 8 caracteres.",
  "entrar.erro.telefone": "Este número não parece um WhatsApp. Confira o DDD e o número.",
  "entrar.erro.telefone.curto": "Faltam dígitos: informe DDD e número. Exemplo: (11) 98765-4321.",
  "entrar.erro.telefone.vazio": "Informe o WhatsApp: é por ele que o link chega.",
  "entrar.erro.email.usado": "Este e-mail já tem conta. Entre com a senha.",
  "entrar.erro.senha.incorreta": "E-mail ou senha não conferem. Tente outra vez.",
  "entrar.erro.email.nao.confirmado": "Confirme o e-mail para entrar.",
  "entrar.erro.limite": "Muitas tentativas seguidas. Espere um minuto e tente outra vez.",
  "entrar.erro.sessao": "Sua sessão terminou. Entre outra vez.",
  "entrar.erro.sistema": "Não conseguimos criar a conta agora. Tente outra vez.",
  "entrar.erro.expurgado": "Não encontramos um pedido em análise. Crie outro quando quiser.",
  "entrar.sucesso.conta": "Conta criada",
  "entrar.seguir": "Continuar",
  "entrar.sucesso.entrou": "Sessão iniciada",

  "cadastro.titulo": "Só mais três dados",
  "cadastro.apoio": "Só mais três dados e o seu espaço abre.",
  "cadastro.form.email.fixo": "Conta Google",
  "cadastro.form.email.naoMuda": "O e-mail da conta não muda aqui.",
  "cadastro.form.continuar": "Continuar",
  "cadastro.form.guardando": "Guardando…",
  "cadastro.erro.sistema": "Não conseguimos guardar seus dados agora. Tente outra vez.",
  "cadastro.sucesso": "Cadastro completo. Seu espaço está aberto.",

  "perfil.titulo": "Meus dados",
  "perfil.apoio":
    "O cadastro é o que aparece nos documentos do seu livro. Corrija aqui o que estiver errado.",
  "perfil.form.email": "E-mail",
  "perfil.form.email.nota": "O e-mail da conta não muda aqui.",
  "perfil.form.idioma": "Língua",
  "perfil.form.guardar": "Guardar alterações",
  "perfil.form.guardando": "Guardando…",
  "perfil.form.semAlteracoes": "Sem alterações para guardar.",
  "perfil.erro.sistema": "Não conseguimos guardar agora. Seus dados continuam na tela.",
  "perfil.sucesso": "Suas alterações foram guardadas.",
  "perfil.voltar": "Voltar",
  "perfil.form.nome": "Nome",
  "perfil.form.sobrenome": "Sobrenome",
  "perfil.form.whatsapp": "WhatsApp",
  "perfil.form.whatsapp.alterar": "Alterar meu WhatsApp",

  "admin.rotulo": "Painel · E05",
  "admin.placeholder.titulo": "O painel chega no próximo épico.",
  "admin.placeholder.apoio":
    "A conta de administrador já está aberta. O painel de pedidos, consultas e catálogo é a história seguinte (E05).",
  "admin.negado": "Esta área é da equipe. Entre com uma conta de administrador.",

  "compor.titulo": "O que entra no seu livro",
  "compor.apoio": "Escolha a criação do livro, os serviços, ou os dois. Sem serviços também vale.",
  "compor.grupo": "Criação do livro e serviços complementares",
  "compor.base": "Criação do livro",
  "compor.base.nota":
    "As 22 perguntas, o blueprint e o livro em PDF, EPUB e DOCX. Desmarque se já tem o livro pronto.",
  "compor.total": "Total parcial",
  "compor.total.servicos": "Total parcial · só serviços",
  "compor.total.calculando": "calculando",
  "compor.total.confirmando": "a confirmar…",
  "compor.total.selo": "calculado no servidor",
  "compor.total.selo.hora": "calculado no servidor · {hora}",
  "compor.nota.servicos":
    "Sem criação do livro. Cada serviço tem o seu prazo, contado da confirmação do pagamento.",
  "compor.nota.so_livro": "Você pode seguir só com a criação do livro.",
  "compor.nota.vazio": "Escolha a criação do livro ou ao menos um serviço.",
  "compor.criar": "Criar pedido e ver o Pix",
  "compor.criando": "Criando pedido…",
  "compor.erro.sistema":
    "Não conseguimos criar o pedido. Sua escolha continua aqui; tente outra vez.",
  "compor.ponte.rotulo": "Serviços a consultar",
  "compor.ponte.texto":
    "Sinopse, materiais, áudio, audiobook, tradução e os três pacotes não têm preço de tabela. Peça um orçamento à parte — não entram neste pedido.",
  "compor.ponte.link": "Ver os oito serviços e fazer consulta →",

  "pedido.titulo": "Pedido {numero}",
  "pedido.clickaAqui": "Seu pedido ainda não foi criado.",
  "pedido.criado": "Pedido criado",
  "pedido.situacao": "Situação",
  "pedido.aguardando": "Aguardando a confirmação do pagamento.",
  "pedido.aguardando.nota":
    "Copie a chave, pague no seu banco e volte aqui para avisar. A equipe confirma contra o extrato.",
  "pedido.aviso": "Já fiz o pagamento",
  "pedido.semPermissao": "Não encontramos este pedido. Entre outra vez.",
  "pedido.pix.titulo": "Pagamento · Pix",
  "pedido.pix.valor": "Valor",
  "pedido.pix.chave": "Chave Pix",
  "pedido.pix.copia": "Pix copia e cola",
  "pedido.pix.copiar": "Copiar",
  "pedido.pix.copiado": "Copiado",
  "pedido.pix.nota": "O valor do Pix é o que fica gravado na criação do pedido.",
  "pedido.pix.escaneie": "Escaneie no app do banco",
  "pedido.pix.favorecido": "Favorecido",

  "comum.erro.rede": "Não conseguimos falar com o servidor. Tente outra vez.",
  "comum.erro.sessao": "Sua sessão terminou. Entre outra vez.",
  "comum.voltar": "Voltar",
  "comum.fechar": "Fechar",
  "comum.mostrarSenha": "Mostrar senha",
  "comum.esconderSenha": "Ocultar senha",
  "comum.semConexao": "Sem conexão. Seus dados continuam aqui.",
} as const;

export type ChaveI18n = keyof typeof pt;
export type Textos = Record<ChaveI18n, string>;
