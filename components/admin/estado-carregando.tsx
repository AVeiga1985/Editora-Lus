import { textos } from "@/lib/i18n";

type Props = {
  mensagem?: string;
  maxWidth?: string;
  className?: string;
};

export function EstadoCarregandoAdmin({
  mensagem,
  maxWidth = "max-w-[1280px]",
  className = "",
}: Props) {
  const catalogo = textos("pt") as Record<string, string>;
  const texto = mensagem ?? catalogo["admin.carregando.conteudo"] ?? "Carregando…";

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      aria-busy="true"
      className={`mx-auto w-full ${maxWidth} px-5 py-8 ${className}`.trim()}
    >
      <p role="status" aria-live="polite" className="m-label text-ink-3">
        {texto}
      </p>
    </main>
  );
}
