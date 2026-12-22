import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const rpcMock = vi.fn();
const getUserMock = vi.fn();
const signInWithPasswordMock = vi.fn();
const updateUserMock = vi.fn();
const fromSelectMaybeSingleMock = vi.fn();
const createSignedUrlMock = vi.fn();
const enviarMock = vi.fn();
const revalidatePathMock = vi.fn();
const estadoDoAdminMock = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

vi.mock("@/lib/auth/painel", () => ({
  estadoDoAdmin: (...args: unknown[]) => estadoDoAdminMock(...args),
}));

vi.mock("@/lib/n8n/dispatcher", () => ({
  enviar: (...args: unknown[]) => enviarMock(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({
    rpc: (...args: unknown[]) => rpcMock(...args),
    auth: {
      getUser: () => getUserMock(),
      signInWithPassword: (...args: unknown[]) => signInWithPasswordMock(...args),
      updateUser: (...args: unknown[]) => updateUserMock(...args),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          in: () => ({
            maybeSingle: () => fromSelectMaybeSingleMock(),
          }),
          maybeSingle: () => fromSelectMaybeSingleMock(),
        }),
      }),
    }),
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({
    storage: {
      from: () => ({
        createSignedUrl: (...args: unknown[]) => createSignedUrlMock(...args),
      }),
    },
  }),
}));

import {
  abrirArquivoEntrega,
  abrirComprovante,
  alterarSenhaProvisoria,
  confirmarPagamento,
  entregarServico,
  reenviarAviso,
  registarEntrega,
} from "./admin";

