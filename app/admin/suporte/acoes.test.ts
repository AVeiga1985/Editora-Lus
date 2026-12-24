import { beforeEach, describe, expect, it, vi } from "vitest";

const rpcMock = vi.fn();
const revalidatePathMock = vi.fn();

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: vi.fn(async () => ({
    rpc: (...args: unknown[]) => rpcMock(...args),
  })),
}));

import {
  encerrarConversaAdminAction,
  marcarConversaLidaAdminAction,
  responderConversaAdminAction,
} from "./acoes";

const CONVERSA_ID = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  rpcMock.mockReset();
  revalidatePathMock.mockReset();
});

describe("acoes de suporte do admin", () => {
  it("rejeita UUID inválido antes de chamar RPC", async () => {
    const r1 = await responderConversaAdminAction("invalido", "Olá");
    const r2 = await encerrarConversaAdminAction("invalido");
    const r3 = await marcarConversaLidaAdminAction("invalido");

    expect(r1.ok).toBe(false);
    expect(r2.ok).toBe(false);
    expect(r3.ok).toBe(false);
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("rejeita texto vazio em responderConversaAdminAction", async () => {
    const res = await responderConversaAdminAction(CONVERSA_ID, "   ");
    expect(res).toEqual({
      ok: false,
      codigo: "texto_obrigatorio",
      chaveI18n: "erros.texto_obrigatorio",
    });
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it("revalida /admin layout e rotas de suporte após responder", async () => {
    rpcMock.mockResolvedValue({
      data: { ok: true, mensagem_id: "m-1", criado_em: "2026-12-24T12:00:00Z" },
      error: null,
    });

    const res = await responderConversaAdminAction(CONVERSA_ID, "Resposta do admin");
    expect(res.ok).toBe(true);
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin", "layout");
    expect(revalidatePathMock).toHaveBeenCalledWith("/admin/suporte");
    expect(revalidatePathMock).toHaveBeenCalledWith(`/admin/suporte/${CONVERSA_ID}`);
  });

  it("mapeia nao_admin em encerrarConversaAdminAction", async () => {
    rpcMock.mockResolvedValue({
      data: { ok: false, codigo: "nao_admin" },
      error: null,
    });

    const res = await encerrarConversaAdminAction(CONVERSA_ID);
    expect(res).toEqual({
      ok: false,
      codigo: "nao_admin",
      chaveI18n: "erros.nao_admin",
    });
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });
});
