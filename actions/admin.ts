"use server";

import { revalidatePath } from "next/cache";

import { estadoDoAdmin } from "@/lib/auth/painel";
import { chaveDeErro } from "@/lib/dominio/erros";
import { enviar } from "@/lib/n8n/dispatcher";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";
import {
  autorizarUpload,
  type FormatoEntrega,
  type TipoEntrega,
} from "@/lib/upload/autorizar";

export type ResultadoAcao =
  | {
      ok: true;
      codigo: string;
      chave: string;
      estado?: string;
      aviso?: "enviada" | "falhou" | null;
      url?: string;
    }
  | {
      ok: false;
      codigo: string;
      chave: string;
    };

export async function confirmarPagamento(pedidoId: string): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "pedido_confirmar_pagamento",
    { p_pedido_id: pedidoId } as never,
  );

  if (error || !data) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as {
    ok?: boolean;
    codigo?: string;
    estado?: string;
    notificacao_id?: string | null;
  };

  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  let aviso: "enviada" | "falhou" | null = null;
  if (resposta.notificacao_id) {
    try {
      const envio = await enviar(resposta.notificacao_id);
      aviso = envio.estado;
    } catch {
      aviso = "falhou";
    }
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/pedido/${pedidoId}`);

  return {
    ok: true,
    codigo: resposta.codigo ?? "pagamento_confirmado",
    chave: "admin.confirmacao.sucesso",
    estado: resposta.estado ?? "confirmado",
    aviso,
  };
}

export async function reenviarAviso(
  notificacaoId: string,
  pedidoId?: string,
): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "notificacao_reenviar",
    { p_notificacao_id: notificacaoId } as never,
  );

  if (error || !data) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as { ok?: boolean; codigo?: string };
  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  const envio = await enviar(notificacaoId);
  revalidatePath("/admin");
  if (pedidoId) {
    revalidatePath(`/admin/pedido/${pedidoId}`);
  }

  return {
    ok: true,
    codigo: resposta.codigo ?? "notificacao_reenvio",
    chave:
      envio.estado === "enviada"
        ? "admin.notificacao.enviado"
        : "admin.notificacao.falhou",
    aviso: envio.estado,
  };
}

export async function abrirComprovante(pedidoId: string): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data: usuarioData } = await supabase.auth.getUser();
  const estado = await estadoDoAdmin(usuarioData.user?.id);
  if (!estado.eAdmin || !estado.ativo) {
    return {
      ok: false,
      codigo: "nao_admin",
      chave: chaveDeErro("nao_admin"),
    };
  }

  const { data, error } = await supabase
    .from("pedidos_operacao" as never)
    .select("comprovante_caminho")
    .eq("pedido_id", pedidoId)
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      codigo: "comprovante_ausente",
      chave: chaveDeErro("comprovante_ausente"),
    };
  }

  const caminho = (data as { comprovante_caminho: string | null }).comprovante_caminho;
  if (!caminho) {
    return {
      ok: false,
      codigo: "comprovante_ausente",
      chave: chaveDeErro("comprovante_ausente"),
    };
  }

  const admin = criarClienteAdmin();
  const { data: assinado, error: erroAssinado } = await admin.storage
    .from("comprovantes")
    .createSignedUrl(caminho, 300);

  if (erroAssinado || !assinado?.signedUrl) {
    return {
      ok: false,
      codigo: "comprovante_falhou",
      chave: chaveDeErro("comprovante_falhou"),
    };
  }

  return {
    ok: true,
    codigo: "comprovante_url",
    chave: "admin.comprovante.abrir",
    url: assinado.signedUrl,
  };
}

export async function alterarSenhaProvisoria(entrada: {
  senhaAtual: string;
  novaSenha: string;
  repetirSenha: string;
}): Promise<ResultadoAcao> {
  const { senhaAtual, novaSenha, repetirSenha } = entrada;

  if (!novaSenha || novaSenha.length < 10) {
    return {
      ok: false,
      codigo: "senha_curta",
      chave: chaveDeErro("senha_curta"),
    };
  }

  if (novaSenha !== repetirSenha) {
    return {
      ok: false,
      codigo: "senha_diferente",
      chave: chaveDeErro("senha_diferente"),
    };
  }

  const supabase = await criarClienteServidor();
  const { data: usuarioData } = await supabase.auth.getUser();
  const email = usuarioData.user?.email;
  const userId = usuarioData.user?.id;

  if (!email || !userId) {
    return {
      ok: false,
      codigo: "nao_admin",
      chave: chaveDeErro("nao_admin"),
    };
  }

  const estado = await estadoDoAdmin(userId);
  if (!estado.eAdmin || !estado.ativo) {
    return {
      ok: false,
      codigo: "nao_admin",
      chave: chaveDeErro("nao_admin"),
    };
  }

  // Reautentica a senha atual antes de updateUser (E05-REQ-40/41).
  const { error: erroReauth } = await supabase.auth.signInWithPassword({
    email,
    password: senhaAtual,
  });

  if (erroReauth) {
    return {
      ok: false,
      codigo: "senha_atual_invalida",
      chave: chaveDeErro("senha_atual_invalida"),
    };
  }

  const { error: erroUpdate } = await supabase.auth.updateUser({ password: novaSenha });
  if (erroUpdate) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc("senha_alterada");
  if (rpcError || !rpcData) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = rpcData as { ok?: boolean; codigo?: string };
  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  revalidatePath("/admin");
  return {
    ok: true,
    codigo: "senha_alterada",
    chave: "admin.primeiro_acesso.sucesso",
  };
}

export type ResultadoAutorizarUpload =
  | {
      ok: true;
      caminho: string;
      token: string;
      signedUrl: string;
      formato: FormatoEntrega;
    }
  | {
      ok: false;
      codigo: string;
      chave: string;
    };

export async function solicitarUploadEntrega(entrada: {
  pedidoId: string;
  tipo: TipoEntrega;
  formato: string;
  tamanhoBytes: number;
  nomeOriginal: string;
}): Promise<ResultadoAutorizarUpload> {
  const res = await autorizarUpload(entrada);
  if (!res.ok) {
    return { ok: false, codigo: res.codigo, chave: chaveDeErro(res.codigo) };
  }
  return res;
}

export async function registarEntrega(entrada: {
  pedidoId: string;
  tipo: TipoEntrega;
  formato: FormatoEntrega;
  caminho: string;
  nomeOriginal: string;
  tamanhoBytes: number;
}): Promise<ResultadoAcao & { publicado?: boolean }> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "arquivo_registar",
    {
      p_pedido_id: entrada.pedidoId,
      p_tipo: entrada.tipo,
      p_formato: entrada.formato,
      p_caminho: entrada.caminho,
      p_nome_original: entrada.nomeOriginal,
      p_tamanho_bytes: entrada.tamanhoBytes,
    } as never,
  );

  if (error || !data) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as {
    ok?: boolean;
    codigo?: string;
    publicado?: boolean;
    estado_pedido?: string;
  };

  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/pedido/${entrada.pedidoId}`);

  return {
    ok: true,
    codigo: "arquivo_registado",
    chave:
      entrada.tipo === "blueprint"
        ? "admin.upload.sucesso_blueprint"
        : resposta.publicado
          ? "admin.upload.sucesso_livro_publicado"
          : "admin.upload.sucesso_livro_formato",
    estado: resposta.estado_pedido,
    publicado: Boolean(resposta.publicado),
  };
}

