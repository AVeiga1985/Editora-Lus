import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";

import FormularioDoPerfil from "@/components/perfil/formulario";
import { guardaDeConta } from "@/lib/auth/guarda";
import { telefoneDoE164 } from "@/lib/dominio/telefone";
import { CHAVES_DO_PERFIL, chavesDoEcra, type ChavesDoEcra } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Meus dados · Editora LUS",
};

/**
 * Meus dados (`/perfil`, E01-REQ-48..50).
 *
 * A única saída para corrigir um dado do cadastro: sem provedor de e-mail, um
 * nome mal escrito num livro impresso não se corrigia de outra forma. Aqui
 * ficam nome, sobrenome, WhatsApp e língua editáveis, e o e-mail em leitura —
 * trocar o e-mail exige confirmação por e-mail, que ainda não existe (OQ-2).
 *
 * A conta é pedida ao servidor por `guardaDeConta`: sem sessão, esta rota não
 * abre; com o cadastro incompleto, também não — quem falta os três dados é
 * levado ao complemento, o único sítio onde eles se completam (REQ-44: "nem
 * rota, nem endereço, nem aba nova"). A regra está em `lib/auth/cadastro.ts`
 * e é a mesma que fecha as outras rotas do cliente.
 */
export default function PaginaDoPerfil() {
  return (
    <Suspense
      fallback={<ColunaDoPerfil chaves={chavesDoEcra("pt", CHAVES_DO_PERFIL)} conta={null} />}
    >
      <PerfilDoPedido />
    </Suspense>
  );
}

async function PerfilDoPedido() {
  await io();
  const conta = await guardaDeConta("/perfil");
  const chaves = chavesDoEcra(conta.perfil.idioma, CHAVES_DO_PERFIL);
  return <ColunaDoPerfil chaves={chaves} conta={conta.perfil} />;
}

function ColunaDoPerfil({
  chaves,
  conta,
}: {
  chaves: ChavesDoEcra;
  conta: {
    email: string | null;
    nome: string;
    sobrenome: string;
    telefone: string;
    idioma: "pt" | "en" | "es";
  } | null;
}) {
  const t = (chave: string) => chaves.textos[chave] ?? chave;

  return (
    <main
      id="conteudo"
      tabIndex={-1}
      className="mx-auto w-full max-w-[720px] flex-1 px-5 py-10 sm:py-14"
      lang={chaves.locale}
    >
      <section className="flex flex-col gap-3" aria-labelledby="perfil-titulo">
        <p className="m-label">{chaves.rotulo}</p>
        <h1
          id="perfil-titulo"
          className="font-voice text-[clamp(30px,5vw,44px)] leading-[1.04] font-medium tracking-[-0.03em]"
        >
          {t("perfil.titulo")}
        </h1>
        <p className="text-ink-2">{t("perfil.apoio")}</p>
      </section>

      <hr className="my-8 border-0 border-t border-rule" />

      {conta ? (
        <section aria-labelledby="perfil-titulo">
          <FormularioDoPerfil
            textos={chaves.textos}
            emailDaConta={conta.email ?? ""}
            nomeInicial={conta.nome}
            sobrenomeInicial={conta.sobrenome}
            telefoneInicial={telefoneDoE164(conta.telefone)}
            idiomaInicial={conta.idioma}
          />
        </section>
      ) : null}

      <hr className="my-8 border-0 border-t border-rule" />

      <p className="m-label">{chaves.rodape}</p>
    </main>
  );
}
