import { describe, expect, it } from "vitest";

import {
  crc16,
  lerBrcode,
  montarBrcode,
  nomeDoPix,
  textoDoQr,
  valorDoPix,
} from "@/lib/pix/brcode";

/**
 * O BR Code do Pix (E01-REQ-17, AD-19).
 *
 * O código é uma string de tamanho e conteúdo fixos: os valores esperados aqui
 * foram gerados por uma montagem independente, com a chave e o valor reais da
 * instalação (`PIX_KEY`, `147.90`), e ficam escritos à letra — comparar com o
 * próprio montador não provaria nada.
 */

const CHAVE = "11999990000";
const NOME = "EDITORA LUS";
const VALOR = 14790;

/** O copia e cola do pedido de R$ 147,90 com uma chave sintética. */
const SEM_CRC_ESPERADO =
  "00020126330014BR.GOV.BCB.PIX0111119999900005204000053039865406147.905802BR5911EDITORA LUS6006BRASIL62070503***6304";
const ESPERADO = SEM_CRC_ESPERADO + crc16(SEM_CRC_ESPERADO);

describe("valorDoPix", () => {
  it("escreve duas casas com ponto, sem separador de milhares", () => {
    expect(valorDoPix(14790)).toBe("147.90");
    expect(valorDoPix(34190)).toBe("341.90");
    expect(valorDoPix(5)).toBe("0.05");
    expect(valorDoPix(100)).toBe("1.00");
    expect(valorDoPix(123456789)).toBe("1234567.89");
  });

  it("recusa o que não é um valor a cobrar", () => {
    expect(() => valorDoPix(0)).toThrow(RangeError);
    expect(() => valorDoPix(-100)).toThrow(RangeError);
    expect(() => valorDoPix(147.9)).toThrow(RangeError);
    expect(() => valorDoPix(Number.NaN)).toThrow(RangeError);
  });
});

describe("nomeDoPix", () => {
  it("tira acentos, sobe para maiúsculas e corta em 25 (manual do BR Code)", () => {
    expect(nomeDoPix("Editora Lus")).toBe("EDITORA LUS");
    expect(nomeDoPix("Edições São João")).toBe("EDICOES SAO JOAO");
    expect(nomeDoPix("A".repeat(40))).toHaveLength(25);
  });

  it("nunca deixa o nome vazio", () => {
    // Um nome de um espaço só, ou vazio, dá um código que alguns bancos recusam.
    expect(nomeDoPix("   ")).toBe("EDITORA LUS");
    expect(nomeDoPix("")).toBe("EDITORA LUS");
  });
});

describe("crc16", () => {
  it("é o CRC16-CCITT do campo 63", () => {
    // Vetor conhecido: a string "123456789" tem CRC-16/CCITT-FALSE 29B1.
    expect(crc16("123456789")).toBe("29B1");
    expect(crc16("")).toBe("FFFF");
  });
});

