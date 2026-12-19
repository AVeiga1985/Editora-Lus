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
  /*
   * A porta de entrada (E01-REQ-55): o que a página mostra é o texto desta
   * tabela (EXPERIENCE §"As três línguas da landing"). O preço não mora aqui:
   * vem do catálogo e é formatado por `reais()` (AD-19).
   */
  "landing.rotulo": "Editora LUS · pedido de livro",
  "landing.titulo": "Sua história já esperou demais.",
  "landing.titulo.destaque": "já esperou demais.",
  "landing.frase":
    "A editora publica o seu livro: criação completa, capa e publicação, com Pix e sem sair da plataforma.",
  "landing.prazo":
    "Blueprint em até {blueprint}h depois das {respostas} respostas. Livro em até {livro}h depois da aprovação.",
  "landing.total.rotulo": "Total parcial",
  "landing.total.nota": "Criação do livro · serviços à parte",
  "landing.cta": "Começar o meu pedido →",
  "landing.entrar": "Já tenho conta",
  "erro.rotulo": "Editora LUS · erro.",
  "erro.titulo": "Esta página não existe.",
  "erro.frase":
    "O link pode ter mudado de lugar ou já ter sido fechado. Seu pedido começa na entrada, com o mesmo e-mail de sempre.",
  "erro.voltar": "Começar o meu pedido →",
  "erro.excecao.titulo": "Algo correu mal ao abrir esta página.",
  "erro.excecao.frase":
    "Pode tentar novamente ou voltar para a entrada, com o mesmo e-mail de sempre.",
  "erro.tentar": "Tentar outra vez",
  "comum.pular": "Ir para o conteúdo",
  "comum.pular.navegacao": "Ir para a navegação",
  "chrome.espaco": "Espaço do autor",
  "chrome.tema": "Tema escuro",
  "chrome.tema.claro": "Tema claro",
  "chrome.idioma": "Idioma",
  "chrome.idioma.pt": "Português",
  "chrome.idioma.en": "Inglês",
  "chrome.idioma.es": "Espanhol",
  "chrome.sair": "Sair",
  "chrome.sair.falhou": "Não foi possível sair. Tente outra vez.",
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

  "compor.erro.pendente": "Você já tem um pedido pendente. Seguir com ele?",
  "compor.erro.disponivel": "Um dos serviços deixou de estar disponível e saiu da sua escolha.",
  "compor.erro.recalcular":
    "Não conseguimos recalcular o total agora. O valor anterior continua na tela e o pedido usa o valor gravado.",
  "compor.selo.falhou": "não recalculado — o pedido usa o valor gravado",
  "compor.removidos": "Saiu da sua escolha: {nomes}.",
  "compor.cobertos": "Já incluído no pacote escolhido: {nomes}.",
  "compor.atalho": "Seguir com ele",
  "compor.etiqueta.pacote": "pacote",
  "compor.sem_conexao":
    "Sem conexão. Sua escolha continua aqui e o total se confirma quando voltar.",
  "compor.catalogo.nota":
    "Entre na sua conta para ver o total e criar o pedido. Os preços e o que cada serviço inclui ficam à vista.",
  "compor.catalogo.entrar": "Entrar e continuar o pedido",

  "compor.grupo.capa": "Capa e design",
  "compor.grupo.registro": "Registro e documentação",
  "compor.grupo.publicacao": "Publicação",
  "compor.grupo.producao": "Produção editorial",
  "compor.grupo.copy": "Copy e posicionamento",
  "compor.grupo.marketing": "Marketing e lançamento",
  "compor.grupo.pacotes": "Pacotes",
  "compor.grupo.outros": "Outros serviços",

  "servico.design_capa_contracapa": "Design de capa e contracapa",
  "servico.design_capa_contracapa.desc":
    "2 opções de conceito visual, arte final em PDF, PNG e JPG, e 1 rodada de ajustes.",
  "servico.registro_cbl": "Registro bibliográfico na CBL",
  "servico.registro_cbl.desc":
    "Ficha catalográfica, classificação CDD/CDU e dados técnicos de catalogação.",
  "servico.isbn": "Compra e registro do ISBN",
  "servico.isbn.desc": "O ISBN junto à agência oficial, com o registro dos dados da obra.",
  "servico.publicacao_amazon": "Publicação na Amazon",
  "servico.publicacao_amazon.desc":
    "Subida, metadados, preço e link de venda no Kindle Direct Publishing.",
  "servico.publicacao_outras_plataformas": "Publicação em outras plataformas",
  "servico.publicacao_outras_plataformas.desc":
    "Clube de Autores, UICLAP e Fábrica do Livro, com a formatação básica incluída.",
  "servico.impressao_sob_demanda": "Configuração de impressão sob demanda",
  "servico.impressao_sob_demanda.desc":
    "Arte final no padrão da gráfica, configuração nas plataformas e definição de preço.",
  "servico.diagramacao": "Diagramação do livro",
  "servico.diagramacao.desc":
    "Margens, estilos, numeração de páginas e exportação do arquivo final.",
  "servico.revisao_ortografica": "Revisão ortográfica e gramatical",
  "servico.revisao_ortografica.desc":
    "Correção completa até 30.000 palavras, uniformização de estilo e relatório de mudanças.",
  "servico.biografia_autor": "Biografia do autor",
  "servico.biografia_autor.desc": "Versão curta e versão longa, no tom da obra.",
  "servico.roteiro_trailer": "Roteiro para o trailer do livro",
  "servico.roteiro_trailer.desc": "Estrutura em 3 atos, direção criativa e proposta de cenas.",
  "servico.pacote_publicacao_tres_plataformas": "Publicação em três plataformas",
  "servico.pacote_publicacao_tres_plataformas.desc":
    "Clube de Autores, UICLAP e Fábrica do Livro numa linha só. O desconto já está no preço.",
  "servico.secao.catalogo": "Serviços com preço",
  "servico.secao.consulta": "Serviços por orçamento",

  "servico.sinopse": "Sinopse e descrição comercial",
  "servico.sinopse.desc":
    "Sinopse persuasiva, texto de venda, palavras-chave e descrição do autor.",
  "servico.materiais_divulgacao": "Materiais de divulgação",
  "servico.materiais_divulgacao.desc":
    "Artes para redes, banner, texto de marketing e sugestões de hashtags.",
  "servico.audio_trailer": "Produção de áudio trailer",
  "servico.audio_trailer.desc": "Roteiro, narração, trilha sonora e mixagem final.",
  "servico.audiobook": "Conversão para audiobook",
  "servico.audiobook.desc":
    "Narração por inteligência artificial e arquivo de áudio em alta qualidade.",
  "servico.traducao": "Tradução do livro",
  "servico.traducao.desc": "Inglês, espanhol, francês, italiano ou alemão, com adaptação cultural.",
  "servico.pacote_basico": "Pacote Básico",
  "servico.pacote_basico.desc":
    "Combinação de serviços definida caso a caso, conforme o seu projeto.",
  "servico.pacote_publicacao": "Pacote Publicação",
  "servico.pacote_publicacao.desc":
    "Combinação de serviços definida caso a caso, conforme o seu projeto.",
  "servico.pacote_completo": "Pacote Completo",
  "servico.pacote_completo.desc":
    "Combinação de serviços definida caso a caso, conforme o seu projeto.",

  "consulta.titulo": "Serviços a consultar",
  "consulta.apoio":
    "Estes oito serviços não têm preço de tabela. Escolha um ou mais e peça um orçamento à editora. Não é um pedido: não há pagamento, Pix nem prazo nesta etapa.",
  "consulta.facto":
    "O valor e o prazo são combinados com a editora, caso a caso. A consulta fica registada na sua conta e a equipe responde pelo WhatsApp.",
  "consulta.rotulo": "Editora LUS · serviços a consultar",
  "consulta.voltar": "← Voltar ao pedido",
  "consulta.lista.legenda": "O que você quer consultar",
  "consulta.grupo.servicos": "Serviços",
  "consulta.grupo.pacotes": "Pacotes",
  "consulta.nota.pacotes":
    "Os três pacotes são combinações de serviços definidas com a editora. Pedir uma consulta não reserva preço nem data: o orçamento chega depois da conversa.",
  "consulta.contagem.nenhum": "0 serviços escolhidos",
  "consulta.contagem.um": "1 serviço escolhido",
  "consulta.contagem.varios": "{n} serviços escolhidos",
  "consulta.contagem.nota": "Escolha ao menos um para pedir orçamento.",
  "consulta.contagem.nota.escolhido": "A consulta não tem valor fechado.",
  "consulta.enviar": "Fazer consulta",
  "consulta.enviar.contagem": "Fazer consulta · {n}",
  "consulta.enviando": "A registar…",
  "consulta.erro.sistema":
    "Não foi possível registar a consulta. Sua escolha continua aqui; tente outra vez.",
  "consulta.erro.vazia": "Escolha ao menos um serviço para pedir o orçamento.",
  "consulta.erro.invalido":
    "Um dos serviços não está disponível para consulta e não entrou. Escolha outros e tente outra vez.",
  "consulta.sem_sessao": "Entre para pedir o orçamento. Sua escolha fica guardada.",
  "consulta.entrar": "Entrar e pedir o orçamento",
  "consulta.aberta": "Sua consulta de {data} está com a equipe. Pode pedir outra.",
  "consulta.nota.indisponivel.um": "Um serviço da URL deixou de estar disponível e saiu da escolha.",
  "consulta.nota.indisponivel.varios": "{n} serviços da URL deixaram de estar disponíveis e saíram da escolha.",
  "consulta.recebida.selo": "Consulta recebida",
  "consulta.recebida.titulo": "A editora vai falar com você.",
  "consulta.recebida.data": "Registada em {data}.",
  "consulta.recebida.nota":
    "A equipe fala com você pelo WhatsApp para combinar o valor e o prazo. Não há pagamento nem Pix nesta etapa.",
  "consulta.recibo.servicos": "Serviços",
  "consulta.recibo.valor": "Valor",
  "consulta.recibo.prazo": "Prazo",
  "consulta.recibo.pedido": "Pedido",
  "consulta.recibo.a_combinar": "A combinar",
  "consulta.recibo.sem_pix": "Não é um pedido · sem Pix",
  "consulta.recebida.depois":
    "O que acontece agora: a equipe lê os serviços escolhidos, responde pelo WhatsApp e combina o orçamento. Se você voltar e pedir outra consulta, ela é registada à parte — não substitui esta.",
  "consulta.recebida.outra": "Pedir outra consulta",
  "consulta.recebida.voltar": "Voltar ao pedido",

  "consulta.sinopse": "Sinopse persuasiva, texto de venda, palavras-chave e descrição do autor.",
  "consulta.materiais_divulgacao":
    "Artes para redes, banner, texto de marketing e sugestões de hashtags.",
  "consulta.audio_trailer": "Roteiro, narração, trilha sonora e mixagem final.",
  "consulta.audiobook":
    "Narração por inteligência artificial e arquivo de áudio em alta qualidade.",
  "consulta.traducao": "Inglês, espanhol, francês, italiano ou alemão, com adaptação cultural.",
  "consulta.pacote_basico": "Combinação de serviços definida caso a caso, conforme o seu projeto.",
  "consulta.pacote_publicacao":
    "Combinação de serviços definida caso a caso, conforme o seu projeto.",
  "consulta.pacote_completo": "Combinação de serviços definida caso a caso, conforme o seu projeto.",

  "pedido.titulo": "Pedido {numero}",
  "pedido.clickaAqui": "Seu pedido ainda não foi criado.",
  "pedido.criado": "Pedido criado",
  "pedido.situacao": "Situação",
  "pedido.aguardando": "Aguardando a confirmação do pagamento.",
  "pedido.aguardando.nota":
    "Copie a chave, pague no seu banco e volte aqui para avisar. A equipe confirma contra o extrato.",
  "pedido.aviso": "Já fiz o pagamento",
  "pedido.aviso.enviando": "Registrando o aviso…",
  "pedido.semPermissao": "Não encontramos este pedido. Entre outra vez.",
  "pedido.pix.titulo": "Pagamento · Pix",
  "pedido.pix.valor": "Valor",
  "pedido.pix.chave": "Chave Pix",
  "pedido.pix.copia": "Pix copia e cola",
  "pedido.pix.copiar.chave": "Copiar chave",
  "pedido.pix.copiar.codigo": "Copiar código",
  "pedido.pix.a11y.copiar.chave": "Copiar a chave Pix",
  "pedido.pix.a11y.copiar.codigo": "Copiar o código Pix completo",
  "pedido.pix.copiado.chave": "Chave copiada",
  "pedido.pix.copiado.codigo": "Código copiado",
  "pedido.pix.copiar.falhou": "Falhou · copie manualmente",
  "pedido.pix.nota": "O valor do Pix é o que fica gravado na criação do pedido.",
  "pedido.pix.escaneie": "Escaneie no app do banco",
  "pedido.pix.qr.rotulo":
    "Código Pix do pedido {numero}. Se preferir, copie a chave ou o código ao lado.",
  "pedido.pix.qr.indisponivel":
    "O QR do seu Pix não foi desenhado. Copie a chave ou o código abaixo, que valem o mesmo.",
  "pedido.pix.favorecido": "Favorecido",
  "pedido.pix.banco": "Banco",

  "pedido.pix.gravado": "Valor gravado na criação · não muda depois",
  "pedido.pix.sem_chave":
    "A chave Pix ainda não está configurada nesta instalação. Fale com a equipe antes de pagar.",

  "pedido.ficha.criacao": "Criação do livro",
  "pedido.ficha.criacao.nota":
    "As 22 perguntas, o blueprint e o livro em PDF, EPUB e DOCX.",
  "pedido.ficha.sem_criacao": "Criação do livro — não incluída",
  "pedido.ficha.sem_criacao.nota":
    "Sem criação do livro: não há formulário de 22 perguntas nem blueprint.",
  "pedido.ficha.servicos": "Serviços",
  "pedido.ficha.total": "Total",
  "pedido.ficha.uma_linha": "Criação do livro",
  "pedido.ficha.uma_linha.servico": "1 serviço",
  "pedido.ficha.uma_linha.servicos": "{n} serviços",
  "pedido.ficha.uma_linha.sem_livro": "Serviços, sem criação do livro",
    "pedido.ficha.gravado_em": "{total} gravados em {data}",
