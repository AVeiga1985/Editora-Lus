/**
 * O catálogo do pedido, tal como a composição o mostra e tal como a URL o
 * carrega (E01-REQ-10, REQ-11, REQ-14, REQ-23).
 *
 * Duas coisas vivem aqui, ambas puras:
 *
 * 1. **A leitura da URL.** A escolha de quem compõe fica em `?livro=0` e
 *    `?servicos=<uuid>,<uuid>`: um `GET` partilhável, um botão "voltar" do
 *    browser que devolve a escolha, e nada gravado antes de criar o pedido
 *    (REQ-11). Ids que não sejam UUID, repetidos ou em número absurdo são
 *    descartados na leitura — a RPC volta a validar contra o catálogo
 *    (REQ-14), mas a tela não tem de mostrar lixo na URL.
 *
 * 2. **O agrupamento das linhas.** Os vendáveis vêm da vista pública
 *    `public.servicos` com `grupo_chave`; a tela pinta-os pelos grupos e
 *    mantém a ordem do catálogo (`ordem`).
 *
 * Nada aqui soma preços: o total é sempre o de `pedido_simular` (AD-6).
 */

/** As duas secções do catálogo. Só `catalogo` entra no pedido (REQ-10/14). */
export type SecaoServico = "catalogo" | "consulta";

/** Tradução automática de um serviço para um idioma não-fonte (`en` ou `es`). */
export type TraducaoDeServico = {
  nome: string;
  descricao: string | null;
};

/** Mapa de traduções dinâmicas guardadas em `app.servicos.traducoes`. */
export type TraducoesDeServico = Partial<Record<"en" | "es", TraducaoDeServico>>;

/** Snapshot do nome traduzido congelado em `pedido_itens`/`consulta_itens` (AD-19). */
export type NomeTraduzido = Partial<Record<"en" | "es", string>>;

/** Um serviço como a vista `public.servicos` o entrega. */
export type Servico = {
  id: string;
  secao: SecaoServico;
  nome_chave: string;
  grupo_chave: string | null;
  descricao_chave: string | null;
  valor_centavos: number | null;
  prazo_horas: number | null;
  ordem: number;
  traducoes?: TraducoesDeServico | null;
};

/** Normaliza `jsonb` de `app.servicos.traducoes` sem confiar na forma. */
export function normalizarTraducoes(bruto: unknown): TraducoesDeServico {
  if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) return {};
  const obj = bruto as Record<string, unknown>;
  const resultado: TraducoesDeServico = {};

  for (const idioma of ["en", "es"] as const) {
    const entrada = obj[idioma];
    if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) continue;
    const reg = entrada as Record<string, unknown>;
    const nome = typeof reg.nome === "string" ? reg.nome.trim() : "";
    if (!nome) continue;
    const descricaoBruta = typeof reg.descricao === "string" ? reg.descricao.trim() : "";
    resultado[idioma] = {
      nome,
      descricao: descricaoBruta ? descricaoBruta : null,
    };
  }

  return resultado;
}

/** Normaliza `jsonb` de `pedido_itens.nome_i18n` / `consulta_itens.nome_i18n`. */
export function normalizarNomeTraduzido(bruto: unknown): NomeTraduzido {
  if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) return {};
  const obj = bruto as Record<string, unknown>;
  const resultado: NomeTraduzido = {};

  for (const idioma of ["en", "es"] as const) {
    const valor = typeof obj[idioma] === "string" ? obj[idioma].trim() : "";
    if (valor) resultado[idioma] = valor;
  }

  return resultado;
}

/** Um grupo de serviços na tela (`Capa`, `Registro`, `Publicação`, …). */
export type GrupoDeServicos = {
  grupo_chave: string;
  servicos: Servico[];
};

/** Os grupos por ordem de catálogo; um serviço sem grupo cai em `outros`. */
export const GRUPO_SEM_NOME = "outros";

/**
 * A ordem dos grupos na tela. É a ordem das filas do catálogo
 * (`capa, registro, publicacao, producao, copy, marketing, pacotes`); um grupo
 * que não esteja na lista vai para o fim, pela ordem do primeiro serviço.
 */
const ORDEM_DOS_GRUPOS = [
  "capa",
  "registro",
  "publicacao",
  "producao",
  "copy",
  "marketing",
  "pacotes",
];

/**
 * Separa os vendáveis dos consultáveis e agrupa os primeiros. Os consultáveis
 * ficam de fora da composição — não têm preço e não entram no pedido (REQ-10).
 */
export function gruposDoCatalogo(servicos: readonly Servico[]): GrupoDeServicos[] {
  const grupos = new Map<string, Servico[]>();
  for (const servico of servicos) {
    if (servico.secao !== "catalogo") continue;
    const chave = servico.grupo_chave || GRUPO_SEM_NOME;
    const lista = grupos.get(chave);
    if (lista) lista.push(servico);
    else grupos.set(chave, [servico]);
  }

  const ordemDe = (chave: string) => {
    const indice = ORDEM_DOS_GRUPOS.indexOf(chave);
    return indice === -1 ? ORDEM_DOS_GRUPOS.length : indice;
  };

  return [...grupos.entries()]
    .map(([grupo_chave, lista]) => ({
      grupo_chave,
      // `ordem` é a ordem do catálogo; `id` desempata (dois serviços com a
      // mesma ordem ainda têm de aparecer sempre na mesma posição).
      servicos: [...lista].sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id)),
    }))
    .sort(
      (a, b) =>
        ordemDe(a.grupo_chave) - ordemDe(b.grupo_chave) ||
        (a.servicos[0]?.ordem ?? 0) - (b.servicos[0]?.ordem ?? 0),
    );
}

