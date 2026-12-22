import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BriefingDoAutor } from "@/components/briefing/briefing";
import { EtapasDoPedido } from "@/components/briefing/etapas";
import { EspacoDoBlueprint } from "@/components/blueprint/espaco-blueprint";
import { EspacoDoLivro, type FormatoDisponivel } from "@/components/livro/espaco-livro";
import { BlocoPix, ComposicaoCongelada } from "@/components/pedido/ficha";
import PainelDoPedidoLoader from "@/components/pedido/painel-loader";
import { lerResumoDoBlueprint, type ResumoDoBlueprint } from "@/lib/blueprint/leitura";
import { lerRespostasDoBriefing } from "@/lib/briefing/leitura";
import type { RespostaDoBriefing } from "@/lib/dominio/briefing";
import { lerFormatosDoLivro } from "@/lib/livro/leitura";
import { montarOGravarPix } from "@/lib/pedido/pix";
import { gerarQrDados, type QrDoPix } from "@/lib/pix/qr";
import { guardaDeConta } from "@/lib/auth/guarda";
import {
  CHAVES_DO_BLUEPRINT,
  CHAVES_DO_BRIEFING,
  CHAVES_DO_LIVRO,
  CHAVES_DO_PEDIDO,
  chavesDoEcra,
  preencher,
} from "@/lib/i18n";
import { credenciaisDoStorage, lerPedido, lerPixDaBase } from "@/lib/pedido/leitura";

export const metadata: Metadata = {
  title: "Pedido · Editora LUS",
};

/**
 * `/pedido/{id}` — a segunda casa do Pix (REQ-17, REQ-20..22, REQ-51..53).
 *
 * Em `/entrar` o pedido nasce; aqui ele fica. A coluna é a mesma: a composição
 * congelada em cima, o Pix com o valor gravado, e abaixo o que falta fazer —
 * avisar o pagamento, anexar o comprovante, cancelar antes da confirmação.
 *
 * Um pedido que não existe **e** um pedido de outro cliente respondem a mesma
 * coisa: `notFound()` (decisão 6). `public.pedido_resumo` já devolve `null` para
 * quem não é o dono (INV-1); esta página não acrescenta um "existe mas não é
 * seu", que confirmaria a existência de pedidos alheios.
 */
export default function PaginaDoPedido({ params }: PageProps<"/pedido/[id]">) {
  return (
    <Suspense fallback={<ReservaDoPedido chaves={chavesDoEcra("pt", CHAVES_DO_PEDIDO)} />}>
      <PedidoDoCliente params={params} />
    </Suspense>
  );
}

export async function PedidoDoCliente({ params }: { params: Promise<{ id: string }> }) {
  await io();
  const { id } = await params;
  // A guarda primeiro (REQ-05..09): sem sessão, `/entrar` com o destino
  // guardado; com o cadastro incompleto, o complemento.
  const conta = await guardaDeConta(`/pedido/${id}`);

  const [lida, pix, credenciais] = await Promise.all([
    lerPedido(id),
    lerPixDaBase(),
    credenciaisDoStorage(),
  ]);
  if (!lida) notFound();

  if (lida.inclui_criacao && lida.livro_publicado_em) {
    const formatosMap = await lerFormatosDoLivro(id);
    const formatosDisponiveis = Object.keys(formatosMap) as FormatoDisponivel[];
    const urlPublica = lida.link_token ? `/l/${lida.link_token}` : null;
    return (
      <ColunaDoLivro
        ficha={lida}
        formatosDisponiveis={formatosDisponiveis}
        urlPublica={urlPublica}
        chaves={chavesDoEcra(conta.perfil.idioma, [...CHAVES_DO_PEDIDO, ...CHAVES_DO_LIVRO])}
      />
    );
  }

  if (lida.inclui_criacao) {
    const resumoBlueprint = await lerResumoDoBlueprint(id);
    if (
      resumoBlueprint &&
      (resumoBlueprint.blueprint_publicado_em ||
        resumoBlueprint.versao_atual ||
        resumoBlueprint.arquivo)
    ) {
      return (
        <ColunaDoBlueprint
          ficha={lida}
          resumo={resumoBlueprint}
          urlAssinada={null}
          chaves={chavesDoEcra(conta.perfil.idioma, [...CHAVES_DO_PEDIDO, ...CHAVES_DO_BLUEPRINT])}
        />
      );
    }
  }

  const estadoBriefing =
    lida.inclui_criacao &&
    (lida.estado === "confirmado" ||
      lida.estado === "respondendo" ||
      lida.estado === "aguardando_blueprint")
      ? lida.estado
      : null;

  if (estadoBriefing) {
    const respostas = await lerRespostasDoBriefing(id);
    return (
      <ColunaDoBriefing
        ficha={lida}
        estadoBriefing={estadoBriefing}
        respostas={respostas}
        chaves={chavesDoEcra(conta.perfil.idioma, [...CHAVES_DO_PEDIDO, ...CHAVES_DO_BRIEFING])}
      />
    );
  }

  // Se a criação não chegou a gravar o BR Code, a leitura monta-o: a porta
  // `pedido_pix_gravar` é idempotente (`ja_gravado`) e a página nunca desenha
  // um Pix sem o código que a chave e o valor já permitem montar.
  const ficha = await montarOGravarPix(lida);
  // O QR é desenhado do código gravado, em dados. Um leitor óptico que falhe
  // não derruba a página: fica sem QR, e o bloco aponta a chave e o copia e
  // cola (E01-REQ-59, achado 8 da revisão).
  let qrDados: QrDoPix | null = null;
  if (ficha.pix_codigo) {
    try {
      qrDados = await gerarQrDados(ficha.pix_codigo);
    } catch (erro) {
      console.error(`Falha a desenhar o QR do pedido ${id}:`, erro);
    }
  }

  return (
    <ColunaDoPedido
      ficha={ficha}
      chaves={chavesDoEcra(conta.perfil.idioma, CHAVES_DO_PEDIDO)}
      chavePix={pix?.chave ?? null}
      favorecido={pix?.nome ?? null}
      banco={pix?.banco ?? null}
      qrDados={qrDados}
      credenciais={credenciais}
    />
  );
}

