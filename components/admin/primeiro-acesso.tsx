"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { alterarSenhaProvisoria } from "@/actions/admin";

type Props = {
  textos: Record<string, string>;
};

export function FormularioPrimeiroAcesso({ textos }: Props) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [repetirSenha, setRepetirSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const t = (chave: string) => textos[chave] ?? chave;

  function aoSubmeter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);

    if (!senhaAtual) {
      setErro(t("erros.senha_atual_invalida"));
      return;
    }
    if (novaSenha.length < 10) {
      setErro(t("erros.senha_curta"));
      return;
    }
    if (novaSenha !== repetirSenha) {
      setErro(t("erros.senha_diferente"));
      return;
    }

    iniciar(async () => {
      try {
        const res = await alterarSenhaProvisoria({ senhaAtual, novaSenha, repetirSenha });
        if (!res.ok) {
          setErro(t(res.chave));
          return;
        }
        router.replace("/admin");
        router.refresh();
      } catch {
        setErro(t("erros.erro_desconhecido"));
      }
    });
  }

  return (
    <form onSubmit={aoSubmeter} className="flex flex-col gap-5" noValidate>
      {erro ? (
        <div
          role="alert"
          className="border-s-[3px] border-signal bg-paper-2 px-4 py-3 text-sm text-signal-text"
        >
          {erro}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="senha-atual" className="m-label">
          {t("admin.primeiro_acesso.senha_atual")}
        </label>
        <input
          id="senha-atual"
          name="senhaAtual"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(erro)}
          value={senhaAtual}
          onChange={(e) => setSenhaAtual(e.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 py-2 text-ink outline-none focus:border-2 focus:border-signal"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="nova-senha" className="m-label">
          {t("admin.primeiro_acesso.nova_senha")}
        </label>
        <input
          id="nova-senha"
          name="novaSenha"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          aria-describedby="dica-nova-senha"
          aria-invalid={Boolean(erro)}
          value={novaSenha}
          onChange={(e) => setNovaSenha(e.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 py-2 text-ink outline-none focus:border-2 focus:border-signal"
        />
        <span id="dica-nova-senha" className="font-mono text-[11px] text-ink-3">
          {t("admin.primeiro_acesso.dica")}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="repetir-senha" className="m-label">
          {t("admin.primeiro_acesso.repetir_senha")}
        </label>
        <input
          id="repetir-senha"
          name="repetirSenha"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          value={repetirSenha}
          onChange={(e) => setRepetirSenha(e.target.value)}
          className="min-h-11 border border-ink bg-paper px-3 py-2 text-ink outline-none focus:border-2 focus:border-signal"
        />
      </div>

      <button
        type="submit"
        disabled={pendente}
        className="min-h-11 self-start rounded-[2px] bg-accent-fill px-5 py-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-accent-ink disabled:opacity-55"
      >
        {pendente ? t("admin.primeiro_acesso.salvando") : t("admin.primeiro_acesso.salvar")}
      </button>
    </form>
  );
}
