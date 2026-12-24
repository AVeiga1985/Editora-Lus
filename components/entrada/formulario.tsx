"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";

import { criarConta, entrarNaConta, type ResultadoDaEntrada } from "@/actions/entrada";
import type { ChavesDaTela } from "@/lib/i18n";
import Campo from "@/lib/ui/campo";
import CampoDoWhatsApp from "@/lib/ui/campo-whatsapp";

/**
 * Formulário de conta da entrada (E01: cadastro e login no mesmo sítio).
 *
 * O modo começa em "criar" — ou em "entrar" quando se chega de uma negação do
 * painel — e passa a "entrar" quando o servidor diz que o e-mail já tem conta:
 * a frase da experiência é "Este e-mail já tem conta. Entre com a senha." e o
 * foco vai para o campo da senha. A passagem nunca é um beco: o botão de baixo
 * troca de modo nos dois sentidos e a escolha explícita ganha à da resposta.
 *
 * A validação do browser (`required`, `type`, `pattern`, `minLength`) mostra
 * o erro sem esperar pela rede; o servidor repete a regra. O erro do
 * WhatsApp é o único que aparece sozinho, ao sair do campo, porque tem uma
 * frase própria ("Faltam dígitos…").
 */
type Props = {
  textos: ChavesDaTela;
  destino: string;
  /** O modo de arranque. Chegar de uma negação do painel abre em «entrar». */
  modoInicial?: "criar" | "entrar";
};

/**
 * Onde o foco aterra depois de uma resposta de erro: a senha quando a conta
 * já existe, senão o primeiro campo que o servidor recusou. Vive fora do
 * componente porque não depende de estado — só da resposta e do formulário.
 */
function focarNoErro(resultado: ResultadoDaEntrada, formulario: HTMLFormElement | null) {
  if (resultado.ok) return;
  // Um erro sem campo (conta expurgada, sistema, rede): o foco vai para o aviso.
  // Sem isto o anúncio (role="alert") fica a três separadores de distância do
  // campo onde a pessoa está a escrever.
  if (resultado.chave === "entrar.erro.expurgado") {
    formulario?.querySelector<HTMLElement>("[data-aviso]")?.focus();
    return;
  }
  const campo =
    resultado.chave === "entrar.erro.email.usado" ? "senha" : Object.keys(resultado.erros ?? {})[0];
  if (!campo) return;
  formulario?.querySelector<HTMLInputElement>(`input[name="${campo}"]`)?.focus();
}

