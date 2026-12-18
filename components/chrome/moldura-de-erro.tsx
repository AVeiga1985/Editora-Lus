import Image from "next/image";

import type { ChavesDaTela } from "@/lib/i18n";

/**
 * A moldura de erro (E01-REQ-58): logotipo, filete de 2px, o que aconteceu e
 * **uma** saída — a entrada. É a página de uma 404 e o desenho de uma exceção
 * (`app/error.tsx`), nas duas línguas do chrome.
 *
 * Fora do grupo (`comChrome` falso), a moldura é a do sítio: coluna centrada,
 * logotipo em cima, sem navegação — quem se perdeu precisa de um sítio onde
 * recomeçar, não de um menu. Dentro do grupo, o `header` e o rodapé já lá
 * estão e esta moldura só lhes desenha o conteúdo (`comLogo` falso).
 * O salto «Ir para o conteúdo» (no `<body>` do layout raiz) vale nas duas.
 *
 * É um componente de servidor *e* de cliente: só usa props e `<Image>`, sem
 * `cookies()` — a língua chega de quem a sabe (ou, no `error.tsx`, do
 * `document.documentElement.lang`, a mesma que o `<html>` já declara).
 */
export default function MolduraDeErro({
  textos,
  idDoTitulo = "erro-titulo",
  comChrome = false,
  comLogo = !comChrome,
  reiniciar,
  lang,
  live,
  tituloRef,
}: {
  textos: ChavesDaTela;
  idDoTitulo?: string;
  /** A 404 do grupo (E01-REQ-58): a moldura do sítio já tem header e rodapé. */
  comChrome?: boolean;
  /** O logotipo em cima da coluna; o grupo com chrome já o mostra no `header`. */
  comLogo?: boolean;
  /** Só o `error.tsx` o passa: uma exceção pode passar, um link morto não. */
  reiniciar?: () => void;
  /**
   * O idioma do documento que a moldura acompanha (R27). A reserva estática de
   * uma 404 sai em português mesmo com `<html lang="en">`: sem o `lang` na
   * moldura, o leitor de ecrã lê a reserva com a pronúncia da língua errada
   * até a fronteira resolver.
   */
  lang?: string;
  /** R26: uma exceção em render é anunciada (`role="alert"`), não só pintada. */
  live?: boolean;
  /** R26: quem recebe o foco quando a moldura substitui a página (o título). */
  tituloRef?: React.RefObject<HTMLHeadingElement | null>;
}) {
  const t = (chave: string) => textos[chave] ?? chave;

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="m-erro"
      data-moldura={comChrome ? "grupo" : "sitio"}
      lang={lang}
    >
      {/* R26: a região de alerta é o conteúdo, não o `<main>` — pôr um `role`
          no `<main>` tirava-lhe o papel de landmark e o salto perdia o alvo. */}
      <div
        className="m-erro__coluna"
        role={live ? "alert" : undefined}
        aria-live={live ? "assertive" : undefined}
      >
        {comLogo ? <Logotipo /> : null}
        <hr className="m-erro__filete" />
        <h1 id={idDoTitulo} className="m-erro__titulo" tabIndex={tituloRef ? -1 : undefined} ref={tituloRef}>
          {t("erro.titulo")}
        </h1>
        <p className="m-erro__frase">{t("erro.frase")}</p>
        <div className="m-erro__acoes">
          <a className="m-button m-button--primary" href="/entrar">
            {t("erro.voltar")}
          </a>
          {reiniciar ? (
            <button type="button" className="m-button" onClick={reiniciar}>
              {t("erro.tentar")}
            </button>
          ) : null}
        </div>
      </div>
    </main>
  );
}

/**
 * Os dois logotipos do chrome, um por tema (`data-tema`), à altura que a casa
 * usa no header. A proporção é a do ficheiro (1320×677); o que a muda é o
 * `height: 26px` de `.m-erro__logo`, e o CSS devolve `width: auto` para o
 * `<Image>` não avisar de uma proporção que afinal é a certa — o mesmo recurso
 * que o `h-[26px] w-auto` do header usa.
 */
function Logotipo() {
  return (
    <>
      <Image
        src="/logo-lus-claro.png"
        alt="Editora LUS"
        width={1320}
        height={677}
        data-tema="escuro"
        className="m-erro__logo"
      />
      <Image
        src="/logo-lus-escuro.png"
        alt=""
        width={1320}
        height={677}
        data-tema="claro"
        className="m-erro__logo"
      />
    </>
  );
}
