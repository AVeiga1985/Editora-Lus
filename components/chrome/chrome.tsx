import Image from "next/image";
import Link from "next/link";

import type { Perfil } from "@/lib/auth/sessao";
import type { ChavesDoCromo } from "@/lib/i18n";

import AbasCliente from "./abas-cliente";
import AlternadorDeTema from "./alternador-de-tema";
import SeletorDeIdioma from "./seletor-de-idioma";
import SairDoChrome from "./sair";

/**
 * Chrome (DESIGN §components.chrome, EXPERIENCE "Chrome"): fixo no topo,
 * fundo papel, filete inferior de 1px, logotipo por modo à esquerda, rótulo de
 * superfície ("Espaço do autor") com filete vertical, e à direita quem tem
 * sessão (nome, "Meus dados", "Sair"), o seletor de língua e o tema.
 *
 * **Modo público** (`publica`, decisão do party mode de 2026-12-16): a mesma
 * arte, sem rótulo de espaço e sem links de sessão, para a landing (`/`) e a
 * 404 fora do grupo. O logotipo leva a `/entrar`, que é a única porta de quem
 * já é cliente. Uma segunda moldura pública seria uma segunda arte a divergir
 * deste `header`.
 *
 * Não é assíncrono e não lê cookies: os rótulos chegam em `cromo`, já na
 * língua de quem está a ver (ver `components/chrome/com-sessao.tsx`). Assim a
 * moldura é estática e só a identidade espera pelo servidor.
 *
 * O nome de quem entrou substitui o rótulo de espaço — não há item novo de
 * navegação, e a lista de pedidos alcança-se pelo nome (E01).
 */
export default function Chrome({
  cromo,
  perfil,
  publica = false,
}: {
  cromo: ChavesDoCromo;
  perfil: Perfil | null;
  publica?: boolean;
}) {
  const visivel = publica ? null : perfil;

  return (
    // `id` para o segundo salto da moldura (F24): o aro do cabeçalho é a
    // navegação, e é ele que o `#chrome-navegacao` alcança.
    <header id="chrome-navegacao" className="sticky top-0 z-40 border-b border-rule bg-paper" lang={cromo.locale}>
      <div className="mx-auto flex w-full max-w-[1140px] flex-wrap items-center gap-3 px-4 py-2.5 sm:gap-4 sm:px-5">
        <Link
          href={publica ? "/entrar" : "/"}
          className="flex min-h-11 min-w-11 items-center"
          aria-label="Editora LUS"
        >
          <Image
            src="/logo-lus-claro.png"
            alt="Editora LUS"
            width={1320}
            height={677}
            priority
            data-tema="escuro"
            className="h-[26px] w-auto sm:h-[30px]"
          />
          <Image
            src="/logo-lus-escuro.png"
            alt=""
            width={1320}
            height={677}
            priority
            data-tema="claro"
            className="h-[26px] w-auto sm:h-[30px]"
          />
        </Link>

        {publica ? null : (
          <>
            <span className="m-chrome__filete" aria-hidden="true" />

            {visivel ? (
              <Link href="/perfil" className="m-label inline-flex min-h-11 min-w-11 items-center hover:text-ink">
                {visivel.nome || cromo.perfil}
              </Link>
            ) : (
              <span className="m-label hidden sm:inline">{cromo.espaco}</span>
            )}
          </>
        )}

        <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1 sm:gap-2">
          {visivel ? (
            <>
              <Link href="/perfil" className="m-label hidden min-h-11 min-w-11 items-center hover:text-ink sm:inline-flex">
                {cromo.perfil}
              </Link>
              <SairDoChrome rotulo={cromo.sair} erro={cromo.sairFalhou} />
            </>
          ) : null}
          <SeletorDeIdioma rotuloDoGrupo={cromo.idioma} escolhida={cromo.locale} />
          <AlternadorDeTema titulo={cromo.tema} />
        </div>
      </div>
      {visivel ? (
        <AbasCliente abaPedidos={cromo.abaPedidos} abaSuporte={cromo.abaSuporte} />
      ) : null}
    </header>
  );
}
