import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";
import { en } from "./en";
import { es } from "./es";
import { pt, type ChaveI18n, type Textos } from "./pt";

export type { Textos };
export { DEFAULT_LOCALE, isLocale, type Locale, type ChaveI18n };

/** As três línguas do catálogo, pelo código que o perfil guarda. */
export const TEXTOS: Record<Locale, Textos> = { pt, en, es };

/** O cookie que o seletor de bandeiras grava (CAP-8). */
export const COOKIE_DO_IDIOMA = "lang";

/**
 * As chaves que a interface usa, para validar em compilação o que atravessa
 * a fronteira servidor → browser. Um `Textos` inteiro seria um objeto grande
 * em cada resposta; um subconjunto explícito é o que a tela precisa.
 */
export type ChavesDaTela = Record<string, string>;

/** Subconjunto do catálogo, pelas chaves exatas que a tela usa. */
export function chavesDaTela(locale: Locale, chaves: readonly ChaveI18n[]): ChavesDaTela {
  const catalogo = textos(locale);
  const recorte: ChavesDaTela = {};
  for (const chave of chaves) recorte[chave] = catalogo[chave];
  return recorte;
}

/** Os textos de uma língua; qualquer valor estranho cai no português. */
export function textos(locale: string | null | undefined): Textos {
  return TEXTOS[isLocale(locale) ? locale : DEFAULT_LOCALE];
}

/**
 * Como `textos`, mas com a chave tipada: `t("entrar.form.criar")` falha a
 * compilar se a chave não existir. É a forma que as páginas usam.
 *
 * A função devolvida é a **mesma** para cada língua (só o `catalogo` muda):
 * enquanto não houver recuperação por requisição ligada, é isto que mantém
 * um `<Suspense fallback>` estático para todas as línguas.
 */
export function getTextos(locale: string | null | undefined): (chave: ChaveI18n) => string {
  return leitorDe(locale);
}

/** Um leitor por língua: a identidade é o que torna a casca cacheável. */
const leitoresDaChave = new Map<Locale, (chave: ChaveI18n) => string>();

function leitorDe(locale: string | null | undefined): (chave: ChaveI18n) => string {
  const idioma: Locale = isLocale(locale) ? locale : DEFAULT_LOCALE;
  const existente = leitoresDaChave.get(idioma);
  if (existente) return existente;
  const catalogo = TEXTOS[idioma];
  const leitor = (chave: ChaveI18n) => catalogo[chave];
  leitoresDaChave.set(idioma, leitor);
  return leitor;
}

/**
 * A língua de uma visita segundo o instrumento de língua: o cookie `lang`
 * que o seletor de bandeiras grava. A língua do perfil (com sessão) tem
 * precedência e é lida em `lib/i18n/sessao.ts`, com o Supabase.
 *
 * Vive aqui, e não em `sessao.ts`, porque é daqui que o `actions/idioma.ts`
 * importa: um `server-only` nesta árvore viaja até ao browser e quebra os
 * botões (provado em `app/api`, 2026-12-13).
 *
 * O `next/headers` é importado **dentro** da função, e não no topo do módulo:
 * este ficheiro também chega a componentes de cliente (a composição lê
 * `reais`, `horaDaEditora`, `chaveDoServico`), e um import estático de
 * `next/headers` fazia o build inteiro falhar com "importing a module that
 * depends on next/headers into a React Client Component". Chamada a partir de
 * um componente de servidor ou de uma Server Action, funciona como antes.
 */
export async function idiomaDoPedido(): Promise<Locale> {
  const { cookies } = await import("next/headers");
  const valor = (await cookies()).get(COOKIE_DO_IDIOMA)?.value;
  return isLocale(valor) ? valor : DEFAULT_LOCALE;
}

/**
 * O `lang` do documento para uma língua do chrome (E01-REQ-57): `pt-BR` para
 * o português, o próprio código nas outras duas. A regra mora aqui, num só
 * lugar, para o `<html>` e o texto da tela nunca discordarem.
 */
export function idiomaDoDocumento(locale: string | null | undefined): string {
  return isLocale(locale) && locale !== DEFAULT_LOCALE ? locale : "pt-BR";
}

/**
 * A porta de entrada (`/`, E01-REQ-55): as seis peças da landing mais o salto
 * para o conteúdo. O preço não está na lista porque não está no catálogo: vem
 * do catálogo de serviços (AD-19) e chega formatado por `reais()`.
 */
export const CHAVES_DA_LANDING = [
  "landing.rotulo",
  "landing.titulo",
  "landing.titulo.destaque",
  "landing.frase",
  "landing.prazo",
  "landing.total.rotulo",
  "landing.total.nota",
  "landing.cta",
  "landing.entrar",
  "comum.pular",
  // F24: o segundo salto, que atravessa o chrome.
  "comum.pular.navegacao",
] as const satisfies readonly ChaveI18n[];

/**
 * As páginas de erro e a 404 (E01-REQ-58): o mesmo vocabulário nas três
 * línguas, com uma única saída — a entrada.
 */
export const CHAVES_DO_ERRO = [
  "erro.rotulo",
  "erro.titulo",
  "erro.frase",
  "erro.excecao.titulo",
  "erro.excecao.frase",
  "erro.voltar",
  "erro.tentar",
  "comum.pular",
] as const satisfies readonly ChaveI18n[];

/**
 * As chaves do formulário da entrada e da linha `conta-ok`. Uma lista
 * explícita: o catálogo inteiro não atravessa a fronteira servidor →
 * browser (React recusa funções e objetos grandes), e a lista é o contrato.
 */
