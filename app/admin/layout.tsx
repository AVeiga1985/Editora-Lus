import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

import { textos } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Painel · Editora LUS",
  robots: { index: false, follow: false },
};

// Guard Server Component - carregado no servidor (E05-REQ-40)
async function AdminGuard({ children }: { children: React.ReactNode }) {
  await io();
  const { guardaDoPainel } = await import("@/lib/auth/painel");
  const { perfil } = await guardaDoPainel("/admin", { permitirPrimeiroAcesso: true });
  const catalogo = textos(perfil.idioma) as Record<string, string>;
  const locale = perfil.idioma === "en" ? "en-US" : perfil.idioma === "es" ? "es-ES" : "pt-BR";

  return (
    <div className="min-h-screen bg-paper text-ink" lang={locale}>
      <header className="sticky top-0 z-10 border-b border-rule bg-paper">
        <div className="mx-auto flex min-h-[60px] w-full max-w-[1280px] items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="font-voice text-lg font-medium tracking-[-0.02em] text-ink"
            >
              Editora LUS
            </Link>
            <span className="h-4 w-px bg-rule" aria-hidden="true" />
            <span className="m-label text-ink-3">{catalogo["admin.nav.pedidos"] ?? "Pedidos"}</span>
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper text-ink" aria-busy="true" />}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
