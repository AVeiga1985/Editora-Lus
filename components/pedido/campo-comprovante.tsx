"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { validarComprovante, type FormatoDoComprovante } from "@/lib/dominio/pedido";
import { useHidratado } from "@/lib/use-hidratado";

/**
 * O campo do comprovante (REQ-51, REQ-53): escolher, validar, armar e enviar.
 *
 * **Anexar primeiro, confirmar depois.** Ao escolher, o MIME e o tamanho são
 * validados aqui (REQ-53) e o `File` fica **armado** em `escolhido` — nada
 * fala com o servidor nem avisa o pagamento. O aviso só sai de «Enviar o
 * aviso» no diálogo; quando o painel confirma, `avisoRegistado` vira
 * verdadeiro e o efeito sobe o ficheiro armado **uma vez** (AD-22: o aviso é
 * gravado antes do upload). O botão de reenvio chama a subida diretamente,
 * sem passar pelo efeito.
 *
 * O ficheiro **não passa** pelo servidor do Next: URL assinada, `PUT` direto
 * ao Storage e registo em `app.arquivos`. Uma falha de envio nunca perde o
 * aviso (REQ-51) — o estado `falhou` diz que o comprovante não seguiu e
 * oferece o reenvio ao lado.
 *
 * O erro é `role="alert"` com foco (nunca toast: toast é só para o que o
 * servidor confirmou) e fecha qualquer toast ativo via `onEstadoMudou`, para
 * não haver dois anúncios em simultâneo.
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
  /** O aviso já está registado: sobe o ficheiro armado, uma vez por ficheiro. */
  avisoRegistado?: boolean;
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
  /** Cada mudança de estado, para o painel desativar o que já não compete e fechar o toast no erro. */
  onEstadoMudou?: (estado: EstadoDoComprovante) => void;
  /** O nome do ficheiro armado, para o diálogo repetir a verdade. */
  onEscolhido?: (nome: string | null) => void;
};

export default function CampoDoComprovante({
  pedidoId,
  textos,
  jaEnviado = false,
  avisoRegistado = false,
  preparar,
  registar,
  enviar,
  onEstadoMudou,
  onEscolhido,
}: Props) {
  const entrada = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<EstadoDoComprovante>("vazio");
  const [motivo, setMotivo] = useState<string | null>(null);
  const [nome, setNome] = useState<string | null>(null);
  // O ficheiro armado à espera do aviso: escolher não fala com ninguém.
  const [escolhido, setEscolhido] = useState<File | null>(null);
  // Um ficheiro só sobe uma vez por efeito; o reenvio é sempre manual.
  const subiu = useRef<File | null>(null);
  const estadoVivo = useRef<HTMLParagraphElement>(null);
  // Um envio em curso não deixa outro começar: nem pelo efeito, nem por
  // reenvio, nem por uma nova escolha.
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

  const subir = useCallback(
    async (ficheiro: File) => {
      if (emCurso.current) return;
      emCurso.current = true;
      mudarEstado("enviando");
      setMotivo(null);

      try {
        // Defensivo: o ficheiro armado já passou por `escolher`, mas a validação
        // local continua a ser a primeira barreira (REQ-53).
        const local = validarComprovante(ficheiro);
        if (!local.ok) {
          if (vivo.current) {
            mudarEstado("recusado");
            setMotivo(t(`pedido.${local.erro}`));
          }
          return;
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

        const subiuAoBucket = await enviar(preparo.caminho, preparo.token, ficheiro, local.formato);
        if (!subiuAoBucket) {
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
    [pedidoId, preparar, registar, enviar, mudarEstado, t],
  );

  // O upload automático: uma vez por ficheiro armado, quando o aviso fica
  // registado (AD-22 — o aviso antes do upload). Sem rede antes disso.
  useEffect(() => {
    if (!avisoRegistado || !escolhido) return;
    if (subiu.current === escolhido) return;
    subiu.current = escolhido;
    void subir(escolhido);
  }, [avisoRegistado, escolhido, subir]);

  const escolher = useCallback(
    (ficheiro: File) => {
      setNome(ficheiro.name);
      setMotivo(null);

      const local = validarComprovante(ficheiro);
      if (!local.ok) {
        // Inválido fica no campo como erro, sem rede; o armado anterior sai.
        setEscolhido(null);
        subiu.current = null;
        mudarEstado("recusado");
        setMotivo(t(`pedido.${local.erro}`));
        onEscolhido?.(null);
        if (entrada.current) entrada.current.value = "";
        return;
      }

      mudarEstado("vazio");
      setEscolhido(ficheiro);
      subiu.current = null;
      onEscolhido?.(ficheiro.name);
    },
    [mudarEstado, t, onEscolhido],
  );

  // O erro é alerta com foco — e o foco só se move quando ele aparece.
  const emErro = estado === "falhou" || estado === "recusado";
  useEffect(() => {
    if (emErro && vivo.current) estadoVivo.current?.focus();
  }, [emErro, motivo]);

  const aEnviar = estado === "enviando";
  const escolhaIndisponivel = !useHidratado() || aEnviar;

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
        disabled={escolhaIndisponivel}
        aria-describedby="comprovante-nota comprovante-estado"
        onChange={(evento) => {
          const ficheiro = evento.target.files?.[0];
          if (ficheiro) escolher(ficheiro);
        }}
      />

      <label
        htmlFor="comprovante"
        className="m-button m-button--quiet self-start"
        aria-disabled={escolhaIndisponivel || undefined}
        data-comprovante="escolher"
      >
        {aEnviar ? t("pedido.comprovante.enviando") : t("pedido.comprovante.escolher")}
      </label>

      {/* O reenvio chama a subida diretamente: o ficheiro armado não pede nova
          escolha, e o aviso já está registado — nada de repetir o efeito. */}
      {estado === "falhou" && escolhido ? (
        <button
          type="button"
          className="m-button m-button--quiet self-start"
          data-comprovante="reenviar"
          onClick={() => void subir(escolhido)}
        >
          {t("pedido.comprovante.reenviar")}
        </button>
      ) : null}

      {/*
        O anúncio do anexo: `role="alert"` com foco em falha e recusa;
        `role="status"` enquanto o anexo está armado ou sobe. No sucesso quem
        anuncia é o toast do painel — o texto aqui fica visível, mas fora da
        região viva, para não haver dois anúncios iguais (E01-REQ-64).

        O nó é montado com uma `key` própria de cada frase: o React não tem
        texto para comparar com o que está no DOM (o `<p>` nasce vazio), e
        sem a `key` o primeiro render deixava o nó vazio e só o segundo o
        preenchia — com o cache de componentes do React 19, essa segunda
        passagem pode não voltar a acontecer. Anunciar a escolha é o motivo de
        a região existir, por isso a troca de frase é um nó novo.
      */}
      <p
        key={`${estado}:${linha}`}
        ref={estadoVivo}
        id="comprovante-estado"
        role={emErro ? "alert" : estado === "enviado" ? undefined : "status"}
        aria-live={emErro || estado === "enviado" ? undefined : "polite"}
        tabIndex={emErro ? -1 : undefined}
        className={emErro ? "m-field__erro" : "m-field__hint"}
        data-estado-comprovante={estado}
      >
        {linha}
      </p>
    </div>
  );
}
