import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import ComposicaoLoader from "@/components/compor/composicao-loader";
import FormularioDeEntrada from "@/components/entrada/formulario";
import { montarOGravarPix } from "@/lib/pedido/pix";
import { gerarQrDados, type QrDoPix } from "@/lib/pix/qr";
import { BlocoPix, ComposicaoCongelada } from "@/components/pedido/ficha";
import PainelDoPedidoLoader from "@/components/pedido/painel-loader";
import { destinoValido } from "@/lib/auth/destino";
import { sessaoAtual, type Sessao } from "@/lib/auth/sessao";
import { lerEscolha, type Escolha, type LeituraDaEscolha } from "@/lib/dominio/catalogo";
import type { FichaDoPedido, Simulacao } from "@/lib/dominio/pedido";
import {
  CHAVES_DA_COMPOSICAO,
  CHAVES_DA_NEGACAO,
  CHAVES_DO_PEDIDO,
  chavesDaTela,
  chavesDoCromo,
  chavesDoCromoEm,
  preencher,
  reais,
} from "@/lib/i18n";
import {
  credenciaisDoStorage,
  lerCatalogo,
  lerPedido,
  lerPixDaBase,
  lerPrecoDaCriacao,
  simularComposicao,
} from "@/lib/pedido/leitura";
import type { CredenciaisDoStorage } from "@/lib/pedido/upload";

export const metadata: Metadata = {
  title: "Entrar · Editora LUS",
};

type Parametros = {
  destino?: string | string[];
  /** `1` quando a guarda do painel negou o acesso (REQ-28). */
  negado?: string | string[];
  /** `1` quando se acabou de entrar numa conta que já existia (F44). */
  entrou?: string | string[];
  /** `1` quando a conta nasceu depois do expurgo de 90 dias (F19, REQ-35). */
  expurgado?: string | string[];
  /** `?livro=0` desmarca a criação do livro (REQ-11, omissão marcada). */
  livro?: string | string[];
  /** `?servicos=uuid,uuid` — a escolha da composição, sem gravar nada. */
  servicos?: string | string[];
};

/**
 * A entrada (E01: "Entrada", `/entrar`): uma coluna de 720 px no máximo, com o
 * mesmo filete entre os momentos. Aqui vivem os três.
 *
 *  1. **A conta** — o formulário, ou a linha `conta-ok` quando já há sessão.
 *  2. **A composição** — o catálogo lido pela vista pública e a primeira
 *     simulação já resolvida no servidor (REQ-10..19). Sem sessão fica só o
 *     catálogo: as linhas e os preços à vista, sem total nem botão de criar.
 *  3. **O pedido** — quando a sessão já tem um pedido `pendente`, a entrada
 *     **abre a ficha dele no próprio lugar da composição** (decisão 2 do party
 *     mode): a composição congelada, o Pix e o painel — avisar o pagamento,
 *     anexar o comprovante, cancelar. Sem atalho para outra rota, porque não há
 *     nada a decidir por ele: o pedido já existe. É o mesmo ecrã depois de uma
 *     recarga.
 *
 * A coluna inteira é uma secção dependente do pedido, em `<Suspense>`: a língua
 * da visita, o destino e a escolha da URL chegam juntos, para que tudo mude ao
 * mesmo tempo e nada apareça no idioma errado. A reserva estática é o português,
 * a língua do catálogo. Com `cacheComponents`, um `cookies()` fora do
 * `<Suspense>` quebraria o pré-render (`blocking-prerender-dynamic`).
 *
 * A página **não aguarda o `searchParams`**: passa a promessa ao `<Suspense>`,
 * como faz às `cookies()`. Quem a aguarda na própria página faz o Next.js
 * pré-renderizar a rota por URL (sem `io()`, sem simulação), e a composição só
 * se resolve depois de hidratar — o sintoma era o total preso em «a
 * calcular…» depois de a conta nascer.
 */
