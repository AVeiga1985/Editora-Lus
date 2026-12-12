import { cookies } from "next/headers";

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
 */
export async function idiomaDoPedido(): Promise<Locale> {
  const valor = (await cookies()).get(COOKIE_DO_IDIOMA)?.value;
  return isLocale(valor) ? valor : DEFAULT_LOCALE;
}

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
  "cadastro.form.continuar",
  "cadastro.form.guardando",
  "cadastro.erro.sistema",
  "cadastro.sucesso",
  "chrome.sair",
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
export const CHAVES_DA_NEGACAO = ["admin.negado"] as const satisfies readonly ChaveI18n[];

/**
 * Os textos que dão nome à página (título, rótulo, apoio, rodapé), os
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

/** As mesmas chaves numa língua dada — a reserva estática de um `<Suspense>`. */
export function chavesDoCromoEm(locale: Locale): ChavesDoCromo {
  const t = getTextos(locale);
  return {
    locale,
    titulo: t("entrar.titulo"),
    rotulo: t("entrar.rotulo"),
    apoio: t("entrar.apoio"),
    rodape: t("site.rodape"),
    espaco: t("chrome.espaco"),
    perfil: t("chrome.perfil"),
    tema: t("chrome.tema.rotulo"),
    sair: t("chrome.sair"),
    idioma: t("chrome.idioma"),
    seguir: t("entrar.seguir"),
    formulario: chavesDaTela(locale, CHAVES_DO_FORMULARIO),
  };
}

/** Os rótulos do chrome sem o recorte da entrada: os outros dois ecrãs. */
export type ChavesDoChrome = Omit<ChavesDoCromo, "formulario">;

export function chavesDoChrome(cromo: ChavesDoCromo): ChavesDoChrome {
  const { locale, titulo, rotulo, apoio, rodape, espaco, perfil, tema, sair, idioma, seguir } =
    cromo;
  return { locale, titulo, rotulo, apoio, rodape, espaco, perfil, tema, sair, idioma, seguir };
}

export type ChavesDoCromo = {
  /** A língua que estes textos têm. */
  locale: Locale;
  titulo: string;
  rotulo: string;
  apoio: string;
  rodape: string;
  espaco: string;
  perfil: string;
  tema: string;
  sair: string;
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

/** Centavos para `R$ 341,90` (sempre com vírgula e dois dígitos). */
export function reais(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  }).format(centavos / 100);
}