export const CHAVES_DO_FORMULARIO = [
  "entrar.form.legenda",
  "entrar.form.entrar.legenda",
  "entrar.form.nome",
  "entrar.form.sobrenome",
  "entrar.form.email",
  "entrar.form.whatsapp",
  "entrar.form.whatsapp.nota",
  "entrar.form.senha",
  "entrar.form.senha.nota",
  "entrar.form.criar",
  "entrar.form.criando",
  "entrar.form.entrar",
  "entrar.form.entrando",
  "entrar.form.ou",
  "entrar.form.google",
  "entrar.form.google.indisponivel",
  "entrar.form.jaTenho",
  "entrar.form.esqueci",
  "entrar.form.esqueci.titulo",
  "entrar.form.esqueci.pedido",
  "entrar.form.esqueci.semPedido",
  "entrar.form.esqueci.fechar",
  "entrar.erro.nome",
  "entrar.erro.sobrenome",
  "entrar.erro.email",
  "entrar.erro.email.usado",
  "entrar.erro.email.nao.confirmado",
  "entrar.erro.senha",
  "entrar.erro.senha.incorreta",
  "entrar.erro.telefone.vazio",
  "entrar.erro.telefone",
  "entrar.erro.telefone.curto",
  "entrar.erro.limite",
  "entrar.erro.sessao",
  "entrar.erro.sistema",
  "entrar.erro.expurgado",
  "entrar.sucesso.conta",
  "comum.erro.rede",
  "comum.fechar",
  "comum.semConexao",
] as const satisfies readonly ChaveI18n[];

/**
 * As chaves que atravessam a fronteira servidor → browser, uma lista por
 * ecrã. São explícitas porque o contrato é a lista: se um campo novo aparecer
 * num formulário, tem de aparecer aqui — e o `satisfies` recusa uma chave que
 * o catálogo não tenha.
 */

/** O complemento do cadastro (`/completar-cadastro`, E01-REQ-44, REQ-45). */
export const CHAVES_DO_COMPLEMENTO = [
  "cadastro.titulo",
  "cadastro.apoio",
  "cadastro.form.email.fixo",
  "cadastro.form.email.naoMuda",
  // O complemento mostra o e-mail do registo: são estas duas que o rotulam.
  "perfil.form.email",
  "perfil.form.email.nota",
  "cadastro.form.continuar",
  "cadastro.form.guardando",
  "cadastro.erro.sistema",
  "cadastro.sucesso",
  "chrome.sair",
  // F40: a frase que o "Sair" do complemento diz quando o `signOut` falha.
  "chrome.sair.falhou",
  "entrar.form.nome",
  "entrar.form.sobrenome",
  "entrar.form.whatsapp",
  "entrar.form.whatsapp.nota",
  "entrar.erro.nome",
  "entrar.erro.sobrenome",
  "entrar.erro.telefone",
  "entrar.erro.telefone.curto",
  "entrar.erro.telefone.vazio",
  "entrar.erro.sessao",
  "entrar.erro.sistema",
  "comum.erro.rede",
] as const satisfies readonly ChaveI18n[];

/** O perfil (`/perfil`, E01-REQ-48..50). */
export const CHAVES_DO_PERFIL = [
  "perfil.titulo",
  "perfil.apoio",
  "perfil.form.nome",
  "perfil.form.sobrenome",
  "perfil.form.whatsapp",
  "perfil.form.whatsapp.alterar",
  "perfil.form.email",
  "perfil.form.email.nota",
  "perfil.form.idioma",
  "perfil.form.guardar",
  "perfil.form.guardando",
  "perfil.form.semAlteracoes",
  "perfil.erro.sistema",
  "perfil.sucesso",
  "perfil.voltar",
  "entrar.erro.nome",
  "entrar.erro.sobrenome",
  "entrar.erro.telefone",
  "entrar.erro.telefone.curto",
  "entrar.erro.telefone.vazio",
  "entrar.erro.sessao",
  "entrar.erro.sistema",
] as const satisfies readonly ChaveI18n[];

/**
 * A porta do painel (`/admin`): o placeholder do E05 mais o aviso da negação.
 */
export const CHAVES_DO_PAINEL = [
  "admin.rotulo",
  "admin.placeholder.titulo",
  "admin.placeholder.apoio",
] as const satisfies readonly ChaveI18n[];

/** O aviso que a entrada mostra a quem foi negado o painel (REQ-28). */
export const CHAVES_DA_NEGACAO = [
  "admin.negado",
  // F29: a saída do modo «entrar». O rótulo tem de dizer o destino («Criar
  // conta»), não o estado atual, e é o mesmo texto do formulário.
  "entrar.form.criar",
] as const satisfies readonly ChaveI18n[];

/**
 * A composição (`/entrar` com sessão, E01-REQ-10..19, REQ-23): o bloco
 * `compor.*`, a ponte da consulta e a ficha congelada que a composição monta
 * para mostrar o que vai no pedido. Os nomes e as descrições dos serviços
 * entram por `chaveDoServico` / `descricaoDoServico`, porque dependem do
 * catálogo lido da base e não de uma lista fixa.
 */
