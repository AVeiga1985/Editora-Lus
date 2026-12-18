import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { env } from "@/lib/env";

/**
 * Cliente Supabase do servidor, ligado à sessão do pedido.
 *
 * `@supabase/ssr` lê os cookies de sessão e reescreve-os quando o token é
 * renovado. O `setAll` só pode correr dentro de uma Server Function ou Route
 * Handler — num Server Component o Next.js recusa escrever cookies, e nesse
 * caso o erro é engolido de propósito: o `proxy.ts` já renova a sessão antes
 * de a página renderizar, portanto a página nunca precisa de escrever.
 *
 * Uma instância por pedido; não guardar em cache entre pedidos (vazaria a
 * sessão de um cliente para outro).
 */
export async function criarClienteServidor() {
  const cookieStore = await cookies();
  const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = env();

  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesParaGravar) {
        try {
          for (const { name, value, options } of cookiesParaGravar) {
            cookieStore.set(name, value, options);
          }
        } catch (erro) {
          // F41: só o «não se escreve cookies aqui» do Server Component é
          // esperado. Qualquer outro erro (opções inválidas, cookie malformado)
          // desaparecia nesta rede de segurança, e a sessão renovada nunca
          // chegava ao browser — a pessoa era desligada no pedido seguinte sem
          // que ninguém ficasse a saber porquê.
          const esperado =
            erro instanceof Error &&
            /cookies can only be modified|Cookies can only be modified|static generation/i.test(
              erro.message,
            );
          if (!esperado) {
            console.error("Falha a gravar os cookies de sessão:", erro);
          }
        }
      },
    },
  });
}

/**
 * Executa `fn` com o cliente do pedido, ou `null` quando nenhuma sessão está
 * presente. É a forma que os leitores de página usam para não pagar o custo de
 * uma ida ao Supabase quando o utilizador é anónimo.
 */
export async function comSessao<T>(
  fn: (supabase: Awaited<ReturnType<typeof criarClienteServidor>>) => Promise<T>,
): Promise<T | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data) return null;
  return fn(supabase);
}
