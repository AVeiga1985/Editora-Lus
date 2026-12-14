"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { validarComprovante, type FormatoDoComprovante } from "@/lib/dominio/pedido";

/**
 * O campo do comprovante (REQ-51, REQ-53): escolher, validar e enviar.
 *
 * O ficheiro **não passa** pelo servidor do Next. Ao escolher, o MIME e o
 * tamanho são validados aqui (REQ-53) — recusar com a razão escrita é mais
 * rápido e mais claro do que falhar no envio. Se o ficheiro for aceitável, o
 * aviso de pagamento é confirmado antes (`onAvisar`), e só depois o ficheiro
 * segue: a URL assinada, o `PUT` direto ao Storage e o registo em
 * `app.arquivos`. Assim uma falha de envio nunca perde o aviso (decisão 3), e a
 * linha de estado diz que o comprovante não seguiu e que pode ser reenviado.
 *
 * As ações chegam por props para que este componente não importe o servidor: o
 * teste em jsdom substitui-as por respostas preparadas.
 */

type Preparo =
  | { ok: true; caminho: string; token: string; url: string }
  | { ok: false; codigo: string; chave: string };

type Registro = { ok: true; chave: string } | { ok: false; codigo: string; chave: string };

export type EstadoDoComprovante = "vazio" | "enviando" | "enviado" | "falhou" | "recusado";

export type Props = {
  pedidoId: string;
  textos: Record<string, string>;
  /** Já enviado noutra visita (REQ-54): mostra o reenviar. */
  jaEnviado?: boolean;
  preparar: (pedidoId: string, ficheiro: { name: string; type: string; size: number }) => Promise<Preparo>;
  registar: (
    pedidoId: string,
    ficheiro: { caminho: string; type: string; size: number; nome?: string },
  ) => Promise<Registro>;
  /** O caminho relativo ao bucket, o token e o ficheiro (REQ-51). */
  enviar: (
    caminho: string,
    token: string,
    ficheiro: File,
    formato: FormatoDoComprovante,
  ) => Promise<boolean>;
  /** Chamado uma vez, antes do envio: o aviso não espera pelo anexo (REQ-52). */
  onAvisar?: () => Promise<boolean>;
  /** Cada mudança de estado, para o painel desativar o que já não compete. */
  onEstadoMudou?: (estado: EstadoDoComprovante) => void;
};

