// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

/**
 * R9/R10 (code review de 2026-12-18): no `/entrar`, o `ComposicaoLoader` é o
 * braço da **composição** — não há pedido a mostrar quando ele é montado. Por
 * isso:
 *
 *   · o `qrDados` que o `/entrar` calculava para o pendente ficava a null no
 *     caminho do loader (o `Pendente` usa outro componente, `BlocoPix` com
 *     `qr={consulta.qrDados}`) — e o `qr` era passado ao loader que não o lê;
 *   · a chave Pix real era entregue a todo o visitante com sessão, mesmo em
 *     props que nunca são desenhadas (o `PedidoCriado` só existe no browser,
 *     depois do POST, e recebe a chave depois).
 *
 * Este ficheiro lê o componente de entrada e exige que o `ComposicaoLoader` não receba a
 * chave real nem o `qr`.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

const RAIZ = path.resolve(__dirname, "..", "..", "..");
const entrada = readFileSync(path.join(RAIZ, "app/(chrome)/entrar/entrada.tsx"), "utf8");

describe("entrar — o loader da composição não recebe Pix", () => {
  it("não passa dados Pix ao ComposicaoLoader", () => {
    const [loader] = entrada.match(/<ComposicaoLoader\b[\s\S]*?\/>/) ?? [];
    expect(loader).toBeDefined();
    expect(loader).not.toContain("chavePix");
    expect(loader).not.toContain("favorecido");
    expect(loader).not.toContain("banco");
    expect(loader).not.toMatch(/\bqr\s*=/);
  });

  it("passa `consulta.qrDados` ao BlocoPix do pedido pendente", () => {
    const [blocoPix] = entrada.match(/<BlocoPix\b[\s\S]*?\/>/) ?? [];
    expect(blocoPix).toContain("qr={consulta.qrDados}");
  });
});
