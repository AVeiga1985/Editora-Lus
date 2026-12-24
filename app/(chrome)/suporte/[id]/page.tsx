import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";

import FioConversa from "@/components/suporte/fio-conversa";
import { guardaDeConta } from "@/lib/auth/guarda";
import type { ConversaDetalhe, MensagemSuporte } from "@/lib/dominio/suporte";
import { CHAVES_DO_SUPORTE, chavesDoEcra } from "@/lib/i18n";
import { comSessao } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Conversa · Editora LUS",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PaginaFioSuporte({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main id="conteudo" tabIndex={-1} className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:py-14" />
      }
    >
      <FioDoPedido params={params} />
    </Suspense>
  );
}

async function FioDoPedido({ params }: { params: Promise<{ id: string }> }) {
  await io();
  const { id } = await params;
  const conta = await guardaDeConta(`/suporte/${id}`);
  const chaves = chavesDoEcra(conta.perfil.idioma, CHAVES_DO_SUPORTE);

  if (!UUID_RE.test(id)) {
    return (
      <main
        id="conteudo"
        tabIndex={-1}
        className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:py-14"
        lang={chaves.locale}
      >
        <section className="m-suporte" aria-labelledby="nao-encontrada-titulo">
          <h1 id="nao-encontrada-titulo" className="m-display">
            {chaves.textos["suporte.nao_encontrada_titulo"]}
          </h1>
          <p className="m-body text-ink-2">
            {chaves.textos["suporte.nao_encontrada_corpo"]}
          </p>
          <div>
            <Link href="/suporte" className="m-button m-button--quieto">
              ← {chaves.textos["suporte.voltar"]}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  // Leitura GET pura no servidor: não altera vista_pelo_cliente_em durante prefetch.
  // A marcação como lida dispara no cliente após o mount via suporte_conversa_abrir.
  const dados = await comSessao(async (supabase) => {
    const [conversaRes, mensagensRes] = await Promise.all([
      supabase
        .from("conversas_lista")
        .select("*")
        .eq("conversa_id", id)
        .maybeSingle(),
      supabase
        .from("conversas_mensagens_lista")
        .select("*")
        .eq("conversa_id", id)
        .order("criado_em", { ascending: true }),
    ]);

    if (conversaRes.error || mensagensRes.error) {
      return { erroLeitura: true as const };
    }

    if (!conversaRes.data) {
      // Regista tentativa de acesso cruzado/inexistente em app.acessos_negados
      // sem alterar o fluxo GET puro das visitas legítimas do dono.
      await supabase.rpc("suporte_conversa_abrir", { p_conversa_id: id });
      return null;
    }

    return {
      erroLeitura: false as const,
      conversa: conversaRes.data as ConversaDetalhe,
      mensagens: (mensagensRes.data ?? []) as MensagemSuporte[],
    };
  });

  if (dados?.erroLeitura) {
    return (
      <main
        id="conteudo"
        tabIndex={-1}
        className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:py-14"
        lang={chaves.locale}
      >
        <section className="m-suporte">
          <div role="alert" className="m-alert">
            {chaves.textos["suporte.erro_abrir"]}
          </div>
          <div>
            <Link href="/suporte" className="m-button m-button--quieto">
              ← {chaves.textos["suporte.voltar"]}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  if (!dados) {
    return (
      <main
        id="conteudo"
        tabIndex={-1}
        className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:py-14"
        lang={chaves.locale}
      >
        <section className="m-suporte" aria-labelledby="nao-encontrada-titulo">
          <h1 id="nao-encontrada-titulo" className="m-display">
            {chaves.textos["suporte.nao_encontrada_titulo"]}
          </h1>
          <p className="m-body text-ink-2">
            {chaves.textos["suporte.nao_encontrada_corpo"]}
          </p>
          <div>
            <Link href="/suporte" className="m-button m-button--quieto">
              ← {chaves.textos["suporte.voltar"]}
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:py-14"
      lang={chaves.locale}
    >
      <FioConversa
        key={dados.conversa.conversa_id}
        conversa={dados.conversa}
        mensagensIniciais={dados.mensagens}
        textos={chaves.textos}
        nomeUsuario={conta.perfil.nome}
      />
    </main>
  );
}