export const CHAVES_DA_COMPOSICAO = [
  "compor.titulo",
  "compor.apoio",
  "compor.grupo",
  "compor.base",
  "compor.base.nota",
  "compor.total",
  "compor.total.servicos",
  "compor.total.calculando",
  "compor.total.confirmando",
  "compor.total.selo",
  "compor.total.selo.hora",
  "compor.nota.servicos",
  "compor.nota.so_livro",
  "compor.nota.vazio",
  "compor.criar",
  "compor.criando",
  "compor.erro.sistema",
  "compor.erro.pendente",
  "compor.erro.disponivel",
  "compor.erro.recalcular",
  "compor.selo.falhou",
  "compor.removidos",
  "compor.cobertos",
  "compor.atalho",
  "compor.etiqueta.pacote",
  "compor.sem_conexao",
  "compor.catalogo.nota",
  "compor.catalogo.entrar",
  "compor.ponte.rotulo",
  "compor.ponte.texto",
  "compor.ponte.link",
  "compor.grupo.capa",
  "compor.grupo.registro",
  "compor.grupo.publicacao",
  "compor.grupo.producao",
  "compor.grupo.copy",
  "compor.grupo.marketing",
  "compor.grupo.pacotes",
  "compor.grupo.outros",
  "pedido.ficha.criacao",
  "pedido.ficha.criacao.nota",
  "pedido.ficha.sem_criacao",
  "pedido.ficha.sem_criacao.nota",
  "pedido.ficha.total",
  "pedido.ficha.uma_linha",
  "pedido.ficha.uma_linha.servico",
  "pedido.ficha.uma_linha.servicos",
  "pedido.ficha.uma_linha.sem_livro",
  "pedido.divergente.titulo",
  "pedido.divergente.nota",
  "pedido.divergente.seguir",
  "pedido.divergente.cancelar",
  "comum.erro.rede",
  "pedido.comprovante.confirmado",
  "entrar.erro.sessao",
  "comum.erro.sessao",
] as const satisfies readonly ChaveI18n[];

/**
 * A consulta (`/consultar`, E01-REQ-36..40): a lista, a barra que conta, o
 * recibo e as recusas que a RPC `app.consulta_criar` devolve em `chave_i18n`.
 * Os nomes e as descrições dos oito serviços entram por `chaveDoServico` /
 * `descricaoDoServico`, como na composição, e nunca como texto fixo.
 */
export const CHAVES_DA_CONSULTA = [
  "consulta.titulo",
  "consulta.apoio",
  "consulta.facto",
  "consulta.rotulo",
  "consulta.voltar",
  "consulta.lista.legenda",
  "consulta.grupo.servicos",
  "consulta.grupo.pacotes",
  "consulta.nota.pacotes",
  "consulta.contagem.nenhum",
  "consulta.contagem.um",
  "consulta.contagem.varios",
  "consulta.contagem.nota",
  "consulta.contagem.nota.escolhido",
  "consulta.enviar",
  "consulta.enviar.contagem",
  "consulta.enviando",
  "consulta.erro.sistema",
  "consulta.erro.vazia",
  "consulta.erro.invalido",
  "consulta.sem_sessao",
  "consulta.entrar",
  "consulta.retorno.anuncio",
  "consulta.aberta",
  "consulta.nota.indisponivel.um",
  "consulta.nota.indisponivel.varios",
  "consulta.recebida.selo",
  "consulta.recebida.titulo",
  "consulta.recebida.data",
  "consulta.recebida.nota",
  "consulta.recibo.servicos",
  "consulta.recibo.valor",
  "consulta.recibo.prazo",
  "consulta.recibo.pedido",
  "consulta.recibo.a_combinar",
  "consulta.recibo.sem_pix",
  "consulta.recebida.depois",
  "consulta.recebida.outra",
  "consulta.recebida.voltar",
  "entrar.erro.sessao",
  "comum.erro.rede",
  "comum.erro.sessao",
] as const satisfies readonly ChaveI18n[];

/** A ficha do pedido e o Pix (`/entrar` com pendente, `/pedido/{id}`). */
export const CHAVES_DO_PEDIDO = [
  "pedido.titulo",
  "pedido.criado",
  "pedido.situacao",
  "pedido.aguardando",
  "pedido.aguardando.nota",
  "pedido.aviso",
  "pedido.aviso.enviando",
  "pedido.aviso.registado",
  "pedido.aviso.jaRegistado",
  "pedido.aviso.enviado_em",
  "pedido.semPermissao",
  "pedido.pix.titulo",
  "pedido.pix.valor",
  "pedido.pix.chave",
  "pedido.pix.copia",
  "pedido.pix.copiar.chave",
  "pedido.pix.copiar.codigo",
  "pedido.pix.a11y.copiar.chave",
  "pedido.pix.a11y.copiar.codigo",
  "pedido.pix.copiado.chave",
  "pedido.pix.copiado.codigo",
  "pedido.pix.copiar.falhou",
  "pedido.pix.nota",
  "pedido.pix.escaneie",
  "pedido.pix.qr.rotulo",
  "pedido.pix.qr.indisponivel",
  "pedido.pix.favorecido",
  "pedido.pix.banco",
  "pedido.pix.gravado",
  "pedido.pix.sem_chave",
  "pedido.ficha.criacao",
  "pedido.ficha.criacao.nota",
  "pedido.ficha.sem_criacao",
  "pedido.ficha.sem_criacao.nota",
  "pedido.ficha.servicos",
  "pedido.ficha.total",
  "pedido.ficha.uma_linha",
  "pedido.ficha.uma_linha.servico",
  "pedido.ficha.uma_linha.servicos",
  "pedido.ficha.uma_linha.sem_livro",
  "pedido.ficha.gravado_em",
  "pedido.ficha.numero",
  "pedido.estado.pendente",
  "pedido.estado.em_analise",
  "pedido.estado.em_producao",
  "pedido.estado.concluido",
  "pedido.estado.cancelado",
  "pedido.em_analise.titulo",
  "pedido.em_analise.nota",
  "pedido.cancelar",
  "pedido.cancelando",
  "pedido.cancelado.titulo",
  "pedido.cancelado.nota",
  "pedido.cancelado.outro",
  "pedido.cancelar.recusado",
  "pedido.cancelar.jaCancelado",
  "pedido.cancelar.confirmar",
  "pedido.confirmar.titulo",
  "pedido.confirmar.numero",
  "pedido.confirmar.valor",
  "pedido.confirmar.comprovante",
  "pedido.confirmar.comprovante.sem",
  "pedido.confirmar.comprovante.enviado",
  "pedido.confirmar.enviar",
  "comum.cancelar",
  "comum.fechar",
  "pedido.comprovante.titulo",
  "pedido.comprovante.nota",
  "pedido.comprovante.escolher",
  "pedido.comprovante.escolhido",
  "pedido.comprovante.enviando",
  "pedido.comprovante.enviado",
  "pedido.comprovante.falhou",
  "pedido.comprovante.tipo",
  "pedido.comprovante.tamanho",
  "pedido.comprovante.reenviar",
  "pedido.erro.sistema",
  "pedido.evento.briefing_iniciado",
  "pedido.erro.cancelar",
  "pedido.aguardando.cancelado",
  "pedido.outro",
  "comum.erro.rede",
  "pedido.comprovante.confirmado",
  "entrar.erro.sessao",
  "comum.erro.sessao",
  "chrome.sair",
  "chrome.sair.falhou",
  "chrome.perfil",
] as const satisfies readonly ChaveI18n[];

