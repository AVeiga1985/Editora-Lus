import Link from "next/link";

import { textos } from "@/lib/i18n";

export default function SuporteNaoEncontrado() {
  const t = textos("pt");

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col items-start gap-4 px-5 py-16">
      <h1 className="font-serif text-2xl font-medium text-ink">
        {t["admin.suporte.nao_encontrada_titulo"]}
      </h1>
      <p className="font-serif text-base text-ink-2">
        {t["admin.suporte.nao_encontrada_corpo"]}
      </p>
      <Link
        href="/admin/suporte"
        className="min-h-10 rounded-[2px] border border-rule px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink hover:bg-paper-3"
      >
        ← {t["admin.suporte.voltar"]}
      </Link>
    </main>
  );
}
