/**
 * Regras do telefone brasileiro do cadastro (E01-REQ-43; campo do REQ-01/02).
 *
 * O campo mostra `+55` fixo e aceita a máscara `(11) 98765-4321`; o que se
 * grava é sempre E.164 (`+5511987654321`), que é o que o WhatsApp exige e o
 * que a coluna `app.profiles.telefone` valida.
 *
 * A mesma regra existe duas vezes — aqui, em JavaScript, para o formulário
 * responder sem rede, e em SQL, em `app.normalizar_telefone()`, que é quem
 * escreve, e é a que decide. As duas cópias não partilham testes: os casos
 * exatos estão escritos nos dois lados (`telefone.test.ts` e
 * `supabase/tests/rls.test.sql`) e é preciso mexer nos dois quando a regra
 * muda. A lista de casos é a mesma: máscara, `+55` com e sem o `+`, zero de
 * discagem com 12 dígitos, DDD 55, fixo e curto.
 */

/** Só telemóvel: DDD válido (11..99) + 9 dígitos começados por 9. */
const TELEMOVEL_BR = /^[1-9]{2}9[0-9]{8}$/;

export const PREFIXO_BR = "+55";

/** Dígitos do número nacional, sem o indicativo nem o zero de discagem. */
export function digitosDoTelefone(entrada: string): string {
  let digitos = (entrada ?? "").replace(/\D/g, "");
  // Duas entradas com 12 dígitos já educados: o zero de discagem (`011…`) e o
  // E.164 sem o mais (`5511…`). A versão SQL só retira o zero quando o texto
  // traz o `+55`; estes dois casos seguem a mesma regra, para que as cópias não
  // discordem no que os utilizadores colam de facto.
  if (digitos.length === 12 && digitos.startsWith("0")) digitos = digitos.slice(1);
  if (digitos.length === 13 && digitos.startsWith("55")) digitos = digitos.slice(2);
  return digitos;
}

/** Máscara de digitação: `(11) 98765-4321`, preenchendo à medida que se escreve. */
export function formatarTelefone(entrada: string): string {
  const digitos = digitosDoTelefone(entrada).slice(0, 11);
  if (digitos.length === 0) return "";
  if (digitos.length <= 2) return `(${digitos}`;
  const ddd = digitos.slice(0, 2);
  const resto = digitos.slice(2);
  if (resto.length <= 4) return `(${ddd}) ${resto}`;
  // O hífen só aparece quando há dígitos depois dele: escrever "(11) 98765-"
  // deixaria o cursor sem sítio para onde ir.
  if (resto.length === 5) return `(${ddd}) ${resto}`;
  return `(${ddd}) ${resto.slice(0, 5)}-${resto.slice(5)}`;
}

/** E.164 quando o número é um telemóvel brasileiro válido; `null` caso contrário. */
export function telefoneParaE164(entrada: string): string | null {
  const digitos = digitosDoTelefone(entrada);
  return TELEMOVEL_BR.test(digitos) ? `${PREFIXO_BR}${digitos}` : null;
}

/** E.164 → `(11) 98765-4321`, para o ecrã. Devolve a entrada se não casar. */
export function telefoneDoE164(e164: string | null | undefined): string {
  if (!e164) return "";
  const semPrefixo = e164.startsWith(PREFIXO_BR) ? e164.slice(PREFIXO_BR.length) : e164;
  return TELEMOVEL_BR.test(semPrefixo) ? formatarTelefone(semPrefixo) : e164;
}

/** `(11) 98765-4321` para a linha "Conta criada · e-mail · telefone · Sair". */
export function telefoneLegivel(e164: string | null | undefined): string {
  const mascarado = telefoneDoE164(e164);
  if (!mascarado.startsWith("(")) return mascarado;
  return `${PREFIXO_BR} ${mascarado}`;
}

export function telefoneValido(entrada: string): boolean {
  return telefoneParaE164(entrada) !== null;
}

/**
 * Porque o número não serve, sem decidir o texto: o catálogo escolhe a frase.
 * `curto` é o caso que a experiência nomeia — "Faltam dígitos: informe DDD e
 * número." — e `invalido` cobre o resto (fixo, DDD com zero, sem 9 inicial).
 */
export type FalhaDoTelefone = "curto" | "invalido";

export function diagnosticarTelefone(entrada: string): FalhaDoTelefone | null {
  if (telefoneValido(entrada)) return null;
  const digitos = digitosDoTelefone(entrada);
  if (digitos.length < 10) return "curto";
  return "invalido";
}
