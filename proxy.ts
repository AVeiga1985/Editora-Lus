import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/lib/env";

/** `?consulta=<id>` só é um recibo se for um UUID (o mesmo formato da 1.3). */
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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
  // R14 (code review 2026-12-18): `/consultar?consulta=<id>` pede o recibo
  // de uma consulta. A página responde `notFound()` dentro de um `<Suspense>`
  // — e nesse ponto a resposta já foi escrita: o corpo sai como 404 mas o
  // status é 200. Um id que não é UUID **nunca** pode ter recibo, logo a
  // resposta certa é decidida aqui, antes de a página existir.
  //
  // É a mesma regra que o proxy já tem: só o que é seguro em qualquer pedido
  // vive aqui. Um id malformado não é uma sessão que falta, não redirecciona
  // ninguém, e não depende da árvore de rotas — é um 404 seco.
  if (request.nextUrl.pathname === "/consultar") {
    const consulta = request.nextUrl.searchParams.get("consulta");
    if (consulta && !UUID_RE.test(consulta)) {
      return new NextResponse(null, { status: 404 });
    }
  }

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
