"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { criarAdministrador, desativarAdministrador } from "@/actions/admin";
import Dialogo from "@/components/chrome/dialogo";
import { type LinhaAdministrador } from "@/lib/admin/leitura";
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
  linhasIniciais: LinhaAdministrador[];
  okLeitura: boolean;
  usuarioAtualId: string;
  locale: Locale;
  textos: Record<string, string>;
};

export function PainelDeAdministradores({
  linhasIniciais,
  okLeitura,
  usuarioAtualId,
  locale,
  textos,
}: Props) {
  const router = useRouter();
  const [linhas, setLinhas] = useState<LinhaAdministrador[]>(linhasIniciais);
  const [dialogCriar, setDialogCriar] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [aCriar, setACriar] = useState(false);

  // AIDEV-SECURITY: a senha provisória vive apenas em estado volátil deste componente (E05-REQ-72).
  const [senhaGerada, setSenhaGerada] = useState<string | null>(null);
  const [copiada, setCopiada] = useState(false);

  const [alvoDesativar, setAlvoDesativar] = useState<LinhaAdministrador | null>(null);
  const [aDesativar, setADesativar] = useState(false);
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const origemRef = useRef<HTMLButtonElement | null>(null);
  const fallbackRef = useRef<HTMLDivElement | null>(null);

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
  const ativos = linhas.filter((l) => l.ativo);
  const provisorios = ativos.filter((l) => !l.senha_trocada_em);

  async function aoCriar(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (aCriar) return;
    setErroForm(null);
    setErroGeral(null);
    setMensagem(null);

    setACriar(true);
    const res = await criarAdministrador({ email, nome });
    setACriar(false);

    if (!res.ok) {
      setErroForm(t(res.chave));
      return;
    }

    setDialogCriar(false);
    setSenhaGerada(res.senhaProvisoria ?? null);
    setCopiada(false);
    setMensagem(t("admin.administradores.criado"));
    if (res.administradorId) {
      setLinhas((atual) => [
        ...atual,
        {
          user_id: res.administradorId as string,
          nome: nome.trim(),
          email: email.trim().toLowerCase(),
          ativo: true,
          senha_trocada_em: null,
          ultimo_acesso_em: null,
          criado_em: new Date().toISOString(),
          criado_por: usuarioAtualId,
        },
      ]);
    }
    setNome("");
    setEmail("");
    router.refresh();
  }

  async function aoCopiarSenha() {
    if (!senhaGerada) return;
    try {
      await navigator.clipboard.writeText(senhaGerada);
      setCopiada(true);
    } catch {
      setCopiada(false);
    }
  }

  async function aoConfirmarDesativar() {
    if (!alvoDesativar || aDesativar) return;
    setADesativar(true);
    setErroGeral(null);
    setMensagem(null);

    const res = await desativarAdministrador(alvoDesativar.user_id);
    setADesativar(false);
    const alvoId = alvoDesativar.user_id;
    setAlvoDesativar(null);

    if (!res.ok) {
      setErroGeral(t(res.chave));
      return;
    }

    setMensagem(t("admin.administradores.desativado_msg"));
    setLinhas((atual) =>
      atual.map((l) => (l.user_id === alvoId ? { ...l, ativo: false } : l)),
    );
    router.refresh();
  }

  return (
    <div ref={fallbackRef} tabIndex={-1} className="space-y-5 outline-none">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-3">
        <div>
          <h1 className="font-voice text-[clamp(24px,3.5vw,32px)] leading-[1.1] font-medium tracking-[-0.025em]">
            {t("admin.administradores.titulo")}
          </h1>
          <p className="mt-1 text-sm text-ink-3">{t("admin.administradores.subtitulo")}</p>
        </div>
        <button
          type="button"
          onClick={(ev) => {
            origemRef.current = ev.currentTarget;
            setErroForm(null);
            setDialogCriar(true);
          }}
          className="min-h-10 rounded-[2px] border border-accent-fill bg-accent-fill px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent-ink"
        >
          {t("admin.administradores.novo")}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-ink-2">
        <span role="status">
          {t("admin.administradores.contagem", {
            ativos: ativos.length,
            provisorios: provisorios.length,
          })}
        </span>
        {ativos.length === 1 && ativos[0]?.user_id === usuarioAtualId ? (
          <span className="rounded-[2px] border border-rule-2 bg-paper-2 px-2 py-0.5 text-ink">
            {t("admin.administradores.unico_ativo")}
          </span>
        ) : null}
      </div>

      {erroGeral ? (
        <div
          role="alert"
          className="rounded-[2px] border border-rule border-s-[3px] border-s-signal bg-paper-2 px-4 py-3 text-sm text-signal-text"
        >
          {erroGeral}
        </div>
      ) : null}

      {mensagem ? (
        <div
          role="status"
          className="rounded-[2px] border border-rule bg-paper-2 px-4 py-2.5 font-mono text-xs text-ink"
        >
          {mensagem}
        </div>
      ) : null}

      {!okLeitura ? (
        <div
          role="alert"
          className="rounded-[2px] border border-rule border-s-[3px] border-s-signal bg-paper-2 px-4 py-4 text-sm text-signal-text"
        >
          {t("admin.administradores.erro")}
        </div>
      ) : linhas.length === 0 ? (
        <p className="rounded-[2px] border border-dashed border-rule-2 bg-paper-2 p-6 text-sm text-ink-2">
          {t("admin.administradores.vazia")}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-[2px] border border-rule bg-paper">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-rule bg-paper-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-3">
                <th scope="col" className="px-3 py-2.5">
                  {t("admin.administradores.col.nome")}
                </th>
                <th scope="col" className="px-3 py-2.5">
                  {t("admin.administradores.col.estado")}
                </th>
                <th scope="col" className="px-3 py-2.5">
                  {t("admin.administradores.col.ultimo_acesso")}
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  {t("admin.administradores.col.acoes")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule text-sm">
              {linhas.map((linha) => {
                const ehVoce = linha.user_id === usuarioAtualId;
                const provisoria = linha.ativo && !linha.senha_trocada_em;
                return (
                  <tr key={linha.user_id} className="hover:bg-paper-2">
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2 font-medium text-ink">
                        <span>{linha.nome || linha.email}</span>
                        {ehVoce ? (
                          <span className="rounded-[2px] border border-dashed border-rule-2 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-ink-3">
                            {t("admin.administradores.voce")}
                          </span>
                        ) : null}
                      </div>
                      <div className="font-mono text-[11px] text-ink-3">{linha.email}</div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] ${
                          !linha.ativo
                            ? "border-dashed border-rule-2 text-ink-3"
                            : provisoria
                              ? "border-rule-2 text-ink"
                              : "border-rule-2 text-ink-2"
                        }`}
                      >
                        {!linha.ativo
                          ? t("admin.administradores.estado.desativado")
                          : provisoria
                            ? t("admin.administradores.estado.provisoria")
                            : t("admin.administradores.estado.ativo")}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs tabular-nums text-ink-2">
                      {linha.ultimo_acesso_em
                        ? formatarDataHora(linha.ultimo_acesso_em, intlLocale)
                        : t("admin.administradores.nunca_entrou")}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {ehVoce ? (
                        <span className="font-mono text-[10px] text-ink-3">
                          {t("admin.administradores.propria_conta")}
                        </span>
                      ) : linha.ativo ? (
                        <button
                          type="button"
                          aria-label={t("admin.administradores.desativar.a11y", {
                            nome: linha.nome || linha.email,
                          })}
                          onClick={(ev) => {
                            origemRef.current = ev.currentTarget;
                            setAlvoDesativar(linha);
                          }}
                          className="min-h-8 rounded-[2px] border border-rule-2 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink-2 hover:text-ink"
                        >
                          {t("admin.administradores.desativar")}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialogo
        aberto={dialogCriar}
        onFechar={() => {
          if (!aCriar) setDialogCriar(false);
        }}
        rotuloId="dialog-criar-admin-titulo"
        origem={origemRef}
        destinoFallback={fallbackRef}
        fechavel={!aCriar}
      >
        <form onSubmit={(ev) => void aoCriar(ev)} className="p-5">
          <h2 id="dialog-criar-admin-titulo" className="font-voice text-2xl font-medium text-ink">
            {t("admin.administradores.dialog.titulo")}
          </h2>

          {erroForm ? (
            <div
              role="alert"
              className="mt-3 rounded-[2px] border border-rule border-s-[3px] border-s-signal bg-paper-2 px-3 py-2 font-mono text-xs text-signal-text"
            >
              {erroForm}
            </div>
          ) : null}

          <div className="mt-4 grid gap-3">
            <div className="grid gap-1">
              <label
                htmlFor="adm-nome"
                className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
              >
                {t("admin.administradores.dialog.nome")}
              </label>
              <input
                id="adm-nome"
                data-foco-inicial
                type="text"
                value={nome}
                onChange={(ev) => setNome(ev.target.value)}
                className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 text-sm text-ink"
              />
            </div>

            <div className="grid gap-1">
              <label
                htmlFor="adm-email"
                className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-3"
              >
                {t("admin.administradores.dialog.email")}
              </label>
              <input
                id="adm-email"
                type="email"
                value={email}
                onChange={(ev) => setEmail(ev.target.value)}
                className="min-h-10 rounded-[2px] border border-ink bg-paper px-3 py-2 font-mono text-sm text-ink"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={aCriar}
              onClick={() => setDialogCriar(false)}
              className="min-h-10 rounded-[2px] border border-rule-2 px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:text-ink"
            >
              {t("comum.cancelar")}
            </button>
            <button
              type="submit"
              disabled={aCriar}
              className="min-h-10 rounded-[2px] border border-accent-fill bg-accent-fill px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent-ink disabled:opacity-55"
            >
              {aCriar
                ? t("admin.administradores.dialog.criando")
                : t("admin.administradores.dialog.criar")}
            </button>
          </div>
        </form>
      </Dialogo>

      <Dialogo
        aberto={Boolean(senhaGerada)}
        onFechar={() => {
          setSenhaGerada(null);
          setCopiada(false);
        }}
        rotuloId="dialog-senha-titulo"
        destinoFallback={fallbackRef}
      >
        <div className="p-5">
          <h2 id="dialog-senha-titulo" className="font-voice text-2xl font-medium text-ink">
            {t("admin.administradores.senha.titulo")}
          </h2>
          <p className="mt-2 text-sm text-ink-2">{t("admin.administradores.senha.aviso")}</p>
          <div className="mt-4 flex items-center justify-between gap-2 rounded-[2px] border border-ink bg-paper-2 px-3 py-2.5">
            <code className="font-mono text-sm font-medium text-ink select-all">
              {senhaGerada}
            </code>
            <button
              type="button"
              onClick={() => void aoCopiarSenha()}
              className="min-h-8 rounded-[2px] border border-rule-2 bg-paper px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-ink"
            >
              {copiada
                ? t("admin.administradores.senha.copiada")
                : t("admin.administradores.senha.copiar")}
            </button>
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              data-foco-inicial
              onClick={() => {
                setSenhaGerada(null);
                setCopiada(false);
              }}
              className="min-h-10 rounded-[2px] border border-ink bg-ink px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-paper"
            >
              {t("admin.administradores.senha.fechar")}
            </button>
          </div>
        </div>
      </Dialogo>

      <Dialogo
        aberto={Boolean(alvoDesativar)}
        onFechar={() => {
          if (!aDesativar) setAlvoDesativar(null);
        }}
        rotuloId="dialog-desativar-admin-titulo"
        origem={origemRef}
        destinoFallback={fallbackRef}
        fechavel={!aDesativar}
      >
        <div className="p-5">
          <h2 id="dialog-desativar-admin-titulo" className="font-voice text-2xl font-medium text-ink">
            {t("admin.administradores.desativar_dialog.titulo", {
              nome: alvoDesativar?.nome || alvoDesativar?.email || "—",
            })}
          </h2>
          <p className="mt-2 text-sm text-ink-2">
            {t("admin.administradores.desativar_dialog.corpo")}
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              data-foco-inicial
              disabled={aDesativar}
              onClick={() => setAlvoDesativar(null)}
              className="min-h-10 rounded-[2px] border border-rule-2 px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-ink-2 hover:text-ink"
            >
              {t("comum.cancelar")}
            </button>
            <button
              type="button"
              disabled={aDesativar}
              onClick={() => void aoConfirmarDesativar()}
              className="min-h-10 rounded-[2px] border border-accent-fill bg-accent-fill px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-accent-ink disabled:opacity-55"
            >
              {t("admin.administradores.desativar_dialog.confirmar")}
            </button>
          </div>
        </div>
      </Dialogo>
    </div>
  );
}
