import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const redirectMock = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
const revalidatePathMock = vi.fn();
const contaEstaExpurgadaMock = vi.fn();
const signUpMock = vi.fn();
const signInWithPasswordMock = vi.fn();
const signOutMock = vi.fn();
const rpcMock = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

vi.mock("@/lib/supabase/admin", () => ({
  contaEstaExpurgada: (...args: unknown[]) => contaEstaExpurgadaMock(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({
    auth: {
      signUp: (...args: unknown[]) => signUpMock(...args),
      signInWithPassword: (...args: unknown[]) => signInWithPasswordMock(...args),
      signOut: () => signOutMock(),
    },
    rpc: (...args: unknown[]) => rpcMock(...args),
  }),
}));

import { criarConta, entrarNaConta, sairDaConta } from "./entrada";

function formCadastro() {
  const fd = new FormData();
  fd.set("nome", "Maria");
  fd.set("sobrenome", "Silva");
  fd.set("email", "maria@exemplo.com");
  fd.set("telefone", "(11) 98765-4321");
  fd.set("senha", "segredo123");
  return fd;
}

function formLogin(destino?: string) {
  const fd = new FormData();
  fd.set("email", "maria@exemplo.com");
  fd.set("senha", "segredo123");
  if (destino) fd.set("destino", destino);
  return fd;
}

/** A resposta do `signUp` para uma conta nova (GoTrue, confirmação desligada). */
const CONTA_NOVA = {
  data: { session: { user: { id: "u-1" } }, user: { id: "u-1", identities: [{ id: "i-1" }] } },
  error: null,
};

/** A resposta do `signUp` para um e-mail já registado: sem sessão, sem identidades. */
const CONTA_JA_EXISTE = {
  data: { session: null, user: { id: "u-0", identities: [] } },
  error: null,
};

describe("actions/entrada", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("criarConta devolve entrar.erro.expurgado quando a conta foi expurgada (E01-REQ-35)", async () => {
    contaEstaExpurgadaMock.mockResolvedValueOnce(true);
    signUpMock.mockResolvedValueOnce(CONTA_NOVA);
    rpcMock.mockResolvedValueOnce({ data: { ok: true }, error: null });

    const res = await criarConta(null, formCadastro());
    // F19: `autenticado` diz que a sessão já abriu — é a nota que falhou, não
    // a entrada. Sem ele, o formulário ficava por cima da conta aberta.
    expect(res).toEqual({
      ok: false,
      erros: {},
      chave: "entrar.erro.expurgado",
      destino: "/entrar",
      autenticado: true,
    });
  });

  it("criarConta faz signOut se perfil_completar falhar", async () => {
    contaEstaExpurgadaMock.mockResolvedValueOnce(false);
    signUpMock.mockResolvedValueOnce(CONTA_NOVA);
    rpcMock.mockResolvedValueOnce({ data: null, error: { message: "db error" } });

    const res = await criarConta(null, formCadastro());
    expect(res).toEqual({ ok: false, erros: {}, chave: "entrar.erro.sistema" });
    expect(signOutMock).toHaveBeenCalled();
  });

  // F11: o GoTrue devolve `identities: []` para um e-mail já registado, sem
  // erro e sem sessão. Lido como «falta confirmar», quem já tinha conta ouvia
  // que precisava de abrir o e-mail — e nunca via a passagem para «entrar».
  it("criarConta com e-mail já registado responde entrar.erro.email.usado", async () => {
    contaEstaExpurgadaMock.mockResolvedValueOnce(false);
    signUpMock.mockResolvedValueOnce(CONTA_JA_EXISTE);

    const res = await criarConta(null, formCadastro());
    expect(res).toEqual({ ok: false, erros: {}, chave: "entrar.erro.email.usado" });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("criarConta sem sessão e com identidades responde e-mail por confirmar", async () => {
    contaEstaExpurgadaMock.mockResolvedValueOnce(false);
    signUpMock.mockResolvedValueOnce({
      data: { session: null, user: { id: "u-2", identities: [{ id: "i-2" }] } },
      error: null,
    });

    const res = await criarConta(null, formCadastro());
    expect(res).toEqual({ ok: false, erros: {}, chave: "entrar.erro.email.nao.confirmado" });
  });

  it("entrarNaConta revalida layout e devolve destino válido", async () => {
    signInWithPasswordMock.mockResolvedValueOnce({ error: null });

    const res = await entrarNaConta(null, formLogin("/pedido/123"));
    // F44: `entrou` distingue «Sessão iniciada» de «Conta criada» na coluna.
    expect(res).toEqual({ ok: true, destino: "/pedido/123", entrou: true });
    expect(revalidatePathMock).toHaveBeenCalledWith("/", "layout");
  });

  it("sairDaConta encerra sessão e redireciona para /entrar (E01-REQ-09)", async () => {
    signOutMock.mockResolvedValueOnce({ error: null });

    await expect(sairDaConta()).rejects.toThrow("REDIRECT:/entrar");
    expect(signOutMock).toHaveBeenCalled();
    expect(revalidatePathMock).toHaveBeenCalledWith("/", "layout");
  });

  // F40: um `signOut` falhado deixa os cookies. Redirecionar para `/entrar` a
  // fingir que saiu reabria a sessão na visita seguinte.
  it("sairDaConta com erro não redireciona e diz que falhou", async () => {
    signOutMock.mockResolvedValueOnce({ error: { message: "network down" } });

    await expect(sairDaConta()).resolves.toEqual({ ok: false });
    expect(redirectMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });
});