export default function CampoDoComprovante({
  pedidoId,
  textos,
  jaEnviado = false,
  preparar,
  registar,
  enviar,
  onAvisar,
  onEstadoMudou,
}: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<EstadoDoComprovante>("vazio");
  const [motivo, setMotivo] = useState<string | null>(null);
  const [nome, setNome] = useState<string | null>(null);
  // Um `change` não se repete enquanto o envio corre: o segundo clique no
  // `<label>` fica sem efeito e o pedido não leva dois comprovantes.
  const emCurso = useRef(false);
  const vivo = useRef(true);

  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);

  // Estável entre desenhos: é dependência de `useCallback`, e uma função nova
  // a cada render invalidava as memoizações.
  const t = useCallback((chave: string) => textos[chave] ?? chave, [textos]);

  const mudarEstado = useCallback(
    (novo: EstadoDoComprovante) => {
      setEstado(novo);
      onEstadoMudou?.(novo);
    },
    [onEstadoMudou],
  );

  const escolher = useCallback(
    async (ficheiro: File) => {
      if (emCurso.current) return;
      emCurso.current = true;
      setNome(ficheiro.name);
      setMotivo(null);

      const local = validarComprovante(ficheiro);
      if (!local.ok) {
        mudarEstado("recusado");
        setMotivo(t(`pedido.${local.erro}`));
        emCurso.current = false;
        if (entrada.current) entrada.current.value = "";
        return;
      }

      mudarEstado("enviando");

      try {
        // O aviso primeiro (REQ-52): falhar o anexo não pode cancelar o aviso.
        if (onAvisar) {
          const avisou = await onAvisar();
          if (!avisou) {
            if (vivo.current) {
              mudarEstado("falhou");
              setMotivo(t("pedido.erro.sistema"));
            }
            return;
          }
        }

        const preparo = await preparar(pedidoId, {
          name: ficheiro.name,
          type: ficheiro.type,
          size: ficheiro.size,
        });

        if (!preparo.ok) {
          if (!vivo.current) return;
          const recusaDeFicheiro =
            preparo.codigo === "comprovante.tipo" || preparo.codigo === "comprovante.tamanho";
          if (recusaDeFicheiro || preparo.codigo === "pedido_pagamento_confirmado") {
            // Duas recusas que dizem a razão com o nome certo: o formato ou o
            // tamanho (REQ-53), e o pagamento que a base já confirmou —
            // reenviar nunca vai passar, e a tela diz isso em vez de "não
            // seguiu" (o que pediria um reenvio sem fim).
            mudarEstado("recusado");
            setMotivo(t(preparo.chave));
          } else {
            mudarEstado("falhou");
            setMotivo(t("pedido.comprovante.falhou"));
          }
          return;
        }

        const subiu = await enviar(preparo.caminho, preparo.token, ficheiro, local.formato);
        if (!subiu) {
          if (!vivo.current) return;
          mudarEstado("falhou");
          setMotivo(t("pedido.comprovante.falhou"));
          return;
        }

        const registo = await registar(pedidoId, {
          caminho: preparo.caminho,
          type: ficheiro.type,
          size: ficheiro.size,
          nome: ficheiro.name,
        });
        if (!vivo.current) return;

        if (registo.ok) {
          mudarEstado("enviado");
          setMotivo(null);
        } else {
          // O ficheiro está no bucket mas a linha falhou: o cliente pode
          // reenviar sem perder o aviso, que já está registado.
          mudarEstado("falhou");
          setMotivo(t("pedido.comprovante.falhou"));
        }
      } catch {
        if (vivo.current) {
          mudarEstado("falhou");
          setMotivo(t("comum.erro.rede"));
        }
      } finally {
        emCurso.current = false;
    
        if (entrada.current) entrada.current.value = "";
      }
    },
    [pedidoId, preparar, registar, enviar, onAvisar, mudarEstado, t],
  );

  const aEnviar = estado === "enviando";
  // `jaEnviado` é verdadeiro logo a seguir a um envio desta visita, e é ele que
  // diz "de novo" já na primeira vez que a linha aparece.
  const reenviar = estado === "enviado" || estado === "falhou" || jaEnviado;
  const rotulo = reenviar ? t("pedido.comprovante.reenviar") : t("pedido.comprovante.escolher");

  const linha =
    estado === "recusado" || estado === "falhou"
      ? (motivo ?? "")
      : estado === "enviado" || (jaEnviado && estado === "vazio")
        ? t("pedido.comprovante.enviado")
        : estado === "enviando"
          ? t("pedido.comprovante.enviando")
          : nome
            ? t("pedido.comprovante.escolhido").replace("{nome}", nome)
            : "";

  return (
    <div className="flex flex-col gap-2" data-comprovante>
      <p className="m-field__hint" id="comprovante-nota">
        {t("pedido.comprovante.nota")}
      </p>

      <input
        ref={entrada}
        type="file"
        id="comprovante"
        name="comprovante"
        className="visually-hidden"
        accept="application/pdf,image/jpeg,image/png"
        disabled={aEnviar}
        aria-describedby="comprovante-nota comprovante-estado"
        onChange={(evento) => {
          const ficheiro = evento.target.files?.[0];
          if (ficheiro) void escolher(ficheiro);
        }}
      />

      <label
        htmlFor="comprovante"
        className="m-button self-start"
        aria-disabled={aEnviar || undefined}
        data-comprovante="escolher"
      >
        {aEnviar ? t("pedido.comprovante.enviando") : rotulo}
      </label>

      {/* Um só anúncio vivo: o estado do anexo, nunca por tecla. */}
      <p
        id="comprovante-estado"
        role="status"
        aria-live="polite"
        className={estado === "falhou" || estado === "recusado" ? "m-field__erro" : "m-field__hint"}
        data-estado-comprovante={estado}
      >
        {linha}
      </p>
    </div>
  );
}