/** Chaves do briefing do autor (E02/S1 + S2): interface + catálogo das 22 perguntas. */
export const CHAVES_DO_BRIEFING = [
  "briefing.titulo",
  "briefing.progresso",
  "briefing.leitura.titulo",
  "briefing.leitura.subtitulo",
  "briefing.leitura.enviadoEm",
  "briefing.leitura.prazo24h",
  "briefing.leitura.vazia",
  "briefing.campo.rotulo",
  "briefing.campo.placeholder",
  "briefing.contador.restantes",
  "briefing.contador.limite",
  "briefing.btn.anterior",
  "briefing.btn.proxima",
  "briefing.btn.salvar",
  "briefing.btn.salvando",
  "briefing.btn.enviarFinal",
  "briefing.btn.enviandoFinal",
  "briefing.btn.tentarNovamente",
  "briefing.dialog.titulo",
  "briefing.dialog.descricao",
  "briefing.dialog.confirmar",
  "briefing.dialog.cancelar",
  "briefing.etapas.nav",
  "briefing.etapas.pedido",
  "briefing.etapas.briefing",
  "briefing.etapas.blueprint",
  "briefing.etapas.producao",
  "briefing.retorno",
  "briefing.offline",
  "briefing.erro.obrigatoria",
  "briefing.erro.limite",
  "briefing.erro.incompleto",
  "briefing.erro.jaEnviado",
  "briefing.erro.estadoInvalido",
  "briefing.erro.naoEncontrado",
  "briefing.erro.perguntaInvalida",
  "briefing.erro.rede",
  "entrar.erro.sessao",
  "pedido.evento.briefing_iniciado",
  "pedido.evento.briefing_enviado",
  "briefing.regua.nav",
  "briefing.regua.atual",
  "briefing.regua.feita",
  "briefing.regua.futura",
  "briefing.exemplo.ficcao",
  "briefing.exemplo.naoFiccao",
  "briefing.q01.label", "briefing.q01.question", "briefing.q01.example_fiction", "briefing.q01.example_nonfiction",
  "briefing.q02.label", "briefing.q02.question", "briefing.q02.explanation", "briefing.q02.example_fiction", "briefing.q02.example_nonfiction",
  "briefing.q03.label", "briefing.q03.question", "briefing.q03.explanation", "briefing.q03.example_fiction", "briefing.q03.example_nonfiction",
  "briefing.q04.label", "briefing.q04.question", "briefing.q04.example_fiction", "briefing.q04.example_nonfiction",
  "briefing.q05.label", "briefing.q05.question", "briefing.q05.example_fiction", "briefing.q05.example_nonfiction",
  "briefing.q06.label", "briefing.q06.question", "briefing.q06.explanation", "briefing.q06.example_fiction", "briefing.q06.example_nonfiction",
  "briefing.q07.label", "briefing.q07.question", "briefing.q07.example_fiction", "briefing.q07.example_nonfiction",
  "briefing.q08.label", "briefing.q08.question", "briefing.q08.example_fiction", "briefing.q08.example_nonfiction",
  "briefing.q09.label", "briefing.q09.question", "briefing.q09.example_fiction", "briefing.q09.example_nonfiction",
  "briefing.q10.label", "briefing.q10.question", "briefing.q10.explanation", "briefing.q10.example_fiction", "briefing.q10.example_nonfiction",
  "briefing.q11.label", "briefing.q11.question", "briefing.q11.explanation", "briefing.q11.example_fiction", "briefing.q11.example_nonfiction",
  "briefing.q12.label", "briefing.q12.question", "briefing.q12.explanation", "briefing.q12.example_fiction", "briefing.q12.example_nonfiction",
  "briefing.q13.label", "briefing.q13.question", "briefing.q13.explanation", "briefing.q13.example_fiction", "briefing.q13.example_nonfiction",
  "briefing.q14.label", "briefing.q14.question", "briefing.q14.explanation", "briefing.q14.example_fiction", "briefing.q14.example_nonfiction",
  "briefing.q15.label", "briefing.q15.question", "briefing.q15.explanation", "briefing.q15.example_fiction", "briefing.q15.example_nonfiction",
  "briefing.q16.label", "briefing.q16.question", "briefing.q16.explanation", "briefing.q16.example_fiction", "briefing.q16.example_nonfiction",
  "briefing.q17.label", "briefing.q17.question", "briefing.q17.explanation", "briefing.q17.example_fiction", "briefing.q17.example_nonfiction",
  "briefing.q18.label", "briefing.q18.question", "briefing.q18.explanation", "briefing.q18.example_fiction", "briefing.q18.example_nonfiction",
  "briefing.q19.label", "briefing.q19.question", "briefing.q19.explanation", "briefing.q19.example_fiction", "briefing.q19.example_nonfiction",
  "briefing.q20.label", "briefing.q20.question", "briefing.q20.explanation", "briefing.q20.example_fiction", "briefing.q20.example_nonfiction",
  "briefing.q21.label", "briefing.q21.question", "briefing.q21.explanation", "briefing.q21.example_fiction", "briefing.q21.example_nonfiction",
  "briefing.q22.label", "briefing.q22.question", "briefing.q22.explanation", "briefing.q22.example_fiction", "briefing.q22.example_nonfiction",
] as const satisfies readonly ChaveI18n[];

