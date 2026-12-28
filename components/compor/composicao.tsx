"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  alternarCriacao,
  alternarServico,
  escolhaVazia,
  escreverEscolha,
  gruposDoCatalogo,
  type Escolha,
  type LeituraDaEscolha,
  type Servico,
} from "@/lib/dominio/catalogo";
import type { FichaDoPedido, Simulacao } from "@/lib/dominio/pedido";
import {
  chaveDoGrupo,
  chaveDoServico,
  descricaoTraduzida,
  horaDaEditora,
  nomeTraduzido,
  preencher,
  reais,
  type Locale,
} from "@/lib/i18n";
import type { RespostaDaComposicao, RespostaDaCriacao } from "@/actions/compor";
import type { QrDoPix } from "@/lib/pix/qr";

import PedidoCriado from "./pedido-criado";

/**
 * A composição — "O que entra no seu livro" (E01-REQ-10..19, REQ-23).
 *
 * A regra que dá forma a tudo: **uma resposta pinta tudo** (EXPERIENCE §"Uma
 * resposta pinta tudo"). Marcar uma caixa não soma nada; muda a escolha, põe o
 * número em "a confirmar…", desabilita «Criar pedido» e espera por
 * `pedido_simular`. Só quando a resposta chega é que o número, os preços das
 * linhas e o selo mudam, juntos. Uma resposta atrasada de uma escolha anterior é
 * descartada por sequência — nunca pinta um total que já não corresponde ao que
 * está marcado.
 *
 * A escolha vive na URL (REQ-11): cada alteração troca o `?servicos=`/`?livro=`
 * com `history.replaceState`, para recarregar ou voltar devolver o mesmo ecrã
 * sem gravar uma linha em `pedidos` nem em `pedido_itens`.
 *
 * O catálogo chega do servidor já lido (`servicos`, `precoCentavos`), e a
 * primeira simulação também (`inicial`): o primeiro desenho já mostra o total
 * do servidor, com o selo da hora, e não um R$ 0,00 à espera de rede.
 */
type Props = {
  escolha: Escolha;
  leitura: Pick<LeituraDaEscolha, "invalidos" | "repetidos" | "excedentes">;
  servicos: Servico[];
  precoCentavos: number | null;
  inicial: Simulacao | null;
  locale: Locale;
  textos: Record<string, string>;
  /** A chave Pix, o favorecido e o banco gravados, para o pedido criado. */
  chavePix: string | null;
  favorecido: string | null;
  banco: string | null;
  /** Outros parâmetros da URL a preservar (`destino`). */
  outros: Record<string, string | undefined>;
  simular: (incluiCriacao: boolean, servicos: readonly string[]) => Promise<RespostaDaComposicao>;
  criar: (
    incluiCriacao: boolean,
    servicos: readonly string[],
    totalPrevisto: number | null,
  ) => Promise<RespostaDaCriacao>;
  /**
   * Sem sessão (REQ-10): as linhas, as descrições e os preços ficam à vista,
   * mas as caixas estão em leitura, não há total e não há «Criar pedido» —
   * pedir dinheiro a quem não pode pagar seria a mentira que o E01 proíbe.
   */
  apenasCatalogo?: boolean;
  /** Uma vez criado, o pedido é anunciado ao leitor de ecrã (`role="status"`). */
  onCriado?: (ficha: FichaDoPedido) => void;
};

/**
 * Os estados do bloco do total (EXPERIENCE §"Estados da composição"). `compondo`
 * só existe antes da primeira resposta; `simulando` é o clique que espera.
 */
type EstadoDoTotal =
  | "compondo"
  | "simulando"
  | "confirmado"
  | "so_servicos"
  | "pedido_vazio"
  | "simulacao_falhou";

