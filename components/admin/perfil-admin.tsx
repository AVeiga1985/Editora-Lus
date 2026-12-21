"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { alterarSenhaProvisoria, guardarNomeDoAdmin } from "@/actions/admin";
import type { Locale } from "@/lib/i18n";

function formatarDataHora(iso: string | null, locale = "pt-BR"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).format(d);
}

type Props = {
  email: string;
  nomeInicial: string;
  senhaTrocadaEm: string | null;
  locale: Locale;
  textos: Record<string, string>;
};

export function PerfilDoAdmin({
  email,
  nomeInicial,
  senhaTrocadaEm,
  locale,
  textos,
}: Props) {
  const router = useRouter();
  const [nome, setNome] = useState(nomeInicial);
  const [aGuardarNome, setAGuardarNome] = useState(false);
  const [msgNome, setMsgNome] = useState<string | null>(null);
  const [erroNome, setErroNome] = useState<string | null>(null);

  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [repetirSenha, setRepetirSenha] = useState("");
  const [aSalvarSenha, setASalvarSenha] = useState(false);
  const [msgSenha, setMsgSenha] = useState<string | null>(null);
  const [erroSenha, setErroSenha] = useState<string | null>(null);

  const t = (chave: string, params?: Record<string, string | number>) => {
    let texto = textos[chave] ?? chave;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        texto = texto.replaceAll(`{${k}}`, String(v));
      }
    }
    return texto;
  };

  const intlLocale = locale === "en" ? "en-US" : locale === "es" ? "es-ES" : "pt-BR";

  async function aoGuardarNome(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (aGuardarNome) return;
    setErroNome(null);
    setMsgNome(null);
    setAGuardarNome(true);

    const res = await guardarNomeDoAdmin(nome);
    setAGuardarNome(false);

    if (!res.ok) {
      setErroNome(t(res.chave));
      return;
    }

    setMsgNome(t("admin.perfil.nome_guardado"));
    router.refresh();
  }

  async function aoTrocarSenha(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (aSalvarSenha) return;
    setErroSenha(null);
    setMsgSenha(null);
    setASalvarSenha(true);

    const res = await alterarSenhaProvisoria({
      senhaAtual,
      novaSenha,
      repetirSenha,
    });
    setASalvarSenha(false);

    if (!res.ok) {
      setErroSenha(t(res.chave));
      return;
    }

    setSenhaAtual("");
    setNovaSenha("");
    setRepetirSenha("");
    setMsgSenha(t("admin.perfil.sucesso_senha"));
    router.push("/admin");
    router.refresh();
  }

  return (
    <div className="max-w-xl space-y-8">
      <div className="border-b border-rule pb-3">
        <h1 className="font-voice text-[clamp(24px,3.5vw,32px)] leading-[1.1] font-medium tracking-[-0.025em]">
          {t("admin.perfil.titulo")}
        </h1>
        <p className="mt-1 text-sm text-ink-3">{t("admin.perfil.subtitulo")}</p>
      </div>

      <section
        aria-labelledby="perfil-dados-titulo"
        className="rounded-[2px] border border-rule bg-paper-2 p-5"
      >
        <h2 id="perfil-dados-titulo" className="font-voice text-xl font-medium text-ink">
          {t("admin.perfil.dados")}
        </h2>

        <form onSubmit={(ev) => void aoGuardarNome(ev)} className="mt-4 grid gap-4">
          <div className="grid gap-1">
            <label
              htmlFor="perfil-email"
              className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
            >
              {t("admin.perfil.email")}
            </label>
            <input
              id="perfil-email"
              type="email"
              readOnly
              value={email}
              className="min-h-10 rounded-[2px] border border-rule-2 bg-paper-3 px-3 py-2 font-mono text-sm text-ink-2"
            />
          </div>

          <div className="grid gap-1">
            <label
              htmlFor="perfil-nome"
              className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
            >
              {t("admin.perfil.nome")}
            </label>
            <input
              id="perfil-nome"
              type="text"
              value={nome}
              onChange={(ev) => setNome(ev.target.value)}
              className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 text-sm text-ink"
            />
          </div>

          {erroNome ? (
            <p role="alert" className="font-mono text-xs text-signal-text">
              {erroNome}
            </p>
          ) : null}

          {msgNome ? (
            <p role="status" className="font-mono text-xs text-ink">
              {msgNome}
            </p>
          ) : null}

          <div>
            <button
              type="submit"
              disabled={aGuardarNome}
              className="min-h-10 rounded-[2px] border border-ink bg-transparent px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink hover:bg-ink hover:text-paper disabled:opacity-55"
            >
              {aGuardarNome
                ? t("admin.perfil.guardando_nome")
                : t("admin.perfil.guardar_nome")}
            </button>
          </div>
        </form>
      </section>

      <section
        aria-labelledby="perfil-senha-titulo"
        className="rounded-[2px] border border-rule bg-paper-2 p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="perfil-senha-titulo" className="font-voice text-xl font-medium text-ink">
            {t("admin.perfil.senha_titulo")}
          </h2>
          <span className="font-mono text-[10.5px] text-ink-3">
            {senhaTrocadaEm
              ? t("admin.perfil.ultima_troca", {
                  data: formatarDataHora(senhaTrocadaEm, intlLocale),
                })
              : t("admin.perfil.sem_troca")}
          </span>
        </div>

        <form onSubmit={(ev) => void aoTrocarSenha(ev)} className="mt-4 grid gap-4">
          <div className="grid gap-1">
            <label
              htmlFor="senha-atual"
              className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
            >
              {t("admin.perfil.senha_atual")}
            </label>
            <input
              id="senha-atual"
              type="password"
              autoComplete="current-password"
              value={senhaAtual}
              onChange={(ev) => setSenhaAtual(ev.target.value)}
              className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 text-sm text-ink"
            />
          </div>

          <div className="grid gap-1">
            <label
              htmlFor="senha-nova"
              className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
            >
              {t("admin.perfil.nova_senha")}
            </label>
            <input
              id="senha-nova"
              type="password"
              autoComplete="new-password"
              value={novaSenha}
              onChange={(ev) => setNovaSenha(ev.target.value)}
              className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 text-sm text-ink"
            />
          </div>

          <div className="grid gap-1">
            <label
              htmlFor="senha-repetir"
              className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
            >
              {t("admin.perfil.repetir_senha")}
            </label>
            <input
              id="senha-repetir"
              type="password"
              autoComplete="new-password"
              value={repetirSenha}
              onChange={(ev) => setRepetirSenha(ev.target.value)}
              className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 text-sm text-ink"
            />
          </div>

          {erroSenha ? (
            <p role="alert" className="font-mono text-xs text-signal-text">
              {erroSenha}
            </p>
          ) : null}

          {msgSenha ? (
            <p role="status" className="font-mono text-xs text-ink">
              {msgSenha}
            </p>
          ) : null}

          <div>
            <button
              type="submit"
              disabled={aSalvarSenha}
              className="min-h-10 rounded-[2px] border border-accent-fill bg-accent-fill px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent-ink disabled:opacity-55"
            >
              {aSalvarSenha
                ? t("admin.perfil.salvando_senha")
                : t("admin.perfil.salvar_senha")}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
