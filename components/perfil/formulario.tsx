"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { guardarPerfil, type ResultadoDoPerfil } from "@/actions/perfil";
import type { ChavesDaTela, Locale } from "@/lib/i18n";
import Campo from "@/lib/ui/campo";
import CampoDoWhatsApp from "@/lib/ui/campo-whatsapp";

/**
 * Meus dados (E01-REQ-48..50).
 *
 * Nome, sobrenome, WhatsApp e língua editáveis; o e-mail em leitura, com
 * cadeado e a nota "O e-mail da conta não muda aqui." — é a identidade da
 * conta, e mudá-la é outro épico.
 *
 * "Guardar alterações" só existe quando há alterações: desabilitado enquanto
 * nada mudou, com a frase "Sem alterações para guardar." por baixo — um botão
 * apagado não é, sozinho, sinal de nada. A comparação é com os valores
 * gravados: um campo que volta ao que lá estava volta a desligar o botão.
 *
 * O aviso de sucesso dura 4 s e some sozinho; a frase fica em `role="status"`
 * para quem não o vê (leitor de ecrã) e nunca bloqueia a saída do ecrã.
 */
type Props = {
  textos: ChavesDaTela;
  emailDaConta: string;
  nomeInicial: string;
  sobrenomeInicial: string;
  telefoneInicial: string;
  idiomaInicial: Locale;
};

const IDIOMAS: { codigo: Locale; nome: string }[] = [
  { codigo: "pt", nome: "Português — Brasil" },
  { codigo: "en", nome: "English" },
  { codigo: "es", nome: "Español" },
];

const DURACAO_DO_AVISO = 4000;

