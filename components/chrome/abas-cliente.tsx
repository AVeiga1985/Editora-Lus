"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Barra de abas do chrome autenticado do cliente (E06-REQ-01).
 * Dois destinos: «Meus pedidos» (/perfil) e «Falar com Suporte» (/suporte).
 * `aria-current="page"` marca a aba ativa.
 */
export default function AbasCliente({
  abaPedidos,
  abaSuporte,
}: {
  abaPedidos: string;
  abaSuporte: string;
}) {
  const pathname = usePathname();
  const path = pathname ?? "";
  const suporteAtivo = path === "/suporte" || path.startsWith("/suporte/");
  const pedidosAtivo = !suporteAtivo && (path === "/perfil" || path.startsWith("/pedido/"));

  return (
    <nav className="m-tabs" aria-label={`${abaPedidos} / ${abaSuporte}`}>
      <div className="mx-auto flex w-full max-w-[1140px] items-center gap-1 px-4 sm:px-5">
        <Link
          href="/perfil"
          className="m-tabs__item"
          aria-current={pedidosAtivo ? "page" : undefined}
        >
          {abaPedidos}
        </Link>
        <Link
          href="/suporte"
          className="m-tabs__item"
          aria-current={suporteAtivo ? "page" : undefined}
        >
          {abaSuporte}
        </Link>
      </div>
    </nav>
  );
}