"pedido.ficha.numero": "#{numero}",

  "pedido.estado.pendente": "Aguardando o pagamento",
  "pedido.estado.em_analise": "Em análise",
  "pedido.estado.em_producao": "Em produção",
  "pedido.estado.concluido": "Concluído",
  "pedido.estado.cancelado": "Cancelado",

  "pedido.em_analise.titulo": "Recebemos o seu aviso.",
  "pedido.em_analise.nota":
    "A equipe confere o pagamento contra o extrato e continua o pedido por aqui.",
  "pedido.aviso.registado": "Aviso registrado. A equipe vai conferir o pagamento.",
  "pedido.aviso.jaRegistado": "Este aviso já estava registrado.",
  "pedido.aviso.enviado_em": "Aviso enviado em {data}",

  "pedido.cancelar": "Cancelar este pedido",
  "pedido.cancelando": "Cancelando…",
  "pedido.cancelado.titulo": "Pedido cancelado",
  "pedido.cancelado.nota":
    "Nada foi cobrado. O que ficou gravado permanece só no seu histórico e a equipe não cobra por ele.",
  "pedido.cancelado.outro": "Começar outro pedido",
  "pedido.cancelar.recusado":
    "Este pedido já tem o pagamento confirmado e não se cancela. Fale com a equipe se precisar mudar algo.",
  "pedido.cancelar.jaCancelado": "Este pedido já estava cancelado.",
  "pedido.cancelar.confirmar":
    "Cancelar o pedido? Ele deixa de aguardar o pagamento e não se retoma.",

  "pedido.confirmar.titulo": "Confirmar o aviso de pagamento?",
  "pedido.confirmar.numero": "Pedido",
  "pedido.confirmar.valor": "Valor",
  "pedido.confirmar.comprovante": "Comprovante",
  "pedido.confirmar.comprovante.sem": "Sem comprovante",
  "pedido.confirmar.comprovante.enviado": "Comprovante enviado.",
  "pedido.confirmar.enviar": "Enviar o aviso",

  "pedido.divergente.titulo": "O total gravado é outro",
  "pedido.divergente.nota": "O total ficou em R$ {novo} e não em R$ {visto}.",
  "pedido.divergente.seguir": "Seguir com este total",
  "pedido.divergente.cancelar": "Cancelar este pedido",

  "pedido.comprovante.titulo": "Comprovante (opcional)",
  "pedido.comprovante.nota":
    "Anexe o recibo do Pix em PDF, JPG ou PNG, até 10 MB. Sem anexo, o aviso vale igual.",
  "pedido.comprovante.escolher": "Escolher arquivo",
  "pedido.comprovante.escolhido": "Escolhido: {nome}",
  "pedido.comprovante.enviando": "Enviando o comprovante…",
  "pedido.comprovante.enviado": "Comprovante enviado.",
  "pedido.comprovante.confirmado":
    "O pagamento deste pedido já foi confirmado — não é preciso enviar o comprovante.",
  "pedido.comprovante.falhou":
    "O comprovante não foi. O aviso ficou registrado; envie o anexo de novo desde o pedido.",
  "pedido.comprovante.tipo": "O comprovante precisa ser PDF, JPG ou PNG.",
  "pedido.comprovante.tamanho": "O comprovante passa de 10 MB. Envie um arquivo menor.",
  "pedido.comprovante.reenviar": "Enviar o comprovante de novo",

  "pedido.erro.sistema":
    "Não conseguimos registrar o seu aviso agora. Tente outra vez — o seu pagamento não foi afetado.",
  "pedido.erro.cancelar": "Não conseguimos cancelar agora. Tente outra vez.",
  "pedido.aguardando.cancelado": "Este pedido foi cancelado.",
  "pedido.outro": "Precisa de outro serviço? Cancele este pedido e crie outro.",
  "pedido.evento.criado": "Pedido criado",
  "pedido.evento.aviso": "Aviso de pagamento",
  "pedido.evento.cancelado": "Pedido cancelado",
  "pedido.evento.pagamento_confirmado": "Pagamento confirmado",
  "pedido.evento.concluido": "Pedido concluído",

  "erros.nao_admin": "Acesso restrito a administradores.",
  "erros.estado_invalido": "Este pedido não está mais neste estado. Atualize a página.",
  "erros.notificacao_nao_falhou": "Este aviso não pode ser reenviado agora.",
  "erros.senha_curta": "A nova senha precisa ter pelo menos 10 caracteres.",
  "erros.senha_diferente": "As duas senhas não coincidem.",
  "erros.senha_atual_invalida": "A senha atual não confere.",
  "erros.comprovante_ausente": "Este pedido não tem comprovante anexado.",
  "erros.comprovante_falhou": "Não conseguimos abrir o comprovante agora. Tente outra vez.",
  "erros.erro_desconhecido": "Não conseguimos concluir agora. Tente outra vez.",

  "admin.grupo.antes_dinheiro": "Antes do dinheiro",
  "admin.grupo.esperando_editora": "Esperando a editora",
  "admin.grupo.em_producao": "Em produção",
  "admin.grupo.fora_do_prazo": "Fora do prazo",

  "admin.filtro.pendente_pagamento": "Pendente pagamento",
  "admin.filtro.cancelado": "Cancelado",
  "admin.filtro.pagamento_realizado": "Pagamento realizado",
  "admin.filtro.em_preenchimento": "Em preenchimento",
  "admin.filtro.formulario_enviado": "Formulário enviado",
  "admin.filtro.revisao": "Revisão",
  "admin.filtro.criacao_livro_pendente": "Criação de livro pendente",
  "admin.filtro.livro_concluido": "Livro concluído",
  "admin.filtro.blueprint_atrasado": "Blueprint atrasado",
  "admin.filtro.criacao_livro_atrasada": "Criação de livro atrasada",
  "admin.filtro.servico_atrasado": "Serviço atrasado",

  "admin.fila.titulo": "Fila de pedidos",
  "admin.fila.vazia":
    "Nenhum pedido nesta situação. Quando um cliente avisar o pagamento ou o blueprint ficar pronto, aparece aqui.",
  "admin.fila.erro": "Não conseguimos ler a fila. Tente outra vez.",
  "admin.fila.col.pedido": "Pedido",
  "admin.fila.col.cliente": "Cliente",
  "admin.fila.col.situacao": "Situação",
  "admin.fila.col.valor": "Valor",
  "admin.fila.col.ultimo_evento": "Último evento",
  "admin.fila.col.prazo": "Prazo",
  "admin.fila.col.deadline": "Deadline",
  "admin.fila.col.comprovante": "Comprovante",
  "admin.fila.nao_entrou": "não entrou",
  "admin.fila.abrir": "Abrir",
  "admin.fila.sem_comprovante": "sem comprovante",

  "admin.papel.voltar": "Voltar à fila",
  "admin.papel.nao_encontrado": "Pedido não encontrado.",
  "admin.papel.secao.valor": "Valor gravado",
  "admin.papel.valor_nota": "não muda depois",
  "admin.papel.secao.comprovante": "Comprovante",
  "admin.papel.secao.notificacao": "Aviso ao cliente",
  "admin.papel.secao.servicos": "Serviços e prazos",
  "admin.papel.secao.respostas": "As 22 respostas",
  "admin.papel.sem_respostas": "O cliente ainda não enviou as respostas.",
  "admin.papel.sem_servicos": "Nenhum serviço complementar neste pedido.",
  "admin.papel.item_entregue": "entregue",
  "admin.papel.item_pendente": "a entregar",
  "admin.papel.atraso.blueprint": "Blueprint atrasado",
  "admin.papel.atraso.blueprint_ha": "Blueprint atrasado ({h})",
  "admin.papel.atraso.livro": "Livro atrasado",
  "admin.papel.atraso.livro_ha": "Livro atrasado ({h})",
  "admin.papel.atraso.servico": "Serviço atrasado: {item} ({h})",

  "admin.comprovante.sem": "sem comprovante · pedir",
  "admin.comprovante.abrir": "Abrir em nova aba",

  "admin.notificacao.enviado": "enviado",
  "admin.notificacao.na_fila": "na fila · reenviar",
  "admin.notificacao.pendente": "na fila",
  "admin.notificacao.falhou": "falhou · reenviar",
  "admin.notificacao.reenviar": "Reenviar",
  "admin.notificacao.reenviando": "Reenviando…",
  "admin.notificacao.nenhuma": "Nenhum aviso enviado.",
  "admin.notificacao.reenvio_iniciado": "Reenvio iniciado.",

  "admin.confirmacao.botao": "Confirmar pagamento",
  "admin.confirmacao.confirmando": "Confirmando…",
  "admin.confirmacao.titulo": "Confirmar o pagamento?",
  "admin.confirmacao.aviso": "Confirme após conferir o extrato.",
  "admin.confirmacao.sucesso": "Pagamento confirmado.",
  "admin.confirmacao.sucesso_falha_aviso": "Pagamento confirmado · aviso ao cliente falhou",

  "admin.primeiro_acesso.titulo": "Defina a sua senha",
  "admin.primeiro_acesso.apoio":
    "No primeiro acesso é obrigatório trocar a senha provisória antes de abrir o painel.",
  "admin.primeiro_acesso.senha_atual": "Senha atual",
  "admin.primeiro_acesso.nova_senha": "Nova senha",
  "admin.primeiro_acesso.repetir_senha": "Repetir nova senha",
  "admin.primeiro_acesso.dica": "Mínimo de 10 caracteres.",
  "admin.primeiro_acesso.salvar": "Salvar e entrar",
  "admin.primeiro_acesso.salvando": "Salvando…",
  "admin.primeiro_acesso.sucesso": "Senha atualizada.",

  "admin.acesso_negado.titulo": "Acesso negado",
  "admin.acesso_negado.apoio": "Esta área é exclusiva para administradores.",

  "admin.pergunta.1": "Idioma",
  "admin.pergunta.2": "Gênero Principal",
  "admin.pergunta.3": "Subgênero",
  "admin.pergunta.4": "Título",
  "admin.pergunta.5": "Subtítulo",
  "admin.pergunta.6": "Tema Central",
  "admin.pergunta.7": "Tom",
  "admin.pergunta.8": "Público Alvo",
  "admin.pergunta.9": "Pseudônimo",
  "admin.pergunta.10": "Narrador",
  "admin.pergunta.11": "Entidade Principal",
  "admin.pergunta.12": "Força de Colisão",
  "admin.pergunta.13": "Objetivo Prático",
  "admin.pergunta.14": "Falso Método",
  "admin.pergunta.15": "Necessidade Real",
  "admin.pergunta.16": "Déficit Cognitivo",
  "admin.pergunta.17": "Stakes",
  "admin.pergunta.18": "Conflito Interno",
  "admin.pergunta.19": "Conflito Externo",
  "admin.pergunta.20": "Conflito Moral",
  "admin.pergunta.21": "Arco de Transformação",
  "admin.pergunta.22": "Gancho Comercial",

  "comum.erro.rede": "Não conseguimos falar com o servidor. Tente outra vez.",
  "comum.erro.sessao": "Sua sessão terminou. Entre outra vez.",
  "comum.voltar": "Voltar",
  "comum.fechar": "Fechar",
  "comum.cancelar": "Cancelar",
  "comum.mostrarSenha": "Mostrar senha",
  "comum.esconderSenha": "Ocultar senha",
  "comum.semConexao": "Sem conexão. Seus dados continuam aqui.",
} as const;

export type ChaveI18n = keyof typeof pt;
export type Textos = Record<ChaveI18n, string>;