/** Chaves da etapa Blueprint no Espaço do Autor (E03/S1). */
export const CHAVES_DO_BLUEPRINT = [
  "blueprint.titulo",
  "blueprint.subtitulo",
  "blueprint.publicadoEm",
  "blueprint.estado.publicado",
  "blueprint.estado.em_revisao",
  "blueprint.estado.aprovado",
  "blueprint.revisoes.restam",
  "blueprint.revisoes.restaUma",
  "blueprint.revisoes.esgotadas",
  "blueprint.viewer.carregando",
  "blueprint.viewer.carregandoProgresso",
  "blueprint.viewer.erro",
  "blueprint.viewer.tentarNovamente",
  "blueprint.viewer.pagina",
  "blueprint.viewer.anterior",
  "blueprint.viewer.proxima",
  "blueprint.viewer.canvasLabel",
  "blueprint.viewer.semArquivo",
  "blueprint.md.ariaLabel",
  "blueprint.md.dicaMarcar",
  "blueprint.marcacao.marcar",
  "blueprint.marcacao.abrir",
  "blueprint.marcacao.trechoSelecionado",
  "blueprint.marcacao.placeholder",
  "blueprint.marcacao.salvar",
  "blueprint.marcacao.editar",
  "blueprint.marcacao.remover",
  "blueprint.marcacao.caixaLabel",
  "blueprint.rascunho.contagem",
  "blueprint.rascunho.vazio",
  "blueprint.revisao.comentarioGeral",
  "blueprint.revisao.comentarioGeralPlaceholder",
  "blueprint.revisao.enviar",
  "blueprint.revisao.enviando",
  "blueprint.revisao.enviada",
  "blueprint.revisao.aguardandoEquipe",
  "blueprint.aprovacao.botao",
  "blueprint.aprovacao.dialogTitulo",
  "blueprint.aprovacao.dialogAviso",
  "blueprint.aprovacao.confirmar",
  "blueprint.aprovacao.aprovando",
  "blueprint.aprovacao.sucesso",
  "blueprint.aprovacao.carimbo",
  "blueprint.aprovacao.promessa48h",
  "blueprint.admin.publicarMd",
  "blueprint.admin.colarMd",
  "blueprint.admin.publicarBotao",
  "blueprint.admin.publicando",
  "blueprint.admin.revisoes",
  "erros.revisoes_esgotadas",
  "erros.revisao_ja_aberta",
  "erros.comentario_invalido",
  "erros.blueprint_ja_aprovado",
  "erros.erro_desconhecido",
  "comum.cancelar",
  "briefing.etapas.nav",
  "briefing.etapas.pedido",
  "briefing.etapas.briefing",
  "briefing.etapas.blueprint",
  "briefing.etapas.producao",
  "pedido.evento.blueprint_publicado",
] as const satisfies readonly ChaveI18n[];

/** Chaves da etapa Entrega / Leitura do livro no Espaço do Autor (E04/S2). */
export const CHAVES_DO_LIVRO = [
  "livro.titulo",
  "livro.subtitulo.nao_aberto",
  "livro.subtitulo.aberto",
  "livro.badge.nao_aberto",
  "livro.carimbo.publicado",
  "livro.carimbo.concluido",
  "livro.estreia.kicker",
  "livro.estreia.texto",
  "livro.celebracao.kicker",
  "livro.celebracao.titulo",
  "livro.celebracao.dica",
  "livro.celebracao.fechar",
  "livro.leitor.titulo",
  "livro.leitor.ler_agora",
  "livro.leitor.carregando",
  "livro.leitor.tela_cheia",
  "livro.leitor.fechar_tela_cheia",
  "livro.leitor.formato_nav",
  "livro.leitor.anterior",
  "livro.leitor.proxima",
  "livro.leitor.pdf_titulo",
  "livro.leitor.pdf_fallback",
  "livro.leitor.epub_vazio",
  "livro.downloads.titulo",
  "livro.downloads.pdf",
  "livro.downloads.epub",
  "livro.downloads.docx",
  "livro.link.rotulo",
  "livro.link.copiar",
  "livro.link.copiar_a11y",
  "livro.link.copiado",
  "livro.link.falhou",
  "livro.ficha.titulo",
  "livro.ficha.pedido",
  "livro.ficha.estado",
  "livro.ficha.publicado_em",
  "livro.ficha.formatos",
  "livro.erro.formato_ausente",
  "livro.erro.tentar_de_novo",
  "erros.storage_indisponivel",
  "briefing.etapas.nav",
  "briefing.etapas.pedido",
  "briefing.etapas.briefing",
  "briefing.etapas.blueprint",
  "briefing.etapas.producao",
] as const satisfies readonly ChaveI18n[];

