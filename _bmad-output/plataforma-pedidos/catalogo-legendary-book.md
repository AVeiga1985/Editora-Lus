# Catálogo — guia de serviços complementares

Transcrição de `doc/servicos_complementares_legendary_book.pdf` (guia Legendary Book / Editora Lus), extraída do PDF em 2026-12-13. Serve para a semente de `supabase/seed.sql` não inventar nomes, descrições, valores nem prazos. As descrições são transcritas por extenso; a interface mostra a primeira linha na linha de serviço (`servico-item`, `ux-epic` de E01).

## Contagem

- **11 vendáveis** (preço fechado): design de capa e contra-capa, registro bibliográfico na CBL, aquisição e cadastro de ISBN, publicação na Amazon, publicação em outras plataformas, configuração de impressão sob demanda, diagramação do livro, revisão ortográfica e gramatical, biografia do autor, roteiro para trailer do livro — mais o **pacote de três plataformas** (R$ 247,00).
- **8 a consultar** (sem preço): criação de sinopse e descrição comercial, materiais de divulgação, produção de áudio trailer, conversão do livro para audiobook, tradução do livro e os três pacotes a definir (Básico, Publicação e Completo).
- A criação do livro (R$ 147,90) **não está no guia**: é o preço base de `pedidos.valor_base_centavos` (AD-19), não uma linha de `servicos`. Contar a base como linha é o que produzia os "12 vendáveis" do `arch-epic` de E01 — daí a correção de 2026-12-13.

## Linhas do catálogo

| Grupo | `nome_chave` (pt) | Valor | Prazo | Secção |
| --- | --- | --- | --- | --- |
| Capa e Design | Design de capa e contra-capa | R$ 97,00 (taxa única) | Até 12h após aprovação do conceito | `catalogo` |
| Registro e Documentação | Registro bibliográfico na CBL | R$ 97,00 | Até 72h | `catalogo` |
| Registro e Documentação | Aquisição e cadastro de ISBN | R$ 97,00 | Não informado no formulário | `catalogo` |
| Publicação | Publicação na Amazon | R$ 97,00 | Até 24h | `catalogo` |
| Publicação | Publicação em outras plataformas | R$ 97,00 por plataforma; pacote com 3: R$ 247,00 | Não informado no formulário | `catalogo` |
| Publicação | Configuração de impressão sob demanda | R$ 197,00 | Até 24h | `catalogo` |
| Produção Editorial | Diagramação do livro | R$ 297,00 | Até 24h | `catalogo` |
| Produção Editorial | Revisão ortográfica e gramatical | R$ 97,00 (até 30.000 palavras) | Até 72h | `catalogo` |
| Copy e Posicionamento | Biografia do autor | R$ 97,00 | 6h | `catalogo` |
| Marketing e Lançamento | Roteiro para trailer do livro | R$ 97,00 | Até 12h | `catalogo` |
| Pacotes | Publicação em três plataformas | R$ 247,00 (pacote, desconto já no preço) | Até 24h por plataforma | `catalogo` |
| Copy e Posicionamento | Criação de sinopse e descrição comercial | Sob consulta | A combinar | `consulta` |
| Marketing e Lançamento | Materiais de divulgação | Sob consulta | A consultar | `consulta` |
| Marketing e Lançamento | Produção de áudio trailer | Sob consulta | A combinar | `consulta` |
| Expansão de Formato | Conversão do livro para audiobook | Sob consulta | A combinar | `consulta` |
| Expansão de Formato | Tradução do livro | Sob consulta | A combinar | `consulta` |
| Pacotes | Pacote Básico | Sob consulta | A combinar | `consulta` |
| Pacotes | Pacote Publicação | Sob consulta | A combinar | `consulta` |
| Pacotes | Pacote Completo | Sob consulta | A combinar | `consulta` |

> O guia anuncia duas linhas que a semente **não** duplica: "Publicação em outras plataformas" às vezes é anunciada a R$ 97,00 por plataforma com o pacote de três a R$ 247,00, e o pacote é **uma linha** com o preço fechado, não a soma de três (AD-19). "Design de capa e contra-capa" anuncia "2 opções de conceito visual para escolha": continua a ser **uma** linha, e não duas.

## Grupos do guia

| Grupo | Subtítulo |
| --- | --- |
| Capa e Design | Criação visual profissional para apresentar sua obra ao público. |
| Registro e Documentação | Serviços de identificação e organização bibliográfica da obra. |
| Publicação | Preparação e disponibilização do livro em canais de venda. |
| Produção Editorial | Tratamento técnico e textual para entregar um livro pronto para publicação. |
| Copy e Posicionamento | Textos estratégicos para apresentar e posicionar a obra e seu autor. |
| Marketing e Lançamento | Materiais para apoiar a divulgação e a apresentação da obra. |
| Expansão de Formato | Adaptação da obra para novos idiomas e experiências de consumo. |
| Pacotes | Combinações de serviços editoriais conforme o objetivo de publicação. |

## Descrições do guia

### Capa e Design

**Design de capa e contra-capa** · R$ 97,00 (taxa única) · até 12h após aprovação do conceito

- Criação visual profissional para apresentar sua obra ao público.
- 2 opções de conceito visual para escolha.
- Arte final em alta resolução nos formatos PDF, PNG e JPG.
- Versão para e-book (Kindle) e para impressão (160 x 230 mm).
- Contra-capa com sinopse, biografia do autor e código de barras.
- 1 rodada de ajustes gratuitos.

