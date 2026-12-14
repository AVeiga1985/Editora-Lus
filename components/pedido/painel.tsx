"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import CampoDoComprovante, { type EstadoDoComprovante } from "@/components/pedido/campo-comprovante";
import { podeAvisarPagamento, podeCancelar, type FichaDoPedido } from "@/lib/dominio/pedido";
import { dataDaEditora, preencher } from "@/lib/i18n";

/**
 * O que se faz depois de pagar (REQ-20..22, REQ-51, REQ-52): "Já fiz o
 * pagamento", o anexo opcional e o cancelamento.
 *
 * O aviso não espera pelo anexo. Escolher um comprovante confirma o aviso
 * primeiro e só depois envia o ficheiro (decisão 3): se o envio falhar, o
 * pedido fica `em_analise` e o ecrã pede o reenvio — perder o aviso por causa
 * de um PDF seria perder o pagamento de quem já pagou.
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
  avisar: (pedidoId: string) => Promise<Resposta>;
  cancelar: (pedidoId: string) => Promise<Resposta>;
  preparar: Parameters<typeof CampoDoComprovante>[0]["preparar"];
  registar: Parameters<typeof CampoDoComprovante>[0]["registar"];
  enviar: Parameters<typeof CampoDoComprovante>[0]["enviar"];
};

export default function PainelDoPedido({
  ficha,
  textos,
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
  const [pedido, setPedido] = useState(ficha);
  const [aEnviar, setAEnviar] = useState(false);
  // O comprovante a subir também é um envio em curso: enquanto ele corre, o
  // botão de avisar não fica a prometer uma ação em paralelo.
  const [comprovanteEmCurso, setComprovanteEmCurso] = useState(false);
  const [aCancelar, setACancelar] = useState(false);
  const [aviso, setAviso] = useState<{ chave: string; erro: boolean } | null>(null);
  // "Este painel já fez um aviso": a condição de mostrar o campo do
  // comprovante passa a ser o aviso feito, e não o estado do pedido. O campo
  // não pode desmontar-se a meio do envio só porque o aviso mudou `pendente`
  // para `em_analise` — e o resultado ("enviado" ou "não seguiu") tem de
  // continuar à vista para se reenviar.
  const [avisou, setAvisou] = useState(false);
  const [comprovanteEnviado, setComprovanteEnviado] = useState(false);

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
  const dialogoCancelar = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (window.location.hash !== "#cancelar") return;
    botaoCancelar.current?.scrollIntoView({ block: "center" });
    botaoCancelar.current?.focus();
  }, []);
  const podeAvisar = podeAvisarPagamento(pedido);
  const cancelavel = podeCancelar(pedido);
  const mostraComprovante = podeAvisar || (avisou && pedido.estado === "em_analise");

  const confirmarAviso = useCallback(async (): Promise<boolean> => {
    setAEnviar(true);
    try {
      const resposta = await avisar(pedido.id);
      if (resposta.ok) {
        // `pedido_aviso_repetido` também é `ok`: o aviso já estava lá.
        setAviso({ chave: resposta.chave || "pedido.aviso.registado", erro: false });
        setAvisou(true);
        setPedido((atual) =>
          resposta.ficha ?? {
            ...atual,
            estado: "em_analise",
            pagamento_solicitado_em: atual.pagamento_solicitado_em ?? new Date().toISOString(),
          },
        );
        router.refresh();
        return true;
      }
      setAviso({ chave: resposta.chave || "pedido.erro.sistema", erro: true });
      return false;
    } catch {
      setAviso({ chave: "comum.erro.rede", erro: true });
      return false;
    } finally {
      setAEnviar(false);
    }
  }, [avisar, pedido.id, router]);

  const confirmarCancelamento = useCallback(async () => {
    dialogoCancelar.current?.close();
    setACancelar(true);
    try {
      const resposta = await cancelar(pedido.id);
      if (resposta.ok && resposta.ficha) {
        setPedido(resposta.ficha);
        setAviso({ chave: "pedido.cancelado.titulo", erro: false });
      } else {
        setAviso({ chave: resposta.chave || "pedido.erro.cancelar", erro: true });
        if (resposta.ficha) setPedido(resposta.ficha);
      }
      router.refresh();
    } catch {
      setAviso({ chave: "comum.erro.rede", erro: true });
    } finally {
      setACancelar(false);
    }
  }, [cancelar, pedido.id, router]);

  return (
    <div className="flex flex-col gap-5" data-painel>
      <p className="m-label">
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
            preparar={preparar}
            registar={registar}
            enviar={enviar}
            onAvisar={confirmarAviso}
            onEstadoMudou={(estado: EstadoDoComprovante) => {
              setComprovanteEmCurso(estado === "enviando");
              if (estado === "enviado") setComprovanteEnviado(true);
            }}
 />
          {/*
            REQ-52: sem anexo, o aviso é o caminho principal. Só aparece quando
            não há comprovante em curso, para não haver dois botões que fazem a
            mesma coisa no mesmo ecrã.
          */}
          {podeAvisar ? (
            <button
              type="button"
              className="m-button m-button--primary"
              disabled={aEnviar || comprovanteEmCurso}
              aria-busy={aEnviar || comprovanteEmCurso || undefined}
              onClick={() => {
                void confirmarAviso();
              }}
            >
              {aEnviar || comprovanteEmCurso ? t("pedido.aviso.enviando") : t("pedido.aviso")}
            </button>
          ) : null}
        </fieldset>
      ) : null}

      {aviso ? (
        <p className={aviso.erro ? "m-alert m-alert--acao" : "m-alert m-alert--ok"} role="status">
          {t(aviso.chave)}
        </p>
      ) : null}

      {pedido.estado === "pendente" ? (
        <p className="m-field__hint">{t("pedido.outro")}</p>
      ) : null}

      {/* `id="cancelar"`: é o destino de «Cancelar este pedido» no passo do
          total divergente (REQ-18), que leva ao botão que cancela mesmo. */}
      {cancelavel ? (
        <button
          type="button"
          id="cancelar"
          ref={botaoCancelar}
          className="m-button m-button--quiet self-start"
          disabled={aCancelar}
          aria-busy={aCancelar || undefined}
          onClick={() => {
            dialogoCancelar.current?.showModal();
          }}
        >
          {aCancelar ? t("pedido.cancelando") : t("pedido.cancelar")}
        </button>
      ) : null}

      <dialog
        ref={dialogoCancelar}
        aria-labelledby="cancelar-dialogo-titulo"
        className="m-dialog rounded border border-rule bg-paper p-6 text-ink backdrop:bg-black/40"
      >
        <p id="cancelar-dialogo-titulo" className="text-base font-medium">
          {t("pedido.cancelar.confirmar")}
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            className="m-button m-button--quiet"
            onClick={() => dialogoCancelar.current?.close()}
          >
            {t("comum.voltar")}
          </button>
          <button
            type="button"
            className="m-button m-button--primary"
            data-confirmar-cancelamento
            onClick={() => {
              void confirmarCancelamento();
            }}
          >
            {t("pedido.cancelar")}
          </button>
        </div>
      </dialog>
    </div>
  );
}
