import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono } from "next/font/google";
import { io } from "next/cache";
import { Suspense } from "react";

import { SCRIPT_DO_TEMA } from "@/components/chrome/tema";
import { chavesDaTela, DEFAULT_LOCALE, idiomaDoDocumento, type Locale } from "@/lib/i18n";
import { idiomaSeguro } from "@/lib/i18n/sessao";

import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: "Editora LUS — Plataforma de Pedidos",
  description:
    "Transforme seu manuscrito em um blueprint editorial em 24h: escolha os serviços, pague pelo Pix e acompanhe o pedido.",
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F4ED" },
    { media: "(prefers-color-scheme: dark)", color: "#14161A" },
  ],
};

/**
 * A casca do documento (E01-REQ-56, E01-REQ-57).
 *
 * O salto «Ir para o conteúdo» é o primeiro elemento do `<body>`, em **todas**
 * as rotas — a landing, a 404 e o grupo com chrome —, e por isso mora aqui e
 * não no layout do grupo, que deixaria de fora justamente quem chega de fora.
 *
 * O `lang` do `<html>` é a língua que o chrome usa (`idiomaSeguro()`: o perfil
 * com sessão, senão o cookie `lang`), para os dois nunca discordarem. Essa
 * língua só existe no pedido, por isso é lida dentro de `<Suspense>`: com
 * `cacheComponents`, uma leitura de cookie fora da fronteira impede o
 * pré-render. A reserva estática é o português, a língua do catálogo — é a
 * casca que o Next pré-renderiza, e cada pedido traz a sua (INV-5: é a casca,
 * e não uma tradução em tempo de pedido).
 *
 * O rótulo do salto vem do catálogo (`comum.pular`, INV-6/INV-7): a casca e o
 * salto leram a mesma língua, por isso um visitante EN ou ES vê «Skip to
 * content», e não a frase portuguesa.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense
      fallback={
        <Casca idioma={DEFAULT_LOCALE} rotulo={pular(DEFAULT_LOCALE)}>
          {children}
        </Casca>
      }
    >
      <CascaDoPedido>{children}</CascaDoPedido>
    </Suspense>
  );
}

async function CascaDoPedido({ children }: { children: React.ReactNode }) {
  await io();
  const idioma = await idiomaSeguro();
  return (
    <Casca idioma={idioma} rotulo={pular(idioma)}>
      {children}
    </Casca>
  );
}

/** O rótulo do salto no catálogo, na língua da casca. */
function pular(idioma: Locale): string {
  return chavesDaTela(idioma, ["comum.pular"])["comum.pular"];
}

function Casca({
  idioma,
  rotulo,
  children,
}: {
  idioma: Locale;
  rotulo: string;
  children: React.ReactNode;
}) {
  return (
    <html lang={idiomaDoDocumento(idioma)} className={`${fraunces.variable} ${plexMono.variable}`}>
      <head>
        {/*
         * O tema vive no <meta name="color-scheme">, e o CSS de globals.css
         * mapeia-o para a propriedade `color-scheme`. O script entrega o valor
         * guardado antes da primeira pintura (evita o flash do tema errado);
         * sem JS o <meta> fica "light dark" e o sítio segue o sistema.
         */}
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_DO_TEMA }} />
      </head>
      <body className="min-h-dvh bg-paper text-ink antialiased">
        {/*
         * O salto (E01-REQ-56): o primeiro foco de quem carrega em Tab e o
         * primeiro destino de leitura. O `main#conteudo` de todas as rotas leva
         * `tabIndex={-1}` para o foco aterrar lá sem entrar na ordem de
         * tabulação — a recomendação do Modern Web Guidance para skip links.
         * O rótulo vem do catálogo, na língua da casca (INV-6, INV-7).
         */}
        <a href="#conteudo" className="m-pular">
          {rotulo}
        </a>
        {children}
      </body>
    </html>
  );
}
