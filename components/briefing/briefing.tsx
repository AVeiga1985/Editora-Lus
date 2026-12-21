"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";

import { gravarRespostaDoBriefing } from "@/actions/briefing";
import { ReguaDoBriefing } from "@/components/briefing/regua";
import {
  CATALOGO_PERGUNTAS_BRIEFING,
  LIMIAR_ALERTA_CARACTERES,
  LIMITE_CARACTERES_RESPOSTA,
  normalizarQuebrasDeLinha,
  primeiraPerguntaSemResposta,
  type RespostaDoBriefing,
} from "@/lib/dominio/briefing";
import { preencher, type ChavesDaTela } from "@/lib/i18n";

export type PropsDoBriefing = {
  pedidoId: string;
  estadoInicial: "confirmado" | "respondendo" | "aguardando_blueprint";
  respostasIniciais: RespostaDoBriefing[];
  textos: ChavesDaTela;
};

/**
 * Briefing guiado do autor (E02/S1).
 *
 * - Exibe uma pergunta de cada vez com a régua de 22 posições.
 * - Mantém um mapa de rascunhos **apenas em memória** (sem `localStorage`).
 * - Grava no servidor apenas no envio explícito (nunca ao digitar ou perder foco).
 * - Suporta reabertura de perguntas feitas e retorno discreto à próxima sem resposta.
 * - Em `aguardando_blueprint`, exibe todas as respostas em modo leitura.
 */