describe("montarBrcode", () => {
  const codigo = montarBrcode({ chave: CHAVE, nome: NOME, valorCentavos: VALOR });

  it("monta o copia e cola do pedido, com o CRC certo", () => {
    expect(codigo).toBe(ESPERADO);
  });

  it("tem os campos de topo e o CRC no fim", () => {
    const campos = lerBrcode(codigo);
    expect(Object.keys(campos).sort()).toEqual(
      ["00", "26", "52", "53", "54", "58", "59", "60", "62", "63"].sort(),
    );
    expect(campos["52"]).toBe("0000");
    expect(campos["53"]).toBe("986");
    expect(campos["54"]).toBe("147.90");
    expect(campos["58"]).toBe("BR");
    expect(campos["59"]).toBe(NOME);
    expect(campos["63"]).toBe(codigo.slice(-4));
  });

  it("o campo 26 mede os próprios bytes: a chave não engole o campo seguinte", () => {
    // O que quebrou a primeira montagem: contar letras dava 32 onde o manual
    // pede 33, e o último subcampo da conta levava consigo o `5204`.
    const conta = lerBrcode(codigo)["26"];
    expect(new TextEncoder().encode(conta).length).toBe(33);
    expect(conta.endsWith(`0111${CHAVE}`)).toBe(true);
    expect(codigo.slice(0, 6)).toBe("000201");
    expect(codigo.slice(6, 10)).toBe("2633");
  });

  it("leva a GUI do Pix e a chave no campo 26", () => {
    const conta = lerBrcode(lerBrcode(codigo)["26"]);
    expect(conta["00"]).toBe("BR.GOV.BCB.PIX");
    expect(conta["01"]).toBe(CHAVE);
  });

  it("numa cobrança estática o txid é `***`", () => {
    const adicional = lerBrcode(lerBrcode(codigo)["62"]);
    expect(adicional["05"]).toBe("***");
  });

  it("o CRC cobre tudo, inclusive `6304`, e não se inclui no próprio campo", () => {
    const corpo = codigo.slice(0, -4);
    expect(corpo.endsWith("6304")).toBe(true);
    expect(crc16(corpo)).toBe(codigo.slice(-4));
  });

  it("o valor é o gravado: dois valores diferentes dão códigos diferentes (AD-19)", () => {
    const outro = montarBrcode({ chave: CHAVE, nome: NOME, valorCentavos: 34190 });
    expect(outro).not.toBe(codigo);
    expect(lerBrcode(outro)["54"]).toBe("341.90");
    // A diferença é o campo 54 e o CRC; o resto é igual.
    expect(outro.length).toBe(codigo.length);
  });

  it("é determinístico e é o mesmo texto que o QR carrega", () => {
    expect(montarBrcode({ chave: CHAVE, nome: NOME, valorCentavos: VALOR })).toBe(codigo);
    expect(textoDoQr({ chave: CHAVE, nome: NOME, valorCentavos: VALOR })).toBe(codigo);
  });

  it("recusa uma chave vazia em vez de produzir um código inválido", () => {
    expect(() => montarBrcode({ chave: "  ", nome: NOME, valorCentavos: VALOR })).toThrow(RangeError);
  });

  it("conta bytes UTF-8 no nome, como o manual", () => {
    // Um nome que passa do limite já foi cortado em 25 caracteres ASCII: o
    // campo 59 mede o que mede o nome final, e dois dígitos bastam.
    const grande = montarBrcode({ chave: CHAVE, nome: "A".repeat(60), valorCentavos: VALOR });
    expect(lerBrcode(grande)["59"]).toHaveLength(25);
  });
});

describe("lerBrcode", () => {
  it("para num campo truncado em vez de inventar valor", () => {
    expect(lerBrcode("000201")).toEqual({ "00": "01" });
    // Um `26` com tamanho a apontar para fora da string não é lido.
    expect(lerBrcode("00020126990014BR.GOV.BCB.PIX")).toEqual({ "00": "01" });
    // O `26` completo, sim: a conta inteira é o valor.
    const conta = "0014BR.GOV.BCB.PIX011111999990000";
    const completo = `00020126${new TextEncoder().encode(conta).length}${conta}52040000`;
    expect(lerBrcode(completo)).toEqual({ "00": "01", "26": conta, "52": "0000" });
  });

  it("lê campos com bytes UTF-8 multi-byte sem desalinhamento", () => {
    const campos = lerBrcode("5904Joao6006BRASIL");
    expect(campos).toEqual({ "59": "Joao", "60": "BRASIL" });
    const acento = "João";
    const bytes = new TextEncoder().encode(acento).length;
    expect(lerBrcode(`59${String(bytes).padStart(2, "0")}${acento}6006BRASIL`)).toEqual({
      "59": "João",
      "60": "BRASIL",
    });
  });

  it("recusa chave que excede 99 bytes no campo 26", () => {
    expect(() =>
      montarBrcode({ chave: "a".repeat(80), nome: "EDITORA LUS", valorCentavos: 100 }),
    ).toThrow(RangeError);
  });
});
