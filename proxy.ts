import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/lib/env";

/**
 * Middleware mínimo do Next 16 (`proxy.ts`): renova a sessão do Supabase, para
 * que as páginas leiam cookies frescos.
 *
 * **O redirect de guarda não vive aqui.** Com `cacheComponents`, o Next.js
 * resolve a rota em cache antes de correr o proxy; um redirect daqui para uma
 * rota que ainda não tem página responde 404 em vez de redirecionar (visto a
 * 2026-12-13 com `/admin/primeiro-acesso`). A guarda vive, por isso, em
 * `lib/auth/guarda.ts`, chamada pela primeira linha de cada página protegida:
 * corre dentro do pedido e pode olhar para a árvore de rotas. Aqui fica só o
 * que é seguro em qualquer pedido: renovar.
 */
export default async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });

  try {
    const { createServerClient } = await import("@supabase/ssr");
    const { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } = env();
    const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesParaGravar) {
          for (const { name, value } of cookiesParaGravar) {
            request.cookies.set(name, value);
          }
          const renovada = NextResponse.next({ request });
          for (const { name, value, options } of cookiesParaGravar) {
            renovada.cookies.set(name, value, options);
          }
          resposta = renovada;
        },
      },
    });
    await supabase.auth.getClaims();
  } catch {
    // Sem ambiente ou sem rede: a página decide o que mostra. Nenhuma página
    // confia no proxy para autorizar.
  }

  return resposta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
