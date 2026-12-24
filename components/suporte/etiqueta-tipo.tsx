import type { TipoConversa } from "@/lib/dominio/suporte";
import type { ChavesDaTela } from "@/lib/i18n";

export default function EtiquetaTipo({
  tipo,
  textos,
}: {
  tipo: TipoConversa;
  textos: ChavesDaTela;
}) {
  const rotulo =
    tipo === "ajuda"
      ? textos["suporte.tipo_ajuda"]
      : tipo === "duvida"
        ? textos["suporte.tipo_duvida"]
        : textos["suporte.tipo_reclamacao"];

  return (
    <span className={tipo === "reclamacao" ? "m-tag m-tag--quente" : "m-tag"}>
      {rotulo}
    </span>
  );
}
