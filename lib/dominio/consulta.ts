import { normalizarNomeTraduzido, type NomeTraduzido, type Servico } from "@/lib/dominio/catalogo";

/**
 * A consulta de serviços (E01-REQ-36..40): o outro lado do catálogo.
 *
 * O que vive aqui é puro e não fala com a base:
 *
 *   * **o que é consultável** — os serviços da secção `consulta`, na ordem do
 *     catálogo. Nenhum deles tem preço, e nenhum entra num pedido (REQ-38);
 *   * **como as oito linhas se pintam** — dois grupos, `Serviços` e depois
 *     `Pacotes`, como o mockup `e01-consultar.html`. O agrupamento da
 *     composição (`gruposDoCatalogo`) não serve: filtra a secção `catalogo` e
 *     deixaria a lista vazia;
 *   * **a contagem da barra** — quantos serviços estão escolhidos, para a
 *     frase e para o botão ("Fazer consulta · 2"). Conta, não soma (REQ-38);
 *   * **a leitura da resposta** de `app.consulta_criar`, incluindo o recibo.
 *
 * A consulta é um objeto próprio (AD-22): não tem total, Pix nem estado de
 * pedido, e não entra em `pedido_eventos`. Nada neste ficheiro inventa um
 * preço.
 */

/** O enum `app.estado_consulta`. */
export type EstadoDaConsulta = "aberta" | "atendida";

/** Um serviço da consulta, na tela: o id, o nome e a descrição que a linha mostra. */
export type Consultavel = {
  id: string;
  nome_chave: string;
  nome: string;
  descricao: string;
  grupo_chave: string | null;
  ordem: number;
};

/** Um grupo da lista (`servicos` ou `pacotes`). */
export type GrupoDaConsulta = {
  grupo_chave: "servicos" | "pacotes";
  servicos: Consultavel[];
};

/** Uma linha do recibo: o serviço pedido, pelo nome que a linha mostrou. */
export type ItemDaConsulta = {
  servico_id: string;
  nome_chave: string;
  nome_i18n?: NomeTraduzido | null;
  nome: string;
  grupo_chave: string | null;
  ordem: number;
};

/** A consulta gravada, como a página pinta o recibo. */
export type ConsultaRecebida = {
  consulta_id: string;
  criado_em: string;
  servicos: ItemDaConsulta[];
};

/**
 * Os serviços da consulta, sem os vendáveis. A ordem é a do catálogo
 * (`ordem`, com o `id` a desempatar) — a mesma que a RPC usa para gravar os
 * itens, para que o recibo não reordene o que a lista mostrou.
 */
export function consultaveis(servicos: readonly Servico[]): Servico[] {
  return servicos
    .filter((servico) => servico.secao === "consulta")
    .sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id));
}

/**
 * As linhas em dois grupos: tudo o que não é `pacotes` em `Serviços`, e os
 * três pacotes em `Pacotes`, por último — a regra do mockup e a mesma da
 * composição, que fecha o bloco nos pacotes.
 *
 * O nome e a descrição vêm das chaves de `lib/i18n` (`servico.<nome>` e
 * `servico.<nome>.desc`), nunca do texto da base: a base guarda o
 * identificador e o preço, o texto vive em código (AD-13).
 */
export function gruposDaConsulta(
  servicos: readonly Servico[],
  textos: { nome: (servico: Servico) => string; descricao: (servico: Servico) => string },
): GrupoDaConsulta[] {
  const linhas = consultaveis(servicos).map<Consultavel>((servico) => ({
    id: servico.id,
    nome_chave: servico.nome_chave,
    nome: textos.nome(servico),
    descricao: textos.descricao(servico),
    grupo_chave: servico.grupo_chave,
    ordem: servico.ordem,
  }));

  const grupos: GrupoDaConsulta[] = [];
  const semPacotes = linhas.filter((linha) => linha.grupo_chave !== "pacotes");
  const pacotes = linhas.filter((linha) => linha.grupo_chave === "pacotes");
  if (semPacotes.length > 0) grupos.push({ grupo_chave: "servicos", servicos: semPacotes });
  if (pacotes.length > 0) grupos.push({ grupo_chave: "pacotes", servicos: pacotes });
  return grupos;
}

