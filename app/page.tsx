import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import Chrome from "@/components/chrome/chrome";
import {
  CHAVES_DA_LANDING,
  chavesDaTela,
  chavesDoCromoEm,
  type ChavesDoCromo,
} from "@/lib/i18n";
import { idiomaSeguro } from "@/lib/i18n/sessao";
import { lerPrecoDaLanding } from "@/lib/preco/landing";

export async function generateMetadata(): Promise<Metadata> {
  const idioma = await idiomaSeguro();
  const t = chavesDaTela(idioma, ["site.nome", "landing.rotulo"]);
  return {
    title: `${t["site.nome"]} · ${t["landing.rotulo"]}`,
  };
}

/**
 * A porta de entrada (`/`, E01-REQ-55): a landing da Endpoint Cover, a primeira
 * frase que quem chega por um link do WhatsApp lê.
 *
 * Seis peças e nada mais (EXPERIENCE §`landing`): rótulo, título, frase, prazo,
 * total parcial e botão. Todo o texto vem do catálogo nas três línguas (INV-6,
 * INV-7); o preço vem do catálogo de serviços e chega formatado por `reais()`
 * (AD-19) — nunca um número escrito na página.
 *
 * A moldura é o **próprio** `Chrome`, em modo público (logotipo → `/entrar`,
 * bandeiras e tema, sem rótulo de espaço nem links de sessão). A página está
 * em `<Suspense>` porque a língua e o preço só existem no pedido: com
 * `cacheComponents`, uma leitura fora da fronteira impediria o pré-render. A
 * reserva estática é a mesma página em português, sem preço.
 */
export default function PaginaDoInicio() {
  return (
    <Suspense fallback={<LandingNaLingua />}>
      <LandingDoPedido />
    </Suspense>
  );
}

async function LandingDoPedido() {
  await io();
  // O chrome primeiro (a língua sai de um cookie ou do perfil); depois o preço
  // lido da base (`lib/preco/landing.ts`, que é `server-only` e por isso não
  // passa por `lib/i18n`).
  const idioma = await idiomaSeguro();
  const cromo = chavesDoCromoEm(idioma);
  const textos = chavesDaTela(idioma, CHAVES_DA_LANDING);
  const preco = await lerPrecoDaLanding(idioma);
  return <Landing cromo={cromo} textos={textos} preco={preco} />;
}

/**
 * A reserva estática (EXPERIENCE §State Patterns · Landing): **só a moldura e
 * o logotipo**, nenhum esqueleto pulsante. Não desenhar a página em português
 * para a substituir pela da visita: quem chega em EN não vê uma frase que
 * depois muda de língua sob os olhos, e o total parcial vazio nunca chega a
 * aparecer. O `<main id="conteudo">` existe já, para o salto ter alvo.
 */
function LandingNaLingua() {
  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      <Chrome cromo={chavesDoCromoEm("pt")} perfil={null} publica />
      {/* R25 (code review 2026-12-18): a reserva NÃO leva o `id="conteudo"` —
          o `<Suspense>` sai no HTML e a reserva e o conteúdo resolvido
          conviviam com o mesmo id, e o alvo do salto podia ser o placeholder
          (o foco perdia-se ao React o substituir). O alvo é só o conteúdo. */}
      <main className="flex-1" />
    </div>
  );
}

/** O prazo do blueprint e o de o livro, como o EXPERIENCE os nomeia. */
const HORAS_DO_PRAZO = { blueprint: "24", respostas: "22", livro: "48" } as const;

/**
 * O prazo (EXPERIENCE §`landing`): os dois números em `{typography.mono-data}`
 * com `tabular-nums`, sem negrito e sem cronômetro. O texto chega desmontado —
 * `{blueprint}`, `{respostas}` e `{livro}` — e a página só o compõe: a frase
 * continua a ser de cada catálogo, e os números são os mesmos em todas.
 */
function Prazo({ texto }: { texto: string }) {
  return (
    <p className="max-w-[52ch] text-ink-2">
      {texto.split(/(\{(?:blueprint|respostas|livro)\})/g).map((pedaco, indice) => {
        const marca = /^\{(blueprint|respostas|livro)\}$/.exec(pedaco)?.[1];
        return marca ? (
          <span key={indice} className="font-sys font-medium tabular-nums text-ink">
            {HORAS_DO_PRAZO[marca as keyof typeof HORAS_DO_PRAZO]}
          </span>
        ) : (
          pedaco
        );
      })}
    </p>
  );
}

function Landing({
  cromo,
  textos,
  preco,
}: {
  cromo: ChavesDoCromo;
  textos: Record<string, string>;
  /** `null` na reserva estática: o preço não se promete antes de o ler. */
  preco: string | null;
}) {
  const t = (chave: string) => textos[chave] ?? chave;
  const [inicioDoTitulo, destaque] = tituloEmDuasPartes(
    t("landing.titulo"),
    t("landing.titulo.destaque"),
  );

  return (
    <div className="flex min-h-dvh flex-col bg-paper text-ink">
      <Chrome cromo={cromo} perfil={null} publica />
      <main id="conteudo" tabIndex={-1} className="flex-1">
        <div className="mx-auto w-full max-w-[720px] px-5 py-10 sm:py-14" lang={cromo.locale}>
          <section className="flex flex-col gap-3" aria-labelledby="landing-titulo">
            <p className="m-label">{t("landing.rotulo")}</p>
            <h1
              id="landing-titulo"
              className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
            >
              {inicioDoTitulo}
              <em className="italic">{destaque}</em>
            </h1>
            <p className="max-w-[52ch] text-ink-2">{t("landing.frase")}</p>
            <Prazo texto={t("landing.prazo")} />
          </section>

          {/* total-parcial: filete de 2px, o rótulo e o número do catálogo. */}
          <section className="m-total" aria-labelledby="landing-total">
            <p className="m-label" id="landing-total">
              {t("landing.total.rotulo")}
            </p>
            <p className="m-total__valor" data-preco>
              {preco}
            </p>
            <p className="m-total__nota">{t("landing.total.nota")}</p>
          </section>

          <div className="mt-8 flex flex-col gap-3">
            <a className="m-button m-button--primary" href="/entrar">
              {t("landing.cta")}
            </a>
            <a
              className="inline-flex min-h-11 items-center justify-center font-sys text-[10.5px] font-medium tracking-[0.14em] text-ink-2 uppercase underline underline-offset-4 hover:text-ink"
              href="/entrar"
            >
              {t("landing.entrar")}
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}

/**
 * O título em duas partes: o que vem antes do destaque e o próprio destaque em
 * itálico (a voz do autor). A chave `landing.titulo.destaque` é o sufixo — se
 * uma tradução não o contiver, o título inteiro fica em destaque, e a página
 * não perde palavras.
 */
function tituloEmDuasPartes(titulo: string, destaque: string): [string, string] {
  const indice = destaque ? titulo.indexOf(destaque) : -1;
  if (indice <= 0) return ["", titulo];
  return [titulo.slice(0, indice), titulo.slice(indice)];
}
