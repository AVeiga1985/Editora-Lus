"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import Dialogo from "@/components/chrome/dialogo";
import Toast from "@/components/chrome/toast";
import CampoDoComprovante, { type EstadoDoComprovante } from "@/components/pedido/campo-comprovante";
import ConfirmarAviso from "@/components/pedido/confirmar-aviso";
import { podeAvisarPagamento, podeCancelar, type FichaDoPedido } from "@/lib/dominio/pedido";
import { dataDaEditora, DEFAULT_LOCALE, preencher, type Locale } from "@/lib/i18n";

/**
 * O que se faz depois de pagar (REQ-20..22, REQ-51, REQ-52, E01-REQ-62..65):
 * "Já fiz o pagamento", o anexo opcional e o cancelamento.
 *
 * **O botão só abre a confirmação.** O clique em «Já fiz o pagamento» abre o
 * diálogo do DESIGN com número, valor gravado e comprovante — sem pedido
 * nenhum na rede. O aviso só sai de «Enviar o aviso», dentro do diálogo; Esc e
 * «Cancelar» fecham e devolvem o foco ao gatilho.
 *
 * **Sucesso e falha por caminhos distintos.** O que o servidor confirma (o
 * aviso registado, o comprovante enviado, o cancelamento) vai para o toast
 * `role="status"` de 6 s; a falha vai para o `role="alert"` com foco, e o
 * controlo volta a ativo sem desfazer o que ficou gravado (REQ-51).
 *
 * O aviso não espera pelo anexo. Escolher um comprovante só o **arma**; o
 * upload corre depois de o aviso ficar registado (AD-22). Se o envio falhar,
 * o pedido fica `em_analise` e o campo oferece o reenvio — perder o aviso por
 * causa de um PDF seria perder o pagamento de quem já pagou.
 *
 * Quem decide se há botões é `lib/dominio/pedido.ts` (`podeAvisarPagamento`,
 * `podeCancelar`), as mesmas regras que a RPC repete: a tela não inventa um
 * critério próprio que a base depois recusa.
 *
 * As ações do servidor chegam por props para o teste em jsdom as substituir; as
 * páginas passam as de `actions/compor.ts` e `actions/pagamento.ts`.
 */
type Resposta = { ok: boolean; codigo: string; chave: string; ficha?: FichaDoPedido | null };

type Props = {
  ficha: FichaDoPedido;
  textos: Record<string, string>;
  locale?: Locale;
  avisar: (pedidoId: string) => Promise<Resposta>;
  cancelar: (pedidoId: string) => Promise<Resposta>;
  preparar: Parameters<typeof CampoDoComprovante>[0]["preparar"];
  registar: Parameters<typeof CampoDoComprovante>[0]["registar"];
  enviar: Parameters<typeof CampoDoComprovante>[0]["enviar"];
};