export default function PaginaDaEntrada({ searchParams }: { searchParams: Promise<Parametros> }) {
  return (
    <Suspense fallback={<ColunaDaEntrada cromo={chavesDoCromoEm("pt")} consulta={VAZIA} />}>
      <ColunaDoPedido searchParams={searchParams} />
    </Suspense>
  );
}

/** O que a coluna sabe do pedido: destino guardado, sessão e composição. */
type Consulta = {
  destino: string;
  sessao: Sessao | null;
  negacao: string | null;
  /** A frase que diz como se entrou: criada agora ou já havia (F44). */
  conta: string | null;
  /** A nota do expurgo, quando se acabou de entrar depois da purga (F19). */
  expurgado: string | null;
  /** `null` até a composição ser lida (a reserva estática não lê a base). */
  composicao: ComposicaoPronta | null;
  /** O pedido pendente do cliente, com Pix e painel no lugar da composição. */
  pendente: FichaDoPedido | null;
  /** O QR do BR Code do pendente, em dados — ou `null` sem código. */
  qrDados: QrDoPix | null;
  chavePix: string | null;
  favorecido: string | null;
  banco: string | null;
  credenciais: CredenciaisDoStorage | null;
};

type ComposicaoPronta = {
  escolha: Escolha;
  leitura: Pick<LeituraDaEscolha, "invalidos" | "repetidos" | "excedentes">;
  servicos: Awaited<ReturnType<typeof lerCatalogo>>;
  precoCentavos: number | null;
  inicial: Simulacao | null;
};

const VAZIA: Consulta = {
  destino: "",
  sessao: null,
  negacao: null,
  conta: null,
  expurgado: null,
  composicao: null,
  pendente: null,
  qrDados: null,
  chavePix: null,
  favorecido: null,
  banco: null,
  credenciais: null,
};

async function ColunaDoPedido({ searchParams }: { searchParams: Promise<Parametros> }) {
  await io();
  const parametros = await searchParams;
  const bruto = parametros.destino;
  const destino = destinoValido(typeof bruto === "string" ? bruto : null) ?? "";
  const negado = Array.isArray(parametros.negado)
    ? parametros.negado[0] === "1"
    : parametros.negado === "1";
  const acabouDeEntrar = Array.isArray(parametros.entrou)
    ? parametros.entrou[0] === "1"
    : parametros.entrou === "1";

  // A escolha vem da URL, pura (REQ-11, REQ-14): um id que não é UUID sai aqui,
  // sem tocar na base; um id que já não existe sai na resposta da RPC.
  const leitura = lerEscolha({ livro: parametros.livro, servicos: parametros.servicos });

  const [sessao, cromo, servicos, precoCentavos] = await Promise.all([
    sessaoAtual(),
    chavesDoCromo(),
    lerCatalogo(),
    lerPrecoDaCriacao(),
  ]);
  const [pix, credenciais] = sessao
    ? await Promise.all([lerPixDaBase(), Promise.resolve(credenciaisDoStorage())])
    : [null, null];

  // A primeira simulação **no servidor**: o primeiro desenho já traz o total do
  // servidor, com o selo da hora, e não um R$ 0,00 à espera de rede. A mesma
  // resposta diz se já há um pendente — e, se houver, é ele que a entrada
  // mostra (decisão 2).
  const inicial = sessao ? await simularComposicao(leitura.escolha) : null;
  const pendenteId = inicial?.pedido_pendente ?? null;
  const lidoPendente = pendenteId ? await lerPedido(pendenteId) : null;
  // A leitura monta o BR Code que a criação não chegou a gravar (idempotente).
  const pendente = lidoPendente ? await montarOGravarPix(lidoPendente) : null;
  // O QR desenhado do código gravado, em dados. Um leitor óptico que falhe não
  // derruba a página: fica sem QR e o bloco aponta o copia e cola (E01-REQ-59).
  let qrDados: QrDoPix | null = null;
  if (pendente?.pix_codigo) {
    try {
      qrDados = await gerarQrDados(pendente.pix_codigo);
    } catch (erro) {
      console.error(`Falha a desenhar o QR do pedido ${pendente.id}:`, erro);
    }
  }

  const negacao = negado
    ? (chavesDaTela(cromo.locale, CHAVES_DA_NEGACAO)["admin.negado"] ?? null)
    : null;
  // F44: «Conta criada» só é verdade para quem criou. Quem entrou numa conta
  // que já existia (o formulário volta a `/entrar?entrou=1`) lê «Sessão
  // iniciada» — a chave já existia no catálogo e nunca chegava a aparecer.
  const conta = acabouDeEntrar
    ? (chavesDaTela(cromo.locale, ["entrar.sucesso.entrou"])["entrar.sucesso.entrou"] ?? null)
    : null;
  // F19: a nota de quem voltou depois da purga. O formulário leva-a na URL
  // (`?expurgado=1`) e a frase é do catálogo, como todas.
  const veioDoExpurgo = Array.isArray(parametros.expurgado)
    ? parametros.expurgado[0] === "1"
    : parametros.expurgado === "1";
  const expurgado = veioDoExpurgo
    ? (chavesDaTela(cromo.locale, ["entrar.erro.expurgado"])["entrar.erro.expurgado"] ?? null)
    : null;

  return (
    <ColunaDaEntrada
      cromo={cromo}
      consulta={{
        destino,
        sessao,
        negacao,
        conta,
        expurgado,
        composicao: {
          escolha: leitura.escolha,
          leitura: {
            invalidos: leitura.invalidos,
            repetidos: leitura.repetidos,
            excedentes: leitura.excedentes,
          },
          servicos,
          precoCentavos,
          inicial,
        },
        pendente,
        qrDados,
        chavePix: pix?.chave ?? null,
        favorecido: pix?.nome ?? null,
        banco: pix?.banco ?? null,
        credenciais,
      }}
    />
  );
}