/**
 * A contagem da barra: quantos serviços estão escolhidos. `um` só é
 * verdadeiro com exatamente um — é ele que escolhe entre "1 serviço
 * escolhido" e "{n} serviços escolhidos".
 */
export function contagemDaConsulta(ids: readonly string[]): {
  n: number;
  um: boolean;
  vazio: boolean;
} {
  const n = ids.length;
  return { n, um: n === 1, vazio: n === 0 };
}

/** O que a resposta de `app.consulta_criar` diz à tela, já classificado. */
export type RespostaDaConsulta =
  | { ok: true; codigo: "consulta_criada"; chave: string; consulta: ConsultaRecebida }
  | {
      ok: false;
      codigo: string;
      chave: string;
      /** `servico_invalido`: o nome (chave de i18n) do serviço que falhou. */
      nome?: string | null;
      /** `servico_invalido`: o id do serviço que falhou. */
      servicoId?: string | null;
    };

type Json = Record<string, unknown> | null;

function itensDe(bruto: unknown): ItemDaConsulta[] {
  if (!Array.isArray(bruto)) return [];
  return bruto
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => ({
      servico_id: String(item.servico_id ?? ""),
      nome_chave: String(item.nome_chave ?? ""),
      nome_i18n: normalizarNomeTraduzido(item.nome_i18n),
      nome: String(item.nome ?? item.nome_chave ?? ""),
      grupo_chave: typeof item.grupo_chave === "string" ? item.grupo_chave : null,
      ordem: Number(item.ordem ?? 0),
    }));
}

/**
 * Lê a resposta da RPC. O contrato é `{ ok, codigo, chave_i18n, … }`: uma
 * resposta com `ok` e um id de consulta é um recibo; qualquer outra coisa é
 * uma recusa com a chave que o servidor mandou, e a tela mostra a frase dela —
 * aqui nunca se inventa texto novo nem se trata um erro de base como sucesso.
 *
 * `recusas.de_reserva` é a chave usada quando a resposta não traz nenhuma (a
 * RPC falhou a meio, o `data` veio vazio): `consulta.erro.sistema`.
 */
export function reduzirResposta(
  bruto: unknown,
  recusas: { de_reserva: string } = { de_reserva: "consulta.erro.sistema" },
): RespostaDaConsulta {
  const resposta = (bruto && typeof bruto === "object" ? bruto : null) as Json;
  const chave =
    typeof resposta?.chave_i18n === "string" && resposta.chave_i18n
      ? resposta.chave_i18n
      : recusas.de_reserva;

  if (resposta?.ok !== true) {
    return {
      ok: false,
      codigo: typeof resposta?.codigo === "string" ? resposta.codigo : "sistema",
      chave,
      nome: typeof resposta?.nome_chave === "string" ? resposta.nome_chave : null,
      servicoId: typeof resposta?.servico_id === "string" ? resposta.servico_id : null,
    };
  }

  const id = typeof resposta.consulta_id === "string" ? resposta.consulta_id : "";
  if (!id) {
    // `ok` sem id não é uma consulta gravada: tratar como recusa, porque um
    // recibo sem consulta prometia um registo que não existe.
    return { ok: false, codigo: "sistema", chave: recusas.de_reserva };
  }

  const linhas = itensDe(resposta.servicos);

  return {
    ok: true,
    codigo: "consulta_criada",
    chave,
    consulta: {
      consulta_id: id,
      criado_em: typeof resposta.criado_em === "string" ? resposta.criado_em : "",
      servicos: linhas,
    },
  };
}

/** A consulta aberta do cliente, para a nota de `com_aberta` (informativa). */
export type ConsultaAberta = {
  consulta_id: string;
  criado_em: string;
};

/**
 * A nota de `com_aberta` só é um aviso: diz quando a consulta anterior foi
 * pedida e que outra pode ser pedida. **Não** mexe na seleção nem no botão —
 * a EXPERIENCE falava em "seleção vazia" para este estado, mas o PLAN manda
 * que a nota nunca afete a escolha, e é o PLAN que vale: nada aqui devolve
 * uma escolha, e a tela não a altera por causa desta nota.
 */
export function notaDaAberta(aberta: ConsultaAberta | null | undefined): ConsultaAberta | null {
  return aberta ?? null;
}
