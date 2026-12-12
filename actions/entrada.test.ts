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

describe("actions/entrada", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("criarConta devolve entrar.erro.expurgado quando a conta foi expurgada (E01-REQ-35)", async () => {
    contaEstaExpurgadaMock.mockResolvedValueOnce(true);
    signUpMock.mockResolvedValueOnce({ data: { session: { user: { id: "u-1" } } }, error: null });
    rpcMock.mockResolvedValueOnce({ data: { ok: true }, error: null });

    const res = await criarConta(null, formCadastro());
    expect(res).toEqual({
      ok: false,
      erros: {},
      chave: "entrar.erro.expurgado",
      destino: "/entrar",
    });
  });

  it("criarConta faz signOut se perfil_completar falhar", async () => {
    contaEstaExpurgadaMock.mockResolvedValueOnce(false);
    signUpMock.mockResolvedValueOnce({ data: { session: { user: { id: "u-1" } } }, error: null });
    rpcMock.mockResolvedValueOnce({ data: null, error: { message: "db error" } });

    const res = await criarConta(null, formCadastro());
    expect(res).toEqual({ ok: false, erros: {}, chave: "entrar.erro.sistema" });
    expect(signOutMock).toHaveBeenCalled();
  });

  it("entrarNaConta revalida layout e devolve destino válido", async () => {
    signInWithPasswordMock.mockResolvedValueOnce({ error: null });
    const fd = new FormData();
    fd.set("email", "maria@exemplo.com");
    fd.set("senha", "segredo123");
    fd.set("destino", "/pedido/123");

    const res = await entrarNaConta(null, fd);
    expect(res).toEqual({ ok: true, destino: "/pedido/123" });
    expect(revalidatePathMock).toHaveBeenCalledWith("/", "layout");
  });

  it("sairDaConta encerra sessão e redireciona para /entrar (E01-REQ-09)", async () => {
    await expect(sairDaConta()).rejects.toThrow("REDIRECT:/entrar");
    expect(signOutMock).toHaveBeenCalled();
    expect(revalidatePathMock).toHaveBeenCalledWith("/", "layout");
  });
});
