"use client";

import { useState } from "react";

import { sairDaConta } from "@/actions/entrada";

/**
 * "Sair" no chrome (E01: "Concluir a conta": "Sair" ao lado do nome).
 *
 * A sessão termina no servidor, pela Server Action `sairDaConta()`, que apaga
 * os cookies e redireciona para `/entrar`. Não se cria aqui um cliente
 * Supabase: um módulo de cliente não vê `SUPABASE_URL`/`SUPABASE_PUBLISHABLE_KEY`
 * (não são `NEXT_PUBLIC_`), e a leitura rebentava antes do `signOut()`.
 */
export default function SairDoChrome({ rotulo }: { rotulo: string }) {
  const [aSAIR, setASair] = useState(false);

  return (
    <button
      type="button"
      className="m-label bg-transparent hover:text-ink disabled:opacity-55"
      onClick={async () => {
        setASair(true);
        try {
          await sairDaConta();
        } catch {
          setASair(false);
        }
      }}
      disabled={aSAIR}
    >
      {rotulo}
    </button>
  );
}
