import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import FormularioDeEntrada from "@/components/entrada/formulario";
import { destinoValido } from "@/lib/auth/destino";
import { sessaoAtual, type Sessao } from "@/lib/auth/sessao";
import { CHAVES_DA_NEGACAO, chavesDaTela, chavesDoCromo, chavesDoCromoEm } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Entrar · Editora LUS",
};

type Parametros = {
  destino?: string | string[];
  /** `1` quando a guarda do painel negou o acesso (REQ-28). */
  negado?: string | string[];
};

/**
 * A entrada (E01: "Entrada", `/entrar`): uma coluna de 720 px no máximo, com
 * o mesmo filete entre os momentos. Aqui vive o momento 1 — a conta.
 *
 * A coluna inteira (título, apoio, formulário, rodapé) é uma só secção
 * dependente do pedido, em `<Suspense>`: a língua da visita e o destino
 * chegam juntos, para que o título e o botão mudem de língua ao mesmo tempo e
 * nada apareça no idioma errado. A reserva estática é o português, a língua
 * do catálogo. Com `cacheComponents`, um `cookies()` fora do `<Suspense>`
 * quebraria o pré-render (Next: `blocking-prerender-dynamic`).
 *
 * A composição e o Pix — os momentos seguintes desta mesma coluna — são as
 * próximas peças desta história.
 */
export default function PaginaDaEntrada({ searchParams }: { searchParams: Promise<Parametros> }) {
  return (
    <Suspense fallback={<ColunaDaEntrada cromo={chavesDoCromoEm("pt")} consulta={VAZIA} />}>
      <ColunaDoPedido searchParams={searchParams} />
    </Suspense>
  );
}

/** O que a coluna sabe do pedido: destino guardado, sessão e avisos. */
type Consulta = {
  destino: string;
  sessao: Sessao | null;
  negacao: string | null;
};

const VAZIA: Consulta = { destino: "", sessao: null, negacao: null };

async function ColunaDoPedido({ searchParams }: { searchParams: Promise<Parametros> }) {
  await io();
  const parametros = await searchParams;
  const bruto = parametros.destino;
  const destino = destinoValido(typeof bruto === "string" ? bruto : null) ?? "";
  const negado = Array.isArray(parametros.negado)
    ? parametros.negado[0] === "1"
    : parametros.negado === "1";

  const [sessao, cromo] = await Promise.all([sessaoAtual(), chavesDoCromo()]);
  const negacao = negado ? (chavesDaTela(cromo.locale, CHAVES_DA_NEGACAO)["admin.negado"] ?? null) : null;

  return <ColunaDaEntrada cromo={cromo} consulta={{ destino, sessao, negacao }} />;
}

function ColunaDaEntrada({
  cromo,
  consulta,
}: {
  cromo: Awaited<ReturnType<typeof chavesDoCromo>>;
  consulta: Consulta;
}) {
  return (
    <div className="mx-auto w-full max-w-[720px] px-5 py-10 sm:py-14" lang={cromo.locale}>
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

      {consulta.sessao ? (
        <section className="flex flex-col gap-4" aria-labelledby="entrada-titulo">
          <p className="m-label" role="status">
            {cromo.formulario["entrar.sucesso.conta"]} · {consulta.sessao.email ?? ""}
          </p>
          {/*
            REQ-05..08: com sessão, quem chegou aqui por causa de uma rota
            protegida volta a ela. É um link e não um `redirect()`: a sessão
            pode ter acabado de nascer no cliente, e uma navegação explícita
            nunca deixa a pessoa sem ver onde está. A composição e
            `/pedido/{id}` são o S2 — quando existirem, é este `href` que as
            abre.
          */}
          {consulta.destino ? (
            <a className="m-button m-button--primary" href={consulta.destino} data-seguir>
              {cromo.seguir}
            </a>
          ) : null}
          <p className="text-ink-2">{cromo.apoio}</p>
          <a className="m-button" href="/perfil">
            {cromo.perfil}
          </a>
        </section>
      ) : (
        <section aria-labelledby="entrada-titulo">
          <FormularioDeEntrada textos={cromo.formulario} destino={consulta.destino} />
        </section>
      )}

      <hr className="my-8 border-0 border-t border-rule" />

      <p className="m-label">{cromo.rodape}</p>
    </div>
  );
}