function ColunaDoPedido({
  ficha,
  chaves,
  chavePix = null,
  favorecido = null,
  banco = null,
  qrDados = null,
  credenciais,
}: {
  ficha: Awaited<ReturnType<typeof lerPedido>>;
  chaves: ReturnType<typeof chavesDoEcra>;
  chavePix?: string | null;
  favorecido?: string | null;
  banco?: string | null;
  qrDados?: QrDoPix | null;
  credenciais: Awaited<ReturnType<typeof credenciaisDoStorage>>;
}) {
  const t = (chave: string) => chaves.textos[chave] ?? chave;
  if (!ficha) return <ReservaDoPedido chaves={chaves} />;

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[720px] px-5 py-10 sm:py-14"
      lang={chaves.locale}
    >
      <p className="m-label">{chaves.rotulo}</p>

      <section className="mt-3 flex flex-col gap-3" aria-labelledby="pedido-titulo">
        <h1
          id="pedido-titulo"
          className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
        >
          {preencher(t("pedido.titulo"), { numero: ficha.numero ?? "" })}
        </h1>
        {ficha.estado === "pendente" ? (
          <p className="text-ink-2">{t("pedido.aguardando.nota")}</p>
        ) : null}
      </section>

      <hr className="my-8 border-0 border-t border-rule" />

      <ComposicaoCongelada ficha={ficha} locale={chaves.locale} textos={chaves.textos} />

      <BlocoPix
        ficha={ficha}
        textos={chaves.textos}
        chavePix={chavePix}
        favorecido={favorecido}
        banco={banco}
        qr={qrDados}
      />

      <div className="mt-6">
        <PainelDoPedidoLoader ficha={ficha} textos={chaves.textos} locale={chaves.locale} credenciais={credenciais} />
      </div>

      <hr className="my-8 border-0 border-t border-rule" />

      <p className="m-label">{chaves.rodape}</p>
    </main>
  );
}