export default function Composicao({
  escolha,
  leitura,
  servicos,
  precoCentavos,
  inicial,
  locale,
  textos,
  chavePix,
  favorecido,
  banco,
  outros,
  simular,
  criar,
  apenasCatalogo = false,
  onCriado,
}: Props) {
  const t = useCallback((chave: string) => textos[chave] ?? chave, [textos]);

  const [escolhaAtual, setEscolha] = useState<Escolha>(escolha);
  // A simulação que está na tela: a resposta da última escolha confirmada.
  const [simulacao, setSimulacao] = useState<Simulacao | null>(inicial);
  // AIDEV-NOTE: Defesa em profundidade caso o componente seja reutilizado após mudança de sessão.
  const simulacaoAtual = simulacao ?? inicial;
  const [aSimular, setASimular] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const [criando, setCriando] = useState(false);
  // O pedido criado: a ficha e o QR dos dados que a resposta do servidor
  // trouxe — "uma resposta pinta tudo", sem segunda viagem à rede (E01-REQ-59).
  const [criado, setCriado] = useState<{ ficha: FichaDoPedido; qrDados: QrDoPix | null } | null>(null);
  const [divergente, setDivergente] = useState<{ ficha: FichaDoPedido; visto: number | null } | null>(null);
  const [pendenteDeOutro, setPendenteDeOutro] = useState<FichaDoPedido | null>(null);
  const [motivoDoErro, setMotivoDoErro] = useState<string | null>(null);
  // REQ-15: o serviço que saiu e o total que continua válido sem ele.
  const [indisponivel, setIndisponivel] = useState<{ nome: string | null; total: number | null } | null>(null);
  const [anuncio, setAnuncio] = useState<string>("");

  // A sequência da última simulação pedida: só a resposta dela pode pintar.
  const sequencia = useRef(0);
  const inicio = useRef<HTMLElement>(null);

  const grupos = useMemo(() => gruposDoCatalogo(servicos), [servicos]);
  const vazia = escolhaVazia(escolhaAtual);

  // A escolha escreve-se na URL a cada alteração (REQ-11). `replaceState` não
  // cria entradas no histórico do browser nem pede o documento ao servidor: a
  // escolha é da visita, não do pedido.
  const escrever = useCallback(
    (nova: Escolha) => {
      const busca = escreverEscolha(nova, outros);
      window.history.replaceState(window.history.state, "", `${window.location.pathname}${busca}`);
    },
    [outros],
  );

  const mudar = useCallback(
    async (novaEscolha: Escolha) => {
      setEscolha(novaEscolha);
      escrever(novaEscolha);
      setAnuncio("");
      setDivergente(null);
      setPendenteDeOutro(null);
      setIndisponivel(null);
      setMotivoDoErro(null);

      const minha = ++sequencia.current;
      setASimular(true);
      setFalhou(false);
      try {
        const resposta = await simular(novaEscolha.incluiCriacao, novaEscolha.servicos);
        if (minha !== sequencia.current) return;
        if (resposta.ok) {
          setSimulacao(resposta.simulacao);
          // O servidor não achou nada no que a tela marcou: um total de zero
          // para uma escolha com linhas é uma resposta a que não se pode dar
          // um número, e o selo diz isso.
          if (resposta.simulacao.total_centavos === 0 && !escolhaVazia(novaEscolha)) setFalhou(true);
        } else {
          // `simulacao_falhou`: o número anterior fica, com o selo de falhou
          // (REQ-12). Recusar a tela inteira seria pior do que um total velho.
          setFalhou(true);
        }
      } catch {
        if (minha === sequencia.current) setFalhou(true);
      } finally {
        if (minha === sequencia.current) setASimular(false);
      }
    },
    [escrever, simular],
  );

  async function confirmar() {
    setCriando(true);
    setAnuncio("");
    setMotivoDoErro(null);
    const previsto = simulacaoAtual?.total_centavos ?? null;
    try {
      const resposta = await criar(escolhaAtual.incluiCriacao, escolhaAtual.servicos, previsto);
      if (resposta.ok) {
        if (resposta.criacao.divergente) {
          // REQ-18: o total gravado não era o do ecrã. O passo substitui o botão
          // de criar; não há segundo pedido, e o Pix é o do valor gravado.
          setDivergente({ ficha: resposta.ficha, visto: resposta.criacao.total_previsto_centavos ?? previsto });
          setAnuncio(t("pedido.divergente.titulo"));
        } else {
          setCriado({ ficha: resposta.ficha, qrDados: resposta.qrDados });
          setAnuncio(t("pedido.criado"));
          onCriado?.(resposta.ficha);
        }
        return;
      }

      switch (resposta.codigo) {
        case "pedido_pendente_existente": {
          // Duas abas: a que criou primeiro fecha esta (REQ-19).
          if (resposta.pedido) setPendenteDeOutro(resposta.pedido);
          else setMotivoDoErro(t("compor.erro.pendente"));
          break;
        }
        case "servico_indisponivel": {
          // REQ-15: o nome do serviço que saiu e o total recalculado, sem ele —
          // e o item sai da escolha, para o próximo clique não bater na mesma
          // porta. Nenhum pedido é criado.
          setIndisponivel({
            nome: resposta.nome ? chaveDoServico(locale, resposta.nome) : null,
            total: resposta.total ?? null,
          });
          await mudar({
            incluiCriacao: escolhaAtual.incluiCriacao,
            servicos: escolhaAtual.servicos.filter((id) => id !== resposta.servicoId),
          });
          // A resimulação limpa os avisos da escolha anterior; este é da
          // tentativa que acabou de ser recusada e tem de sobreviver a ela.
          setIndisponivel({
            nome: resposta.nome ? chaveDoServico(locale, resposta.nome) : null,
            total: resposta.total ?? null,
          });
          break;
        }
        default:
          // `configuracao_ausente`, `servico_duplicado`, `total_vazio`,
          // `sem_sessao`, rede: a composição volta, com a frase que a chave do
          // servidor traz.
          setMotivoDoErro(t(resposta.chave || "compor.erro.sistema"));
          break;
      }
    } catch {
      setMotivoDoErro(t("compor.sem_conexao"));
    } finally {
      setCriando(false);
    }
  }

  // O foco vai ao que mudou o ecrã: o pedido criado, a divergência, o pedido
  // que já existia. Nunca a cada tecla.
  useEffect(() => {
    if (criado || divergente || pendenteDeOutro) inicio.current?.focus();
  }, [criado, divergente, pendenteDeOutro]);

  // ------------------------------------------------------------------
  // Pedido criado: a partir daqui é a ficha e o Pix, não a composição.
  // ------------------------------------------------------------------
  if (criado) {
    return (
      <PedidoCriado
        ficha={criado.ficha}
        qrDados={criado.qrDados}
        locale={locale}
        textos={textos}
        anuncio={anuncio}
        chavePix={chavePix}
        favorecido={favorecido}
        banco={banco}
      />
    );
  }

  // ------------------------------------------------------------------
  // Total divergente: um passo na coluna, no lugar do botão de criar.
  // ------------------------------------------------------------------
  if (divergente) {
    return (
      <section className="flex flex-col gap-4" data-divergente>
        <h2
          ref={inicio as React.RefObject<HTMLHeadingElement>}
          tabIndex={-1}
          className="font-voice text-[22px] leading-[1.2] font-medium"
        >
          {t("pedido.divergente.titulo")}
        </h2>
        <p className="text-ink-2">
          {preencher(t("pedido.divergente.nota"), {
            novo: reais(divergente.ficha.valor_total_centavos),
            visto: divergente.visto === null ? "—" : reais(divergente.visto),
          })}
        </p>
        <p className="m-total__valor">{reais(divergente.ficha.valor_total_centavos)}</p>
        <a className="m-button m-button--primary" href={`/pedido/${divergente.ficha.id}`}>
          {t("pedido.divergente.seguir")}
        </a>
        {/*
          "Cancelar este pedido" cancela mesmo (REQ-21, AD-20): o pedido já
          existe e a pessoa disse que não quer este total. A página do pedido é
          onde o cancelamento tem confirmação; aqui o link leva para lá — o
          botão que cancela vive lá, com a mesma regra.
        */}
        <a className="m-button" href={`/pedido/${divergente.ficha.id}#cancelar`}>
          {t("pedido.divergente.cancelar")}
        </a>
      </section>
    );
  }

  // ------------------------------------------------------------------
  // Já há um pedido pendente: a entrada abre na ficha dele (REQ-19).
  // ------------------------------------------------------------------
  if (pendenteDeOutro) {
    return (
      <section
        className="flex flex-col gap-3"
        ref={inicio as React.RefObject<HTMLElement>}
        tabIndex={-1}
        data-pendente
        aria-live="polite"
      >
        <p className="m-label">{t("compor.erro.pendente")}</p>
        <p className="m-composicao">
          {preencher(t("pedido.ficha.numero"), { numero: pendenteDeOutro.numero ?? "" })} ·{" "}
          {reais(pendenteDeOutro.valor_total_centavos)}
        </p>
        <a className="m-button m-button--primary" href={`/entrar`} data-abrir-pendente>
          {t("compor.atalho")}
        </a>
      </section>
    );
  }

  // ------------------------------------------------------------------
  // A composição.
  // ------------------------------------------------------------------
  const total = simulacaoAtual?.total_centavos ?? null;
  const estado: EstadoDoTotal = vazia
    ? "pedido_vazio"
    : aSimular
      ? "simulando"
      : falhou
        ? "simulacao_falhou"
        : simulacaoAtual === null
          ? "compondo"
          : !escolhaAtual.incluiCriacao
            ? "so_servicos"
            : "confirmado";

  const podeCriar =
    !apenasCatalogo &&
    !vazia &&
    !aSimular &&
    !criando &&
    !falhou &&
    simulacaoAtual !== null &&
    (total ?? 0) > 0;

  const motivoDoBotao = aSimular
    ? t("compor.total.confirmando")
    : falhou
      ? t("compor.erro.recalcular")
      : (total ?? 0) === 0
        ? t("compor.nota.vazio")
        : null;

  const nota = vazia
    ? t("compor.nota.vazio")
    : !escolhaAtual.incluiCriacao
      ? t("compor.nota.servicos")
      : (simulacaoAtual?.servicos.length ?? 0) === 0
        ? t("compor.nota.so_livro")
        : t("compor.nota.servicos");

  const hora = simulacaoAtual?.calculado_em ? horaDaEditora(simulacaoAtual.calculado_em) : "";
  const selo = falhou
    ? t("compor.selo.falhou")
    : aSimular
      ? t("compor.total.confirmando")
      : simulacaoAtual === null
        ? t("compor.total.calculando")
        : hora
          ? preencher(t("compor.total.selo.hora"), { hora })
          : t("compor.total.selo");

  const nomesDe = (ids: readonly string[]) =>
    ids
      .map((id) => servicos.find((servico) => servico.id === id))
      .filter((servico): servico is Servico => Boolean(servico))
      .map((servico) => chaveDoServico(locale, servico.nome_chave))
      .join(", ");

  return (
    <section className="flex flex-col" aria-labelledby="compor-titulo" data-composicao>
      <h2 id="compor-titulo" className="font-voice text-[22px] leading-[1.2] font-medium">
        {t("compor.titulo")}
      </h2>
      <p className="text-ink-2">{t("compor.apoio")}</p>

      <fieldset className="mt-6 flex min-w-0 flex-col border-0 p-0">
        <legend className="m-label mb-2">{t("compor.grupo")}</legend>

        {/* A base: marcada por omissão, e a única linha que liga o preço da criação. */}
        <label className="m-servico m-servico--base">
          <input
            type="checkbox"
            className="m-servico__caixa"
            name="livro"
            checked={escolhaAtual.incluiCriacao}
            disabled={criando}
            aria-disabled={apenasCatalogo || undefined}
            onClick={(evento) => {
              if (apenasCatalogo) evento.preventDefault();
            }}
            onChange={(evento) => {
              if (apenasCatalogo) return;
              void mudar(alternarCriacao(escolhaAtual, evento.target.checked));
            }}
            aria-describedby={apenasCatalogo ? "compor-base-desc compor-catalogo-nota" : "compor-base-desc"}
          />
          <span className="m-servico__texto">
            <span className="m-servico__nome">{t("compor.base")}</span>
            <span className="m-servico__desc" id="compor-base-desc">
              {t("compor.base.nota")}
            </span>
          </span>
          <span className="m-servico__preco" aria-hidden="true">
            {precoCentavos === null ? "—" : reais(precoCentavos)}
          </span>
        </label>

        {grupos.map((grupo) => (
          <div key={grupo.grupo_chave} data-grupo={grupo.grupo_chave}>
            <p className="m-label m-grupo__rotulo">{chaveDoGrupo(locale, grupo.grupo_chave)}</p>
            {grupo.servicos.map((servico) => {
              const marcado = escolhaAtual.servicos.includes(servico.id);
              const descricao = descricaoTraduzida(locale, servico);
              return (
                <label key={servico.id} className="m-servico" data-servico={servico.nome_chave}>
                  <input
                    type="checkbox"
                    className="m-servico__caixa"
                    name="servicos"
                    value={servico.id}
                    checked={marcado}
                    disabled={criando}
                    aria-disabled={apenasCatalogo || undefined}
                    onClick={(evento) => {
                      if (apenasCatalogo) evento.preventDefault();
                    }}
                    onChange={() => {
                      if (apenasCatalogo) return;
                      void mudar(alternarServico(escolhaAtual, servico.id));
                    }}
                    aria-describedby={apenasCatalogo ? "compor-catalogo-nota" : undefined}
                  />
                  <span className="m-servico__texto">
                    <span className="m-servico__nome">
                      {nomeTraduzido(locale, servico)}
                      {grupo.grupo_chave === "pacotes" ? (
                        <span className="m-tag ml-2">{t("compor.etiqueta.pacote")}</span>
                      ) : null}
                    </span>
                    {descricao ? <span className="m-servico__desc">{descricao}</span> : null}
                  </span>
                  <span className="m-servico__preco" aria-hidden="true">
                    {servico.valor_centavos === null ? "" : reais(servico.valor_centavos)}
                  </span>
                </label>
              );
            })}
          </div>
        ))}
      </fieldset>

      {/* A ponte para a consulta: uma porta, não um item (REQ-10). O link leva
          a `/consultar`, a superfície dos oito sem preço (S3); a ponte não é
          serviço, não muda o total e não leva a escolha do pedido consigo. */}
      <div className="m-ponte">
        <p className="m-label">{t("compor.ponte.rotulo")}</p>
        <p className="text-ink-2 text-[14px]">{t("compor.ponte.texto")}</p>
        <a className="m-field__hint inline-flex min-h-11 items-center underline" href="/consultar" data-ponte>
          {t("compor.ponte.link")}
        </a>
      </div>

      {/* Notas que a resposta trouxe: id inválido, item removido, item coberto. */}
      <div className="mt-4 flex flex-col gap-1" aria-live="polite">
        {leitura.invalidos.length > 0 || leitura.excedentes > 0 ? (
          <p className="m-alert">{t("compor.erro.disponivel")}</p>
        ) : null}
        {simulacaoAtual && simulacaoAtual.removidos.length > 0 ? (
          <p className="m-alert">{preencher(t("compor.removidos"), { nomes: nomesDe(simulacaoAtual.removidos) })}</p>
        ) : null}
        {simulacaoAtual && simulacaoAtual.cobertos.length > 0 ? (
          <p className="m-alert">{preencher(t("compor.cobertos"), { nomes: nomesDe(simulacaoAtual.cobertos) })}</p>
        ) : null}
        {indisponivel ? (
          <div className="m-alert m-alert--acao" data-indisponivel role="status">
            <p>
              {indisponivel.nome
                ? preencher(t("compor.removidos"), { nomes: indisponivel.nome })
                : t("compor.erro.disponivel")}
            </p>
            {/*
              REQ-15: o total recalculado, não o da simulação que incluía o
              serviço que saiu. Sem esta linha o ecrã mostrava um número que o
              servidor já não sustenta.
            */}
            {indisponivel.total !== null ? (
              <p data-indisponivel-total>{reais(indisponivel.total)}</p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/*
        Sem sessão não há total a pagar: o valor e o selo dão lugar ao caminho
        honesto — entrar para criar, ou consultar orçamento. Um `R$ 0,00`
        parado prometia um preço que ninguém calculou.
      */}
      {apenasCatalogo ? null : (
        <div className="m-total">
          <div>
            <p className="m-label" id="compor-total-rotulo">
              {!escolhaAtual.incluiCriacao && !vazia ? t("compor.total.servicos") : t("compor.total")}
            </p>
            <p className="m-total__valor" data-total={estado} aria-describedby="compor-total-rotulo">
              {total === null ? "—" : reais(total)}
            </p>
          </div>
          <p className="m-total__selo" data-selo role="status" aria-live="polite" aria-atomic="true">
            {selo}
          </p>
          <p className="m-total__nota">{nota}</p>
        </div>
      )}

      {/*
        Sem sessão, a composição não pede dinheiro: o total e o botão dão lugar
        ao caminho honesto — entrar para criar, ou consultar orçamento. A
        escolha fica onde está, para não se perder pelo caminho.
      */}
      {apenasCatalogo ? (
        <div className="mt-5 flex flex-col gap-3">
          <p className="m-field__hint" id="compor-catalogo-nota" data-apenas-catalogo>
            {t("compor.catalogo.nota")}
          </p>
          <a
            className="m-button m-button--primary"
            href={`/entrar${escreverEscolha(escolhaAtual, outros)}`}
          >
            {t("compor.catalogo.entrar")}
          </a>
        </div>
      ) : (
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            className="m-button m-button--primary"
            disabled={!podeCriar}
            aria-busy={criando || undefined}
            aria-describedby={motivoDoBotao ? "compor-motivo" : undefined}
            onClick={() => {
              void confirmar();
            }}
          >
            {criando ? t("compor.criando") : t("compor.criar")}
          </button>
          {motivoDoBotao ? (
            <p className="m-field__hint" id="compor-motivo">
              {motivoDoBotao}
            </p>
          ) : null}
          {falhou ? (
            <button
              type="button"
              className="m-button m-button--quiet self-start"
              onClick={() => {
                void mudar(escolhaAtual);
              }}
            >
              {t("compor.erro.recalcular")}
            </button>
          ) : null}
          {motivoDoErro ? (
            <p className="m-alert m-alert--acao" role="alert">
              {motivoDoErro}
            </p>
          ) : null}
        </div>
      )}
    </section>
  );
}
