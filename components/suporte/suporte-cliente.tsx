"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { criarConversaAction } from "@/app/(chrome)/suporte/acoes";
import {
  LIMITE_ASSUNTO,
  LIMITE_MENSAGEM,
  TIPOS_CONVERSA,
  type ConversaResumo,
  type PedidoReferenciavel,
  type TipoConversa,
} from "@/lib/dominio/suporte";
import { dataDaEditora, preencher, type ChavesDaTela } from "@/lib/i18n";

import EtiquetaTipo from "./etiqueta-tipo";

export default function SuporteCliente({
  conversas,
  pedidos,
  textos,
  erroLeitura,
  abrirNovaInicial = false,
}: {
  conversas: ConversaResumo[];
  pedidos: PedidoReferenciavel[];
  textos: ChavesDaTela;
  erroLeitura: boolean;
  abrirNovaInicial?: boolean;
}) {
  const router = useRouter();
  const [mostraNova, setMostraNova] = useState(abrirNovaInicial);
  const [assunto, setAssunto] = useState("");
  const [tipo, setTipo] = useState<TipoConversa | "">("");
  const [pedidoId, setPedidoId] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [errosCampo, setErrosCampo] = useState<{
    assunto?: string;
    tipo?: string;
    mensagem?: string;
  }>({});

  const tituloNovaRef = useRef<HTMLHeadingElement>(null);
  const assuntoRef = useRef<HTMLInputElement>(null);
  const primeiroRadioRef = useRef<HTMLInputElement>(null);
  const mensagemRef = useRef<HTMLTextAreaElement>(null);

  const metaTexto =
    conversas.length === 0
      ? textos["suporte.meta_lista_zero"]
      : conversas.length === 1
        ? textos["suporte.meta_lista_um"]
        : preencher(textos["suporte.meta_lista"], { n: conversas.length });

  function abrirFormulario() {
    setErrosCampo({});
    setErroEnvio(null);
    setMostraNova(true);
    requestAnimationFrame(() => tituloNovaRef.current?.focus());
  }

  function cancelarFormulario() {
    setMostraNova(false);
    setErrosCampo({});
    setErroEnvio(null);
  }

  async function onSubmit(evento: React.FormEvent) {
    evento.preventDefault();
    setErroEnvio(null);

    const novosErros: { assunto?: string; tipo?: string; mensagem?: string } = {};
    if (!assunto.trim()) novosErros.assunto = textos["suporte.assunto_erro"];
    if (!tipo) novosErros.tipo = textos["suporte.tipo_erro"];
    if (!mensagem.trim()) novosErros.mensagem = textos["suporte.mensagem_erro"];

    setErrosCampo(novosErros);

    if (novosErros.assunto) {
      assuntoRef.current?.focus();
      return;
    }
    if (novosErros.tipo) {
      primeiroRadioRef.current?.focus();
      return;
    }
    if (novosErros.mensagem) {
      mensagemRef.current?.focus();
      return;
    }

    setEnviando(true);
    try {
      const resp = await criarConversaAction({
        assunto,
        tipo,
        pedidoId: pedidoId || null,
        texto: mensagem,
      });

      if (!resp.ok) {
        setErroEnvio(textos[resp.chaveI18n] ?? textos["suporte.erro_envio"]);
        return;
      }

      router.push(`/suporte/${resp.conversaId}`);
    } catch {
      setErroEnvio(textos["suporte.erro_envio"]);
    } finally {
      setEnviando(false);
    }
  }

  if (mostraNova) {
    const restantes = LIMITE_MENSAGEM - mensagem.length;
    return (
      <section className="m-suporte" aria-labelledby="nova-conversa-titulo">
        <div className="m-suporte__head">
          <div>
            <h1
              id="nova-conversa-titulo"
              ref={tituloNovaRef}
              tabIndex={-1}
              className="m-display"
            >
              {textos["suporte.nova_titulo"]}
            </h1>
          </div>
          <button
            type="button"
            className="m-button m-button--quieto"
            onClick={cancelarFormulario}
            disabled={enviando}
          >
            {textos["suporte.cancelar"]}
          </button>
        </div>

        {erroEnvio ? (
          <div role="alert" className="m-alert">
            {erroEnvio}
          </div>
        ) : null}

        <form className="m-suporte__form" onSubmit={onSubmit} noValidate>
          <div className="m-field">
            <label htmlFor="suporte-assunto" className="m-label">
              {textos["suporte.assunto"]}
            </label>
            <input
              id="suporte-assunto"
              ref={assuntoRef}
              type="text"
              maxLength={LIMITE_ASSUNTO}
              value={assunto}
              onChange={(e) => {
                setAssunto(e.target.value);
                if (errosCampo.assunto && e.target.value.trim()) {
                  setErrosCampo((prev) => ({ ...prev, assunto: undefined }));
                }
              }}
              placeholder={textos["suporte.assunto_placeholder"]}
              aria-invalid={errosCampo.assunto ? true : undefined}
              aria-describedby={errosCampo.assunto ? "suporte-assunto-erro" : undefined}
              disabled={enviando}
              required
            />
            {errosCampo.assunto ? (
              <p id="suporte-assunto-erro" role="alert" className="m-field__error">
                {errosCampo.assunto}
              </p>
            ) : null}
          </div>

          <fieldset className="m-field" aria-describedby={errosCampo.tipo ? "suporte-tipo-erro" : undefined}>
            <legend className="m-label">{textos["suporte.tipo"]}</legend>
            <div className="m-suporte__radios">
              {TIPOS_CONVERSA.map((opcao, idx) => {
                const rotulo =
                  opcao === "ajuda"
                    ? textos["suporte.tipo_ajuda"]
                    : opcao === "duvida"
                      ? textos["suporte.tipo_duvida"]
                      : textos["suporte.tipo_reclamacao"];
                return (
                  <label key={opcao} className="m-suporte__radio">
                    <input
                      ref={idx === 0 ? primeiroRadioRef : undefined}
                      type="radio"
                      name="tipo"
                      value={opcao}
                      checked={tipo === opcao}
                      onChange={() => {
                        setTipo(opcao);
                        setErrosCampo((prev) => ({ ...prev, tipo: undefined }));
                      }}
                      disabled={enviando}
                    />
                    <span>{rotulo}</span>
                  </label>
                );
              })}
            </div>
            {errosCampo.tipo ? (
              <p id="suporte-tipo-erro" role="alert" className="m-field__error">
                {errosCampo.tipo}
              </p>
            ) : null}
          </fieldset>

          <div className="m-field">
            <label htmlFor="suporte-pedido" className="m-label">
              {textos["suporte.pedido_referencia"]}
            </label>
            <select
              id="suporte-pedido"
              value={pedidoId}
              onChange={(e) => setPedidoId(e.target.value)}
              disabled={pedidos.length === 0 || enviando}
            >
              {pedidos.length === 0 ? (
                <option value="">{textos["suporte.pedido_sem"]}</option>
              ) : (
                <>
                  <option value="">{textos["suporte.pedido_nenhum"]}</option>
                  {pedidos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {preencher(textos["suporte.pedido_prefixo"], { numero: p.numero })}
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>

          <div className="m-field">
            <label htmlFor="suporte-mensagem" className="m-label">
              {textos["suporte.mensagem_primeira"]}
            </label>
            <textarea
              id="suporte-mensagem"
              ref={mensagemRef}
              rows={5}
              maxLength={LIMITE_MENSAGEM}
              value={mensagem}
              onChange={(e) => {
                setMensagem(e.target.value);
                if (errosCampo.mensagem && e.target.value.trim()) {
                  setErrosCampo((prev) => ({ ...prev, mensagem: undefined }));
                }
              }}
              placeholder={textos["suporte.mensagem_placeholder"]}
              aria-invalid={errosCampo.mensagem ? true : undefined}
              aria-describedby={
                errosCampo.mensagem
                  ? "suporte-mensagem-hint suporte-mensagem-erro"
                  : "suporte-mensagem-hint"
              }
              disabled={enviando}
              required
            />
            <p id="suporte-mensagem-hint" className="m-label">
              {preencher(textos["suporte.carateres_restantes"], { n: restantes })}
            </p>
            {errosCampo.mensagem ? (
              <p id="suporte-mensagem-erro" role="alert" className="m-field__error">
                {errosCampo.mensagem}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="m-button m-button--primary"
              disabled={enviando}
            >
              {enviando ? textos["suporte.enviando"] : textos["suporte.enviar"]}
            </button>
            <button
              type="button"
              className="m-button m-button--quieto"
              onClick={cancelarFormulario}
              disabled={enviando}
            >
              {textos["suporte.cancelar"]}
            </button>
          </div>
        </form>
      </section>
    );
  }

  return (
    <section className="m-suporte" aria-labelledby="suporte-titulo">
      <div className="m-suporte__head">
        <div>
          <h1 id="suporte-titulo" className="m-display">
            {textos["suporte.titulo"]}
          </h1>
          <p className="m-label mt-2">{metaTexto}</p>
        </div>
        <button
          type="button"
          className="m-button m-button--primary"
          onClick={abrirFormulario}
        >
          {textos["suporte.nova"]}
        </button>
      </div>

      {erroLeitura ? (
        <div role="alert" className="m-alert flex flex-wrap items-center justify-between gap-3">
          <span>{textos["suporte.erro_leitura"]}</span>
          <button
            type="button"
            className="m-button m-button--quieto"
            onClick={() => router.refresh()}
          >
            {textos["suporte.tentar_novamente"]}
          </button>
        </div>
      ) : conversas.length === 0 ? (
        <div className="m-suporte__vazio">
          <p className="m-body">{textos["suporte.vazio"]}</p>
          <button
            type="button"
            className="m-button m-button--primary"
            onClick={abrirFormulario}
          >
            {textos["suporte.nova"]}
          </button>
        </div>
      ) : (
        <ul className="m-suporte__lista">
          {conversas.map((c) => {
            const autor =
              c.ultima_mensagem_de === "admin"
                ? textos["suporte.lado_equipe"]
                : c.cliente_nome || textos["suporte.lado_cliente"];
            return (
              <li key={c.conversa_id}>
                <Link href={`/suporte/${c.conversa_id}`} className="m-suporte__row">
                  <div className="m-suporte__row-top">
                    <span className="m-suporte__assunto">{c.assunto}</span>
                    {c.nova_para_cliente ? (
                      <span className="m-suporte__selo" role="status">
                        <span className="m-suporte__selo-dot" aria-hidden="true" />
                        {textos["suporte.selo_nova"]}
                      </span>
                    ) : null}
                  </div>
                  <div className="m-suporte__meta">
                    <EtiquetaTipo tipo={c.tipo} textos={textos} />
                    <span>{textos["suporte.estado_aberta"]}</span>
                    {c.pedido_numero != null ? (
                      <span>
                        {preencher(textos["suporte.pedido_prefixo"], {
                          numero: c.pedido_numero,
                        })}
                      </span>
                    ) : null}
                    <time dateTime={c.ultima_mensagem_em}>
                      {preencher(textos["suporte.ultimo_de"], {
                        autor,
                        data: dataDaEditora(c.ultima_mensagem_em),
                      })}
                    </time>
                  </div>
                  {c.ultima_mensagem_texto ? (
                    <p className="m-suporte__ultima">{c.ultima_mensagem_texto}</p>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
