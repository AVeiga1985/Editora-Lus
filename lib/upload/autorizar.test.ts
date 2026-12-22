import { beforeEach, describe, expect, it, vi } from "vitest";

const getUserMock = vi.fn();
const maybeSingleMock = vi.fn();
const estadoDoAdminMock = vi.fn();
const createSignedUploadUrlMock = vi.fn();

vi.mock("server-only", () => ({}));

vi.mock("@/lib/auth/painel", () => ({
  estadoDoAdmin: (...args: unknown[]) => estadoDoAdminMock(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  criarClienteServidor: async () => ({
    auth: { getUser: getUserMock },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: maybeSingleMock,
        }),
      }),
    }),
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({
    storage: {
      from: () => ({
        createSignedUploadUrl: createSignedUploadUrlMock,
      }),
    },
  }),
}));

import {
  autorizarUpload,
  extrairExtensao,
  LIMITE_ENTREGA_BYTES,
} from "@/lib/upload/autorizar";

describe("lib/upload/autorizar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getUserMock.mockResolvedValue({ data: { user: { id: "admin-1" } } });
    estadoDoAdminMock.mockResolvedValue({ eAdmin: true, ativo: true });
    maybeSingleMock.mockResolvedValue({
      data: { pedido_id: "ped-1", estado: "aguardando_blueprint" },
      error: null,
    });
    createSignedUploadUrlMock.mockResolvedValue({
      data: {
        signedUrl: "https://storage.local/upload/token-123",
        token: "token-123",
      },
      error: null,
    });
  });

  it("extrai a extensão em minúsculas", () => {
    expect(extrairExtensao("Blueprint.Final.PDF")).toBe("pdf");
    expect(extrairExtensao("sem-extensao")).toBe("");
  });

  it("recusa cliente não-admin com nao_admin (E05-REQ-27)", async () => {
    estadoDoAdminMock.mockResolvedValue({ eAdmin: false, ativo: false });
    const res = await autorizarUpload({
      pedidoId: "ped-1",
      tipo: "blueprint",
      formato: "pdf",
      tamanhoBytes: 1000,
      nomeOriginal: "bp.pdf",
    });
    expect(res).toEqual({ ok: false, codigo: "nao_admin" });
    expect(createSignedUploadUrlMock).not.toHaveBeenCalled();
  });

  it("recusa extensão .doc para blueprint com extensao (E05-REQ-33)", async () => {
    const res = await autorizarUpload({
      pedidoId: "ped-1",
      tipo: "blueprint",
      formato: "doc",
      tamanhoBytes: 1000,
      nomeOriginal: "bp.doc",
    });
    expect(res).toEqual({ ok: false, codigo: "extensao" });
  });

  it("recusa ficheiro acima de 50 000 000 bytes (E05-REQ-32)", async () => {
    const res = await autorizarUpload({
      pedidoId: "ped-1",
      tipo: "blueprint",
      formato: "pdf",
      tamanhoBytes: LIMITE_ENTREGA_BYTES + 1,
      nomeOriginal: "bp.pdf",
    });
    expect(res).toEqual({ ok: false, codigo: "ficheiro_grande" });
  });

  it("recusa blueprint após aprovação com apos_aprovacao (E05-REQ-35)", async () => {
    maybeSingleMock.mockResolvedValue({
      data: { pedido_id: "ped-1", estado: "aprovado" },
      error: null,
    });
    const res = await autorizarUpload({
      pedidoId: "ped-1",
      tipo: "blueprint",
      formato: "pdf",
      tamanhoBytes: 1000,
      nomeOriginal: "bp.pdf",
    });
    expect(res).toEqual({ ok: false, codigo: "apos_aprovacao" });
  });

  it("emite URL assinada para admin em caminho {pedido_id}/{tipo}/ (E05-REQ-27)", async () => {
    const res = await autorizarUpload({
      pedidoId: "ped-1",
      tipo: "blueprint",
      formato: "pdf",
      tamanhoBytes: 2048,
      nomeOriginal: "bp.pdf",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.caminho).toMatch(/^ped-1\/blueprint\/.*\.pdf$/);
      expect(res.token).toBe("token-123");
      expect(res.signedUrl).toBe("https://storage.local/upload/token-123");
    }
  });

  it("recusa blueprint antes da confirmação do pagamento e livro quando inclui_criacao é false", async () => {
    maybeSingleMock.mockResolvedValueOnce({
      data: { pedido_id: "ped-1", estado: "em_analise", inclui_criacao: true },
      error: null,
    });
    const resBp = await autorizarUpload({
      pedidoId: "ped-1",
      tipo: "blueprint",
      formato: "pdf",
      tamanhoBytes: 1000,
      nomeOriginal: "bp.pdf",
    });
    expect(resBp).toEqual({ ok: false, codigo: "estado_invalido" });

    maybeSingleMock.mockResolvedValueOnce({
      data: { pedido_id: "ped-1", estado: "aprovado", inclui_criacao: false },
      error: null,
    });
    const resLivro = await autorizarUpload({
      pedidoId: "ped-1",
      tipo: "livro",
      formato: "pdf",
      tamanhoBytes: 1000,
      nomeOriginal: "livro.pdf",
    });
    expect(resLivro).toEqual({ ok: false, codigo: "estado_invalido" });
  });

  it("aceita pdf, epub e docx para livro em pedido aprovado com inclui_criacao (E04-REQ-01, INV-17)", async () => {
    maybeSingleMock.mockResolvedValue({
      data: { pedido_id: "ped-1", estado: "aprovado", inclui_criacao: true },
      error: null,
    });
    for (const formato of ["pdf", "epub", "docx"] as const) {
      const res = await autorizarUpload({
        pedidoId: "ped-1",
        tipo: "livro",
        formato,
        tamanhoBytes: 2048,
        nomeOriginal: `livro.${formato}`,
      });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.formato).toBe(formato);
        expect(res.caminho).toMatch(new RegExp(`^ped-1/livro/.*\\.${formato}$`));
      }
    }
  });

  it("recusa extensões inválidas (.txt, .zip) para livro com extensao (E04-REQ-09, INV-17)", async () => {
    for (const formato of ["txt", "zip"]) {
      const res = await autorizarUpload({
        pedidoId: "ped-1",
        tipo: "livro",
        formato,
        tamanhoBytes: 1000,
        nomeOriginal: `livro.${formato}`,
      });
      expect(res).toEqual({ ok: false, codigo: "extensao" });
    }
  });
});