/** Chaves do suporte em plataforma no Espaço do Autor (`/suporte`, `/suporte/[id]`, E06/S1). */
export const CHAVES_DO_SUPORTE = [
  "suporte.tab",
  "suporte.titulo",
  "suporte.meta_lista_zero",
  "suporte.meta_lista_um",
  "suporte.meta_lista",
  "suporte.nova",
  "suporte.nova_titulo",
  "suporte.cancelar",
  "suporte.voltar",
  "suporte.vazio",
  "suporte.assunto",
  "suporte.assunto_placeholder",
  "suporte.assunto_erro",
  "suporte.tipo",
  "suporte.tipo_ajuda",
  "suporte.tipo_duvida",
  "suporte.tipo_reclamacao",
  "suporte.tipo_erro",
  "suporte.pedido_referencia",
  "suporte.pedido_nenhum",
  "suporte.pedido_sem",
  "suporte.pedido_prefixo",
  "suporte.mensagem_primeira",
  "suporte.mensagem_placeholder",
  "suporte.mensagem_erro",
  "suporte.mensagem_resposta",
  "suporte.mensagem_resposta_erro",
  "suporte.carateres_restantes",
  "suporte.enviar",
  "suporte.enviando",
  "suporte.responder",
  "suporte.selo_nova",
  "suporte.estado_aberta",
  "suporte.ultimo_de",
  "suporte.lado_cliente",
  "suporte.lado_equipe",
  "suporte.erro_leitura",
  "suporte.erro_abrir",
  "suporte.erro_envio",
  "suporte.erro_resposta",
  "suporte.tentar_novamente",
  "suporte.nao_encontrada_titulo",
  "suporte.nao_encontrada_corpo",
  "erros.campos_obrigatorios",
  "erros.assunto_obrigatorio",
  "erros.texto_obrigatorio",
  "erros.pedido_alheio",
  "erros.acesso_negado",
  "erros.erro_desconhecido",
] as const satisfies readonly ChaveI18n[];

/** Chaves da página pública permanente do livro (`/l/[token]`, E04/S3). */
export const CHAVES_DO_LIVRO_PUBLICO = [
  "livro.publico.kicker",
  "livro.publico.titulo",
  "livro.publico.subtitulo",
  "livro.publico.leitor.titulo",
  "livro.publico.downloads.titulo",
  "livro.publico.downloads.nota",
  "livro.publico.publicado_em",
  "livro.publico.sem_formatos",
  "livro.leitor.carregando",
  "livro.leitor.tela_cheia",
  "livro.leitor.fechar_tela_cheia",
  "livro.leitor.formato_nav",
  "livro.leitor.anterior",
  "livro.leitor.proxima",
  "livro.leitor.pdf_titulo",
  "livro.leitor.pdf_fallback",
  "livro.leitor.epub_vazio",
  "livro.downloads.pdf",
  "livro.downloads.epub",
  "livro.erro.tentar_de_novo",
  "erros.storage_indisponivel",
  "site.nome",
] as const satisfies readonly ChaveI18n[];

/**
 * O nome de um serviço do catálogo, pela chave que a base guarda
 * (`nome_chave`). O catálogo cresce por migração; um serviço sem texto cai no
 * próprio identificador legível (`design_capa_contracapa` → "Design capa
 * contracapa"), para nunca aparecer um vazio na linha. A descrição sai com a
 * mesma regra, de `<chave>.desc`.
 */
export function chaveDoServico(locale: Locale, nomeChave: string): string {
  const nome = `servico.${nomeChave}`;
  const catalogo = textos(locale) as Record<string, string>;
  return catalogo[nome] ?? legivel(nomeChave);
}

export function descricaoDoServico(locale: Locale, nomeChave: string): string {
  const descricao = `servico.${nomeChave}.desc`;
  const catalogo = textos(locale) as Record<string, string>;
  return catalogo[descricao] ?? "";
}

/**
 * Verdadeiro quando `servico.<nomeChave>` existe no catálogo estático em `pt`.
 * Distingue serviços semeados (traduzidos por código) de serviços criados pelo
 * admin (traduzidos em `app.servicos.traducoes`).
 */
export function temTextoDeCodigo(nomeChave: string): boolean {
  const catalogo = textos("pt") as Record<string, string>;
  return typeof catalogo[`servico.${nomeChave}`] === "string";
}

/**
 * Resolve o nome de um serviço por prioridade:
 * tradução guardada na base (para `en`/`es`) → chave de código → texto original.
 */
export function nomeTraduzido(
  locale: Locale,
  servico: {
    nome_chave: string;
    traducoes?: Partial<Record<"en" | "es", { nome: string; descricao: string | null }>> | null;
  },
): string {
  if (locale === "en" || locale === "es") {
    const dbNome = servico.traducoes?.[locale]?.nome?.trim();
    if (dbNome) return dbNome;
  }
  const catalogo = textos(locale) as Record<string, string>;
  const deCodigo = catalogo[`servico.${servico.nome_chave}`];
  if (deCodigo) return deCodigo;
  return servico.nome_chave;
}

