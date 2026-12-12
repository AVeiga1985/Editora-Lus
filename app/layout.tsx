import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono } from "next/font/google";

import { SCRIPT_DO_TEMA } from "@/components/chrome/tema";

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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${fraunces.variable} ${plexMono.variable}`}>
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
      <body className="min-h-dvh bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
