/**
 * Domínio do briefing do autor (E02/S1).
 *
 * Define os tipos, os limites de texto e o catálogo estrutural das 22
 * perguntas fixas do blueprint. Todo texto exibido vem de `lib/i18n/{pt,en,es}.ts`
 * (INV-6, INV-7).
 */

export const TOTAL_PERGUNTAS_BRIEFING = 22;
export const LIMITE_CARACTERES_RESPOSTA = 1000;
export const LIMIAR_ALERTA_CARACTERES = 850;

export type RespostaDoBriefing = {
  pergunta_numero: number;
  texto: string;
};

export type EstadoDaRegua = "feita" | "atual" | "futura";

export type PerguntaDoBriefing = {
  numero: number;
  codigo: string;
  temExplicacao: boolean;
};

export const CATALOGO_PERGUNTAS_BRIEFING: readonly PerguntaDoBriefing[] = [
  { numero: 1, codigo: "q01", temExplicacao: false },
  { numero: 2, codigo: "q02", temExplicacao: true },
  { numero: 3, codigo: "q03", temExplicacao: true },
  { numero: 4, codigo: "q04", temExplicacao: false },
  { numero: 5, codigo: "q05", temExplicacao: false },
  { numero: 6, codigo: "q06", temExplicacao: true },
  { numero: 7, codigo: "q07", temExplicacao: false },
  { numero: 8, codigo: "q08", temExplicacao: false },
  { numero: 9, codigo: "q09", temExplicacao: false },
  { numero: 10, codigo: "q10", temExplicacao: true },
  { numero: 11, codigo: "q11", temExplicacao: true },
  { numero: 12, codigo: "q12", temExplicacao: true },
  { numero: 13, codigo: "q13", temExplicacao: true },
  { numero: 14, codigo: "q14", temExplicacao: true },
  { numero: 15, codigo: "q15", temExplicacao: true },
  { numero: 16, codigo: "q16", temExplicacao: true },
  { numero: 17, codigo: "q17", temExplicacao: true },
  { numero: 18, codigo: "q18", temExplicacao: true },
  { numero: 19, codigo: "q19", temExplicacao: true },
  { numero: 20, codigo: "q20", temExplicacao: true },
  { numero: 21, codigo: "q21", temExplicacao: true },
  { numero: 22, codigo: "q22", temExplicacao: true },
] as const;

/** Normaliza quebras de linha Windows (`\r\n`) e antigas (`\r`) para `\n`. */
export function normalizarQuebrasDeLinha(texto: string): string {
  return texto.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

/** Devolve o primeiro número de pergunta (1..22) sem resposta salva, ou 22 se todas estiverem preenchidas. */
export function primeiraPerguntaSemResposta(
  respostas: Record<number, string>,
): number {
  for (let numero = 1; numero <= TOTAL_PERGUNTAS_BRIEFING; numero += 1) {
    if (!respostas[numero] || respostas[numero].trim().length === 0) {
      return numero;
    }
  }
  return TOTAL_PERGUNTAS_BRIEFING;
}
