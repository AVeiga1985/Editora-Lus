"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";

import { completarCadastro, sairDoComplemento, type ResultadoDoComplemento } from "@/actions/completar-cadastro";
import type { ChavesDaTela } from "@/lib/i18n";
import Campo from "@/lib/ui/campo";
import CampoDoWhatsApp from "@/lib/ui/campo-whatsapp";

/**
 * O complemento da via Google (E01-REQ-44, REQ-45).
 *
 * Três campos obrigatórios — nome, sobrenome e WhatsApp —, o e-mail da conta
 * em leitura com o cadeado e a frase "Conta Google", e o botão "Continuar".
 * Não há campo de senha: a conta nasce no Google e continua a entrar por lá.
 *
 * O ecrã não tem saída para o resto do produto; a única saída é "Sair", que
 * fecha a sessão (ver `actions/complementar`). A guarda de servidor é quem
 * manda: esta forma é só a que evita o vaivém.
 */
type Props = {
  textos: ChavesDaTela;
  email: string | null;
  nomeInicial: string;
  sobrenomeInicial: string;
  telefoneInicial: string;
};

export default function FormularioDoComplemento({
  textos,
  email,
  nomeInicial,
  sobrenomeInicial,
  telefoneInicial,
}: Props) {
  const t = (chave: string) => textos[chave] ?? chave;
  const [resultado, continuar, pendente] = useActionState<ResultadoDoComplemento | null, FormData>(
    completarCadastro,
    null,
  );

  const formulario = useRef<HTMLFormElement>(null);
  const router = useRouter();

  // Gravar fecha o complemento: a ação devolve o destino em vez de redirecionar
  // (um `redirect` dentro de `useActionState` descartava o resultado) e quem
  // leva o cliente ao resto do produto é este efeito.
  useEffect(() => {
    if (resultado?.ok) router.replace(resultado.destino);
  }, [resultado, router]);

  // Um foco por resposta: o primeiro campo que o servidor recusou.
  useEffect(() => {
    if (!resultado || resultado.ok) return;
    const campo = Object.keys(resultado.erros ?? {})[0];
    if (!campo) return;
    formulario.current?.querySelector<HTMLInputElement>(`input[name="${campo}"]`)?.focus();
  }, [resultado]);

  const erroDe = (campo: string) =>
    resultado && !resultado.ok && resultado.erros?.[campo] ? t(`entrar.erro.${campo}`) : undefined;

  // A frase da resposta só aparece sozinha: se o servidor marcou um campo, é o
  // erro desse campo que fala e o alerta genérico calava-se em cima dele — a
  // mesma regra do formulário de entrada (`formulario.tsx`).
  const temErroDeCampo = Object.keys(resultado && !resultado.ok ? (resultado.erros ?? {}) : {}).length > 0;
  const chaveDoServidor =
    resultado && !resultado.ok && !temErroDeCampo
      ? (resultado.chave ?? "cadastro.erro.sistema")
      : undefined;

  return (
    <form ref={formulario} action={continuar} className="flex flex-col gap-5">
      <div className="m-field">
        <span className="m-field__label" id="email-fixo">
          {t("perfil.form.email")}
        </span>
        {/*
          `<output>`: o e-mail é um valor que o servidor calculou, não um
          campo. Não tem `name` nem tabulação — é leitura, e o rótulo diz isso.
          (`aria-readonly` não pertence ao papel `status`, que o `<output>` tem;
          quem lê ouve "Só leitura" pela nota antes do valor.)
        */}
        <output className="m-field__trancado" aria-labelledby="email-fixo" data-trancado="sim">
          <span className="visually-hidden">{t("perfil.form.email.nota")} </span>
          {email ?? ""}
        </output>
        <p className="m-field__hint">{t("cadastro.form.email.naoMuda")}</p>
      </div>

      <Campo
        rotulo={t("entrar.form.nome")}
        nome="nome"
        autoComplete="given-name"
        obrigatorio
        maxLength={80}
        valorInicial={nomeInicial}
        erro={erroDe("nome")}
        enterKeyHint="next"
      />
      <Campo
        rotulo={t("entrar.form.sobrenome")}
        nome="sobrenome"
        autoComplete="family-name"
        obrigatorio
        maxLength={120}
        valorInicial={sobrenomeInicial}
        erro={erroDe("sobrenome")}
        enterKeyHint="next"
      />
      <CampoDoWhatsApp
        rotulo={t("entrar.form.whatsapp")}
        dica={t("entrar.form.whatsapp.nota")}
        valorInicial={telefoneInicial}
        obrigatorio
        erro={erroDe("telefone")}
        mensagemCurto={t("entrar.erro.telefone.curto")}
        enterKeyHint="send"
      />

      <div aria-live="polite" role="status" className="min-h-0">
        {chaveDoServidor ? <p className="m-alert m-alert--acao">{t(chaveDoServidor)}</p> : null}
      </div>

      <button type="submit" className="m-button m-button--primary" disabled={Boolean(pendente)}>
        {pendente ? t("cadastro.form.guardando") : t("cadastro.form.continuar")}
      </button>

      {/* O ecrã não tem saída para o produto, mas não pode ser um beco: quem
          entrou com a conta errada sai e entra com a certa. */}
      <button
        type="button"
        className="m-label bg-transparent hover:text-ink"
        onClick={() => void sairDoComplemento()}
      >
        {t("chrome.sair")}
      </button>
    </form>
  );
}
