import "server-only";

import { criarClienteAdmin } from "@/lib/supabase/admin";

export type ResultadoEnvio = {
  estado: "enviada" | "falhou";
  erro: string | null;
};

type LinhaNotificacao = {
  id: string;
  pedido_id: string | null;
  evento: string;
  estado: string;
};

type LinhaOperacao = {
  pedido_id: string;
  numero: number | string;
  cliente_nome: string;
  cliente_email: string | null;
  cliente_telefone: string | null;
};

const TIMEOUT_MS = 10_000;
const HEADER_AUTH = "Header-Auth-Editora-Lus";

/**
 * Dispatcher n8n server-only (AD-11, AD-26, AD-27).
 *
 * - Envia POST JSON com payload fixo e `Header-Auth-Editora-Lus`.
 * - Timeout de 10 s; ignora o corpo da resposta.
 * - Nunca regista o header, segredo, comprovante ou respostas no log.
 */
export async function enviar(notificacaoId: string): Promise<ResultadoEnvio> {
  const admin = criarClienteAdmin();

  const { data: notifData, error: notifErro } = await admin
    .from("notificacoes" as never)
    .select("id, pedido_id, evento, estado")
    .eq("id", notificacaoId)
    .maybeSingle();

  const notif = notifData as LinhaNotificacao | null;
  if (notifErro || !notif || !notif.pedido_id) {
    return { estado: "falhou", erro: "notificacao_ausente" };
  }

  const webhookUrl = process.env.N8N_WEBHOOK_WHATSAPP_CLIENTE_CONFIRMA_PAGAMENTO;
  const headerValor = process.env.N8N_HEADER_AUTH;
  const appUrl = (process.env.APP_URL ?? "").replace(/\/+$/, "");

  // Normaliza telefone para formato E.164 (E05-REQ-64)
  function normalizarTelefone(telefone: string | null): string {
    if (!telefone) return "";
    const numeros = telefone.replace(/\D/g, "");
    if (numeros.length === 0) return "";
    if (telefone.trim().startsWith("+")) return `+${numeros}`;
    if (numeros.length === 10 || numeros.length === 11) {
      return `+55${numeros}`;
    }
    if (numeros.length === 12 || numeros.length === 13) {
      return `+${numeros}`;
    }
    return `+55${numeros}`;
  }

  if (!webhookUrl || !headerValor || !appUrl) {
    await marcarFalha(admin, notificacaoId, "webhook_nao_configurado");
    return { estado: "falhou", erro: "webhook_nao_configurado" };
  }

  const { data: pedidoData, error: pedidoErro } = await admin
    .from("pedidos_operacao" as never)
    .select("pedido_id, numero, cliente_nome, cliente_email, cliente_telefone")
    .eq("pedido_id", notif.pedido_id)
    .maybeSingle();

  const pedido = pedidoData as LinhaOperacao | null;
  if (pedidoErro || !pedido) {
    await marcarFalha(admin, notificacaoId, "pedido_ausente");
    return { estado: "falhou", erro: "pedido_ausente" };
  }

  const payload = {
    fluxo: notif.evento,
    pedido: {
      id: pedido.pedido_id,
      numero: Number(pedido.numero),
    },
    cliente: {
      nome: pedido.cliente_nome,
      email: pedido.cliente_email ?? "",
      telefone: normalizarTelefone(pedido.cliente_telefone),
    },
    link: `${appUrl}/pedido/${pedido.numero}`,
  };

  try {
    const resposta = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        [HEADER_AUTH]: headerValor,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (resposta.ok) {
      const { error: updErr } = await admin
        .from("notificacoes" as never)
        .update({
          estado: "enviada",
          enviada_em: new Date().toISOString(),
          atualizada_em: new Date().toISOString(),
          erro: null,
        } as never)
        .eq("id", notificacaoId);

      if (updErr) {
        return { estado: "falhou", erro: "erro_banco" };
      }

      return { estado: "enviada", erro: null };
    }

    const codigoErro = resposta.status >= 500 ? "webhook_5xx" : "webhook_4xx";
    await marcarFalha(admin, notificacaoId, codigoErro);
    return { estado: "falhou", erro: codigoErro };
  } catch (erro) {
    const isTimeout =
      erro instanceof Error && (erro.name === "TimeoutError" || erro.name === "AbortError");
    const codigoErro = isTimeout ? "webhook_timeout" : "webhook_rede";
    await marcarFalha(admin, notificacaoId, codigoErro);
    return { estado: "falhou", erro: codigoErro };
  }
}

async function marcarFalha(
  admin: ReturnType<typeof criarClienteAdmin>,
  notificacaoId: string,
  codigoErro: string,
) {
  await admin
    .from("notificacoes" as never)
    .update({
      estado: "falhou",
      atualizada_em: new Date().toISOString(),
      erro: codigoErro,
    } as never)
    .eq("id", notificacaoId);
}
