/**
 * O BR Code do Pix (EMV® QRCPS-MPM) — o "copia e cola" que a tela mostra.
 *
 * O código é montado **no servidor**, a partir da configuração gravada em
 * `app.configuracao`, e guardado em `app.pedidos.pix_codigo` na mesma operação
 * que cria o pedido (decisão 1 do party mode): o valor do Pix é o total
 * congelado (AD-19), e uma vez gravado já não muda, mesmo que o preço mude
 * depois.
 *
 * Estrutura de um BR Code estático (sem URL de cobrança, próprio de uma chave
 * Pix comum):
 *
 *   00 Payload Format Indicator      "01"
 *   26 Merchant Account Information  GUI "BR.GOV.BCB.PIX" + 01 chave
 *   52 Merchant Category Code        "0000"
 *   53 Transaction Currency          "986" (BRL)
 *   54 Transaction Amount            "147.90" — só dígitos e ponto
 *   58 Country Code                  "BR"
 *   59 Merchant Name                 até 25 caracteres, sem acentos
 *   60 Merchant City                 só letras ASCII; este projeto não tem cidade
 *                                    configurada e o campo é opcional (§5.2 do
 *                                    manual), por isso fica fora
 *   62 Additional Data Field         05 txid — "***" numa cobrança estática
 *   63 CRC16                         polinómio 0x1021, valor inicial 0xFFFF
 *
 * Cada campo é `ID + tamanho em 2 dígitos + valor`. O CRC cobre tudo, inclusive
 * `6304`, e não entra no comprimento do próprio campo 63.
 *
 * Este módulo é puro: não lê ambiente, não fala com a base, não usa `Intl`.
 */

/** Identificador da conta: o Banco Central do Brasil. */
const GUI_PIX = "BR.GOV.BCB.PIX";

/** Moeda do Pix é sempre o real (ISO 4217 numérico 986). */
const MOEDA_BRL = "986";

/** País do BR Code (§5.2 do manual). */
const PAIS = "BR";

/** Cidade padrão no BR Code (campo 60, obrigatório na especificação EMV/Pix). */
const CIDADE_PADRAO = "BRASIL";

/** Numa chave estática o txid é `***`: não há cobrança registada a referir. */
const TXID_ESTATICO = "***";

export type DadosBrcode = {
  /** A chave Pix, como está configurada (telefone, e-mail, CPF/CNPJ, aleatória). */
  chave: string;
  /** O nome de quem recebe (até 25 caracteres no QR; corta-se aqui). */
  nome: string;
  /** O valor em centavos, inteiro e positivo. */
  valorCentavos: number;
};

/**
 * O comprimento do campo em bytes UTF-8: o manual conta **bytes**, não letras.
 * Todos os campos passam por aqui — um só que contasse letras faria o
 * `lerBrcode` (e os bancos) perderem o fio no byte seguinte.
 */
function campoUtf8(id: string, valor: string): string {
  const len = new TextEncoder().encode(valor).length;
  if (len > 99) {
    throw new RangeError(`Campo ${id} excede 99 bytes (${len}).`);
  }
  return `${id}${String(len).padStart(2, "0")}${valor}`;
}

/**
 * Centavos → `147.90`. Sem `Intl`: a representação do Pix é fixa (duas casas,
 * ponto decimal, sem separador de milhares) e não depende do locale do servidor.
 */
export function valorDoPix(valorCentavos: number): string {
  if (!Number.isInteger(valorCentavos) || valorCentavos <= 0) {
    throw new RangeError(`Valor do Pix inválido: ${valorCentavos} centavos.`);
  }
  const inteiros = Math.floor(valorCentavos / 100);
  const centavos = String(valorCentavos % 100).padStart(2, "0");
  return `${inteiros}.${centavos}`;
}

/**
 * O nome no BR Code admite 25 caracteres e o alfabeto do manual não tem
 * acentos. Normaliza-se (`EDITORA LUS`), corta-se e nunca se deixa vazio —
 * um nome vazio produz um código que alguns bancos recusam.
 */
export function nomeDoPix(nome: string): string {
  const limpo = (nome ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase()
    .slice(0, 25)
    .trim();
  return limpo || "EDITORA LUS";
}

/** A chave também não pode entrar vazia nem com espaços à volta. */
function chaveDoPix(chave: string): string {
  const limpa = (chave ?? "").trim();
  if (!limpa) throw new RangeError("Chave Pix vazia.");
  return limpa;
}

/**
 * CRC16-CCITT (polinómio 0x1021, valor inicial 0xFFFF). É o que o campo 63
 * exige; devolve 4 dígitos hexadecimais em maiúsculas.
 */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Monta o "copia e cola" completo, CRC incluído. Puro e determinístico: os
 * mesmos dados devolvem sempre a mesma string, que é o que permite gravá-lo e
 * compará-lo num teste.
 */
export function montarBrcode(dados: DadosBrcode): string {
  // A conta é a GUI (`00`, 14 bytes) e a chave (`01`), e o campo `26` mede os
  // **bytes** do conjunto: contar letras dava 32 onde o manual pede 33, e o
  // último subcampo engolia o `5204` do campo seguinte.
  const conta = campoUtf8("00", GUI_PIX) + campoUtf8("01", chaveDoPix(dados.chave));

  const semCrc =
    "000201" +
    campoUtf8("26", conta) +
    campoUtf8("52", "0000") +
    campoUtf8("53", MOEDA_BRL) +
    campoUtf8("54", valorDoPix(dados.valorCentavos)) +
    campoUtf8("58", PAIS) +
    campoUtf8("59", nomeDoPix(dados.nome)) +
    campoUtf8("60", CIDADE_PADRAO) +
    campoUtf8("62", campoUtf8("05", TXID_ESTATICO)) +
    "6304";

  return semCrc + crc16(semCrc);
}

/**
 * Lê de volta um BR Code: devolve os campos por identificador. Serve para os
 * testes provarem a estrutura sem repetir os offsets à mão — a tela não precisa
 * dele. Um campo truncado fica de fora em vez de inventar valor.
 *
 * O `00` do payload ("01") é lido como qualquer outro campo; dentro do `26`
 * reaparece como o `00` da conta, que é a GUI do Pix. Nenhum id é saltado: um
 * id é só um par de caracteres, e um `if` a mais engolia o campo seguinte.
 */
export function lerBrcode(codigo: string): Record<string, string> {
  const campos: Record<string, string> = {};
  const bytes = new TextEncoder().encode(codigo);
  const dec = new TextDecoder();
  let i = 0;
  while (i + 4 <= bytes.length) {
    const id = dec.decode(bytes.subarray(i, i + 2));
    const tamStr = dec.decode(bytes.subarray(i + 2, i + 4));
    if (!/^\d{2}$/.test(tamStr)) break;
    const tamanho = Number(tamStr);
    if (i + 4 + tamanho > bytes.length) break;
    campos[id] = dec.decode(bytes.subarray(i + 4, i + 4 + tamanho));
    i += 4 + tamanho;
  }
  return campos;
}

/**
 * O TXT do QR é o mesmo "copia e cola"; esta função existe para a tela não
 * voltar a montar a string (e para o teste afirmar que são o mesmo texto).
 */
export function textoDoQr(dados: DadosBrcode): string {
  return montarBrcode(dados);
}