/**
 * Resolve a descrição de um serviço por prioridade:
 * tradução guardada na base (para `en`/`es`) → chave de código → texto original.
 */
export function descricaoTraduzida(
  locale: Locale,
  servico: {
    nome_chave: string;
    descricao_chave?: string | null;
    traducoes?: Partial<Record<"en" | "es", { nome: string; descricao: string | null }>> | null;
  },
): string {
  if (locale === "en" || locale === "es") {
    const dbDesc = servico.traducoes?.[locale]?.descricao?.trim();
    if (dbDesc) return dbDesc;
  }
  const deCodigo = descricaoDoServico(locale, servico.nome_chave);
  if (deCodigo) return deCodigo;
  return servico.descricao_chave ?? "";
}

/**
 * Resolve o nome congelado de um item de pedido/consulta (AD-19):
 * `item.nome_i18n[locale]` → chave de código → texto original.
 */
export function nomeDoItem(
  locale: Locale,
  item: {
    nome_chave: string;
    nome_i18n?: Partial<Record<"en" | "es", string>> | null;
  },
): string {
  if (locale === "en" || locale === "es") {
    const congelado = item.nome_i18n?.[locale]?.trim();
    if (congelado) return congelado;
  }
  const catalogo = textos(locale) as Record<string, string>;
  const deCodigo = catalogo[`servico.${item.nome_chave}`];
  if (deCodigo) return deCodigo;
  return item.nome_chave;
}

