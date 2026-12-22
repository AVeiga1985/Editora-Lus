import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRpc = vi.fn();
const mockRevalidatePath = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({ rpc: mockRpc }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

import {
  aprovarBlueprint,
  enviarRevisaoBlueprint,
  publicarBlueprintMarkdown,
} from "./blueprint";

const PEDIDO_ID = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  mockRpc.mockReset();
  mockRevalidatePath.mockReset();
});

describe("actions/blueprint", () => {
  it("publicarBlueprintMarkdown recusa conteúdo vazio sem chamar RPC", async () => {
    const res = await publicarBlueprintMarkdown(PEDIDO_ID, "   ");
    expect(res).toEqual({
      ok: false,
      codigo: "comentario_invalido",
      chave: "erros.comentario_invalido",
    });
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("publicarBlueprintMarkdown revalida caminhos no sucesso", async () => {
    mockRpc.mockResolvedValue({ data: { ok: true, versao: 1 }, error: null });
    const res = await publicarBlueprintMarkdown(PEDIDO_ID, "# Blueprint");
    expect(res.ok).toBe(true);
    expect(mockRevalidatePath).toHaveBeenCalledWith(`/pedido/${PEDIDO_ID}`);
    expect(mockRevalidatePath).toHaveBeenCalledWith(`/admin/pedido/${PEDIDO_ID}`);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/admin");
  });

  it("enviarRevisaoBlueprint recusa ausência de comentário geral e anotações", async () => {
    const res = await enviarRevisaoBlueprint(PEDIDO_ID, "   ", []);
    expect(res).toEqual({
      ok: false,
      codigo: "comentario_invalido",
      chave: "erros.comentario_invalido",
    });
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("enviarRevisaoBlueprint recusa offset_fim <= offset_inicio", async () => {
    const res = await enviarRevisaoBlueprint(PEDIDO_ID, null, [
      {
        bloco_indice: 0,
        trecho: "Cap 1",
        offset_inicio: 5,
        offset_fim: 5,
        comentario: "Ajustar",
      },
    ]);
    expect(res.ok).toBe(false);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("enviarRevisaoBlueprint repassa codigo e chave_i18n da RPC", async () => {
    mockRpc.mockResolvedValue({
      data: {
        ok: false,
        codigo: "revisoes_esgotadas",
        chave_i18n: "erros.revisoes_esgotadas",
      },
      error: null,
    });
    const res = await enviarRevisaoBlueprint(PEDIDO_ID, "Ajustar tudo", []);
    expect(res).toEqual({
      ok: false,
      codigo: "revisoes_esgotadas",
      chave: "erros.revisoes_esgotadas",
    });
  });

  it("aprovarBlueprint recusa UUID inválido e revalida no sucesso", async () => {
    const invalido = await aprovarBlueprint("nao-e-uuid");
    expect(invalido).toEqual({
      ok: false,
      codigo: "estado_invalido",
      chave: "erros.estado_invalido",
    });
    expect(mockRpc).not.toHaveBeenCalled();

    mockRpc.mockResolvedValue({ data: { ok: true }, error: null });
    const ok = await aprovarBlueprint(PEDIDO_ID);
    expect(ok.ok).toBe(true);
    expect(mockRevalidatePath).toHaveBeenCalledWith(`/pedido/${PEDIDO_ID}`);
  });
});
