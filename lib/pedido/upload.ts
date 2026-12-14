import { createClient } from "@supabase/supabase-js";

import type { FormatoDoComprovante } from "@/lib/dominio/pedido";

/**
 * O envio do comprovante direto para o Storage (REQ-52), feito no cliente.
 *
 * O ficheiro não passa pelo servidor do Next: o browser cria a sessão do
 * Supabase com a chave publishable que recebeu como prop e envia para a URL
 * assinada que a Server Action pediu. As políticas de `storage.objects`
 * ("comprovantes: dono anexa antes do pagamento") é que decidem se aquele
 * `<uid>/<pedido_id>/comprovante/…` pode ser escrito.
 *
 * O `contentType` vai explícito: sem ele o Storage grava
 * `application/octet-stream` e o comprovante deixa de se poder ver no browser.
 */

export type CredenciaisDoStorage = { url: string; chave: string; bucket: string };

export type DestinoAssinado = {
  /** O caminho **dentro** do bucket (`<uid>/<pedido>/comprovante/….pdf`). */
  caminho: string;
  /** O token da URL assinada do upload. */
  token: string;
};

export type EnvioDoComprovante = {
  ok: true;
} | { ok: false; erro: "rede" | "sessao" | "storage" };

export async function uploadToSignedUrl(
  credenciais: CredenciaisDoStorage,
  destino: DestinoAssinado,
  ficheiro: File,
  formato: FormatoDoComprovante,
): Promise<EnvioDoComprovante> {
  try {
    const supabase = createClient(credenciais.url, credenciais.chave, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { error } = await supabase.storage
      .from(credenciais.bucket)
      .uploadToSignedUrl(destino.caminho, destino.token, ficheiro, {
        contentType: formato,
      });
    if (error) return { ok: false, erro: "storage" };
    return { ok: true };
  } catch {
    return { ok: false, erro: "rede" };
  }
}