export async function abrirArquivoEntrega(arquivoId: string): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data: usuarioData } = await supabase.auth.getUser();
  const estado = await estadoDoAdmin(usuarioData.user?.id);
  if (!estado.eAdmin || !estado.ativo) {
    return {
      ok: false,
      codigo: "nao_admin",
      chave: chaveDeErro("nao_admin"),
    };
  }

  const { data, error } = await supabase
    .from("arquivos" as never)
    .select("caminho_storage")
    .eq("id", arquivoId)
    .in("tipo", ["blueprint", "livro"])
    .maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      codigo: "entrega_ausente",
      chave: chaveDeErro("entrega_ausente"),
    };
  }

  const caminho = (data as { caminho_storage: string | null }).caminho_storage;
  if (!caminho) {
    return {
      ok: false,
      codigo: "entrega_ausente",
      chave: chaveDeErro("entrega_ausente"),
    };
  }

  const admin = criarClienteAdmin();
  const { data: assinado, error: erroAssinado } = await admin.storage
    .from("entregas")
    .createSignedUrl(caminho, 300);

  if (erroAssinado || !assinado?.signedUrl) {
    return {
      ok: false,
      codigo: "entrega_falhou",
      chave: chaveDeErro("entrega_falhou"),
    };
  }

  return {
    ok: true,
    codigo: "entrega_url",
    chave: "admin.upload.abrir",
    url: assinado.signedUrl,
  };
}

export async function entregarServico(
  itemId: string,
  pedidoId: string,
): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "item_entregar",
    { p_item_id: itemId } as never,
  );

  if (error || !data) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as {
    ok?: boolean;
    codigo?: string;
    estado_pedido?: string;
  };

  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/pedido/${pedidoId}`);

  return {
    ok: true,
    codigo: "item_entregue_ok",
    chave:
      resposta.estado_pedido === "concluido"
        ? "admin.servicos.pedido_concluido"
        : "admin.servicos.entregue_ok",
    estado: resposta.estado_pedido,
  };
}

export async function anotarReclamacao(entrada: {
  pedidoId: string;
  mes: string;
  houveReclamacao: boolean | null;
}): Promise<ResultadoAcao> {
  if (entrada.houveReclamacao === null || entrada.houveReclamacao === undefined) {
    return {
      ok: false,
      codigo: "escolha_obrigatoria",
      chave: chaveDeErro("escolha_obrigatoria"),
    };
  }

  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      entrada.pedidoId,
    )
  ) {
    return {
      ok: false,
      codigo: "pedido_inexistente",
      chave: chaveDeErro("pedido_inexistente"),
    };
  }

  if (!/^\d{4}-(0[1-9]|1[0-2])(-01)?$/.test(entrada.mes)) {
    return {
      ok: false,
      codigo: "pedido_fora_do_mes",
      chave: chaveDeErro("pedido_fora_do_mes"),
    };
  }

  const mesDate = /^\d{4}-\d{2}$/.test(entrada.mes)
    ? `${entrada.mes}-01`
    : entrada.mes;

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "reclamacao_anotar",
    {
      p_pedido_id: entrada.pedidoId,
      p_mes: mesDate,
      p_houve_reclamacao: entrada.houveReclamacao,
    } as never,
  );

  if (error || !data) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as { ok?: boolean; codigo?: string };
  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  revalidatePath("/admin/relatorio");
  return {
    ok: true,
    codigo: resposta.codigo ?? "reclamacao_anotada",
    chave: "admin.relatorio.reclamacao.sucesso",
  };
}
