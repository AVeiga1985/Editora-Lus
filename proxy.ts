import { NextResponse } from "next/server";

/**
 * Guarda de rotas do painel (convenção `proxy` do Next.js 16). Nasce com
 * E01-S1 e é completado lá: renovação da sessão com `@supabase/ssr` e
 * negação de `/admin` sem papel de administrador (INV-4, AD-5, AD-7).
 * Antes de E01-S1 só existe o esqueleto.
 */
export default function proxy() {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
