"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import type { ConsultaRecebida, GrupoDaConsulta, RespostaDaConsulta } from "@/lib/dominio/consulta";
import { escreverEscolha } from "@/lib/dominio/catalogo";
import { dataDaEditora, preencher, type Locale } from "@/lib/i18n";

/**
 * `/consultar` — a lista dos oito serviços sem preço (E01-REQ-36..40).
 *
 * A regra que dá forma a tudo: **a consulta termina sem número.** As linhas não
 * têm preço à direita (o lugar fica vazio de propósito), a barra conta serviços
 * e nunca soma, e o recibo diz "Valor: a combinar" no lugar de um total
 * (REQ-38). Nenhum estado deste ecrã mostra R$, Pix ou número de pedido.
 *
 * A escolha vive na URL (`?servicos=`), como na composição: quem vai a
 * `/entrar` por não ter sessão volta com a mesma escolha marcada (REQ-39), e
 * uma consulta recebida também é um endereço (`?consulta=<id>`). Marcar caixas
 * não grava nada; só o envio grava.
 *
 * A nota de `com_aberta` é informativa: nunca limpa a seleção nem desliga o
 * botão (é a decisão do PLAN).
 */
type Props = {
  /** Os grupos já pintados: `Serviços` e depois `Pacotes`. */
  grupos: GrupoDaConsulta[];
  /** A seleção que a URL trazia, já validada pela página. */
  escolhidos: string[];
  /** Ids que a URL trazia e o catálogo já não tem, ou que a escolha cortou:
   *  a nota «deixou de estar disponível» (E01-REQ-37). */
  indisponiveis: number;
  /** Outros parâmetros da URL a preservar. */
  outros: Record<string, string | undefined>;
  /** Há sessão? Sem ela, a barra mostra o link para entrar com a escolha na URL. */
  comSessao: boolean;
  /** A consulta mais recente ainda aberta: a nota informativa, se houver. */
  aberta: { consulta_id: string; criado_em: string } | null;
  /** A consulta gravada que a URL traz (`?consulta=<id>`), para o recibo. */
  recibo: ConsultaRecebida | null;
  locale: Locale;
  textos: Record<string, string>;
  /** O envio: a Server Action de `actions/consultar.ts`, pelo loader. */
  enviar: (ids: readonly string[]) => Promise<RespostaDaConsulta>;
};

/**
 * O estado do ecrã. `recebida` guarda o recibo a pintar; `erro` guarda a frase
 * que o servidor mandou (ou a de reserva) — a escolha continua marcada.
 */
type Estado =
  | { nome: "escolhendo" | "enviando" }
  | { nome: "recebida"; recibo: ConsultaRecebida }
  | { nome: "erro"; chave: string; nomeDoServico: string | null };