export default function PainelDoPedido({
  ficha,
  textos,
  locale = DEFAULT_LOCALE,
  avisar,
  cancelar,
  preparar,
  registar,
  enviar,
}: Props) {
  // Estável entre desenhos: é dependência de `useCallback`, e uma função nova
  // a cada render invalidava as memoizações.
  const t = useCallback((chave: string) => textos[chave] ?? chave, [textos]);
  const router = useRouter();
  const caminho = usePathname();
  // Em `/entrar` o painel vive dentro da secção `pendente`: um refresh logo
  // após o aviso desmontava o toast antes dos 6 s e a confirmação perdia-se.
  // Ali o refresh espera pelo fecho do toast; nas outras páginas é imediato.
  const emEntrada = caminho === "/entrar";
  const [pedido, setPedido] = useState(ficha);
  const [aEnviar, setAEnviar] = useState(false);
  // O comprovante a subir também é um envio em curso: enquanto ele corre, o
  // botão de avisar não fica a prometer uma ação em paralelo.
  const [comprovanteEmCurso, setComprovanteEmCurso] = useState(false);
  const [aCancelar, setACancelar] = useState(false);
  const [confirmarAberto, setConfirmarAberto] = useState(false);
  const [cancelarAberto, setCancelarAberto] = useState(false);
  // A falha mora aqui: `role="alert"` com foco, no sistema do formulário de
  // entrada — nunca num toast.
  const [erro, setErro] = useState<string | null>(null);
  // A confirmação mora aqui: uma só região viva para o aviso registado, o
  // comprovante enviado e o cancelamento (E01-REQ-64).
  const [toast, setToast] = useState<string | null>(null);
  // "Este painel já fez um aviso": a condição de mostrar o campo do
  // comprovante passa a ser o aviso feito, e não o estado do pedido. O campo
  // não pode desmontar-se a meio do envio só porque o aviso mudou `pendente`
  // para `em_analise` — e o resultado ("enviado" ou "não seguiu") tem de
  // continuar à vista para se reenviar.
  const [avisou, setAvisou] = useState(false);
  const [comprovanteEnviado, setComprovanteEnviado] = useState(false);
  // O comprovante armado no campo, pelo nome: a linha «Comprovante» do
  // diálogo repete a verdade, não uma promessa.
  const [nomeComprovante, setNomeComprovante] = useState<string | null>(null);

  // O gatilho que abre a confirmação: é a ele que o diálogo devolve o foco por
  // referência (o Safari não foca botões ao clicar).
  const botaoAvisar = useRef<HTMLButtonElement>(null);
  // O bloco de estado do painel: onde o foco cai quando o gatilho desmontou na
  // transição para `em_analise`.
  const estadoFallback = useRef<HTMLParagraphElement>(null);
  // O alerta de falha, para receber o foco quando aparece (E01-REQ-65).
  const alerta = useRef<HTMLParagraphElement>(null);

  // O pedido desta visita, não o do primeiro desenho: depois do aviso o estado
  // muda e o painel tira os botões que já não fazem sentido. E o contrário
  // também vale: uma recarga (`router.refresh()`), um cancelamento na outra aba
  // ou a confirmação da equipe trazem a ficha nova pela prop — o painel segue o
  // servidor em vez de guardar para sempre o primeiro desenho. A justiça é
  // feita durante o próprio render, no padrão "adjust state when a prop
  // changes" do React: nada de efeito asetState depois do ecrã já pronto.
  const [fichaDoDesenho, setFichaDoDesenho] = useState(ficha);
  if (ficha !== fichaDoDesenho) {
    setFichaDoDesenho(ficha);
    setPedido(ficha);
  }

  // «Cancelar este pedido» no passo do total divergente leva a
  // `/pedido/{id}#cancelar`: quando a âncora é a deste botão, o foco e a
  // rolagem vão a ele — o fragmento não tem consumidor nenhum sem isto, porque
  // o botão só se desenha depois de os dados do servidor chegarem.
  const botaoCancelar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (window.location.hash !== "#cancelar") return;
    botaoCancelar.current?.scrollIntoView({ block: "center" });
    botaoCancelar.current?.focus();
  }, []);

  // A falha aparece com foco (E01-REQ-65): o foco vai ao alerta sempre que ele
  // muda — inclusive quando um reenvio falha de novo.
  useEffect(() => {
    if (erro) alerta.current?.focus();
  }, [erro]);

  const podeAvisar = podeAvisarPagamento(pedido);
  const cancelavel = podeCancelar(pedido);
  const mostraComprovante = podeAvisar || (avisou && pedido.estado === "em_analise");

  const fecharToast = useCallback(() => {
    setToast(null);
    if (emEntrada) router.refresh();
  }, [emEntrada, router]);

  const aoEstadoMudou = useCallback((estado: EstadoDoComprovante) => {
    setComprovanteEmCurso(estado === "enviando");
    if (estado === "enviado") {
      setComprovanteEnviado(true);
      // A mesma região viva serve os dois anúncios (E01-REQ-64): a mensagem
      // mais recente vence.
      setToast("pedido.comprovante.enviado");
    }
    // O erro do comprovante é alerta com foco no campo: o toast ativo sai,
    // para não haver dois anúncios em simultâneo.
    if (estado === "falhou" || estado === "recusado") setToast(null);
  }, []);

  const aoEscolhido = useCallback((nome: string | null) => setNomeComprovante(nome), []);

  const confirmarAviso = useCallback(async (): Promise<boolean> => {
    setErro(null);
    setAEnviar(true);
    try {
      const resposta = await avisar(pedido.id);
      if (resposta.ok) {
        // `pedido_aviso_repetido` também é `ok`: o aviso já estava lá.
        setErro(null);
        setToast(resposta.chave || "pedido.aviso.registado");
        setAvisou(true);
        setPedido((atual) =>
          resposta.ficha ?? {
            ...atual,
            estado: "em_analise",
            pagamento_solicitado_em: atual.pagamento_solicitado_em ?? new Date().toISOString(),
          },
        );
        if (!emEntrada) router.refresh();
        return true;
      }
      setErro(resposta.chave || "pedido.erro.sistema");
      return false;
    } catch {
      setErro("comum.erro.rede");
      return false;
    } finally {
      setAEnviar(false);
    }
  }, [avisar, emEntrada, pedido.id, router]);

  // «Enviar o aviso»: o único caminho para a ação (E01-REQ-62). O diálogo
  // fecha quando a resposta chega — assim o foco, devolvido no `close`, vê o
  // ecrã verdadeiro: o gatilho ainda está (falha → foco nele, e o alerta
  // leva-o já) ou desmontou (sucesso → o fallback do estado recebe-o).
  const enviarAvisoDoDialogo = useCallback(() => {
    void confirmarAviso().finally(() => setConfirmarAberto(false));
  }, [confirmarAviso]);

  const confirmarCancelamento = useCallback(async () => {
    setErro(null);
    setACancelar(true);
    try {
      const resposta = await cancelar(pedido.id);
      if (resposta.ok && resposta.ficha) {
        setErro(null);
        setPedido(resposta.ficha);
        setToast("pedido.cancelado.titulo");
      } else {
        setErro(resposta.chave || "pedido.erro.cancelar");
        if (resposta.ficha) setPedido(resposta.ficha);
      }
      if (!emEntrada) router.refresh();
    } catch {
      setErro("comum.erro.rede");
    } finally {
      setACancelar(false);
      setCancelarAberto(false);
    }
  }, [cancelar, emEntrada, pedido.id, router]);

  // A linha «Comprovante» do diálogo: o que está armado fala primeiro; o que
  // o servidor já recebeu, depois; e sem nada, a verdade.
  const linhaComprovante = nomeComprovante
    ? t("pedido.comprovante.escolhido").replace("{nome}", nomeComprovante)
    : comprovanteEnviado
      ? t("pedido.confirmar.comprovante.enviado")
      : t("pedido.confirmar.comprovante.sem");

  return (
    <div className="flex flex-col gap-5" data-painel>
      <p className="m-label" ref={estadoFallback} tabIndex={-1} data-estado-fallback>
        <span className="m-tag m-tag--estado" data-estado={pedido.estado}>
          {t(`pedido.estado.${pedido.estado}`)}
        </span>
      </p>

      {pedido.estado === "em_analise" ? (
        <div data-em-analise>
          <p className="text-ink">{t("pedido.em_analise.titulo")}</p>
          <p className="text-ink-2">{t("pedido.em_analise.nota")}</p>
          {pedido.pagamento_solicitado_em ? (
            <p className="m-field__hint">
              {preencher(t("pedido.aviso.enviado_em"), {
                data: dataDaEditora(pedido.pagamento_solicitado_em),
              })}
            </p>
          ) : null}
        </div>
      ) : null}

      {pedido.estado === "cancelado" ? (
        <div data-cancelado>
          <p className="text-ink">{t("pedido.cancelado.titulo")}</p>
          <p className="text-ink-2">{t("pedido.cancelado.nota")}</p>
          <a className="m-button mt-3" href="/entrar">
            {t("pedido.cancelado.outro")}
          </a>
        </div>
      ) : null}

      {mostraComprovante ? (
        <fieldset className="flex flex-col gap-3 border-0 p-0" data-comprovante-painel>
          <legend className="m-label">{t("pedido.comprovante.titulo")}</legend>
          <CampoDoComprovante
            pedidoId={pedido.id}
            textos={textos}
            jaEnviado={comprovanteEnviado}
            avisoRegistado={avisou}
            preparar={preparar}
            registar={registar}
            enviar={enviar}
            onEstadoMudou={aoEstadoMudou}
            onEscolhido={aoEscolhido}
          />
          {/*
            E01-REQ-62: o botão só abre a confirmação — o aviso sai de
            «Enviar o aviso», dentro do diálogo, e nunca do clique direto.
          */}
          {podeAvisar ? (
            <button
              type="button"
              ref={botaoAvisar}
              className="m-button m-button--primary"
              disabled={comprovanteEmCurso}
              aria-busy={comprovanteEmCurso || undefined}
              data-avisar
              onClick={() => setConfirmarAberto(true)}
            >
              {t("pedido.aviso")}
            </button>
          ) : null}
        </fieldset>
      ) : null}

      {erro ? (
        <p
          ref={alerta}
          className="m-alert m-alert--acao"
          role="alert"
          tabIndex={-1}
          data-erro-painel
        >
          {t(erro)}
        </p>
      ) : null}

      {pedido.estado === "pendente" ? (
        <p className="m-field__hint">{t("pedido.outro")}</p>
      ) : null}

      {/*
        O toast do sistema (E01-REQ-64): sempre montado, a região `role="status"`
        existe antes da mensagem — 6 s, fecho por Esc e por botão.
      */}
      <Toast
        mensagem={toast ? t(toast) : null}
        rotuloFechar={t("comum.fechar")}
        onFechar={fecharToast}
      />

      {/*
        `id="cancelar"`: é o destino de «Cancelar este pedido» no passo do
        total divergente (REQ-18), que leva ao botão que cancela mesmo.
      */}
      {cancelavel ? (
        <button
          type="button"
          id="cancelar"
          ref={botaoCancelar}
          className="m-button m-button--quiet self-start"
          disabled={aCancelar}
          aria-busy={aCancelar || undefined}
          onClick={() => setCancelarAberto(true)}
        >
          {aCancelar ? t("pedido.cancelando") : t("pedido.cancelar")}
        </button>
      ) : null}

      {/*
        O diálogo do sistema (E01-REQ-63): `.m-dialog` nos dois — a confirmação
        do aviso e o de cancelar. Nenhuma classe Tailwind ad hoc. Ficam
        montados: é o `close` — e não a desmontagem — que devolve o foco ao
        gatilho ou ao fallback.
      */}
      <ConfirmarAviso
        aberto={confirmarAberto}
        onFechar={() => setConfirmarAberto(false)}
        onConfirmar={enviarAvisoDoDialogo}
        origem={botaoAvisar}
        destinoFallback={estadoFallback}
        numero={pedido.numero}
        valorCentavos={pedido.valor_total_centavos}
        linhaComprovante={linhaComprovante}
        locale={locale}
        textos={textos}
        aEnviar={aEnviar}
      />

      <Dialogo
        aberto={cancelarAberto}
        onFechar={() => setCancelarAberto(false)}
        rotuloId="cancelar-dialogo-titulo"
        origem={botaoCancelar}
        destinoFallback={estadoFallback}
        fechavel={!aCancelar}
      >
        <p id="cancelar-dialogo-titulo" className="m-dialog__titulo">
          {t("pedido.cancelar.confirmar")}
        </p>
        <div className="m-dialog__acoes">
          <button
            type="button"
            className="m-button m-button--quiet"
            data-foco-inicial
            disabled={aCancelar}
            onClick={() => setCancelarAberto(false)}
          >
            {t("comum.voltar")}
          </button>
          <button
            type="button"
            className="m-button m-button--primary"
            disabled={aCancelar}
            aria-busy={aCancelar || undefined}
            data-confirmar-cancelamento
            onClick={() => {
              void confirmarCancelamento();
            }}
          >
            {t("pedido.cancelar")}
          </button>
        </div>
      </Dialogo>
    </div>
  );
}
