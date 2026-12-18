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
 *     pedido de outro cliente em `/pedido/{id}` (INV-1, INV-3); uma base que
 *     não responde lança, para a fronteira de erro do grupo — não é 404. Com
 *     os dois parâmetros na URL (voltar no histórico), o recibo vence.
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

/**
 * O corpo da página, exportado para o teste de página o montar diretamente
 * (R15): é ele que decide o recibo, o 404 e o erro. Fora do `<Suspense>` que o
 * `cacheComponents` exige, um teste consegue aguardá-lo como uma função.
 */
export async function ConsultaDoCliente({ searchParams }: { searchParams: Promise<Parametros> }) {
  await io();
  const parametros = await searchParams;

  // A escolha vem da URL, pura (REQ-39): um id que não é UUID sai aqui, sem
  // tocar na base; um id que já não é consultável sai depois da leitura.
  const leitura = lerEscolha({ servicos: parametros.servicos });
  // Com `?servicos=` e `?consulta=` juntos (voltar no histórico): o recibo
  // vence — mostra a consulta gravada — e a escolha que vem atrás na URL não é
  // um erro (R9).
  const pedida = primeiro(parametros.consulta);

  const [sessao, cromo, servicos] = await Promise.all([
    sessaoAtual(),
    chavesDoCromo(),
    lerConsultaveis(),
  ]);

  const consultaveis = new Set(servicos.map((servico) => servico.id));
  // Os que a URL trazia e o catálogo já não tem, antes de filtrar: é a lista
  // da pergunta, não o resto dela — depois do filtro a conta seria sempre 0
  // (R7). Mais os que a escolha cortou (o teto e os que não são UUID): a
  // saída nunca é silenciosa (E01-REQ-37, R8).
  const indisponiveis =
    leitura.escolha.servicos.filter((id) => !consultaveis.has(id)).length +
    leitura.excedentes +
    leitura.invalidos.length;
  const escolhidos = leitura.escolha.servicos.filter((id) => consultaveis.has(id));

  const userId = sessao?.userId ?? null;
  const [aberta, lida] = await Promise.all([
    lerUltimaConsulta(userId),
    pedida ? lerRecebida(pedida, userId) : Promise.resolve(null),
  ]);
  // Um pedido de recibo que não é do cliente não existe para ele: a mesma
  // resposta de uma consulta inexistente (decisão 6 de `/pedido/{id}`).
  if (lida?.estado === "nao_existe") notFound();
  // Ler e não conseguir é outra coisa: o dono não pode ler que a consulta
  // dele desapareceu por causa de uma falha da base (R6).
  if (lida?.estado === "falhou") throw new Error(lida.mensagem);
  const recebida = lida?.estado === "lida" ? lida.recibo : null;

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

/** O primeiro valor de um parâmetro que o Next pode entregar em lista. */
function primeiro(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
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
