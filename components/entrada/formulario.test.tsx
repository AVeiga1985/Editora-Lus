// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ResultadoDaEntrada } from "@/actions/entrada";

/**
 * O formulário da entrada, provado no browser simulado (jsdom).
 *
 * O que este teste cobre é o que a matriz de E01 traça para a conta:
 *   · os campos do cadastro, todos obrigatórios, na ordem do brief;
 *   · o erro de campo só existe **enquanto** o servidor o diz — `aria-invalid`,
 *     `data-error` e `aria-describedby` ligados e desligados juntos;
 *   · o foco vai para o primeiro campo inválido, ou para a senha quando o
 *     e-mail já tem conta, e o modo passa a "entrar";
 *   · o WhatsApp aplica a máscara e diz "Faltam dígitos…" ao sair do campo.
 *
 * Nada aqui fala com o Supabase: as duas Server Actions são substituídas por
 * uma resposta preparada, que é exatamente a forma que elas devolvem
 * (`{ ok:false, erros, chave }`). A escrita a sério é provada à parte, no
 * `e2e/entrada.spec.ts` e no `supabase/tests/rls.test.sql`.
 */

const resposta = vi.hoisted(() => ({
  criar: null as ResultadoDaEntrada | null,
  entrar: null as ResultadoDaEntrada | null,
  criarChamado: 0,
  entrarChamado: 0,
  navegou: [] as string[],
}));

vi.mock("@/actions/entrada", () => ({
  criarConta: async () => {
    resposta.criarChamado += 1;
    return resposta.criar;
  },
  entrarNaConta: async () => {
    resposta.entrarChamado += 1;
    return resposta.entrar;
  },
}));

// O formulário segue o destino guardado com `router.replace`; sem este mock o
// `useRouter` do Next rebenta fora do App Router. O objeto é **o mesmo** em
// todos os renders, como no Next: se a identidade mudasse, o efeito que segue
// o destino voltava a correr a cada render.
const irPara = (destino: string) => {
  resposta.navegou.push(destino);
};
const routerFalso = { replace: irPara, push: irPara, refresh: () => undefined };
vi.mock("next/navigation", () => ({
  useRouter: () => routerFalso,
}));

// O componente importa o tipo e as ações do mesmo módulo; o mock acima cobra
// o segundo. O tipo vem da aplicação e não muda com o mock.
const { default: FormularioDeEntrada } = await import("@/components/entrada/formulario");

/** Os textos que a tela recebe do catálogo, em português, sem tocá-lo. */
const TEXTOS: Record<string, string> = {
  "entrar.form.legenda": "Criar conta",
  "entrar.form.entrar.legenda": "Entrar na conta",
  "entrar.form.nome": "Nome",
  "entrar.form.sobrenome": "Sobrenome",
  "entrar.form.email": "E-mail",
  "entrar.form.whatsapp": "WhatsApp",
  "entrar.form.whatsapp.nota": "É para este número que enviamos o link do seu pedido.",
  "entrar.form.senha": "Senha",
  "entrar.form.senha.nota": "Pelo menos 8 caracteres.",
  "entrar.form.criar": "Criar conta",
  "entrar.form.criando": "Criando…",
  "entrar.form.entrar": "Entrar",
  "entrar.form.entrando": "Entrando…",
  "entrar.form.ou": "ou",
  "entrar.form.google": "Continuar com Google",
  "entrar.form.google.indisponivel": "O Google ainda não está disponível.",
  "entrar.form.jaTenho": "Já tenho conta",
  "entrar.form.esqueci": "Esqueci minha senha",
  "entrar.form.esqueci.titulo": "Recuperar o acesso",
  "entrar.form.esqueci.pedido": "Se tem um pedido em andamento, fale com a equipe.",
  "entrar.form.esqueci.semPedido": "Se não há pedido, crie uma conta nova.",
  "entrar.form.esqueci.fechar": "Fechar",
  "entrar.erro.expurgado": "Não encontramos um pedido em análise. Crie outro quando quiser.",
  "entrar.erro.nome": "Informe o nome e o sobrenome.",
  "entrar.erro.sobrenome": "Informe o sobrenome.",
  "entrar.erro.email": "Confira o e-mail: falta o formato nome@domínio.",
  "entrar.erro.email.usado": "Este e-mail já tem conta. Entre com a senha.",
  "entrar.erro.senha": "A senha precisa de pelo menos 8 caracteres.",
  "entrar.erro.senha.incorreta": "E-mail ou senha não conferem. Tente outra vez.",
  "entrar.erro.telefone": "Este número não parece um WhatsApp. Confira o DDD e o número.",
  "entrar.erro.telefone.curto": "Faltam dígitos: informe DDD e número. Exemplo: (11) 98765-4321.",
  "entrar.erro.sessao": "Sua sessão terminou. Entre outra vez.",
  "entrar.erro.sistema": "Não conseguimos criar a conta agora. Tente outra vez.",
  "comum.erro.rede": "Não conseguimos falar com o servidor. Tente outra vez.",
};