/** Só os vendáveis, por ordem de catálogo. */
export function vendaveis(servicos: readonly Servico[]): Servico[] {
  return servicos
    .filter((servico) => servico.secao === "catalogo")
    .sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id));
}

/** Um id que a base aceitaria como UUID (a versão não importa). */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** O teto de itens numa URL: o catálogo tem 11 vendáveis. */
export const MAXIMO_DE_SERVICOS = 11;

/**
 * A escolha de quem compõe, como vive na URL.
 *
 * `incluiCriacao` é verdadeiro **por omissão**: a criação do livro é o
 * produto, e um visitante que desmarque um serviço não pode perder a base por
 * distração. Só `?livro=0` a desmarca (REQ-11).
 */
export type Escolha = {
  incluiCriacao: boolean;
  servicos: string[];
};

export const ESCOLHA_INICIAL: Escolha = { incluiCriacao: true, servicos: [] };

/** O que a leitura de uma URL esquisita soube classificar. */
export type LeituraDaEscolha = {
  escolha: Escolha;
  /** Ids que a URL trazia e não são UUID — saem com nota (REQ-11). */
  invalidos: string[];
  /** Ids repetidos: contam uma vez só (a RPC recusaria duplicados). */
  repetidos: string[];
  /** Itens cortados pelo teto de `MAXIMO_DE_SERVICOS`. */
  excedentes: number;
};

/**
 * Lê `?livro=` e `?servicos=` de uma URL. Aceita as duas formas em que o Next
 * entrega as buscas: uma string ou uma lista de strings (o mesmo parâmetro
 * repetido). Não sabe que ids existem no catálogo — isso é do servidor
 * (`pedido_simular` devolve `removidos`).
 */
export function lerEscolha(
  parametros: { livro?: string | string[]; servicos?: string | string[] } = {},
): LeituraDaEscolha {
  const livro = Array.isArray(parametros.livro) ? parametros.livro[0] : parametros.livro;
  const incluiCriacao = !(livro === "0" || livro === "false");

  const bruto = parametros.servicos;
  const pedacos = (Array.isArray(bruto) ? bruto : bruto ? [bruto] : [])
    .flatMap((valor) => valor.split(","))
    .map((valor) => valor.trim())
    .filter(Boolean);

  const invalidos: string[] = [];
  const repetidos: string[] = [];
  const vistos = new Set<string>();
  const servicos: string[] = [];

  for (const id of pedacos) {
    if (!UUID.test(id)) {
      // A nota da tela não pode crescer com a URL: uma lista de lixo é uma
      // lista de lixo, e a mensagem diz o mesmo com os primeiros ids.
      if (invalidos.length < MAXIMO_DE_SERVICOS && !invalidos.includes(id)) invalidos.push(id);
      continue;
    }
    const canonico = id.toLowerCase();
    if (vistos.has(canonico)) {
      if (repetidos.length < MAXIMO_DE_SERVICOS && !repetidos.includes(canonico)) {
        repetidos.push(canonico);
      }
      continue;
    }
    vistos.add(canonico);
    servicos.push(canonico);
  }

  const excedentes = Math.max(0, servicos.length - MAXIMO_DE_SERVICOS);

  return {
    escolha: { incluiCriacao, servicos: servicos.slice(0, MAXIMO_DE_SERVICOS) },
    invalidos,
    repetidos,
    excedentes,
  };
}

/**
 * Escreve a escolha de volta na URL, **só com o que muda** em relação ao que
 * é omissão: sem criação do livro, `livro=0`; sem serviços, o parâmetro some.
 * Uma escolha por omissão devolve `""` (a URL limpa, partilhável e cacheável).
 *
 * `outros` preserva parâmetros que não são da composição (o `destino` da
 * entrada, por exemplo): a composição não apaga a navegação de quem chegou.
 */
export function escreverEscolha(
  escolha: Escolha,
  outros: Record<string, string | undefined> = {},
): string {
  const busca = new URLSearchParams();
  for (const [chave, valor] of Object.entries(outros)) {
    if (valor && chave !== "livro" && chave !== "servicos") busca.set(chave, valor);
  }
  if (!escolha.incluiCriacao) busca.set("livro", "0");
  if (escolha.servicos.length > 0) busca.set("servicos", escolha.servicos.join(","));
  const texto = busca.toString();
  return texto ? `?${texto}` : "";
}

/** Marca ou desmarca um serviço, devolvendo sempre uma escolha nova. */
export function alternarServico(escolha: Escolha, id: string): Escolha {
  const canonico = id.toLowerCase();
  const tem = escolha.servicos.includes(canonico);
  return {
    ...escolha,
    servicos: tem
      ? escolha.servicos.filter((servico) => servico !== canonico)
      : [...escolha.servicos, canonico].slice(0, MAXIMO_DE_SERVICOS),
  };
}

/** Ligar ou desligar a criação do livro (REQ-11, REQ-13). */
export function alternarCriacao(escolha: Escolha, incluiCriacao: boolean): Escolha {
  return { ...escolha, incluiCriacao };
}

/**
 * A escolha está vazia — nem livro nem serviços (REQ-13). Não olha para o
 * catálogo: uma escolha com ids que já saíram **não** está vazia aqui, porque
 * quem decide isso é a resposta da RPC (`total_vazio` / `servico_indisponivel`),
 * com os nomes das linhas.
 */
export function escolhaVazia(escolha: Escolha): boolean {
  return !escolha.incluiCriacao && escolha.servicos.length === 0;
}
