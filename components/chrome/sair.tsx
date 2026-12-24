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
export default function SairDoChrome({
  rotulo,
  erro = "Não foi possível sair. Tente outra vez.",
}: {
  rotulo: string;
  /** A frase do erro, já na língua da visita. */
  erro?: string;
}) {
  const [aSAIR, setASair] = useState(false);
  const [falhou, setFalhou] = useState(false);

  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        className="m-label inline-flex min-h-11 min-w-11 items-center justify-center bg-transparent hover:text-ink disabled:opacity-55"
        onClick={async () => {
          setASair(true);
          setFalhou(false);
          try {
            const resultado = await sairDaConta();
            // A ação lança `redirect()` no caminho feliz: só chega aqui com
            // `{ ok: false }` quando os cookies não foram apagados.
            if (!resultado?.ok) {
              setFalhou(true);
              setASair(false);
            }
          } catch {
            setASair(false);
          }
        }}
        disabled={aSAIR}
      >
        {rotulo}
      </button>
      {/*
        F40: um `signOut` falhado deixa a sessão de pé. Sem esta frase, o botão
        voltava a poder clicar-se e nada dizia por que a pessoa continuava
        dentro da conta.
      */}
      {falhou ? (
        <span role="alert" className="m-field__erro">
          {erro}
        </span>
      ) : null}
    </span>
  );
}
