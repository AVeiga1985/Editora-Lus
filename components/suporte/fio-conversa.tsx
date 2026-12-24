"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  enviarMensagemAction,
  marcarConversaLidaAction,
} from "@/app/(chrome)/suporte/acoes";
import {
  LIMITE_MENSAGEM,
  type ConversaDetalhe,
  type MensagemSuporte,
} from "@/lib/dominio/suporte";
import { dataDaEditora, preencher, type ChavesDaTela } from "@/lib/i18n";

import EtiquetaTipo from "./etiqueta-tipo";

export default function FioConversa({
  conversa,
  mensagensIniciais,
  textos,
  nomeUsuario,
}: {
  conversa: ConversaDetalhe;
  mensagensIniciais: MensagemSuporte[];
  textos: ChavesDaTela;
  nomeUsuario: string;
}) {
  const [mensagens, setMensagens] = useState<MensagemSuporte[]>(mensagensIniciais);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroCampo, setErroCampo] = useState<string | null>(null);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const marcouRef = useRef<string | null>(null);
  const cabecalhoRef = useRef<HTMLHeadingElement>(null);
  const respostaRef = useRef<HTMLTextAreaElement>(null);

  // Marca como lida apenas após o mount no cliente (evita que prefetch apague o selo).
  useEffect(() => {
    if (marcouRef.current === conversa.conversa_id) return;
    marcouRef.current = conversa.conversa_id;
    void marcarConversaLidaAction(conversa.conversa_id).catch(() => {});
  }, [conversa.conversa_id]);

  useEffect(() => {
    cabecalhoRef.current?.focus();
  }, []);

  async function onResponder(evento: React.FormEvent) {
    evento.preventDefault();
    setErroEnvio(null);

    const limpo = texto.trim();
    if (!limpo) {
      setErroCampo(textos["suporte.mensagem_resposta_erro"]);
      respostaRef.current?.focus();
      return;
    }

    setErroCampo(null);
    setEnviando(true);
    try {
      const resp = await enviarMensagemAction({
        conversaId: conversa.conversa_id,
        texto: limpo,
      });

      if (!resp.ok) {
        setErroEnvio(textos[resp.chaveI18n] ?? textos["suporte.erro_resposta"]);
        return;
      }

      setMensagens((prev) => [
        ...prev,
        {
          id: resp.mensagemId,
          conversa_id: conversa.conversa_id,
          autor_de: "cliente",
          autor_id: conversa.cliente_user_id,
          autor_nome: nomeUsuario || conversa.cliente_nome,
          texto: limpo,
          criado_em: resp.criadoEm,
        },
      ]);
      setTexto("");
    } catch {
      setErroEnvio(textos["suporte.erro_resposta"]);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className="m-suporte" aria-labelledby="fio-titulo">
      <div>
        <Link href="/suporte" className="m-label hover:text-ink">
          ← {textos["suporte.voltar"]}
        </Link>
      </div>

      <header className="m-suporte__head">
        <div className="flex flex-col gap-2">
          <h1
            id="fio-titulo"
            ref={cabecalhoRef}
            tabIndex={-1}
            className="m-display"
          >
            {conversa.assunto}
          </h1>
          <div className="m-suporte__meta">
            <EtiquetaTipo tipo={conversa.tipo} textos={textos} />
            <span>{textos["suporte.estado_aberta"]}</span>
            {conversa.pedido_numero != null ? (
              <span>
                {preencher(textos["suporte.pedido_prefixo"], {
                  numero: conversa.pedido_numero,
                })}
              </span>
            ) : null}
          </div>
        </div>
      </header>

      <div className="m-suporte__fio">
        {mensagens.map((msg) => {
          const eEquipe = msg.autor_de === "admin";
          const lado = eEquipe
            ? textos["suporte.lado_equipe"]
            : textos["suporte.lado_cliente"];
          const autor = msg.autor_nome || lado;
          return (
            <article
              key={msg.id}
              className={eEquipe ? "m-suporte__msg m-suporte__msg--equipe" : "m-suporte__msg"}
            >
              <div className="m-suporte__meta">
                <span>{autor}</span>
                <span>{lado}</span>
                <time dateTime={msg.criado_em}>{dataDaEditora(msg.criado_em)}</time>
              </div>
              <p className="m-suporte__msg-texto">{msg.texto}</p>
            </article>
          );
        })}
      </div>

      {erroEnvio ? (
        <div role="alert" className="m-alert">
          {erroEnvio}
        </div>
      ) : null}

      <form className="m-suporte__form" onSubmit={onResponder} noValidate>
        <div className="m-field">
          <label htmlFor="suporte-resposta" className="m-label">
            {textos["suporte.mensagem_resposta"]}
          </label>
          <textarea
            id="suporte-resposta"
            ref={respostaRef}
            rows={4}
            maxLength={LIMITE_MENSAGEM}
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value);
              if (erroCampo && e.target.value.trim()) setErroCampo(null);
            }}
            placeholder={textos["suporte.mensagem_placeholder"]}
            aria-invalid={erroCampo ? true : undefined}
            aria-describedby={erroCampo ? "suporte-resposta-erro" : undefined}
            disabled={enviando}
            required
          />
          {erroCampo ? (
            <p id="suporte-resposta-erro" role="alert" className="m-field__error">
              {erroCampo}
            </p>
          ) : null}
          <p className="m-field__hint">
            {preencher(textos["suporte.carateres_restantes"], {
              restantes: LIMITE_MENSAGEM - texto.length,
            })}
          </p>
        </div>
        <div>
          <button
            type="submit"
            className="m-button m-button--primary"
            disabled={enviando}
          >
            {enviando ? textos["suporte.enviando"] : textos["suporte.responder"]}
          </button>
        </div>
      </form>
    </section>
  );
}
