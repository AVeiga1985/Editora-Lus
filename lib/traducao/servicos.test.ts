import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { traduzirServico } from "@/lib/traducao/servicos";

describe("traduzirServico", () => {
  it("devolve {} sem chamar fetch quando URL não está configurada", async () => {
    const fetchImpl = vi.fn();
    const res = await traduzirServico(
      { nome: "Capa luxo", descricao: "Capa dura" },
      { url: "", fetchImpl },
    );
    expect(res).toEqual({});
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("traduz em lote para en e es em paralelo com source pt", async () => {
    const fetchImpl = vi.fn(async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as {
        q: string[];
        source: string;
        target: string;
      };
      expect(body.source).toBe("pt");
      expect(body.q).toEqual(["Capa luxo", "Capa dura"]);
      return new Response(
        JSON.stringify({
          translatedText:
            body.target === "en"
              ? ["Luxury cover", "Hardcover"]
              : ["Portada de lujo", "Tapa dura"],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    const res = await traduzirServico(
      { nome: "Capa luxo", descricao: "Capa dura" },
      { url: "http://127.0.0.1:5000/translate", fetchImpl },
    );

    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(res).toEqual({
      en: { nome: "Luxury cover", descricao: "Hardcover" },
      es: { nome: "Portada de lujo", descricao: "Tapa dura" },
    });
  });

  it("guarda o idioma que respondeu quando o outro falha (fallback parcial)", async () => {
    const fetchImpl = vi.fn(async (_url, init) => {
      const body = JSON.parse(String(init?.body)) as { target: string };
      if (body.target === "es") {
        return new Response("erro", { status: 500 });
      }
      return new Response(
        JSON.stringify({ translatedText: ["Luxury cover", ""] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    const res = await traduzirServico(
      { nome: "Capa luxo", descricao: null },
      { url: "http://127.0.0.1:5000/translate", fetchImpl },
    );

    expect(res).toEqual({
      en: { nome: "Luxury cover", descricao: null },
    });
    expect(res.es).toBeUndefined();
  });

  it("não lança e devolve {} quando fetch rejeita", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("timeout");
    });

    const res = await traduzirServico(
      { nome: "Capa luxo", descricao: "Capa dura" },
      { url: "http://127.0.0.1:5000/translate", fetchImpl },
    );

    expect(res).toEqual({});
  });
});
