/**
 * Lugar reservado da landing. A costura de entrada e o texto de prazo são
 * do E01 (touch point "landing"); esta página existe para o scaffold ter
 * uma rota raiz que compile e demonstre os tokens do design system.
 */
import Image from "next/image";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1140px] flex-col justify-center gap-6 px-5 py-12">
      <Image
        src="/logo-lus-claro.png"
        alt="Editora LUS"
        width={1320}
        height={677}
        priority
        className="h-auto w-[186px] dark:hidden"
      />
      <Image
        src="/logo-lus-escuro.png"
        alt="Editora LUS"
        width={1320}
        height={677}
        priority
        className="hidden h-auto w-[186px] dark:block"
      />
      <h1 className="max-w-[20ch] font-voice text-[clamp(34px,6.4vw,52px)] leading-[1.02] font-medium tracking-[-0.035em]">
        Sua história já esperou demais.
      </h1>
      <p className="max-w-[62ch] text-ink-2">
        O scaffold está de pé. A entrada, o pedido e o painel chegam com o E01, depois da história «A conta e a
        base».
      </p>
      <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-4">
        <span className="m-label">Plataforma de pedidos · Pix · 24h · três idiomas</span>
      </div>
    </main>
  );
}