export default function FormularioDeEntrada({ textos, destino, modoInicial = "criar" }: Props) {
  const t = (chave: string) => textos[chave] ?? chave;
  const router = useRouter();
  const painel = useRef<HTMLDivElement>(null);
  const botaoEsqueci = useRef<HTMLButtonElement>(null);
  const [esqueciAberto, setEsqueciAberto] = useState(false);

  const [modoEscolhido, setModoCriar] = useState<"criar" | "entrar">(modoInicial);

  const [estadoCriar, criar, criarPendente] = useActionState<ResultadoDaEntrada | null, FormData>(
    criarConta,
    null,
  );
  const [estadoEntrar, entrar, entrarPendente] = useActionState<
    ResultadoDaEntrada | null,
    FormData
  >(entrarNaConta, null);

  // "Este e-mail já tem conta" também abre o modo de entrar, mas só na mesma
  // resposta: a partir daí o modo volta a ser escolha (`modoEscolhido`) e o
  // botão de baixo — "Já tenho conta" / "Criar conta" — desfaz a passagem. Sem
  // essa saída, quem escrevia o e-mail errado ao criar ficava preso no modo de
  // entrar sem forma de voltar.
  const modoCriar =
    modoEscolhido === "criar" && estadoCriar?.ok === false && estadoCriar.chave === "entrar.erro.email.usado"
      ? false
      : modoEscolhido === "criar";

  const resultado = modoCriar ? estadoCriar : estadoEntrar;
  const pendente = Boolean(modoCriar ? criarPendente : entrarPendente);
  const formulario = useRef<HTMLFormElement>(null);

  // Foco: o primeiro campo com erro, ou a senha quando a conta já existe.
  // Uma vez por resposta — nunca por tecla. Cada ação tem o seu efeito porque
  // a resposta que muda o modo (o e-mail já tem conta) deixa de ser a ação
  // escolhida pelo utilizador: o `resultado` derivado passaria a ser nulo e o
  // foco nunca chegaria à senha.
  useEffect(() => {
    if (!estadoCriar || estadoCriar.ok) return;
    focarNoErro(estadoCriar, formulario.current);
  }, [estadoCriar]);

  useEffect(() => {
    if (!estadoEntrar || estadoEntrar.ok) return;
    focarNoErro(estadoEntrar, formulario.current);
  }, [estadoEntrar]);

  // Abrir o painel põe o foco dentro dele (é um bloco que aparece, não um
  // diálogo modal: o formulário continua por baixo, e Escape devolve ao botão).
  useEffect(() => {
    if (esqueciAberto) painel.current?.focus();
  }, [esqueciAberto]);

  // REQ-35: a conta foi criada depois da purga. A nota fica à vista no aviso
  // da resposta; a sessão já existe, por isso a tela passa a `conta-ok`.
  const expurgado =
    (estadoCriar?.ok === false && estadoCriar.chave === "entrar.erro.expurgado") ||
    (estadoEntrar?.ok === false && estadoEntrar.chave === "entrar.erro.expurgado");

  // REQ-05..08: o destino guardado é seguido, não só devolvido. Sem ele, a
  // entrada com sessão já sabe o que fazer (é a coluna `conta-ok`), por isso
  // só se navega quando há um caminho diferente de `/entrar`.
  //
  // A dependência é o **destino**, não o objeto da resposta: a mesma resposta
  // chega duas vezes sem mudar nada (a revalidação da página a seguir à ação
  // reconstrói o componente com o mesmo estado), e navegar duas vezes para o
  // mesmo sítio é um pedido a mais por cada conta criada.
  //
  // F44: ficando em `/entrar`, a coluna de conta-ok dizia «Conta criada» mesmo
  // a quem só entrou. `entrou: true` acrescenta `?entrou=1` para a frase ser
  // «Sessão iniciada». F19: no expurgo a resposta é `ok: false` com
  // `autenticado: true` — e a nota tem de viajar na URL (`?expurgado=1`),
  // porque o formulário sai de cena e quem a mostra é a coluna de conta.
  const respostaOk = modoCriar
    ? (estadoCriar?.ok ? estadoCriar : null)
    : (estadoEntrar?.ok ? estadoEntrar : null);
  const notaDoExpurgo = expurgado ? "/entrar?expurgado=1" : null;
  const paraOndeIr =
    notaDoExpurgo ??
    (respostaOk?.destino
      ? respostaOk.destino === "/entrar"
        ? respostaOk.entrou
          ? "/entrar?entrou=1"
          : null
        : respostaOk.destino
      : null);
  useEffect(() => {
    if (!paraOndeIr) return;
    router.replace(paraOndeIr);
  }, [paraOndeIr, router]);

  // F19: no expurgo a ação responde `ok: false` e `autenticado: true` — a
  // sessão está aberta, é a **nota** que falhou. A tela já passa a `conta-ok`
  // (a página lê a sessão no servidor) e a nota continua à vista; o formulário
  // sai de cena em vez de ficar com o foco num aviso por cima da conta aberta.
  const jaAutenticado =
    (estadoCriar?.ok === false && estadoCriar.autenticado === true) ||
    (estadoEntrar?.ok === false && estadoEntrar.autenticado === true);

  // O erro do campo é o que o servidor disse, e só enquanto aquele resultado
  // está na tela: um erro novo substitui o antigo, e uma resposta que o
  // servidor já aceitou não deixa `aria-invalid` preso.
  const erroDe = (campo: string) =>
    resultado && !resultado.ok && resultado.erros?.[campo]
      ? t(`entrar.erro.${campo}`)
      : undefined;

  // Um erro de campo fala por si; um erro de servidor (e-mail usado, senha
  // errada, sessão) precisa da frase própria. "Este e-mail já tem conta"
  // sobrevive à resposta seguinte, porque é ela que explica por que a tela
  // está em "Entrar na conta"; qualquer outra resposta a substitui.
  const erroDoEmailUsado =
    estadoCriar?.ok === false && estadoCriar.chave === "entrar.erro.email.usado"
      ? estadoCriar.chave
      : undefined;

  const respostaDeErro = resultado && !resultado.ok ? resultado : null;
  const temErroDeCampo = Object.keys(respostaDeErro?.erros ?? {}).length > 0;
  const chaveDoServidor =
    respostaDeErro && !temErroDeCampo ? respostaDeErro.chave : erroDoEmailUsado;

  // Já dentro da conta (expurgo): a coluna de conta-ok tomou o lugar, e a
  // nota do servidor continua a ser dita por ela (é `role="status"`).
  if (jaAutenticado) return null;

  return (
    <form
      ref={formulario}
      action={async (dados) => {
        if (modoCriar) criar(dados);
        else entrar(dados);
      }}
      className="flex flex-col gap-5"
    >
      <input type="hidden" name="destino" value={destino} />

      <fieldset className="flex min-w-0 flex-col gap-4 border-0 p-0">
        <legend className="m-label mb-2">{t(modoCriar ? "entrar.form.legenda" : "entrar.form.entrar")}</legend>

        {modoCriar ? (
          <>
            <Campo
              rotulo={t("entrar.form.nome")}
              nome="nome"
              autoComplete="given-name"
              obrigatorio
              maxLength={80}
              erro={erroDe("nome")}
              enterKeyHint="next"
            />
            <Campo
              rotulo={t("entrar.form.sobrenome")}
              nome="sobrenome"
              autoComplete="family-name"
              obrigatorio
              maxLength={120}
              erro={erroDe("sobrenome")}
              enterKeyHint="next"
            />
          </>
        ) : null}

        <Campo
          rotulo={t("entrar.form.email")}
          nome="email"
          tipo="email"
          autoComplete="email"
          obrigatorio
          erro={erroDe("email")}
          enterKeyHint="next"
        />

        {modoCriar ? (
          <CampoDoWhatsApp
            rotulo={t("entrar.form.whatsapp")}
            dica={t("entrar.form.whatsapp.nota")}
            mensagemCurto={t("entrar.erro.telefone.curto")}
            obrigatorio
            erro={erroDe("telefone")}
            enterKeyHint="next"
          />
        ) : null}

        <Campo
          rotulo={t("entrar.form.senha")}
          nome="senha"
          tipo="password"
          autoComplete={modoCriar ? "new-password" : "current-password"}
          obrigatorio
          minLength={modoCriar ? 8 : undefined}
          dica={modoCriar ? t("entrar.form.senha.nota") : undefined}
          erro={erroDe("senha")}
          enterKeyHint="send"
        />
      </fieldset>

      {/* Um só aviso vivo: a resposta do servidor, nunca por tecla. */}
      <div aria-live="polite" role="status" className="min-h-0">
        {chaveDoServidor ? <p className="m-alert m-alert--acao">{t(chaveDoServidor)}</p> : null}
      </div>

      <button type="submit" className="m-button m-button--primary" disabled={Boolean(pendente)}>
        {pendente
          ? t(modoCriar ? "entrar.form.criando" : "entrar.form.entrando")
          : t(modoCriar ? "entrar.form.criar" : "entrar.form.entrar")}
      </button>

      <p className="m-label text-center">{t("entrar.form.ou")}</p>

      <button type="button" className="m-button" disabled aria-describedby="google-indisponivel">
        {t("entrar.form.google")}
      </button>
      <p id="google-indisponivel" className="m-field__hint text-center">
        {t("entrar.form.google.indisponivel")}
      </p>

      <div className="flex flex-col gap-1 border-t border-rule pt-4">
        {/*
          O rótulo diz para onde a troca leva, e a escolha explícita ganha da
          resposta anterior: quem clica em "Criar conta" volta a criar mesmo que
          a última resposta tenha dito que o e-mail já tem conta.
        */}
        <button
          type="button"
          className="m-label inline-flex min-h-11 items-center self-start bg-transparent text-left hover:text-ink"
          onClick={() => setModoCriar(modoCriar ? "entrar" : "criar")}
        >
          {modoCriar ? t("entrar.form.jaTenho") : t("entrar.form.criar")}
        </button>
        <button
          ref={botaoEsqueci}
          type="button"
          className="m-label inline-flex min-h-11 items-center self-start bg-transparent text-left hover:text-ink"
          aria-expanded={esqueciAberto}
          aria-controls="esqueci-painel"
          onClick={() => setEsqueciAberto((aberto) => !aberto)}
        >
          {t("entrar.form.esqueci")}
        </button>
      </div>

      {expurgado ? (
        <p className="m-alert" role="alert" tabIndex={-1} data-aviso>
          {t("entrar.erro.expurgado")}
        </p>
      ) : null}

      {/*
        REQ-04: o painel informativo do desenho. Não há provedor de e-mail
        (OQ-2), por isso não se promete link nenhum: orienta quem tem pedido a
        falar com a equipe e quem não tem a criar conta, e devolve o foco ao
        botão quando fecha.
      */}
      <div
        ref={painel}
        id="esqueci-painel"
        role="region"
        aria-labelledby="esqueci-titulo"
        hidden={!esqueciAberto}
        className="m-alert"
        tabIndex={-1}
        onKeyDown={(evento) => {
          if (evento.key === "Escape") {
            setEsqueciAberto(false);
            botaoEsqueci.current?.focus();
          }
        }}
      >
        <p className="m-label" id="esqueci-titulo">
          {t("entrar.form.esqueci.titulo")}
        </p>
        <p className="mt-2">{t("entrar.form.esqueci.pedido")}</p>
        <p className="mt-2">{t("entrar.form.esqueci.semPedido")}</p>
        <button
          type="button"
          className="m-label mt-3 inline-flex min-h-11 min-w-11 items-center bg-transparent text-left hover:text-ink"
          onClick={() => {
            setEsqueciAberto(false);
            botaoEsqueci.current?.focus();
          }}
        >
          {t("entrar.form.esqueci.fechar")}
        </button>
      </div>
    </form>
  );
}