/** A ficha de um pedido já sabido pendente, pela mesma RPC de `/pedido/{id}`. */

function ColunaDaEntrada({
  cromo,
  consulta,
}: {
  cromo: Awaited<ReturnType<typeof chavesDoCromo>>;
  consulta: Consulta;
}) {
  const textosDaComposicao = chavesDaTela(cromo.locale, CHAVES_DA_COMPOSICAO);
  const textosDoPedido = chavesDaTela(cromo.locale, CHAVES_DO_PEDIDO);
  const composicao = consulta.composicao;
  const pendente = consulta.pendente;

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:py-14"
      lang={cromo.locale}
    >
      <section className="flex flex-col gap-3" aria-labelledby="entrada-titulo">
        <p className="m-label">{cromo.rotulo}</p>
        <h1
          id="entrada-titulo"
          className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
        >
          {cromo.titulo}
        </h1>
        <p className="text-ink-2">{cromo.apoio}</p>
      </section>

      {consulta.negacao ? (
        <p className="m-alert m-alert--acao mt-6" role="status" lang={cromo.locale}>
          {consulta.negacao}
        </p>
      ) : null}

      <hr className="my-8 border-0 border-t border-rule" />

      {/*
        F19: a nota do expurgo (REQ-35) vive junto da conta que acabou de abrir.
        O formulário desaparece nesse caso, por isso o aviso sobe para aqui —
        sem ele, quem volta depois da purga ficava sem saber por que a conta
        era nova nem por que não encontrou o pedido.
      */}
      {consulta.expurgado ? (
        <p className="m-alert m-alert--acao mb-6" role="status" data-aviso>
          {consulta.expurgado}
        </p>
      ) : null}

      {consulta.sessao ? (
        <section className="flex flex-col gap-4" aria-labelledby="entrada-titulo">
          {/* conta-ok: com que e-mail se está a comprar. */}
          <p className="m-label" role="status" data-conta-ok>
            {(consulta.conta ?? cromo.formulario["entrar.sucesso.conta"]) ?? ""} · {consulta.sessao.email ?? ""}
          </p>
          {/*
            REQ-05..08: com sessão, quem chegou aqui por causa de uma rota
            protegida volta a ela. Com um pedido pendente, o destino espera: o
            pedido que a pessoa tem entre mãos vem primeiro.
          */}
          {consulta.destino && !pendente ? (
            <a className="m-button m-button--primary" href={consulta.destino} data-seguir>
              {cromo.seguir}
            </a>
          ) : null}
          {!pendente ? <p className="text-ink-2">{cromo.apoio}</p> : null}
          <a className="m-button" href="/perfil">
            {cromo.perfil}
          </a>
        </section>
      ) : (
        <section aria-labelledby="entrada-titulo">
          {/*
            F29: a negação do painel quer «entrar com outra conta», não «criar
            uma». O modo inicial muda e a troca ganha a sua própria frase —
            o formulário mostra "Criar conta" e leva de volta, sem beco.
          */}
          <FormularioDeEntrada
            textos={cromo.formulario}
            destino={consulta.destino}
            modoInicial={consulta.negacao ? "entrar" : "criar"}
          />
        </section>
      )}

      <hr className="my-8 border-0 border-t border-rule" />

      {/*
        Momento 2 e 3. Com um pedido pendente, é ele que abre — a composição
        congelada, o Pix e o painel, aqui mesmo (decisão 2). Sem pendente, a
        composição (com sessão) ou só o catálogo (sem sessão, REQ-10).
      */}
      {pendente ? (
        <section className="flex flex-col gap-6" aria-labelledby="pendente-titulo" data-pendente>
          <div className="flex flex-col gap-2">
            <p className="m-label">{textosDoPedido["pedido.situacao"]}</p>
            <h2
              id="pendente-titulo"
              className="font-voice text-[clamp(22px,4vw,28px)] leading-[1.1] font-medium tracking-[-0.02em]"
              tabIndex={-1}
            >
              {preencher(textosDoPedido["pedido.titulo"], { numero: pendente.numero ?? "" })}
            </h2>
            <p className="text-ink-2">{textosDoPedido["pedido.aguardando.nota"]}</p>
            <p className="m-composicao" data-pendente-total>
              {reais(pendente.valor_total_centavos)}
            </p>
          </div>

          <ComposicaoCongelada ficha={pendente} locale={cromo.locale} textos={textosDoPedido} />

          <BlocoPix
            ficha={pendente}
            textos={textosDoPedido}
            chavePix={consulta.chavePix}
            favorecido={consulta.favorecido}
            banco={consulta.banco}
            qr={consulta.qrDados}
          />

          <PainelDoPedidoLoader ficha={pendente} textos={textosDoPedido} locale={cromo.locale} credenciais={consulta.credenciais} />

          <a className="m-field__hint underline" href={`/pedido/${pendente.id}`}>
            {preencher(textosDoPedido["pedido.ficha.numero"] ?? "", { numero: pendente.numero ?? "" })} →
          </a>
        </section>
      ) : composicao ? (
        <ComposicaoLoader
          apenasCatalogo={!consulta.sessao}
          escolha={composicao.escolha}
          leitura={composicao.leitura}
          servicos={composicao.servicos}
          precoCentavos={composicao.precoCentavos}
          inicial={composicao.inicial}
          locale={cromo.locale}
          textos={{ ...cromo.formulario, ...textosDaComposicao, ...textosDoPedido }}
          chavePix={consulta.chavePix}
          favorecido={consulta.favorecido}
          banco={consulta.banco}
          outros={consulta.destino ? { destino: consulta.destino } : {}}
        />
      ) : (
        <ReservaDaComposicao textos={textosDaComposicao} />
      )}

      <hr className="my-8 border-0 border-t border-rule" />

      <p className="m-label">{cromo.rodape}</p>
    </main>
  );
}

/**
 * A reserva estática da composição: o título e o apoio, para a coluna não
 * crescer aos solavancos quando a leitura chega. Não promete um número.
 */
function ReservaDaComposicao({ textos }: { textos: Record<string, string> }) {
  return (
    <section aria-busy="true" data-composicao-reserva>
      <h2 className="font-voice text-[22px] leading-[1.2] font-medium">{textos["compor.titulo"]}</h2>
      <p className="text-ink-2">{textos["compor.apoio"]}</p>
    </section>
  );
}