function enviar(formulario: HTMLFormElement) {
  // `fireEvent.submit` dispara o evento que o React escuta para a `action`.
  // O `requestSubmit` do jsdom passa pela validação do browser antes e não
  // chega ao handler quando um campo obrigatório está vazio — e é justamente
  // a resposta do servidor com campos vazios que estes testes preparam.
  fireEvent.submit(formulario);
}

beforeEach(() => {
  resposta.criar = null;
  resposta.entrar = null;
  resposta.criarChamado = 0;
  resposta.entrarChamado = 0;
  resposta.navegou = [];
});

afterEach(() => {
  cleanup();
});

describe("FormularioDeEntrada", () => {
  it("mostra os campos do cadastro e o destino guardado", () => {
    render(<FormularioDeEntrada textos={TEXTOS} destino="/pedido/abc" />);

    expect(screen.getByRole("textbox", { name: "Nome" })).toBeRequired();
    expect(screen.getByRole("textbox", { name: "Sobrenome" })).toBeRequired();
    expect(screen.getByRole("textbox", { name: "E-mail" })).toHaveAttribute("type", "email");
    expect(screen.getByLabelText("WhatsApp")).toHaveAttribute("autocomplete", "tel");
    expect(screen.getByLabelText("Senha")).toBeRequired();

    expect(document.querySelector<HTMLInputElement>('input[name="destino"]')?.value).toBe("/pedido/abc");
  });

  it("aplica a máscara ao WhatsApp e diz 'Faltam dígitos' ao sair do campo", async () => {
    const utilizador = userEvent.setup();
    render(<FormularioDeEntrada textos={TEXTOS} destino="" />);

    const whatsapp = screen.getByLabelText("WhatsApp");
    await utilizador.type(whatsapp, "11987654321");
    expect(whatsapp).toHaveValue("(11) 98765-4321");

    await utilizador.clear(whatsapp);
    await utilizador.type(whatsapp, "1198");
    await utilizador.tab();

    expect(screen.getByText(TEXTOS["entrar.erro.telefone.curto"] as string)).toBeInTheDocument();
    // Um número inválido não apaga os outros campos.
    expect(screen.getByRole("textbox", { name: "Nome" })).toBeInTheDocument();
  });

  it("marca e desmarca aria-invalid/data-erro com aria-describedby enquanto o servidor diz que há erro", async () => {
    resposta.criar = { ok: false, erros: { email: "email" } };

    const { container } = render(<FormularioDeEntrada textos={TEXTOS} destino="" />);
    const email = screen.getByRole("textbox", { name: "E-mail" });

    // Antes de qualquer resposta: sem estado de erro.
    expect(email).not.toHaveAttribute("aria-invalid");
    expect(container.querySelectorAll("[data-error]")).toHaveLength(0);

    enviar(container.querySelector("form") as HTMLFormElement);

    await waitFor(() => expect(email).toHaveAttribute("aria-invalid", "true"));
    expect(email).toHaveAttribute("data-error", "email");
    const descrito = email.getAttribute("aria-describedby") ?? "";
    expect(descrito).not.toBe("");
    for (const id of descrito.split(" ")) {
      expect(document.getElementById(id)).not.toBeNull();
    }
    expect(document.getElementById(descrito.split(" ").at(-1) as string)).toHaveTextContent(
      TEXTOS["entrar.erro.email"] as string,
    );

    // O servidor aceita a segunda tentativa: o estado de erro desaparece.
    resposta.criar = { ok: true, destino: "/entrar" };
    enviar(container.querySelector("form") as HTMLFormElement);

    await waitFor(() => expect(email).not.toHaveAttribute("aria-invalid"));
    expect(email).not.toHaveAttribute("data-error");
    expect(container.querySelectorAll("[data-error]")).toHaveLength(0);
    expect(screen.getByRole("textbox", { name: "E-mail" })).toBe(email);
  });

  it("leva o foco ao primeiro campo inválido", async () => {
    resposta.criar = { ok: false, erros: { nome: "nome", sobrenome: "sobrenome" } };

    const { container } = render(<FormularioDeEntrada textos={TEXTOS} destino="" />);
    enviar(container.querySelector("form") as HTMLFormElement);

    const nome = screen.getByRole("textbox", { name: "Nome" });
    await waitFor(() => expect(nome).toHaveFocus());
    expect(screen.getByRole("textbox", { name: "Sobrenome" })).toHaveAttribute("aria-invalid", "true");
  });

  it("quando o e-mail já tem conta, passa a 'Entrar na conta' e o foco vai para a senha", async () => {
    const utilizador = userEvent.setup();
    resposta.criar = { ok: false, erros: {}, chave: "entrar.erro.email.usado" };

    const { container } = render(<FormularioDeEntrada textos={TEXTOS} destino="" />);
    enviar(container.querySelector("form") as HTMLFormElement);

    const senha = screen.getByLabelText("Senha");
    await waitFor(() => expect(senha).toHaveFocus());

    // O modo vira consequência da resposta: sem nome, sem sobrenome, sem WhatsApp.
    expect(screen.queryByRole("textbox", { name: "Nome" })).toBeNull();
    expect(screen.queryByLabelText("WhatsApp")).toBeNull();
    // O aviso chega no mesmo envio que o foco, mas o render não é o relógio:
    // sob carga do vitest em paralelo, o `toHaveFocus` pode voltar antes da
    // árvore se redesenhar. O aviso é o que se espera, não o foco.
    await waitFor(() =>
      expect(screen.getByText(TEXTOS["entrar.erro.email.usado"] as string)).toBeInTheDocument(),
    );

    // A tentativa seguinte já é a entrada, e o e-mail continua escrito.
    resposta.entrar = { ok: false, erros: {}, chave: "entrar.erro.senha.incorreta" };
    await utilizador.type(senha, "segredo-longo");
    enviar(container.querySelector("form") as HTMLFormElement);

    await waitFor(() => expect(resposta.entrarChamado).toBe(1));
    await waitFor(() =>
      expect(screen.getByText(TEXTOS["entrar.erro.senha.incorreta"] as string)).toBeInTheDocument(),
    );
  });

  it("segue o destino guardado quando a conta nasce ou a sessão começa", async () => {
    const { container } = render(<FormularioDeEntrada textos={TEXTOS} destino="/pedido/abc" />);

    resposta.criar = { ok: true, destino: "/pedido/abc" };
    enviar(container.querySelector("form") as HTMLFormElement);
    await waitFor(() => expect(resposta.navegou).toEqual(["/pedido/abc"]));

    // Uma resposta sem destino para onde ir (`/entrar`, ou nenhum) não navega:
    // recarregar a própria página seria um laço.
    resposta.criar = { ok: true, destino: "/entrar" };
    enviar(container.querySelector("form") as HTMLFormElement);
    await waitFor(() => expect(resposta.criarChamado).toBe(2));
    expect(resposta.navegou).toEqual(["/pedido/abc"]);
  });

  it("o painel do 'Esqueci minha senha' abre, fecha com Escape e devolve o foco", async () => {
    const utilizador = userEvent.setup();
    render(<FormularioDeEntrada textos={TEXTOS} destino="" />);

    const botao = screen.getByRole("button", { name: TEXTOS["entrar.form.esqueci"] as string });
    const painel = document.getElementById("esqueci-painel") as HTMLElement;
    expect(botao).toHaveAttribute("aria-expanded", "false");
    // `hidden` esconde-o do ecrã e da árvore de acessibilidade sem o tirar do
    // DOM: o teste verifica o atributo, não `queryByText` (que o encontraria).
    expect(painel).toHaveAttribute("hidden");

    await utilizador.click(botao);
    expect(botao).toHaveAttribute("aria-expanded", "true");
    expect(painel).not.toHaveAttribute("hidden");
    expect(painel).toHaveTextContent(TEXTOS["entrar.form.esqueci.titulo"] as string);
    expect(painel).toHaveFocus();
    // Nunca promete link de recuperação: não há provedor de e-mail (OQ-2).
    expect(document.body.textContent).not.toMatch(/enviaremos|link de recupera/i);

    await utilizador.keyboard("{Escape}");
    expect(botao).toHaveAttribute("aria-expanded", "false");
    expect(painel).toHaveAttribute("hidden");
    expect(botao).toHaveFocus();
  });

  it("avisa quem foi expurgado antes de tentar criar a conta outra vez", async () => {
    resposta.criar = { ok: false, erros: {}, chave: "entrar.erro.expurgado" };
    const { container } = render(<FormularioDeEntrada textos={TEXTOS} destino="" />);
    enviar(container.querySelector("form") as HTMLFormElement);

    await waitFor(() => expect(document.querySelector("[data-aviso]")).not.toBeNull());
    // O aviso e o anúncio vivo dizem a mesma frase; o que interessa é o aviso
    // com foco, que é o que a pessoa ouve sem perder o sítio onde estava.
    expect(document.querySelector("[data-aviso]")).toHaveTextContent(
      TEXTOS["entrar.erro.expurgado"] as string,
    );
    expect(document.querySelector("[data-aviso]")).toHaveFocus();
  });
});