export default function Consulta({
  grupos,
  escolhidos,
  indisponiveis,
  outros,
  comSessao,
  aberta,
  recibo,
  locale,
  textos,
  enviar,
}: Props) {
  const t = (chave: string) => textos[chave] ?? chave;
  const router = useRouter();

  /**
   * Os nomes já pintados da lista, por id e por chave: é daqui que o recibo
   * e a recusa falam — a RPC não devolve texto, só chaves (AD-13), e a
   * língua da visita é da tela, não da base.
   */
  const nomesPintados = new Map<string, string>();
  for (const servico of grupos.flatMap((grupo) => grupo.servicos)) {
    nomesPintados.set(servico.id, servico.nome);
    nomesPintados.set(servico.nome_chave, servico.nome);
  }
  const nomePintado = (idOuChave: string | null | undefined): string | null =>
    (idOuChave ? nomesPintados.get(idOuChave) ?? null : null);
  const [selecao, setSelecao] = useState<string[]>(escolhidos);
  /**
   * A escolha de agora, fora do render (R4): `pedir()` lê daqui, e não do
   * `selecao` que a closure capturou. Dois `onChange` no mesmo lote atualizam o
   * estado mas não a closure, e a RPC receberia a lista anterior.
   */
  const escolhaAtual = useRef<string[]>(escolhidos);
  const [consultaAberta, setConsultaAberta] = useState(aberta);
  const [anuncioRetorno, setAnuncioRetorno] = useState("");
  const [estado, setEstado] = useState<Estado>(
    recibo ? { nome: "recebida", recibo } : { nome: "escolhendo" },
  );
  const inicioDaLista = useRef<HTMLHeadingElement>(null);
  const inicioDoRecibo = useRef<HTMLHeadingElement>(null);
  const alertaDeErro = useRef<HTMLDivElement>(null);
  const frameRetorno = useRef<number | null>(null);

  function cancelarAnuncioRetorno() {
    if (frameRetorno.current !== null) {
      cancelAnimationFrame(frameRetorno.current);
      frameRetorno.current = null;
    }
    setAnuncioRetorno("");
  }

  const n = selecao.length;
  const vazio = n === 0;
  const enviando = estado.nome === "enviando";

  // AIDEV-NOTE: E07-REQ-12 — move o foco para o título do recibo em qualquer entrada no estado `recebida`.
  useEffect(() => {
    if (estado.nome === "recebida") inicioDoRecibo.current?.focus();
  }, [estado.nome]);

  // AIDEV-NOTE: E07-REQ-13, E07-REQ-14, E07-REQ-15 — foca o alerta em cada erro, inclusive repetidos.
  useEffect(() => {
    if (estado.nome === "erro") alertaDeErro.current?.focus();
  }, [estado]);

  // AIDEV-NOTE: E07-REQ-11 — preenche a região viva pós-hidratação para garantir anúncio no DOM.
  useEffect(() => {
    if (recibo || escolhidos.length === 0) return;
    const nomesRepostos = [...new Set(escolhidos)]
      .map((id) => nomesPintados.get(id))
      .filter((nome): nome is string => Boolean(nome));
    if (nomesRepostos.length === 0) return;
    frameRetorno.current = requestAnimationFrame(() => {
      frameRetorno.current = null;
      setAnuncioRetorno(
        preencher(textos["consulta.retorno.anuncio"] ?? "consulta.retorno.anuncio", {
          servicos: nomesRepostos.join(", "),
        }),
      );
    });
    return () => {
      if (frameRetorno.current !== null) {
        cancelAnimationFrame(frameRetorno.current);
        frameRetorno.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // O `consulta` é só do recibo: sai dos parâmetros preservados quando a
  // escolha se escreve, para um recibo velho não acompanhar a escolha nova.
  const outrosDaEscolha = Object.fromEntries(
    Object.entries(outros).filter(([chave]) => chave !== "consulta"),
  );

  /**
   * A escolha vive na URL (REQ-39), escrita pela mesma `escreverEscolha` da
   * composição — um só dialecto de `?servicos=` no produto, com a omissão
   * limpada e os `outros` preservados pela mesma função. `incluiCriacao` é
   * sempre verdadeiro: a consulta não tem livro, e o parâmetro nunca é
   * escrito. `replaceState` e não `push`: marcar caixas não é navegar.
   */
  function escreverNaUrl(nova: readonly string[], reciboId: string | null = null) {
    const busca = escreverEscolha(
      { incluiCriacao: true, servicos: [...nova] },
      reciboId ? { ...outrosDaEscolha, consulta: reciboId } : outrosDaEscolha,
    );
    // As vírgulas à vista, como o mockup mostra (`?servicos=a,b`): é só
    // aparência — `encodeURIComponent` no destino trata o resto igual.
    const texto = busca.replaceAll("%2C", ",");
    try {
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${texto}`);
    } catch {
      // A URL é o endereço da escolha, não a escolha: se o browser recusar a
      // reescrita, as caixas continuam marcadas e o envio continua a valer.
    }
  }

  /** Marca ou desmarca: a escolha muda e a URL acompanha, sem gravar nada. */
  function alternar(id: string) {
    cancelarAnuncioRetorno();
    const novo = selecao.includes(id) ? selecao.filter((outro) => outro !== id) : [...selecao, id];
    escolhaAtual.current = novo;
    setSelecao(novo);
    escreverNaUrl(novo);
  }

  async function pedir() {
    if (vazio || enviando) return;
    cancelarAnuncioRetorno();
    setEstado({ nome: "enviando" });
    const escolha = escolhaAtual.current;
    try {
      const resposta = await enviar(escolha);
      if (resposta.ok) {
        // O recibo também é um endereço: recarregar ou partilhar a aba mostra
        // a mesma consulta, sem criar outra. Os nomes dos serviços voltam à
        // língua da visita — a resposta traz chaves, não texto (AD-13).
        //
        // A escrita da URL é acessória (R10): a consulta já está gravada, e
        // um `History` que recusa (`replaceState` limitado pelo browser) não
        // pode transformar «Consulta recebida» em «erro de rede» (REQ-40).
        try {
          escreverNaUrl(escolha, resposta.consulta.consulta_id);
        } catch {
          // Sem endereço partilhável, mas com recibo.
        }
        setConsultaAberta({
          consulta_id: resposta.consulta.consulta_id,
          criado_em: resposta.consulta.criado_em,
        });
        setEstado({
          nome: "recebida",
          recibo: {
            ...resposta.consulta,
            servicos: resposta.consulta.servicos.map((servico) => ({
              ...servico,
              nome: nomePintado(servico.nome_chave) ?? nomePintado(servico.servico_id) ?? servico.nome_chave,
            })),
          },
        });
        return;
      }
      // `servico_invalido` traz a chave do serviço que a RPC recusou; a frase
      // da chave não o inclui, e a pessoa precisa de saber qual tirar.
      setEstado({
        nome: "erro",
        chave: resposta.chave,
        nomeDoServico: nomePintado(resposta.nome) ?? nomePintado(resposta.servicoId),
      });
    } catch {
      setEstado({ nome: "erro", chave: "comum.erro.rede", nomeDoServico: null });
    }
  }

  /** "Pedir outra consulta": a lista volta vazia, com a nota da que ficou. */
  function pedirOutra() {
    cancelarAnuncioRetorno();
    escolhaAtual.current = [];
    setSelecao([]);
    escreverNaUrl([]);
    setEstado({ nome: "escolhendo" });
    // O foco vai ao título da lista: é o que mudou no ecrã.
    requestAnimationFrame(() => inicioDaLista.current?.focus());
  }

  // ------------------------------------------------------------------
  // Consulta recebida: o recibo, sem preço, sem total e sem Pix (REQ-38).
  // ------------------------------------------------------------------
  if (estado.nome === "recebida") {
    return (
      <main id="conteudo" tabIndex={-1} className="flex-1">
        {anuncio(t("consulta.recebida.selo"))}
        <ReciboDaConsulta
          recibo={estado.recibo}
          locale={locale}
          t={t}
          onOutra={pedirOutra}
          inicio={inicioDoRecibo}
        />
      </main>
    );
  }

  /**
   * A região viva do anúncio (decisão do PLAN): **a mesma** região nos dois
   * estados — existe antes de a escolha mudar, e só o texto é que muda, para
   * o leitor de ecrã anunciar «Consulta recebida» no envio direto sem
   * ninguém mover o foco. Vazia durante a escolha: a contagem visível
   * (`role="status"`, na barra) já anuncia as mudanças dela.
   */
  function anuncio(texto: string) {
    return (
      <p role="status" aria-live="polite" className="sr-only" data-anuncio>
        {texto}
      </p>
    );
  }

  const rotuloDoBotao = enviando
    ? t("consulta.enviando")
    : vazio
      ? t("consulta.enviar")
      : preencher(t("consulta.enviar.contagem"), { n });
  const contagem =
    n === 0
      ? t("consulta.contagem.nenhum")
      : n === 1
        ? t("consulta.contagem.um")
        : preencher(t("consulta.contagem.varios"), { n });
  // AIDEV-NOTE: incluiCriacao: true é intencional aqui (sem livro em /consultar) para omitir ?livro=0.
  const busca = escreverEscolha(
    { incluiCriacao: true, servicos: [...selecao] },
    outrosDaEscolha,
  ).replaceAll("%2C", ",");
  const hrefEntrada = `/entrar?destino=${encodeURIComponent(`/consultar${busca}`)}`;

  return (
    <main id="conteudo" tabIndex={-1} className="flex-1">
      {anuncio("")}
      {/*
        O `<main id="conteudo">` é da página, não da moldura do grupo
        (`app/(chrome)/layout.tsx`): é ele o destino do salto «Ir para o
        conteúdo», e o `tabIndex={-1}` é o que o deixa receber o foco. A
        coluna de conteúdo fica dentro dele, como um `<div>`.
      */}
      <div
        className="m-consulta__corpo mx-auto w-full max-w-[720px] px-5 pt-4 sm:pt-6"
        lang={locale}
      >
      <a className="m-button m-button--quiet self-start" href="/entrar">
        {t("consulta.voltar")}
      </a>

      <section className="mt-6 flex flex-col gap-3" aria-labelledby="consulta-titulo">
        <p className="m-label">{t("consulta.rotulo")}</p>
        <h1
          id="consulta-titulo"
          ref={inicioDaLista}
          tabIndex={-1}
          className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
        >
          {t("consulta.titulo")}
        </h1>
        <p className="text-ink-2">{t("consulta.apoio")}</p>
        <p className="m-composicao">{t("consulta.facto")}</p>
      </section>

      {/*
        A nota de `com_aberta`: informativa. Diz que a anterior está com a
        equipe e que outra pode ser pedida — e não toca na seleção nem no
        botão.
      */}
      {consultaAberta ? (
        <p className="m-consulta__nota" data-consulta-aberta>
          {preencher(t("consulta.aberta"), { data: dataDaEditora(consultaAberta.criado_em) })}
        </p>
      ) : null}

      {/*
        A nota dos ids que a URL trazia e o catálogo já não tem: saem da
        escolha na leitura (a RPC nunca vê lixo) e a frase diz qual foi a
        perda — o E01-REQ-37 manda que a saída não seja em silêncio.
      */}
      {indisponiveis > 0 ? (
        <p className="m-consulta__nota" data-indisponiveis>
          {preencher(
            indisponiveis === 1 ? t("consulta.nota.indisponivel.um") : t("consulta.nota.indisponivel.varios"),
            { n: indisponiveis },
          )}
        </p>
      ) : null}

      <form
        className="mt-8"
        onSubmit={(evento) => {
          evento.preventDefault();
          if (vazio || enviando) return;
          if (!comSessao) {
            router.push(hrefEntrada);
            return;
          }
          void pedir();
        }}
      >
        <fieldset className="flex min-w-0 flex-col border-0 p-0" disabled={enviando}>
          <legend className="m-label mb-2">{t("consulta.lista.legenda")}</legend>

          {grupos.map((grupo) => (
            <div key={grupo.grupo_chave} data-grupo={grupo.grupo_chave}>
              <p className="m-label m-grupo__rotulo">
                {t(grupo.grupo_chave === "pacotes" ? "consulta.grupo.pacotes" : "consulta.grupo.servicos")}
              </p>
              {grupo.servicos.map((servico) => (
                <label key={servico.id} className="m-servico" data-servico={servico.id}>
                  <input
                    type="checkbox"
                    className="m-servico__caixa"
                    name="servicos"
                    value={servico.id}
                    checked={selecao.includes(servico.id)}
                    onChange={() => alternar(servico.id)}
                  />
                  <span className="m-servico__texto">
                    <span className="m-servico__nome">{servico.nome}</span>
                    {servico.descricao ? <span className="m-servico__desc">{servico.descricao}</span> : null}
                  </span>
                  {/*
                    O lugar do preço fica vazio de propósito (EXPERIENCE
                    §`consulta-item`): a lista inteira já é consulta, e um "a
                    partir de" aqui seria um número que ninguém prometeu.
                  */}
                </label>
              ))}
            </div>
          ))}
        </fieldset>

        <p className="mt-5 text-[13px] leading-[1.6] text-ink-3">{t("consulta.nota.pacotes")}</p>

        {estado.nome === "erro" ? (
          <div
            className="m-alert m-alert--acao mt-5"
            role="alert"
            data-erro
            ref={alertaDeErro}
            tabIndex={-1}
          >
            <p>
              {textos[estado.chave] ?? t("consulta.erro.sistema")}
              {estado.nomeDoServico ? ` ${estado.nomeDoServico}` : ""}
            </p>
          </div>
        ) : null}

        {comSessao ? null : (
          <p className="m-alert mt-5" role="status" data-sem-sessao>
            {t("consulta.sem_sessao")}
          </p>
        )}

        {/*
          A barra conta, não soma (EXPERIENCE §`consulta-bar`): a contagem à
          esquerda e a ação à direita (botão com `aria-describedby` quando há
          sessão, ou link `[data-consulta-entrar]` sem sessão). Sem valor, sem
          total, sem "a partir de".
        */}
        <div className="m-consulta__barra" data-bar>
          {/*
            O motivo do bloqueio é a própria frase visível da contagem: lida
            por `aria-describedby`, em vez de um gemezinho `hidden` que o
            leitor de ecrã nunca veria.
          */}
          <p
            className="m-consulta__contagem"
            role="status"
            aria-live="polite"
            data-contagem
            id="consulta-motivo"
          >
            <b>{contagem}</b>
            <br />
            {vazio ? t("consulta.contagem.nota") : t("consulta.contagem.nota.escolhido")}
          </p>
          <p role="status" aria-live="polite" className="sr-only" data-anuncio-retorno>
            {anuncioRetorno}
          </p>
          {comSessao ? (
            <button
              type="submit"
              className="m-button m-button--primary m-consulta__botao"
              disabled={vazio || enviando}
              aria-busy={enviando || undefined}
              aria-describedby={vazio ? "consulta-motivo" : undefined}
            >
              {rotuloDoBotao}
            </button>
          ) : (
            <a
              href={hrefEntrada}
              className="m-button m-button--primary m-consulta__botao"
              data-consulta-entrar
            >
              {t("consulta.entrar")}
            </a>
          )}
        </div>
      </form>
      </div>
    </main>
  );
}

/**
 * O recibo: "Consulta recebida", a data, os serviços em etiquetas e as quatro
 * linhas que substituem um total — valor a combinar, prazo a combinar, e "não
 * é um pedido · sem Pix". Duas saídas: pedir outra e voltar ao pedido.
 */
function ReciboDaConsulta({
  recibo,
  locale,
  t,
  onOutra,
  inicio,
}: {
  recibo: ConsultaRecebida;
  locale: Locale;
  t: (chave: string) => string;
  onOutra: () => void;
  inicio: React.RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <div
      className="mx-auto w-full max-w-[720px] px-5 pt-4 pb-14 sm:pt-6"
      lang={locale}
      data-consulta-recebida
    >
      <section className="flex flex-col gap-3" aria-labelledby="consulta-recebida-titulo">
        <p className="m-tag m-tag--estado">{t("consulta.recebida.selo")}</p>
        <h1
          id="consulta-recebida-titulo"
          ref={inicio}
          tabIndex={-1}
          className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
        >
          {t("consulta.recebida.titulo")}
        </h1>
        <p className="text-ink-2">
          {preencher(t("consulta.recebida.data"), { data: dataDaEditora(recibo.criado_em) })} ·{" "}
          {t("consulta.recebida.nota")}
        </p>
      </section>

      <dl className="m-consulta__recibo">
        <div className="m-consulta__recibo-linha">
          <dt>{t("consulta.recibo.servicos")}</dt>
          <dd className="m-consulta__etiquetas" data-recibo-servicos>
            {recibo.servicos.map((servico) => (
              <span key={servico.servico_id} className="m-tag">
                {servico.nome}
              </span>
            ))}
          </dd>
        </div>
        <div className="m-consulta__recibo-linha">
          <dt>{t("consulta.recibo.valor")}</dt>
          <dd>{t("consulta.recibo.a_combinar")}</dd>
        </div>
        <div className="m-consulta__recibo-linha">
          <dt>{t("consulta.recibo.prazo")}</dt>
          <dd>{t("consulta.recibo.a_combinar")}</dd>
        </div>
        <div className="m-consulta__recibo-linha">
          <dt>{t("consulta.recibo.pedido")}</dt>
          <dd>{t("consulta.recibo.sem_pix")}</dd>
        </div>
      </dl>

      <p className="mt-6 max-w-[52ch] text-[15px] leading-[1.65] text-ink-2">{t("consulta.recebida.depois")}</p>

      <div className="mt-7 flex flex-wrap gap-3">
        <button type="button" className="m-button m-button--primary" onClick={onOutra}>
          {t("consulta.recebida.outra")}
        </button>
        <a className="m-button" href="/entrar">
          {t("consulta.recebida.voltar")}
        </a>
      </div>
    </div>
  );
}
