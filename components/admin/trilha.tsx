import Link from "next/link";

import {
  eFiltroDeAtraso,
  GRUPOS_DA_FILA,
  type ContagemDaFila,
  type FiltroFila,
} from "@/lib/dominio/pedido";

type RotaForaDoPedido =
  | "/admin/consultas"
  | "/admin/suporte"
  | "/admin/catalogo"
  | "/admin/relatorio"
  | "/admin/administradores"
  | "/admin/perfil";

type Props = {
  filtroAtivo: FiltroFila;
  contagens: ContagemDaFila;
  textos: Record<string, string>;
  consultasAbertas?: number;
  suporteNovas?: number;
  rotaAtiva?: RotaForaDoPedido | null;
};

export function TrilhaDaFila({
  filtroAtivo,
  contagens,
  textos,
  consultasAbertas = 0,
  suporteNovas,
  rotaAtiva = null,
}: Props) {
  const t = (chave: string) => textos[chave] ?? chave;

  const linksFora: Array<{
    href: RotaForaDoPedido;
    label: string;
    count?: number;
    quente?: boolean;
  }> = [
    { href: "/admin/consultas", label: t("admin.trilha.consultas"), count: consultasAbertas },
    {
      href: "/admin/suporte",
      label: t("admin.trilha.suporte"),
      count: suporteNovas,
      quente: true,
    },
    { href: "/admin/catalogo", label: t("admin.trilha.catalogo") },
    { href: "/admin/relatorio", label: t("admin.trilha.relatorio") },
    { href: "/admin/administradores", label: t("admin.trilha.administradores") },
    { href: "/admin/perfil", label: t("admin.trilha.perfil") },
  ];

  return (
    <nav
      aria-label={t("admin.fila.titulo")}
      className="flex flex-row gap-4 overflow-x-auto pb-2 lg:w-[220px] lg:shrink-0 lg:flex-col lg:overflow-visible lg:pb-0"
    >
      {GRUPOS_DA_FILA.map((grupo) => (
        <div key={grupo.id} className="flex shrink-0 flex-col gap-1 lg:shrink">
          <p className="m-label px-2 py-1 text-ink-3">{t(grupo.chaveTitulo)}</p>
          <ul className="flex flex-row gap-1 lg:flex-col">
            {grupo.filtros.map((filtro) => {
              const ativo = !rotaAtiva && filtro === filtroAtivo;
              const atraso = eFiltroDeAtraso(filtro);
              const contagem = contagens[filtro] ?? 0;

              return (
                <li key={filtro}>
                  <Link
                    href={`/admin?filtro=${filtro}`}
                    aria-current={ativo ? "page" : undefined}
                    className={`flex min-h-10 items-center justify-between gap-3 rounded-[2px] border px-2.5 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] transition-colors ${
                      ativo
                        ? "border-rule bg-paper text-ink"
                        : "border-transparent bg-transparent text-ink-2 hover:bg-paper-3"
                    }`}
                  >
                    <span className="truncate">{t(`admin.filtro.${filtro}`)}</span>
                    <span
                      className={`tabular-nums ${
                        atraso && contagem > 0 ? "font-semibold text-signal-text" : "text-ink-3"
                      }`}
                    >
                      {contagem}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <div className="flex shrink-0 flex-col gap-1 border-t border-rule-2 pt-3 lg:shrink">
        <p className="m-label px-2 py-1 text-ink-3">{t("admin.trilha.fora_do_pedido")}</p>
        <ul className="flex flex-row gap-1 lg:flex-col">
          {linksFora.map((item) => {
            const ativo = rotaAtiva === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={ativo ? "page" : undefined}
                  className={`flex min-h-10 items-center justify-between gap-3 rounded-[2px] border px-2.5 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] transition-colors ${
                    ativo
                      ? "border-rule bg-paper text-ink"
                      : "border-transparent bg-transparent text-ink-2 hover:bg-paper-3"
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.count !== undefined ? (
                    <span
                      role="status"
                      aria-label={
                        item.quente
                          ? `${item.count} ${t("admin.suporte.nova_aria")}`
                          : undefined
                      }
                      className={`rounded-full border px-1.5 font-mono text-[9px] tabular-nums ${
                        item.quente && item.count > 0
                          ? "border-signal-text font-semibold text-signal-text"
                          : "border-rule-2 text-ink-2"
                      }`}
                    >
                      {item.count}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
