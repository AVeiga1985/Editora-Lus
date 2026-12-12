import "server-only";

import { z } from "zod";

import { telefoneParaE164 } from "@/lib/dominio/telefone";

/**
 * Validação do cadastro (E01-REQ-43), com zod, no servidor.
 *
 * O HTML valida no browser (obrigatório, `type`, `pattern`, `minLength`) para
 * a pessoa ver o erro sem esperar pela rede; aqui a mesma regra é refeita,
 * porque um formulário nunca é fonte de confiança. O telefone sai já em
 * E.164 — a única forma que o perfil e o n8n conhecem.
 */
export const schemaDoCadastro = z.object({
  nome: z.string().trim().min(1, "nome").max(80, "nome"),
  sobrenome: z.string().trim().min(1, "sobrenome").max(120, "sobrenome"),
  email: z.email("email").max(254, "email").transform((valor) => valor.toLowerCase()),
  telefone: z
    .string()
    .trim()
    .min(1, "telefone")
    .transform((valor, contexto) => {
      const e164 = telefoneParaE164(valor);
      if (!e164) {
        contexto.addIssue({ code: "custom", message: "telefone" });
        return z.NEVER;
      }
      return e164;
    }),
  senha: z.string().min(8, "senha").max(200, "senha"),
});

export const schemaDoLogin = z.object({
  email: z.email("email").max(254, "email").transform((valor) => valor.toLowerCase()),
  senha: z.string().min(1, "senha").max(200, "senha"),
});

/** O WhatsApp como entra no perfil: a mesma regra do cadastro, E.164 à saída. */
const telefoneDoPerfil = z
  .string()
  .trim()
  .min(1, "telefone")
  .transform((valor, contexto) => {
    const e164 = telefoneParaE164(valor);
    if (!e164) {
      contexto.addIssue({ code: "custom", message: "telefone" });
      return z.NEVER;
    }
    return e164;
  });

const nomeDoPerfil = z.string().trim().min(1, "nome").max(80, "nome");
const sobrenomeDoPerfil = z.string().trim().min(1, "sobrenome").max(120, "sobrenome");

/**
 * `/completar-cadastro` (E01-REQ-45): os três campos, todos obrigatórios. O
 * e-mail não está no schema porque não viaja: vem do token, na RPC.
 */
export const schemaDoComplemento = z.object({
  nome: nomeDoPerfil,
  sobrenome: sobrenomeDoPerfil,
  telefone: telefoneDoPerfil,
});

/**
 * `/perfil` (E01-REQ-48..50): os quatro dados editáveis. A validação é a do
 * cadastro — nenhum campo aceita vazio, o WhatsApp sai em E.164 —, e a mesma
 * passa outra vez dentro da RPC, que é quem escreve.
 */
export const schemaDoPerfil = z.object({
  nome: nomeDoPerfil,
  sobrenome: sobrenomeDoPerfil,
  telefone: telefoneDoPerfil,
  idioma: z.enum(["pt", "en", "es"], "idioma"),
});

export type CamposDoCadastro = z.infer<typeof schemaDoCadastro>;
export type CamposDoLogin = z.infer<typeof schemaDoLogin>;
export type CamposDoComplemento = z.infer<typeof schemaDoComplemento>;
export type CamposDoPerfil = z.infer<typeof schemaDoPerfil>;

/** Os campos que a tela tem de marcar, na ordem do formulário. */
export function camposComErro(erro: z.ZodError): Record<string, string> {
  const porCampo: Record<string, string> = {};
  for (const problema of erro.issues) {
    const campo = String(problema.path[0] ?? "sistema");
    porCampo[campo] ??= campo;
  }
  return porCampo;
}

/** Converte o `FormData` do formulário num objeto simples. */
export function doFormulario(dados: FormData): Record<string, string> {
  const objeto: Record<string, string> = {};
  for (const [chave, valor] of dados.entries()) {
    if (typeof valor === "string") objeto[chave] = valor;
  }
  return objeto;
}

/**
 * Traduz o erro do Supabase Auth para a chave de texto que a tela mostra.
 * Só os casos que a experiência nomeia; o resto cai no erro de sistema.
 */
export function chaveDoErroDeAutenticacao(mensagem: string | undefined): string {
  const texto = (mensagem ?? "").toLowerCase();
  if (texto.includes("already registered") || texto.includes("already been registered")) {
    return "entrar.erro.email.usado";
  }
  if (texto.includes("invalid login credentials")) {
    return "entrar.erro.senha.incorreta";
  }
  if (texto.includes("email not confirmed")) {
    return "entrar.erro.email.nao.confirmado";
  }
  if (texto.includes("rate limit") || texto.includes("too many")) {
    return "entrar.erro.limite";
  }
  if (texto.includes("fetch") || texto.includes("network")) {
    return "comum.erro.rede";
  }
  return "entrar.erro.sistema";
}
