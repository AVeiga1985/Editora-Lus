import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockCriarCliente, mockAdminRpc, mockRevalidate } = vi.hoisted(() => ({
  mockCriarCliente: vi.fn(),
  mockAdminRpc: vi.fn(),
  mockRevalidate: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ criarClienteServidor: mockCriarCliente }));
vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({ rpc: mockAdminRpc }),
}));
vi.mock("next/cache", () => ({ revalidatePath: mockRevalidate }));

import { prepararComprovante, registarComprovante } from "@/actions/pagamento";

const UUID_USER = "00000000-0000-4000-8000-0000000000a1";
const UUID_PEDIDO = "10000000-0000-4000-8000-000000000001";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("actions/pagamento", () => {
  it("prepararComprovante recusa UUID inválido, MIME inválido e pedido cancelado", async () => {
    const inv = await prepararComprovante("bad-id", { name: "a.pdf", type: "application/pdf", size: 1024 });
    expect(inv).toEqual({ ok: false, codigo: "pedido_ausente", chave: "pedido.semPermissao" });

    const mime = await prepararComprovante(UUID_PEDIDO, { name: "a.docx", type: "application/msword", size: 1024 });
    expect(mime).toEqual({ ok: false, codigo: "comprovante.tipo", chave: "pedido.comprovante.tipo" });

    const rpc = vi.fn().mockResolvedValue({
      data: {
        id: UUID_PEDIDO,
        numero: 1,
        estado: "cancelado",
        inclui_criacao: true,
        valor_base_centavos: 14790,
        valor_total_centavos: 14790,
        pix_codigo: null,
        criado_em: "2026-12-13T12:00:00Z",
        pagamento_solicitado_em: null,
        pagamento_confirmado_em: null,
        cancelado_em: "2026-12-13T12:10:00Z",
        itens: [],
      },
      error: null,
    });
    mockCriarCliente.mockResolvedValue({
      auth: { getClaims: async () => ({ data: { claims: { sub: UUID_USER } }, error: null }) },
      rpc,
    });

    const cancelado = await prepararComprovante(UUID_PEDIDO, { name: "a.pdf", type: "application/pdf", size: 1024 });
    expect(cancelado.ok).toBe(false);
    if (!cancelado.ok) expect(cancelado.codigo).toBe("pedido_cancelado");
  });

  it("prepararComprovante pede URL assinada com upsert: false", async () => {
    const createSignedUploadUrl = vi.fn().mockResolvedValue({
      data: { token: "tok", signedUrl: "https://example.test/sign" },
      error: null,
    });
    const rpc = vi.fn().mockResolvedValue({
      data: {
        id: UUID_PEDIDO,
        numero: 1,
        estado: "pendente",
        inclui_criacao: true,
        valor_base_centavos: 14790,
        valor_total_centavos: 14790,
        pix_codigo: null,
        criado_em: "2026-12-13T12:00:00Z",
        pagamento_solicitado_em: null,
        pagamento_confirmado_em: null,
        cancelado_em: null,
        itens: [],
      },
      error: null,
    });
    mockCriarCliente.mockResolvedValue({
      auth: { getClaims: async () => ({ data: { claims: { sub: UUID_USER } }, error: null }) },
      rpc,
      storage: { from: () => ({ createSignedUploadUrl }) },
    });

    const res = await prepararComprovante(UUID_PEDIDO, { name: "a.pdf", type: "application/pdf", size: 2048 });
    expect(res.ok).toBe(true);
    expect(createSignedUploadUrl).toHaveBeenCalledWith(expect.stringContaining(`${UUID_USER}/${UUID_PEDIDO}/comprovante/`), {
      upsert: false,
    });
  });

  it("registarComprovante rejeita travessia de caminho e regista caminho válido", async () => {
    mockCriarCliente.mockResolvedValue({
      auth: { getClaims: async () => ({ data: { claims: { sub: UUID_USER } }, error: null }) },
    });

    const travessia = await registarComprovante(UUID_PEDIDO, {
      caminho: `${UUID_USER}/${UUID_PEDIDO}/comprovante/../outro.pdf`,
      type: "application/pdf",
      size: 2048,
    });
    expect(travessia).toEqual({ ok: false, codigo: "caminho_invalido", chave: "pedido.comprovante.falhou" });

    mockAdminRpc.mockResolvedValue({ data: "ok", error: null });
    const ok = await registarComprovante(UUID_PEDIDO, {
      caminho: `${UUID_USER}/${UUID_PEDIDO}/comprovante/abc.pdf`,
      type: "application/pdf",
      size: 2048,
      nome: "recibo.pdf",
    });
    expect(ok).toEqual({ ok: true, chave: "pedido.comprovante.enviado" });
    expect(mockRevalidate).toHaveBeenCalledWith(`/pedido/${UUID_PEDIDO}`);
  });
});
