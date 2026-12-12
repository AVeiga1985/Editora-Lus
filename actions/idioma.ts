"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * Grava a língua escolhida no perfil (CAP-8) e devolve os cookies que a
 * mantêm também sem sessão.
 *
 * Duas verdades, uma só escrita: a pessoa sem conta ainda não tem linha em
 * `app.profiles`, por isso a língua vive num cookie `lang`; com sessão, a RPC
 * `public.perfil_atualizar` guarda-a no perfil, que é o que o n8n lê. O cookie
 * é sempre escrito para que a próxima visita já abra na língua certa.
 */
export async function gravarIdioma(idioma: "pt" | "en" | "es"): Promise<{ ok: boolean }> {
  if (idioma !== "pt" && idioma !== "en" && idioma !== "es") {
    return { ok: false };
  }

  const jarro = await cookies();
  const idiomaAnterior = jarro.get("lang")?.value;
  jarro.set("lang", idioma, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub) {
    const { data: res, error } = await supabase.rpc("perfil_atualizar", {
      p_nome: null,
      p_sobrenome: null,
      p_telefone: null,
      p_idioma: idioma,
    });
    const ok = (res as { ok?: boolean } | null)?.ok === true;
    if (error || !ok) {
      if (idiomaAnterior) {
        jarro.set("lang", idiomaAnterior, {
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
          sameSite: "lax",
        });
      } else {
        jarro.delete("lang");
      }
      return { ok: false };
    }
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