export function BriefingDoAutor({
  pedidoId,
  estadoInicial,
  respostasIniciais,
  textos,
}: PropsDoBriefing) {
  const t = (chave: string) => textos[chave] ?? chave;

  const mapaInicial = useMemo(() => {
    const mapa: Record<number, string> = {};
    for (const r of respostasIniciais) {
      if (r.pergunta_numero >= 1 && r.pergunta_numero <= 22) {
        mapa[r.pergunta_numero] = r.texto;
      }
    }
    return mapa;
  }, [respostasIniciais]);

  const [salvas, setSalvas] = useState<Record<number, string>>(mapaInicial);
  // Rascunho em memória por número de pergunta (sem localStorage).
  const [rascunhos, setRascunhos] = useState<Record<number, string>>(() => ({
    ...mapaInicial,
  }));
  const [estadoPedido, setEstadoPedido] = useState(estadoInicial);
  const [perguntaAtual, setPerguntaAtual] = useState<number>(() =>
    primeiraPerguntaSemResposta(mapaInicial),
  );
  const [erro, setErro] = useState<string | null>(null);
  const [podeTentarNovamente, setPodeTentarNovamente] = useState(false);
  const [avisoRetorno, setAvisoRetorno] = useState<string | null>(null);
  const [avisoLimiteColagem, setAvisoLimiteColagem] = useState(false);
  const [offline, setOffline] = useState(false);
  const [pendente, iniciarTransicao] = useTransition();

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const atualizarConexao = () => {
      setOffline(!navigator.onLine);
    };
    atualizarConexao();
    window.addEventListener("online", atualizarConexao);
    window.addEventListener("offline", atualizarConexao);
    return () => {
      window.removeEventListener("online", atualizarConexao);
      window.removeEventListener("offline", atualizarConexao);
    };
  }, []);

  const respondidas = useMemo(() => {
    const conjunto = new Set<number>();
    for (const [chave, valor] of Object.entries(salvas)) {
      if (valor.trim().length > 0) {
        conjunto.add(Number(chave));
      }
    }
    return conjunto;
  }, [salvas]);

  if (estadoPedido === "aguardando_blueprint") {
    return (
      <section aria-labelledby="briefing-titulo" className="w-full">
        <div className="mb-6 rounded-[2px] border border-rule bg-paper-2 p-4">
          <p id="briefing-titulo" className="font-voice text-[22px] font-medium text-ink">
            {t("briefing.leitura.titulo")}
          </p>
          <p className="mt-1 text-[14px] text-ink-2">
            {t("briefing.leitura.subtitulo")}
          </p>
        </div>

        <ol className="flex flex-col gap-4">
          {CATALOGO_PERGUNTAS_BRIEFING.map((item) => {
            const numeroFormatado = String(item.numero).padStart(2, "0");
            const textoResposta = salvas[item.numero];
            return (
              <li
                key={item.numero}
                className="rounded-[2px] border border-rule bg-paper-2 p-4"
              >
                <p className="font-mono text-[12px] text-ink-3 tabular-nums">
                  {numeroFormatado} — {t(`briefing.${item.codigo}.label`)}
                </p>
                <p className="mt-1 font-voice text-[18px] text-ink">
                  {t(`briefing.${item.codigo}.question`)}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-[15px] text-ink-2">
                  {textoResposta || t("briefing.leitura.vazia")}
                </p>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  const itemAtual = CATALOGO_PERGUNTAS_BRIEFING[perguntaAtual - 1];
  const codigo = itemAtual.codigo;
  const numeroFormatado = String(perguntaAtual).padStart(2, "0");
  const explicacao = itemAtual.temExplicacao
    ? t(`briefing.${codigo}.explanation`).trim()
    : "";
  const exemploFiccao = t(`briefing.${codigo}.example_fiction`).trim();
  const exemploNaoFiccao = t(`briefing.${codigo}.example_nonfiction`).trim();

  const textoAtual = rascunhos[perguntaAtual] ?? "";
  const caracteresUsados = textoAtual.length;
  const caracteresRestantes = Math.max(0, LIMITE_CARACTERES_RESPOSTA - caracteresUsados);
  const emAlertaLimite = caracteresUsados >= LIMIAR_ALERTA_CARACTERES;
  const noLimite = caracteresUsados >= LIMITE_CARACTERES_RESPOSTA || avisoLimiteColagem;

  const abrirPergunta = (numero: number) => {
    if (pendente || !respondidas.has(numero)) return;
    setErro(null);
    setPodeTentarNovamente(false);
    setAvisoRetorno(null);
    setAvisoLimiteColagem(false);
    setRascunhos((anterior) => ({
      ...anterior,
      [numero]: anterior[numero] ?? salvas[numero] ?? "",
    }));
    setPerguntaAtual(numero);
  };

  const aoAlterarTexto = (valor: string) => {
    if (valor.length < LIMITE_CARACTERES_RESPOSTA) {
      setAvisoLimiteColagem(false);
    }
    if (erro) {
      setErro(null);
      setPodeTentarNovamente(false);
    }
    setRascunhos((anterior) => ({
      ...anterior,
      [perguntaAtual]: valor,
    }));
  };

  const aoColar = (evento: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const textoColado = evento.clipboardData.getData("text");
    const el = evento.currentTarget;
    const inicio = el.selectionStart ?? textoAtual.length;
    const fim = el.selectionEnd ?? textoAtual.length;
    const tamanhoFinal =
      textoAtual.slice(0, inicio).length +
      normalizarQuebrasDeLinha(textoColado).length +
      textoAtual.slice(fim).length;
    if (tamanhoFinal > LIMITE_CARACTERES_RESPOSTA) {
      setAvisoLimiteColagem(true);
    }
  };

  const enviarResposta = () => {
    setErro(null);
    setPodeTentarNovamente(false);

    if (!navigator.onLine) {
      setOffline(true);
      setPodeTentarNovamente(true);
      return;
    }

    const textoNormalizado = normalizarQuebrasDeLinha(textoAtual);
    if (textoNormalizado.trim().length === 0) {
      setErro(t("briefing.erro.obrigatoria"));
      textareaRef.current?.focus();
      return;
    }

    if (textoNormalizado.length > LIMITE_CARACTERES_RESPOSTA) {
      setErro(t("briefing.erro.limite"));
      textareaRef.current?.focus();
      return;
    }

    const estavaEditandoFeita = respondidas.has(perguntaAtual);

    iniciarTransicao(async () => {
      let resultado: Awaited<ReturnType<typeof gravarRespostaDoBriefing>>;
      try {
        resultado = await gravarRespostaDoBriefing({
          pedidoId,
          perguntaNumero: perguntaAtual,
          texto: textoNormalizado,
        });
      } catch {
        setErro(t("briefing.erro.rede"));
        setPodeTentarNovamente(true);
        return;
      }

      if (!resultado.ok) {
        setErro(t(resultado.chave_i18n));
        setPodeTentarNovamente(resultado.codigo === "rede");
        if (resultado.codigo === "ja_enviado") {
          setEstadoPedido("aguardando_blueprint");
        }
        return;
      }

      const novasSalvas = {
        ...salvas,
        [perguntaAtual]: resultado.texto,
      };
      setSalvas(novasSalvas);
      setRascunhos((anterior) => ({
        ...anterior,
        [perguntaAtual]: resultado.texto,
      }));
      setEstadoPedido(resultado.estado);
      setAvisoLimiteColagem(false);

      const proximaSemResposta = primeiraPerguntaSemResposta(novasSalvas);

      if (estavaEditandoFeita && proximaSemResposta !== perguntaAtual) {
        setAvisoRetorno(
          preencher(t("briefing.retorno"), {
            x: perguntaAtual,
            y: proximaSemResposta,
          }),
        );
        setPerguntaAtual(proximaSemResposta);
      } else if (perguntaAtual < 22) {
        setAvisoRetorno(null);
        setPerguntaAtual(proximaSemResposta);
      } else {
        setAvisoRetorno(null);
      }
    });
  };

  const aoSubmeter = (evento: React.FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    enviarResposta();
  };

  const perguntaAnteriorRespondida =
    perguntaAtual > 1 && respondidas.has(perguntaAtual - 1)
      ? perguntaAtual - 1
      : null;

  return (
    <section aria-labelledby="briefing-titulo" className="w-full overflow-x-clip">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-rule bg-paper-2 px-3 py-2 font-mono text-[13px] text-ink-2">
        <span id="briefing-titulo" className="font-medium text-ink">
          {t("briefing.titulo")}
        </span>
        <span className="tabular-nums text-ink-3">
          {preencher(t("briefing.progresso"), { n: perguntaAtual })}
        </span>
      </div>

      {offline ? (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 rounded-[2px] border-l-[3px] border-signal bg-signal-soft px-3 py-2 text-[14px] text-ink"
        >
          {t("briefing.offline")}
        </div>
      ) : null}

      {avisoRetorno ? (
        <p
          role="status"
          aria-live="polite"
          className="mb-4 rounded-[2px] border border-rule bg-paper-2 px-3 py-2 font-mono text-[12px] text-ink-2"
        >
          {avisoRetorno}
        </p>
      ) : null}

      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        <ReguaDoBriefing
          perguntaAtual={perguntaAtual}
          respondidas={respondidas}
          aoAbrirPergunta={abrirPergunta}
          textos={textos}
        />

        <form
          onSubmit={aoSubmeter}
          noValidate
          className="min-w-0 flex-1 rounded-[2px] border border-rule bg-paper-2 p-4 sm:p-6"
        >
          <p className="font-mono text-[14px] text-ink-3 tabular-nums">
            {numeroFormatado} — {t(`briefing.${codigo}.label`)}
          </p>

          <h2 className="mt-2 font-voice text-[24px] leading-[1.2] font-medium text-ink">
            {t(`briefing.${codigo}.question`)}
          </h2>

          {explicacao ? (
            <p className="mt-2 text-[14px] leading-[1.55] text-ink-2">
              {explicacao}
            </p>
          ) : null}

          <div className="mt-4 flex flex-col gap-2 rounded-[2px] border border-rule bg-paper p-3 text-[13px] text-ink-3">
            {exemploFiccao ? (
              <p>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-2">
                  {t("briefing.exemplo.ficcao")}:{" "}
                </span>
                <span>{exemploFiccao}</span>
              </p>
            ) : null}
            {exemploNaoFiccao ? (
              <p>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-2">
                  {t("briefing.exemplo.naoFiccao")}:{" "}
                </span>
                <span>{exemploNaoFiccao}</span>
              </p>
            ) : null}
          </div>

          <div className="mt-5">
            <label
              htmlFor="resposta-briefing"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-[0.12em] text-ink-2"
            >
              {t("briefing.campo.rotulo")}
            </label>
            <textarea
              ref={textareaRef}
              id="resposta-briefing"
              name="resposta"
              rows={5}
              maxLength={LIMITE_CARACTERES_RESPOSTA}
              value={textoAtual}
              onChange={(evento) => aoAlterarTexto(evento.target.value)}
              onPaste={aoColar}
              placeholder={t("briefing.campo.placeholder")}
              aria-invalid={Boolean(erro)}
              aria-describedby={erro ? "briefing-erro briefing-contador" : "briefing-contador"}
              disabled={pendente}
              className="w-full min-h-[120px] resize-y rounded-[2px] border border-ink bg-paper p-3 font-voice text-[16px] leading-[1.55] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <span
                id="briefing-contador"
                className={`font-mono text-[12px] tabular-nums ${
                  emAlertaLimite ? "text-signal-text font-medium" : "text-ink-3"
                }`}
              >
                {preencher(t("briefing.contador.restantes"), {
                  n: caracteresRestantes,
                })}
              </span>
              {noLimite ? (
                <span
                  role="status"
                  aria-live="polite"
                  className="font-mono text-[12px] text-signal-text"
                >
                  {t("briefing.contador.limite")}
                </span>
              ) : null}
            </div>
          </div>

          {erro ? (
            <div
              id="briefing-erro"
              role="alert"
              className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[2px] border-l-[3px] border-signal bg-signal-soft px-3 py-2 text-[14px] text-ink"
            >
              <span>{erro}</span>
              {podeTentarNovamente ? (
                <button
                  type="button"
                  onClick={enviarResposta}
                  disabled={pendente}
                  className="min-h-[36px] rounded-[2px] border border-ink bg-paper px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {t("briefing.btn.tentarNovamente")}
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            {perguntaAnteriorRespondida !== null ? (
              <button
                type="button"
                onClick={() => abrirPergunta(perguntaAnteriorRespondida)}
                disabled={pendente}
                className="min-h-[44px] rounded-[2px] border border-rule-2 bg-paper px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-ink hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-55"
              >
                {t("briefing.btn.anterior")}
              </button>
            ) : (
              <span className="hidden sm:block" aria-hidden="true" />
            )}

            <button
              type="submit"
              disabled={pendente}
              className="min-h-[44px] rounded-[2px] bg-accent-fill px-5 font-mono text-[11px] uppercase tracking-[0.12em] text-accent-ink transition-transform hover:-translate-x-[1px] hover:-translate-y-[1px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-55"
            >
              {pendente
                ? t("briefing.btn.salvando")
                : perguntaAtual < 22
                  ? t("briefing.btn.proxima")
                  : t("briefing.btn.salvar")}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