describe("actions/admin", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUserMock.mockResolvedValue({ data: { user: { id: "u-1", email: "admin@lus.pt" } } });
    estadoDoAdminMock.mockResolvedValue({ eAdmin: true, ativo: true, senhaTrocadaEm: "2026-12-19" });
  });

  it("confirmarPagamento retorna ok mesmo se enviar() lançar exceção após commit", async () => {
    rpcMock.mockResolvedValue({
      data: { ok: true, codigo: "pagamento_confirmado", estado: "confirmado", notificacao_id: "n-1" },
      error: null,
    });
    enviarMock.mockRejectedValue(new Error("rede"));

    const res = await confirmarPagamento("p-1");

    expect(res).toEqual({
      ok: true,
      codigo: "pagamento_confirmado",
      chave: "admin.confirmacao.sucesso",
      estado: "confirmado",
      aviso: "falhou",
    });
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin");
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/pedido/p-1");
  });

  it("reenviarAviso revalida /admin e /admin/pedido/[id] quando pedidoId é informado", async () => {
    rpcMock.mockResolvedValue({ data: { ok: true, codigo: "notificacao_reenvio" }, error: null });
    enviarMock.mockResolvedValue({ estado: "enviada", erro: null });

    const res = await reenviarAviso("n-1", "p-1");

    expect(res.ok).toBe(true);
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin");
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/pedido/p-1");
  });

  it("abrirComprovante bloqueia não-admin antes de gerar URL assinada", async () => {
    estadoDoAdminMock.mockResolvedValue({ eAdmin: false, ativo: false, senhaTrocadaEm: null });

    const res = await abrirComprovante("p-1");

    expect(res).toEqual({ ok: false, codigo: "nao_admin", chave: "erros.nao_admin" });
    expect(createSignedUrlMock).not.toHaveBeenCalled();
  });

  it("alterarSenhaProvisoria valida comprimento, igualdade e papel admin antes de updateUser", async () => {
    const curta = await alterarSenhaProvisoria({
      senhaAtual: "123",
      novaSenha: "curta",
      repetirSenha: "curta",
    });
    expect(curta).toEqual({ ok: false, codigo: "senha_curta", chave: "erros.senha_curta" });

    estadoDoAdminMock.mockResolvedValue({ eAdmin: false, ativo: false, senhaTrocadaEm: null });
    const naoAdmin = await alterarSenhaProvisoria({
      senhaAtual: "senha-antiga",
      novaSenha: "nova-senha-1234",
      repetirSenha: "nova-senha-1234",
    });
    expect(naoAdmin).toEqual({ ok: false, codigo: "nao_admin", chave: "erros.nao_admin" });
    expect(signInWithPasswordMock).not.toHaveBeenCalled();
    expect(updateUserMock).not.toHaveBeenCalled();
  });

  it("abrirArquivoEntrega bloqueia não-admin antes de createSignedUrl e permite admin", async () => {
    getUserMock.mockResolvedValue({ data: { user: { id: "u-1" } } });
    estadoDoAdminMock.mockResolvedValue({ eAdmin: false, ativo: false, senhaTrocadaEm: null });

    const negado = await abrirArquivoEntrega("arq-1");
    expect(negado).toEqual({ ok: false, codigo: "nao_admin", chave: "erros.nao_admin" });
    expect(createSignedUrlMock).not.toHaveBeenCalled();

    estadoDoAdminMock.mockResolvedValue({ eAdmin: true, ativo: true, senhaTrocadaEm: "2026-12-01" });
    fromSelectMaybeSingleMock.mockResolvedValue({
      data: { id: "arq-1", caminho_storage: "p-1/blueprint/v1.pdf" },
      error: null,
    });
    createSignedUrlMock.mockResolvedValue({
      data: { signedUrl: "https://storage.local/signed" },
      error: null,
    });

    const ok = await abrirArquivoEntrega("arq-1");
    expect(ok).toEqual({
      ok: true,
      codigo: "entrega_url",
      chave: "admin.upload.abrir",
      url: "https://storage.local/signed",
    });
  });

  it("registarEntrega e entregarServico chamam RPC e revalidam caminhos do painel", async () => {
    rpcMock.mockResolvedValueOnce({
      data: { ok: true, arquivo_id: "arq-1", publicado: true, estado_pedido: "aguardando_blueprint" },
      error: null,
    });

    const resReg = await registarEntrega({
      pedidoId: "p-1",
      tipo: "blueprint",
      formato: "pdf",
      caminho: "p-1/blueprint/v1.pdf",
      nomeOriginal: "v1.pdf",
      tamanhoBytes: 1000,
    });
    expect(resReg.ok).toBe(true);
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin");
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/pedido/p-1");

    rpcMock.mockResolvedValueOnce({
      data: { ok: true, estado_pedido: "concluido" },
      error: null,
    });

    const resEnt = await entregarServico("item-1", "p-1");
    expect(resEnt).toEqual({
      ok: true,
      codigo: "item_entregue_ok",
      chave: "admin.servicos.pedido_concluido",
      estado: "concluido",
    });
  });

  it("registarEntrega expõe linkToken retornado pelo RPC na publicação do livro (E04-REQ-01, E04-REQ-10)", async () => {
    rpcMock.mockResolvedValueOnce({
      data: {
        ok: true,
        arquivo_id: "arq-livro-1",
        publicado: true,
        link_token: "tok-permanente-123",
        estado_pedido: "aprovado",
      },
      error: null,
    });

    const res = await registarEntrega({
      pedidoId: "p-1",
      tipo: "livro",
      formato: "pdf",
      caminho: "p-1/livro/v1.pdf",
      nomeOriginal: "livro.pdf",
      tamanhoBytes: 4096,
    });

    expect(res).toEqual({
      ok: true,
      codigo: "arquivo_registado",
      chave: "admin.upload.sucesso_livro_publicado",
      estado: "aprovado",
      publicado: true,
      linkToken: "tok-permanente-123",
    });
  });

  it("registarEntrega devolve linkToken null quando RPC omite link_token", async () => {
    rpcMock.mockResolvedValueOnce({
      data: {
        ok: true,
        arquivo_id: "arq-bp-1",
        publicado: true,
        estado_pedido: "aguardando_aprovacao",
      },
      error: null,
    });

    const res = await registarEntrega({
      pedidoId: "p-1",
      tipo: "blueprint",
      formato: "pdf",
      caminho: "p-1/blueprint/v1.pdf",
      nomeOriginal: "blueprint.pdf",
      tamanhoBytes: 2048,
    });

    expect(res).toEqual({
      ok: true,
      codigo: "arquivo_registado",
      chave: "admin.upload.sucesso_blueprint",
      estado: "aguardando_aprovacao",
      publicado: true,
      linkToken: null,
    });
  });
});
