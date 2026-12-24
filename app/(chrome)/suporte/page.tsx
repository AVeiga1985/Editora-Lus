import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import SuporteCliente from "@/components/suporte/suporte-cliente";
import { guardaDeConta } from "@/lib/auth/guarda";
import type { ConversaResumo, PedidoReferenciavel } from "@/lib/dominio/suporte";
import { CHAVES_DO_SUPORTE, chavesDoEcra, type ChavesDoEcra } from "@/lib/i18n";
import { comSessao } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Falar com Suporte · Editora LUS",
};

export default function PaginaSuporte() {
  return (
    <Suspense
      fallback={
        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:py-14" />
      }
    >
      <SuporteDoPedido />
    </Suspense>
  );
}

async function SuporteDoPedido() {
  await io();
  const conta = await guardaDeConta("/suporte");
  const chaves = chavesDoEcra(conta.perfil.idioma, CHAVES_DO_SUPORTE);

  const dados = await comSessao(async (supabase) => {
    const [listaRes, pedidosRes] = await Promise.all([
      supabase
        .from("conversas_lista")
        .select("*")
        .order("ultima_mensagem_em", { ascending: false }),
      supabase
        .from("pedidos")
        .select("id, numero")
        .order("numero", { ascending: false }),
    ]);

    return {
      conversas: (listaRes.data ?? []) as ConversaResumo[],
      pedidos: (pedidosRes.data ?? []) as PedidoReferenciavel[],
      erroLeitura: Boolean(listaRes.error || pedidosRes.error),
    };
  });

  return (
    <ColunaSuporte
      chaves={chaves}
      conversas={dados?.conversas ?? []}
      pedidos={dados?.pedidos ?? []}
      erroLeitura={dados?.erroLeitura ?? false}
    />
  );
}

function ColunaSuporte({
  chaves,
  conversas,
  pedidos,
  erroLeitura,
}: {
  chaves: ChavesDoEcra;
  conversas: ConversaResumo[];
  pedidos: PedidoReferenciavel[];
  erroLeitura: boolean;
}) {
  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:py-14"
      lang={chaves.locale}
    >
      <SuporteCliente
        conversas={conversas}
        pedidos={pedidos}
        textos={chaves.textos}
        erroLeitura={erroLeitura}
      />
    </main>
  );
}