### Registro e Documentação

**Registro bibliográfico na CBL** · R$ 97,00 · até 72h

- Serviços de identificação e organização bibliográfica da obra.
- Ficha catalográfica.
- Classificação CDD/CDU.
- Dados técnicos para catalogação.

Observação: o registro não é obrigatório por lei, mas é recomendado para conferir credibilidade profissional, facilitar a indexação em bibliotecas, organizar os dados bibliográficos e apoiar a distribuição.

**Aquisição e cadastro de ISBN** · R$ 97,00 · prazo não informado no guia

- Aquisição do ISBN junto à agência oficial.
- Cadastro dos dados da obra.

Observação: para e-books publicados na Amazon, o ISBN não é obrigatório. É essencial para venda em livrarias físicas, distribuição ampla, participação em eventos e registro formal da obra.

### Publicação

**Publicação na Amazon** · R$ 97,00 · até 24h

- Preparação e disponibilização do livro em canais de venda.
- Upload do arquivo.
- Configuração de metadados.
- Definição de preço.
- Geração do link de vendas.

Observação: o cliente deve fornecer acesso à plataforma Amazon já preparada para a inserção dos arquivos.

**Publicação em outras plataformas** · R$ 97,00 por plataforma · pacote com 3 a R$ 247,00 · prazo não informado no guia

- Publicação no Clube de Autores.
- Publicação na UICLAP.
- Publicação na Fábrica do Livro.
- Formatação básica incluída.

**Configuração de impressão sob demanda** · R$ 197,00 · até 24h

- Ajuste técnico do material para gráfica.
- Geração do arquivo no padrão solicitado.
- Configuração nas plataformas.
- Definição de preço.

### Produção Editorial

**Diagramação do livro** · R$ 297,00 · até 24h

- Tratamento técnico e textual para entregar um livro pronto para publicação.
- Configuração de margens e espaçamentos.
- Estilização e organização do texto.
- Numeração de páginas.
- Ajuste de elementos gráficos.
- Exportação do arquivo final.

**Revisão ortográfica e gramatical** · R$ 97,00 (até 30.000 palavras) · até 72h

- Correção completa do texto.
- Ajustes gramaticais.
- Padronização de estilo.
- Relatório de alterações.

### Copy e Posicionamento

**Biografia do autor** · R$ 97,00 · 6h

- Textos estratégicos para apresentar e posicionar a obra e seu autor.
- Versão curta e versão longa.
- Adaptação do tom de comunicação.
- Destaque de credenciais e informações relevantes.

**Criação de sinopse e descrição comercial** · sob consulta · a combinar

- Sinopse persuasiva.
- Texto de apresentação para vendas.
- Palavras-chave estratégicas.
- Descrição do autor.

### Marketing e Lançamento

**Roteiro para trailer do livro** · R$ 97,00 · até 12h

- Materiais para apoiar a divulgação e a apresentação da obra.
- Estrutura narrativa em 3 atos.
- Direção criativa.
- Sugestão de cenas.

**Materiais de divulgação** · sob consulta · a consultar

- Artes para redes sociais.
- Banner.
- Texto para marketing.
- Sugestão de hashtags.

**Produção de áudio trailer** · sob consulta · a combinar

- Roteiro estratégico.
- Narração.
- Trilha sonora.
- Mixagem final.

### Expansão de Formato

**Tradução do livro** · sob consulta · a combinar

- Adaptação da obra para novos idiomas e experiências de consumo.
- Tradução para inglês, espanhol, francês, italiano ou alemão.
- Adaptação cultural do conteúdo.

**Conversão do livro para audiobook** · sob consulta · a combinar

- Narração por inteligência artificial.
- Arquivo de áudio em alta qualidade.

### Pacotes

**Publicação em três plataformas** · R$ 247,00 (pacote) · até 24h por plataforma

- Clube de Autores, UICLAP e Fábrica do Livro numa linha só.
- O desconto de três plataformas (3 × R$ 97,00) já está no preço.
- A interface não soma plataformas nem mostra preço antigo.

**Pacote Básico**, **Pacote Publicação** e **Pacote Completo** · sob consulta · a combinar

- Composição e escopo a definir conforme a necessidade do projeto.

## Como contratar (texto do guia)

> Envie a mensagem "Quero contratar [nome do serviço]". O atendimento confirma o escopo, os dados para pagamento e o prazo de entrega. Valores e prazos indicados como sob consulta, a combinar ou não informados serão confirmados no momento da contratação.

## Notas de leitura do PDF

- O PDF é do ReportLab e usa fontes simples sem mapa `ToUnicode`: as palavras partem-se nos glifos que faltam ao subconjunto (`Servios`, `Criao`, `blico`). A transcrição acima foi corrigida à mão a partir da extração por `.scratch/extract-pdf.mjs` (descartável, fora do git); os nomes, valores e prazos conferem com o guia, e os acentos das palavras partidas são reconstituídos pelo contexto.
- "Biografia do autor" aparece no guia como serviço de R$ 97,00 e também como linha da descrição de "Design de capa e contra-capa": é o mesmo nome em dois papéis, e a semente guarda só o serviço.
- A chave natural de `servicos` é `(secao, nome_chave)`; os textos vivem no catálogo i18n (`lib/i18n/`), e a semente grava só as chaves, os valores em centavos, o `prazo_horas` e a `ordem`.
