import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import ConsultaLoader from "@/components/consulta/consulta-loader";
import { sessaoAtual } from "@/lib/auth/sessao";
import { lerEscolha } from "@/lib/dominio/catalogo";
import {
  gruposDaConsulta,
  type ConsultaRecebida,
  type ItemDaConsulta,
} from "@/lib/dominio/consulta";
import {
  CHAVES_DA_CONSULTA,
  chavesDaTela,
  chavesDoCromo,
  chavesDoCromoEm,
  descricaoDoServico,
  textosDoConsultavel,
  type ChavesDoCromo,
} from "@/lib/i18n";
import { lerConsultaveis, lerRecebida, lerUltimaConsulta } from "@/lib/consulta/leitura";

export const metadata: Metadata = {
  title: "Serviços a consultar · Editora LUS",
};

type Parametros = {
  /** `?servicos=uuid,uuid` — a escolha da consulta, sem gravar nada. */
  servicos?: string | string[];
  /** `?consulta=<uuid>` — a consulta gravada que o recibo mostra. */
  consulta?: string | string[];
};

/**
 * `/consultar` — "Serviços a consultar" (E01-REQ-36..40).
 *
 * A única superfície do E01 que não termina em pedido. Os oito serviços da
 * secção `consulta` vêm de `public.servicos`; os nomes e as descrições vêm de
 * `lib/i18n` (AD-13), nunca do texto da base. Não há preço, total nem Pix
 * (REQ-38), e a consulta gravada por `app.consulta_criar` é um objeto à parte
 * do pedido (AD-22).
 *
 * Três estados da coluna, decididos aqui no servidor:
 *
 *   * **a lista** — com a escolha que a URL trazia (`?servicos=`), para que a
 *     devolução depois do login encontre as mesmas caixas marcadas (REQ-39);
 *   * **a nota `com_aberta`** — a consulta aberta mais recente, informativa e
 *     nunca aplicada à seleção (a decisão do PLAN);
 *   * **o recibo** — quando a URL traz `?consulta=<id>`: a consulta gravada,
 *     para recarregar ou voltar (o "Pedir outra consulta" do componente limpa
 *     o parâmetro). Um id que não é do cliente responde `notFound()`, como o
 *     pedido de outro cliente em `/pedido/{id}` (INV-1, INV-3).
 *
 * A coluna inteira é uma secção dependente do pedido, em `<Suspense>`, pela
 * mesma razão de `/entrar`: com `cacheComponents`, um `cookies()` fora do
 * `<Suspense>` quebraria o pré-render. A reserva estática é o português.
 */
export default function PaginaDaConsulta({ searchParams }: { searchParams: Promise<Parametros> }) {
  return (
    <Suspense fallback={<ReservaDaConsulta />}>
      <ConsultaDoCliente searchParams={searchParams} />
    </Suspense>
  );
}

async function ConsultaDoCliente({ searchParams }: { searchParams: Promise<Parametros> }) {
  await io();
  const parametros = await searchParams;

  // A escolha vem da URL, pura (REQ-39): um id que não é UUID sai aqui, sem
  // tocar na base; um id que já não é consultável sai depois da leitura.
  const leitura = lerEscolha({ servicos: parametros.servicos });
  const pedida = Array.isArray(parametros.consulta) ? parametros.consulta[0] : parametros.consulta;

  const [sessao, cromo, servicos] = await Promise.all([
    sessaoAtual(),
    chavesDoCromo(),
    lerConsultaveis(),
  ]);

  const consultaveis = new Set(servicos.map((servico) => servico.id));
  const escolhidos = leitura.escolha.servicos.filter((id) => consultaveis.has(id));
  // Os que a URL trazia e já não se podem consultar: a lista deles não pode
  // crescer com a URL, e a nota diz a contagem (E01-REQ-37).
  const indisponiveis = leitura.escolha.servicos.length - escolhidos.length;

  const [aberta, recebida] = await Promise.all([
    lerUltimaConsulta(sessao !== null),
    pedida ? lerRecebida(pedida) : Promise.resolve(null),
  ]);
  // Um pedido de recibo que não é do cliente não existe para ele: a mesma
  // resposta de uma consulta inexistente (decisão 6 de `/pedido/{id}`).
  if (pedida && !recebida) notFound();

  const grupos = gruposDaConsulta(servicos, {
    nome: (nomeChave) => nomeDoServico(cromo, nomeChave),
    descricao: (nomeChave) => descricaoDoServico(cromo.locale, nomeChave),
  });

  const recibo: ConsultaRecebida | null = recebida
    ? {
        consulta_id: recebida.consulta_id,
        criado_em: recebida.criado_em,
        servicos: recebida.servicos.map<ItemDaConsulta>((item) => ({
          servico_id: item.servico_id,
          nome_chave: item.nome_chave,
          // O nome vem da chave, não da base: a linha do recibo é a mesma da
          // lista, na língua da visita.
          nome: nomeDoServico(cromo, item.nome_chave),
          grupo_chave: item.grupo_chave,
          ordem: item.ordem,
        })),
      }
    : null;

  return (
    <ConsultaLoader
      grupos={grupos}
      escolhidos={escolhidos}
      indisponiveis={indisponiveis}
      // O recibo é um endereço: recarregar, voltar do login ou partilhar a
      // aba devolve a mesma consulta, sem criar outra.
      outros={recibo ? { consulta: recibo.consulta_id } : {}}
      comSessao={sessao !== null}
      aberta={aberta}
      recibo={recibo}
      locale={cromo.locale}
      textos={chavesDaTela(cromo.locale, CHAVES_DA_CONSULTA)}
    />
  );
}

/** O nome de um serviço na língua da visita, pela mesma função da lista. */
function nomeDoServico(cromo: ChavesDoCromo, nomeChave: string): string {
  return textosDoConsultavel(cromo.locale)(nomeChave).nome;
}

/**
 * A reserva estática: o cabeçalho da lista, em português, para a coluna não
 * crescer aos solavancos quando a leitura chega. Não promete um número.
 */
function ReservaDaConsulta() {
  const cromo = chavesDoCromoEm("pt");
  const textos = chavesDaTela(cromo.locale, CHAVES_DA_CONSULTA);
  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:py-14"
      lang={cromo.locale}
      aria-busy="true"
    >
      <p className="m-label">{textos["consulta.rotulo"]}</p>
      <h1 className="mt-3 font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]">
        {textos["consulta.titulo"]}
      </h1>
      <p className="mt-3 text-ink-2">{textos["consulta.apoio"]}</p>
      <hr className="my-8 border-0 border-t border-rule" />
      <p className="m-label">{cromo.rodape}</p>
    </main>
  );
}
