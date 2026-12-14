import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockUploadToSignedUrl } = vi.hoisted(() => ({
  mockUploadToSignedUrl: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    storage: {
      from: () => ({
        uploadToSignedUrl: mockUploadToSignedUrl,
      }),
    },
  }),
}));

import { uploadToSignedUrl } from "@/lib/pedido/upload";

const CREDENCIAIS = { url: "https://example.supabase.co", chave: "anon", bucket: "comprovantes" };
const DESTINO = { caminho: "u/p/comprovante/a.pdf", token: "tok-123" };
const FICHEIRO = new File(["pdf"], "a.pdf", { type: "application/pdf" });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("uploadToSignedUrl", () => {
  it("envia com contentType explícito e devolve ok: true", async () => {
    mockUploadToSignedUrl.mockResolvedValue({ error: null });
    const res = await uploadToSignedUrl(CREDENCIAIS, DESTINO, FICHEIRO, "application/pdf");
    expect(res).toEqual({ ok: true });
    expect(mockUploadToSignedUrl).toHaveBeenCalledWith(DESTINO.caminho, DESTINO.token, FICHEIRO, {
      contentType: "application/pdf",
    });
  });

  it("devolve erro storage quando a Storage falha", async () => {
    mockUploadToSignedUrl.mockResolvedValue({ error: { message: "denied" } });
    const res = await uploadToSignedUrl(CREDENCIAIS, DESTINO, FICHEIRO, "application/pdf");
    expect(res).toEqual({ ok: false, erro: "storage" });
  });

  it("devolve erro rede quando o envio lança exceção", async () => {
    mockUploadToSignedUrl.mockRejectedValue(new Error("network"));
    const res = await uploadToSignedUrl(CREDENCIAIS, DESTINO, FICHEIRO, "application/pdf");
    expect(res).toEqual({ ok: false, erro: "rede" });
  });
});