/** `publicacao_outras_plataformas` → "Publicacao outras plataformas". */
function legivel(chave: string): string {
  const texto = chave.replace(/_/g, " ").trim();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** O grupo do catálogo (`capa` → "Capa e design"), com a mesma tolerância. */
export function chaveDoGrupo(locale: Locale, grupoChave: string): string {
  const chave = `compor.grupo.${grupoChave}`;
  const catalogo = textos(locale) as Record<string, string>;
  return catalogo[chave] ?? legivel(grupoChave);
}

/**
 * Os textos de um serviço da consulta, prontos para a linha (AD-13): o nome
 * de `servico.<nome>` e a descrição de `servico.<nome>.desc`, que é o mesmo
 * texto que a base guarda em `consulta.<nome>` para o painel de E05
 * (`lib/i18n/textos.test.ts` cobra a igualdade).
 */
export function textosDoConsultavel(
  locale: Locale,
): (nomeChave: string) => { nome: string; descricao: string } {
  const catalogo = textos(locale) as Record<string, string>;
  return (nomeChave: string) => ({
    nome: chaveDoServico(locale, nomeChave),
    descricao: catalogo[`servico.${nomeChave}.desc`] ?? "",
  });
}

/** Os textos que dão nome à página (título, rótulo, apoio, rodapé), os
 * rótulos do chrome e o recorte do formulário, na língua da visita.
 *
 * Durante o pré-render não há cookies (`cookies()` é dado do pedido): o
 * documento nasce no português, a língua do catálogo, e cada pedido traz a
 * sua. É a casca — o primeiro pixel —, não uma tradução em tempo de pedido.
 */
export async function chavesDoCromo(): Promise<ChavesDoCromo> {
  try {
    return chavesDoCromoEm(await idiomaDoPedido());
  } catch {
    return chavesDoCromoEm(DEFAULT_LOCALE);
  }
}

/**
 * R18 (code review 2026-12-18): o par `chavesDoCromoDaVisita` vive em
 * `lib/i18n/sessao.ts` — precisa de `perfilAtual` (server-only), e este
 * módulo é importado por componentes de cliente (`app/error.tsx`).

/** As mesmas chaves numa língua dada — a reserva estática de um `<Suspense>`. */
export function chavesDoCromoEm(locale: Locale): ChavesDoCromo {
  const t = getTextos(locale);
  return {
    locale,
    id: idiomaDoDocumento(locale),
    titulo: t("entrar.titulo"),
    rotulo: t("entrar.rotulo"),
    apoio: t("entrar.apoio"),
    rodape: t("site.rodape"),
    espaco: t("chrome.espaco"),
    perfil: t("chrome.perfil"),
    abaPedidos: t("chrome.abaPedidos"),
    abaSuporte: t("chrome.abaSuporte"),
    tema: t("chrome.tema.rotulo"),
    sair: t("chrome.sair"),
    sairFalhou: t("chrome.sair.falhou"),
    pular: t("comum.pular"),
    pularNavegacao: t("comum.pular.navegacao"),
    idioma: t("chrome.idioma"),
    seguir: t("entrar.seguir"),
    formulario: chavesDaTela(locale, CHAVES_DO_FORMULARIO),
  };
}

/** Os rótulos do chrome sem o recorte da entrada: os outros dois ecrãs. */
export type ChavesDoChrome = Omit<ChavesDoCromo, "formulario">;

export function chavesDoChrome(cromo: ChavesDoCromo): ChavesDoChrome {
  const { locale, id, titulo, rotulo, apoio, rodape, espaco, perfil, abaPedidos, abaSuporte, tema, sair, sairFalhou, pular, pularNavegacao, idioma, seguir } =
    cromo;
  return {
    locale, id, titulo, rotulo, apoio, rodape, espaco, perfil, abaPedidos, abaSuporte, tema,
    sair, sairFalhou, pular, pularNavegacao, idioma, seguir,
  };
}

/** O chrome (com e sem sessão) mais o recorte de uma tela: a mochila de cada página. */
export type ChavesDaMoldura = {
  cromo: ChavesDoCromo;
  textos: ChavesDaTela;
};

/** O chrome com sessão lida e o recorte de uma tela, na língua da visita. */
export async function chavesDaMoldura<const T extends readonly ChaveI18n[]>(
  chaves: T,
  locale?: Locale,
): Promise<ChavesDaMoldura> {
  const cromo = locale ? chavesDoCromoEm(locale) : await chavesDoCromo();
  return { cromo, textos: chavesDaTela(cromo.locale, chaves) };
}

/**
 * A landing (E01-REQ-55): o chrome e os textos de `CHAVES_DA_LANDING` na
 * língua da visita.
 *
 * **O preço não se lê aqui.** Isso é `lerPrecoDaLanding()` em
 * `lib/preco/landing.ts`, que é `server-only`, e a página junta as duas
 * metades. Este módulo chega a componentes de cliente (a composição lê `reais`,
 * o `app/error.tsx` lê os textos), e por isso não pode alcançar o Supabase de
 * servidor por nenhum caminho — nem por import estático, nem por
 * `await import()` (o grafo do cliente resolve os dois; provado em 2026-12-16).
 */
export async function chavesDaLanding(locale?: Locale): Promise<ChavesDaMoldura> {
  return chavesDaMoldura(CHAVES_DA_LANDING, locale);
}

export type ChavesDoCromo = {
  /** A língua que estes textos têm. */
  locale: Locale;
  /** O `lang` que o documento declara para esta língua (`pt-BR`, `en`, `es`). */
  id: string;
  titulo: string;
  rotulo: string;
  apoio: string;
  rodape: string;
  espaco: string;
  perfil: string;
  abaPedidos: string;
  abaSuporte: string;
  tema: string;
  sair: string;
  /** A frase do «Sair» quando o signOut falha (F40). */
  sairFalhou: string;
  /** O segundo salto da moldura: o cabeçalho (F24). */
  pular: string;
  pularNavegacao: string;
  idioma: string;
  /** «Continuar» — o botão que retoma o destino guardado (`/entrar` com sessão). */
  seguir: string;
  formulario: ChavesDaTela;
};

/** Os rótulos da página compilados para um ecrã: o chrome e o recorte dele. */
export function chavesDoEcra<const T extends readonly ChaveI18n[]>(
  locale: Locale,
  chaves: T,
): ChavesDoChrome & { textos: ChavesDaTela } {
  return { ...chavesDoChrome(chavesDoCromoEm(locale)), textos: chavesDaTela(locale, chaves) };
}

export type ChavesDoEcra = ChavesDoChrome & { textos: ChavesDaTela };

/**
 * Texto com marcas simples: `{nome}` é substituído pelo valor dado. Uma marca
 * sem valor fica como está — é erro de programação e aparece em claro, não
 * numa frase truncada.
 */
export function preencher(texto: string, valores: Record<string, string | number>): string {
  return texto.replace(/\{(\w+)\}/g, (marca, chave: string) =>
    chave in valores ? String(valores[chave]) : marca,
  );
}

/** Data/hora da editora (São Paulo), no formato de ficha: `11/12 · 09:24`. */
export function dataDaEditora(instante: Date | string): string {
  const data = typeof instante === "string" ? new Date(instante) : instante;
  if (Number.isNaN(data.getTime())) return "";
  const formatador = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  // O separador entre data e hora vem do locale (", "); a ficha usa " · ".
  const partes = formatador.formatToParts(data);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${valor("day")}/${valor("month")} · ${valor("hour")}:${valor("minute")}`;
}

/** Só a hora: `09:24`. */
export function horaDaEditora(instante: Date | string): string {
  const data = typeof instante === "string" ? new Date(instante) : instante;
  if (Number.isNaN(data.getTime())) return "";
  const formatador = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const partes = formatador.formatToParts(data);
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${valor("hour")}:${valor("minute")}`;
}

/**
 * Centavos para reais (`R$ 341,90` no português, `R$ 341.90` nas outras
 * línguas, que usam o ponto como separador decimal — EXPERIENCE §`landing`).
 *
 * O símbolo e o espaço são os da casa em todas as línguas — é a moeda do Pix,
 * não uma conversão, e o `Intl` do inglês escreveria `R$341.90`, sem espaço. O
 * espanhol do `Intl` volta ao formato do português, daí a decisão dos dois
 * separadores sem depender dele. Sempre dois dígitos, nunca centavos
 * escondidos, e o milhar separado como antes (`R$ 1.234,56`, não `R$ 1234,56`):
 * os totais do pedido são lidos por `Intl` no português e essa parte não muda.
 */
export function reais(centavos: number, locale: Locale = DEFAULT_LOCALE): string {
  const [inteiros, decimais] = (centavos / 100).toFixed(2).split(".");
  const sepMilhar = locale === DEFAULT_LOCALE ? "." : ",";
  const milhar = inteiros.replace(/\B(?=(\d{3})+(?!\d))/g, sepMilhar);
  // O espaço é o comum, não o não-separável do `Intl`: as frases dos catálogos
  // encostam a `{total}` a uma palavra, e um espaço que não parte mudava a
  // quebra de linha das composições que já existem.
  return locale === DEFAULT_LOCALE ? `R$ ${milhar},${decimais}` : `R$ ${milhar}.${decimais}`;
}
