// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const solicitarUploadEntregaMock = vi.fn();
const registarEntregaMock = vi.fn();
const abrirArquivoEntregaMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("@/actions/admin", () => ({
  solicitarUploadEntrega: (...args: unknown[]) => solicitarUploadEntregaMock(...args),
  registarEntrega: (...args: unknown[]) => registarEntregaMock(...args),
  abrirArquivoEntrega: (...args: unknown[]) => abrirArquivoEntregaMock(...args),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

import { textos } from "@/lib/i18n";

import { UploadEntrega } from "./upload-entrega";

afterEach(cleanup);

describe("UploadEntrega", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const t = textos("pt") as Record<string, string>;

  it("recusa ficheiro maior que 50 MB mostrando peso e limite sem chamar o servidor", async () => {
    const { container } = render(
      <UploadEntrega
        pedidoId="p-1"
        estadoPedido="aguardando_blueprint"
        incluiCriacao={false}
        livroPublicadoEm={null}
        arquivos={[]}
        textos={t}
      />,
    );

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const grande = new File(["x"], "grande.pdf", { type: "application/pdf" });
    Object.defineProperty(grande, "size", { value: 51_000_000 });

    fireEvent.change(input, { target: { files: [grande] } });

    await waitFor(() => {
      const alerta = screen.getByRole("alert").textContent ?? "";
      expect(alerta).toContain("50 MB");
      expect(alerta).toContain("51.0 MB");
    });
    expect(solicitarUploadEntregaMock).not.toHaveBeenCalled();
  });

  it("recusa extensão .doc no blueprint mostrando extensões aceites", async () => {
    const { container } = render(
      <UploadEntrega
        pedidoId="p-1"
        estadoPedido="aguardando_blueprint"
        incluiCriacao={false}
        livroPublicadoEm={null}
        arquivos={[]}
        textos={t}
      />,
    );

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const doc = new File(["x"], "rascunho.doc", { type: "application/msword" });

    fireEvent.change(input, { target: { files: [doc] } });

    await waitFor(() => {
      const alerta = screen.getByRole("alert").textContent ?? "";
      expect(alerta).toContain("pdf");
    });
    expect(solicitarUploadEntregaMock).not.toHaveBeenCalled();
  });

  it("permite tentar registarEntrega com o mesmo caminho quando o PUT conclui mas o registo falha", async () => {
    solicitarUploadEntregaMock.mockResolvedValue({
      ok: true,
      caminho: "p-1/blueprint/123-abc.pdf",
      token: "tok",
      signedUrl: "https://storage.local/upload",
      formato: "pdf",
    });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    registarEntregaMock
      .mockResolvedValueOnce({ ok: false, codigo: "erro_desconhecido", chave: "erros.erro_desconhecido" })
      .mockResolvedValueOnce({ ok: true, codigo: "blueprint_publicado", chave: "admin.upload.sucesso_blueprint" });

    const { container } = render(
      <UploadEntrega
        pedidoId="p-1"
        estadoPedido="aguardando_blueprint"
        incluiCriacao={false}
        livroPublicadoEm={null}
        arquivos={[]}
        textos={t}
      />,
    );

    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const pdf = new File(["%PDF"], "blueprint.pdf", { type: "application/pdf" });
    fireEvent.change(input, { target: { files: [pdf] } });

    const retryBtn = await screen.findByRole("button", { name: t["admin.upload.tentar_registar"] });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(registarEntregaMock).toHaveBeenCalledTimes(2);
      expect(registarEntregaMock).toHaveBeenNthCalledWith(2, {
        pedidoId: "p-1",
        tipo: "blueprint",
        formato: "pdf",
        caminho: "p-1/blueprint/123-abc.pdf",
        nomeOriginal: "blueprint.pdf",
        tamanhoBytes: 4,
      });
    });

    vi.unstubAllGlobals();
  });

  it("mostra publicação no primeiro formato e mensagem de nova versão em re-upload sem link /l/", async () => {
    solicitarUploadEntregaMock.mockResolvedValue({
      ok: true,
      caminho: "p-1/livro/123-abc.pdf",
      token: "tok",
      signedUrl: "https://storage.local/upload",
      formato: "pdf",
    });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    registarEntregaMock.mockResolvedValue({
      ok: true,
      codigo: "arquivo_registado",
      chave: "admin.upload.sucesso_livro_publicado",
      publicado: true,
      linkToken: "tok-permanente-123",
    });

    const { container, rerender } = render(
      <UploadEntrega
        pedidoId="p-1"
        estadoPedido="aprovado"
        incluiCriacao={true}
        livroPublicadoEm={null}
        arquivos={[]}
        textos={t}
      />,
    );

    const inputPdf = container.querySelector('input[accept=".pdf"]') as HTMLInputElement;
    const pdf = new File(["%PDF"], "livro.pdf", { type: "application/pdf" });
    fireEvent.change(inputPdf, { target: { files: [pdf] } });

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain(t["admin.upload.sucesso_livro_publicado"]);
    });
    expect(container.querySelector('a[href^="/l/"]')).toBeNull();

    rerender(
      <UploadEntrega
        pedidoId="p-1"
        estadoPedido="aprovado"
        incluiCriacao={true}
        livroPublicadoEm="2026-12-22T12:00:00Z"
        arquivos={[]}
        textos={t}
      />,
    );

    const inputPdf2 = container.querySelector('input[accept=".pdf"]') as HTMLInputElement;
    fireEvent.change(inputPdf2, { target: { files: [pdf] } });

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain(
        t["admin.upload.sucesso_livro_nova_versao"],
      );
    });
    expect(container.querySelector('a[href^="/l/"]')).toBeNull();

    vi.unstubAllGlobals();
  });

  it("usa mensagem de nova versão em uploads consecutivos antes do refresh e preserva sucesso_blueprint", async () => {
    solicitarUploadEntregaMock.mockResolvedValue({
      ok: true,
      caminho: "p-1/livro/123-abc.pdf",
      token: "tok",
      signedUrl: "https://storage.local/upload",
      formato: "pdf",
    });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);
    registarEntregaMock.mockResolvedValue({
      ok: true,
      codigo: "arquivo_registado",
      chave: "admin.upload.sucesso_livro_publicado",
      publicado: true,
      linkToken: "tok-permanente-123",
    });

    const { container, rerender } = render(
      <UploadEntrega
        pedidoId="p-1"
        estadoPedido="aprovado"
        incluiCriacao={true}
        livroPublicadoEm={null}
        arquivos={[]}
        textos={t}
      />,
    );

    const inputPdf = container.querySelector('input[accept=".pdf"]') as HTMLInputElement;
    const pdf = new File(["%PDF"], "livro.pdf", { type: "application/pdf" });
    fireEvent.change(inputPdf, { target: { files: [pdf] } });

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain(t["admin.upload.sucesso_livro_publicado"]);
    });

    const inputEpub = container.querySelector('input[accept=".epub"]') as HTMLInputElement;
    const epub = new File(["EPUB"], "livro.epub", { type: "application/epub+zip" });
    fireEvent.change(inputEpub, { target: { files: [epub] } });

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain(
        t["admin.upload.sucesso_livro_nova_versao"],
      );
    });

    registarEntregaMock.mockResolvedValueOnce({
      ok: true,
      codigo: "arquivo_registado",
      chave: "admin.upload.sucesso_blueprint",
      publicado: true,
      linkToken: null,
    });
    rerender(
      <UploadEntrega
        pedidoId="p-1"
        estadoPedido="blueprint_pendente"
        incluiCriacao={true}
        livroPublicadoEm="2026-12-22T12:00:00Z"
        arquivos={[]}
        textos={t}
      />,
    );

    const inputBp = container.querySelector('input[accept=".pdf,application/pdf"]') as HTMLInputElement;
    fireEvent.change(inputBp, { target: { files: [pdf] } });

    await waitFor(() => {
      expect(screen.getByRole("status").textContent).toContain(t["admin.upload.sucesso_blueprint"]);
    });

    vi.unstubAllGlobals();
  });
});