function ColunaDoBriefing({
  ficha,
  estadoBriefing,
  respostas,
  chaves,
}: {
  ficha: NonNullable<Awaited<ReturnType<typeof lerPedido>>>;
  estadoBriefing: "confirmado" | "respondendo" | "aguardando_blueprint";
  respostas: RespostaDoBriefing[];
  chaves: ReturnType<typeof chavesDoEcra>;
}) {
  const t = (chave: string) => chaves.textos[chave] ?? chave;

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[960px] px-5 py-10 sm:py-14"
      lang={chaves.locale}
    >
      <p className="m-label">{chaves.rotulo}</p>

      <section className="mt-3 flex flex-col gap-3" aria-labelledby="pedido-titulo">
        <h1
          id="pedido-titulo"
          className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
        >
          {preencher(t("pedido.titulo"), { numero: ficha.numero ?? "" })}
        </h1>
        <p className="font-mono text-[12px] uppercase tracking-[0.1em] text-ink-3">
          {t(`pedido.estado.${estadoBriefing}`)}
        </p>
      </section>

      <div className="mt-6">
        <EtapasDoPedido atual="briefing" textos={chaves.textos} />
      </div>

      <hr className="my-8 border-0 border-t border-rule" />

      <BriefingDoAutor
        pedidoId={ficha.id}
        estadoInicial={estadoBriefing}
        respostasIniciais={respostas}
        respostasEnviadasEmInicial={ficha.respostas_enviadas_em ?? null}
        locale={chaves.locale}
        textos={chaves.textos}
      />

      <hr className="my-8 border-0 border-t border-rule" />

      <p className="m-label">{chaves.rodape}</p>
    </main>
  );
}

function ColunaDoBlueprint({
  ficha,
  resumo,
  urlAssinada,
  chaves,
}: {
  ficha: NonNullable<Awaited<ReturnType<typeof lerPedido>>>;
  resumo: ResumoDoBlueprint;
  urlAssinada: string | null;
  chaves: ReturnType<typeof chavesDoEcra>;
}) {
  const t = (chave: string) => chaves.textos[chave] ?? chave;

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[960px] px-5 py-10 sm:py-14"
      lang={chaves.locale}
    >
      <p className="m-label">{chaves.rotulo}</p>

      <section className="mt-3 flex flex-col gap-3" aria-labelledby="pedido-titulo">
        <h1
          id="pedido-titulo"
          className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
        >
          {preencher(t("pedido.titulo"), { numero: ficha.numero ?? "" })}
        </h1>
      </section>

      <div className="mt-6">
        <EtapasDoPedido atual="blueprint" textos={chaves.textos} />
      </div>

      <hr className="my-8 border-0 border-t border-rule" />

      <EspacoDoBlueprint
        resumo={resumo}
        urlAssinada={urlAssinada}
        textos={chaves.textos}
      />

      <hr className="my-8 border-0 border-t border-rule" />

      <p className="m-label">{chaves.rodape}</p>
    </main>
  );
}

function ColunaDoLivro({
  ficha,
  formatosDisponiveis,
  urlPublica,
  chaves,
}: {
  ficha: NonNullable<Awaited<ReturnType<typeof lerPedido>>>;
  formatosDisponiveis: FormatoDisponivel[];
  urlPublica: string | null;
  chaves: ReturnType<typeof chavesDoEcra>;
}) {
  const t = (chave: string) => chaves.textos[chave] ?? chave;

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[1140px] px-5 py-10 sm:py-14"
      lang={chaves.locale}
    >
      <p className="m-label">{chaves.rotulo}</p>

      <section className="mt-3 flex flex-col gap-3" aria-labelledby="pedido-titulo">
        <h1
          id="pedido-titulo"
          className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
        >
          {preencher(t("pedido.titulo"), { numero: ficha.numero ?? "" })}
        </h1>
      </section>

      <div className="mt-6">
        <EtapasDoPedido atual="producao" textos={chaves.textos} />
      </div>

      <hr className="my-8 border-0 border-t border-rule" />

      <EspacoDoLivro
        ficha={ficha}
        formatosDisponiveis={formatosDisponiveis}
        urlPublica={urlPublica}
        locale={chaves.locale}
        textos={chaves.textos}
      />

      <hr className="my-8 border-0 border-t border-rule" />

      <p className="m-label">{chaves.rodape}</p>
    </main>
  );
}

/**
 * A reserva estática: o rótulo e o apoio da coluna, para o contorno não crescer
 * aos solavancos quando a leitura do pedido chega. Não promete um número.
 */
function ReservaDoPedido({ chaves }: { chaves: ReturnType<typeof chavesDoEcra> }) {
  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[720px] px-5 py-10 sm:py-14"
      lang={chaves.locale}
    >
      <p className="m-label">{chaves.rotulo}</p>
      <section className="mt-3 flex flex-col gap-3" aria-busy="true">
        <p className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]">
          {preencher(chaves.textos["pedido.titulo"] ?? "", { numero: "…" })}
        </p>
        <p className="text-ink-2">{chaves.textos["pedido.aguardando.nota"]}</p>
      </section>
      <hr className="my-8 border-0 border-t border-rule" />
      <p className="m-label">{chaves.rodape}</p>
    </main>
  );
}