export default function FormularioDoPerfil({
  textos,
  emailDaConta,
  nomeInicial,
  sobrenomeInicial,
  telefoneInicial,
  idiomaInicial,
}: Props) {
  const t = (chave: string) => textos[chave] ?? chave;

  const [resultado, guardar, pendente] = useActionState<ResultadoDoPerfil | null, FormData>(
    guardarPerfil,
    null,
  );

  const [nome, setNome] = useState(nomeInicial);
  const [sobrenome, setSobrenome] = useState(sobrenomeInicial);
  const [telefone, setTelefone] = useState(telefoneInicial);
  const [idioma, setIdioma] = useState<Locale>(idiomaInicial);

  // Os valores gravados: é com eles que "mudou" é comparado, para que desfazer
  // uma alteração volte a desligar o botão. A linha de base passa a ser o que
  // foi **enviado** (e o servidor aceitou), não o que está na caixa: quem
  // escreve mais enquanto a resposta viaja continua com o botão ligado. A
  // escrita de estado vive no efeito da resposta — `setState` durante o render
  // é um erro —, e a referência da resposta é a memória de qual gravação já
  // contou. Só o fim do aviso ao fim de 4 s é de um relógio.
  type Valores = { nome: string; sobrenome: string; telefone: string; idioma: Locale };
  const [gravado, setGravado] = useState<Valores>({
    nome: nomeInicial,
    sobrenome: sobrenomeInicial,
    telefone: telefoneInicial,
    idioma: idiomaInicial,
  });

  // O que foi enviado fica em estado (e não numa `ref`): é lido durante o
  // render que trata a resposta, e uma ref não se lê em render. O objeto da
  // resposta é a memória de qual gravação já contou — a resposta nova é sempre
  // outro objeto, e a mesma pode chegar outra vez sem nada ter mudado.
  const [enviado, setEnviado] = useState<Valores | null>(null);
  const [semAviso, setSemAviso] = useState<ResultadoDoPerfil | null>(null);
  const [respostaTratada, ajustarTratada] = useState<ResultadoDoPerfil | null>(null);
  if (resultado?.ok && resultado !== respostaTratada) {
    ajustarTratada(resultado);
    if (enviado) setGravado(enviado);
  }
  // Só o relógio do aviso é de um efeito: ao fim de 4 s a frase apaga-se
  // sozinha, sem depender de outro pedido.
  useEffect(() => {
    if (!resultado?.ok) return;
    const relogio = setTimeout(() => setSemAviso(resultado), DURACAO_DO_AVISO);
    return () => clearTimeout(relogio);
  }, [resultado]);

  const aviso = resultado?.ok && resultado !== semAviso ? resultado.chave : null;

  const mudou =
    nome !== gravado.nome ||
    sobrenome !== gravado.sobrenome ||
    telefone !== gravado.telefone ||
    idioma !== gravado.idioma;

  const formulario = useRef<HTMLFormElement>(null);

  // Um foco por resposta de erro: o primeiro campo que o servidor recusou.
  useEffect(() => {
    if (!resultado || resultado.ok) return;
    const campo = Object.keys(resultado.erros ?? {})[0];
    if (!campo) return;
    formulario.current?.querySelector<HTMLInputElement>(`input[name="${campo}"]`)?.focus();
  }, [resultado]);

  const erroDe = (campo: string) =>
    resultado && !resultado.ok && resultado.erros?.[campo] ? t(`entrar.erro.${campo}`) : undefined;

  const chaveDoServidor =
    resultado && !resultado.ok ? (resultado.chave ?? "perfil.erro.sistema") : undefined;

  return (
    <form
      ref={formulario}
      action={(dados) => {
        // O que vai ser gravado fica registado antes do pedido: é essa a linha
        // de base se o servidor aceitar.
        setEnviado({ nome, sobrenome, telefone, idioma });
        return guardar(dados);
      }}
      className="flex flex-col gap-5"
    >
      <Campo
        rotulo={t("perfil.form.nome")}
        nome="nome"
        autoComplete="given-name"
        obrigatorio
        maxLength={80}
        valorInicial={nomeInicial}
        erro={erroDe("nome")}
        enterKeyHint="next"
        onChange={setNome}
      />
      <Campo
        rotulo={t("perfil.form.sobrenome")}
        nome="sobrenome"
        autoComplete="family-name"
        obrigatorio
        maxLength={120}
        valorInicial={sobrenomeInicial}
        erro={erroDe("sobrenome")}
        enterKeyHint="next"
        onChange={setSobrenome}
      />
      <CampoDoWhatsApp
        rotulo={t("perfil.form.whatsapp")}
        dica={t("perfil.form.whatsapp.alterar")}
        valorInicial={telefoneInicial}
        obrigatorio
        erro={erroDe("telefone")}
        mensagemCurto={t("entrar.erro.telefone.curto")}
        enterKeyHint="next"
        onValor={setTelefone}
      />

      <fieldset className="m-field min-w-0 border-0 p-0">
        <legend className="m-field__label mb-2">{t("perfil.form.idioma")}</legend>
        <div className="flex flex-wrap gap-2">
          {IDIOMAS.map(({ codigo, nome: nomeDoIdioma }) => (
            <label
              key={codigo}
              className="m-button m-button--bandeira"
              data-escolhida={idioma === codigo ? "sim" : undefined}
            >
              <input
                type="radio"
                name="idioma"
                value={codigo}
                checked={idioma === codigo}
                onChange={() => setIdioma(codigo)}
                className="visually-hidden"
                aria-label={nomeDoIdioma}
              />
              <span aria-hidden="true">{nomeDoIdioma}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="m-field">
        <span className="m-field__label" id="perfil-email-rotulo">
          {t("perfil.form.email")}
        </span>
        <p className="m-field__trancado" aria-labelledby="perfil-email-rotulo">
          <span className="visually-hidden">{t("perfil.form.email.nota")} </span>
          <span id="perfil-email">{emailDaConta}</span>
        </p>
        <p className="m-field__hint">{t("perfil.form.email.nota")}</p>
      </div>

      {/* Um só aviso vivo: o erro do servidor ou o sucesso que se apaga. */}
      <div aria-live="polite" role="status" className="min-h-0">
        {aviso ? <p className="m-alert m-alert--ok">{t(aviso)}</p> : null}
        {chaveDoServidor ? <p className="m-alert m-alert--acao">{t(chaveDoServidor)}</p> : null}
      </div>

      {/*
        O botão desabilitado explica-se por um só alvo: "Sem alterações para
        guardar.". A frase de apoio da página não se repete aqui, e quando há
        alterações o botão não precisa de explicação nenhuma.
      */}
      <button
        type="submit"
        className="m-button m-button--primary"
        disabled={!mudou || Boolean(pendente)}
        aria-describedby={mudou ? undefined : "perfil-sem-alteracoes"}
      >
        {pendente ? t("perfil.form.guardando") : t("perfil.form.guardar")}
      </button>
      {mudou ? null : (
        <p id="perfil-sem-alteracoes" className="m-field__hint">
          {t("perfil.form.semAlteracoes")}
        </p>
      )}
    </form>
  );
}
