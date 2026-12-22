"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";

import { estadoDoAdmin } from "@/lib/auth/painel";
import {
  normalizarTraducoes,
  type SecaoServico,
  type TraducoesDeServico,
} from "@/lib/dominio/catalogo";
import { chaveDeErro } from "@/lib/dominio/erros";
import { temTextoDeCodigo } from "@/lib/i18n";
import { enviar } from "@/lib/n8n/dispatcher";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/server";
import { traduzirServico } from "@/lib/traducao/servicos";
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
      servicoId?: string;
      senhaProvisoria?: string;
      administradorId?: string;
      traducaoPendente?: boolean;
      traducoes?: TraducoesDeServico;
    }
  | {
      ok: false;
      codigo: string;
      chave: string;
      emUso?: {
        pedidos: number;
        consultas: number;
        ultimo_em: string | null;
      };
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
  consultaId?: string,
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
  if (consultaId) {
    revalidatePath("/admin/consultas");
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
  revalidatePath("/admin/perfil");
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
}): Promise<ResultadoAcao & { publicado?: boolean; linkToken?: string | null }> {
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
    link_token?: string | null;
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
    linkToken: resposta.link_token ?? null,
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

// -----------------------------------------------------------------------------
// E05 S4 — Consultas, catálogo e administradores
// -----------------------------------------------------------------------------

export async function atenderConsulta(consultaId: string): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "consulta_atender",
    { p_consulta_id: consultaId } as never,
  );

  if (error || !data) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as { ok?: boolean; codigo?: string; estado?: string };
  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  revalidatePath("/admin/consultas");
  revalidatePath("/admin");

  return {
    ok: true,
    codigo: resposta.codigo ?? "consulta_atendida",
    chave: "admin.consultas.atendida",
    estado: resposta.estado ?? "atendida",
  };
}

function traducaoIncompleta(nomeChave: string, traducoes: TraducoesDeServico): boolean {
  if (temTextoDeCodigo(nomeChave)) return false;
  return !traducoes.en?.nome || !traducoes.es?.nome;
}

export async function guardarServico(entrada: {
  id?: string | null;
  secao: SecaoServico;
  nomeChave: string;
  grupoChave?: string | null;
  descricaoChave?: string | null;
  valorCentavos: number | null;
  prazoHoras: number | null;
  ordem: number;
}): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data: usuarioData } = await supabase.auth.getUser();
  const estado = await estadoDoAdmin(usuarioData.user?.id);
  if (!estado.eAdmin || !estado.ativo) {
    return { ok: false, codigo: "nao_admin", chave: chaveDeErro("nao_admin") };
  }

  const nome = entrada.nomeChave.trim();
  const descricao = entrada.descricaoChave?.trim() || null;
  const grupo = entrada.grupoChave?.trim() || null;

  if (!nome) {
    return {
      ok: false,
      codigo: "campos_obrigatorios",
      chave: chaveDeErro("campos_obrigatorios"),
    };
  }

  if (entrada.secao !== "catalogo" && entrada.secao !== "consulta") {
    return {
      ok: false,
      codigo: "secao_invalida",
      chave: chaveDeErro("secao_invalida"),
    };
  }

  if (entrada.secao === "consulta" && entrada.valorCentavos !== null) {
    return {
      ok: false,
      codigo: "secao_preco",
      chave: chaveDeErro("secao_preco"),
    };
  }

  if (
    entrada.secao === "catalogo" &&
    (entrada.valorCentavos === null ||
      !Number.isFinite(entrada.valorCentavos) ||
      entrada.valorCentavos <= 0)
  ) {
    return {
      ok: false,
      codigo: "valor_invalido",
      chave: chaveDeErro("valor_invalido"),
    };
  }

  if (entrada.prazoHoras !== null && (!Number.isFinite(entrada.prazoHoras) || entrada.prazoHoras <= 0)) {
    return {
      ok: false,
      codigo: "prazo_invalido",
      chave: chaveDeErro("prazo_invalido"),
    };
  }

  let traducoes: TraducoesDeServico = {};

  if (entrada.id) {
    const { data: atualData } = await supabase
      .from("servicos_painel" as never)
      .select("nome_chave, descricao_chave, traducoes")
      .eq("id", entrada.id)
      .maybeSingle();

    const atual = atualData as {
      nome_chave?: string;
      descricao_chave?: string | null;
      traducoes?: unknown;
    } | null;

    if (!atual) {
      return {
        ok: false,
        codigo: "servico_ausente",
        chave: chaveDeErro("servico_ausente"),
      };
    }

    const existentes = normalizarTraducoes(atual.traducoes);
    const nomeMudou = (atual.nome_chave ?? "").trim() !== nome;
    const descMudou = (atual.descricao_chave ?? null) !== descricao;

    if (!nomeMudou && !descMudou) {
      // Editar só preço, prazo, ordem ou secção não chama o tradutor e
      // preserva o texto original e as traduções existentes.
      traducoes = existentes;
    } else if (!temTextoDeCodigo(nome)) {
      const geradas = await traduzirServico({ nome, descricao });
      traducoes = {
        ...(geradas.en ? { en: geradas.en } : existentes.en && !nomeMudou ? { en: existentes.en } : {}),
        ...(geradas.es ? { es: geradas.es } : existentes.es && !nomeMudou ? { es: existentes.es } : {}),
      };
    } else {
      traducoes = existentes;
    }
  } else if (!temTextoDeCodigo(nome)) {
    traducoes = await traduzirServico({ nome, descricao });
  }

  const rpcNome = entrada.id ? "servico_editar" : "servico_criar";
  const payload = entrada.id
    ? {
        p_id: entrada.id,
        p_secao: entrada.secao,
        p_nome_chave: nome,
        p_grupo_chave: grupo,
        p_descricao_chave: descricao,
        p_valor_centavos: entrada.secao === "consulta" ? null : Math.round(entrada.valorCentavos ?? 0),
        p_prazo_horas: entrada.prazoHoras === null ? null : Math.round(entrada.prazoHoras),
        p_ordem: Math.round(entrada.ordem ?? 0),
        p_traducoes: traducoes,
      }
    : {
        p_secao: entrada.secao,
        p_nome_chave: nome,
        p_grupo_chave: grupo,
        p_descricao_chave: descricao,
        p_valor_centavos: entrada.secao === "consulta" ? null : Math.round(entrada.valorCentavos ?? 0),
        p_prazo_horas: entrada.prazoHoras === null ? null : Math.round(entrada.prazoHoras),
        p_ordem: Math.round(entrada.ordem ?? 0),
        p_traducoes: traducoes,
      };

  const { data, error } = await supabase.rpc(rpcNome as never, payload as never);
  if (error || !data) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as { ok?: boolean; codigo?: string; servico_id?: string };
  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  revalidatePath("/admin/catalogo");
  return {
    ok: true,
    codigo: resposta.codigo ?? (entrada.id ? "servico_editado" : "servico_criado"),
    chave: "admin.catalogo.guardado",
    servicoId: resposta.servico_id ?? entrada.id ?? undefined,
    traducoes,
    traducaoPendente: traducaoIncompleta(nome, traducoes),
  };
}

export async function traduzirServicoDeNovo(id: string): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data: usuarioData } = await supabase.auth.getUser();
  const estado = await estadoDoAdmin(usuarioData.user?.id);
  if (!estado.eAdmin || !estado.ativo) {
    return { ok: false, codigo: "nao_admin", chave: chaveDeErro("nao_admin") };
  }

  const { data: linhaData, error: linhaErro } = await supabase
    .from("servicos_painel" as never)
    .select(
      "id, secao, nome_chave, grupo_chave, descricao_chave, valor_centavos, prazo_horas, ordem, traducoes",
    )
    .eq("id", id)
    .maybeSingle();

  if (linhaErro || !linhaData) {
    return {
      ok: false,
      codigo: "servico_ausente",
      chave: chaveDeErro("servico_ausente"),
    };
  }

  const linha = linhaData as {
    id: string;
    secao: SecaoServico;
    nome_chave: string;
    grupo_chave: string | null;
    descricao_chave: string | null;
    valor_centavos: number | null;
    prazo_horas: number | null;
    ordem: number;
    traducoes: unknown;
  };

  const novas = await traduzirServico({
    nome: linha.nome_chave,
    descricao: linha.descricao_chave,
  });

  if (!novas.en && !novas.es) {
    return {
      ok: false,
      codigo: "traducao_falhou",
      chave: chaveDeErro("traducao_falhou"),
    };
  }

  const existentes = normalizarTraducoes(linha.traducoes);
  const combinadas: TraducoesDeServico = {
    ...(existentes.en ? { en: existentes.en } : {}),
    ...(existentes.es ? { es: existentes.es } : {}),
    ...(novas.en ? { en: novas.en } : {}),
    ...(novas.es ? { es: novas.es } : {}),
  };

  const { data, error } = await supabase.rpc(
    "servico_editar" as never,
    {
      p_id: linha.id,
      p_secao: linha.secao,
      p_nome_chave: linha.nome_chave,
      p_grupo_chave: linha.grupo_chave,
      p_descricao_chave: linha.descricao_chave,
      p_valor_centavos: linha.valor_centavos,
      p_prazo_horas: linha.prazo_horas,
      p_ordem: linha.ordem,
      p_traducoes: combinadas,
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

  revalidatePath("/admin/catalogo");
  return {
    ok: true,
    codigo: "servico_editado",
    chave: "admin.catalogo.traducao_guardada",
    servicoId: linha.id,
    traducoes: combinadas,
    traducaoPendente: traducaoIncompleta(linha.nome_chave, combinadas),
  };
}

export async function alternarServico(id: string): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "servico_alternar" as never,
    { p_id: id } as never,
  );

  if (error || !data) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as { ok?: boolean; codigo?: string; estado?: string; servico_id?: string };
  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  revalidatePath("/admin/catalogo");
  return {
    ok: true,
    codigo: resposta.codigo ?? "servico_alternado",
    chave:
      resposta.estado === "ativo"
        ? "admin.catalogo.ativado"
        : "admin.catalogo.desativado_msg",
    estado: resposta.estado,
    servicoId: resposta.servico_id ?? id,
  };
}

export async function apagarServico(id: string): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "servico_apagar" as never,
    { p_id: id } as never,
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
    pedidos?: number;
    consultas?: number;
    ultimo_em?: string | null;
  };

  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    if (codigo === "em_uso") {
      return {
        ok: false,
        codigo,
        chave: chaveDeErro(codigo),
        emUso: {
          pedidos: Number(resposta.pedidos ?? 0),
          consultas: Number(resposta.consultas ?? 0),
          ultimo_em: typeof resposta.ultimo_em === "string" ? resposta.ultimo_em : null,
        },
      };
    }
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  revalidatePath("/admin/catalogo");
  return {
    ok: true,
    codigo: "servico_apagado",
    chave: "admin.catalogo.apagado",
  };
}

function gerarSenhaProvisoria(): string {
  // 12 bytes em base64url → 16 caracteres seguros, sem logar em lado nenhum (E05-REQ-72).
  return randomBytes(12).toString("base64url");
}

export async function criarAdministrador(entrada: {
  email: string;
  nome: string;
}): Promise<ResultadoAcao> {
  const email = entrada.email.trim().toLowerCase();
  const nome = entrada.nome.trim();

  if (!email) {
    return { ok: false, codigo: "email_obrigatorio", chave: chaveDeErro("email_obrigatorio") };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, codigo: "email_invalido", chave: chaveDeErro("email_invalido") };
  }
  if (!nome) {
    return { ok: false, codigo: "nome_obrigatorio", chave: chaveDeErro("nome_obrigatorio") };
  }

  const supabase = await criarClienteServidor();
  const { data: usuarioData } = await supabase.auth.getUser();
  const estado = await estadoDoAdmin(usuarioData.user?.id);
  if (!estado.eAdmin || !estado.ativo) {
    return { ok: false, codigo: "nao_admin", chave: chaveDeErro("nao_admin") };
  }

  // AIDEV-SECURITY: a senha provisória existe só na resposta única desta action (E05-REQ-72).
  const senhaProvisoria = gerarSenhaProvisoria();
  const adminApi = criarClienteAdmin();
  const { data: criado, error: erroCriar } = await adminApi.auth.admin.createUser({
    email,
    password: senhaProvisoria,
    email_confirm: true,
    user_metadata: { nome },
  });

  if (erroCriar || !criado?.user?.id) {
    const msg = (erroCriar?.message ?? "").toLowerCase();
    const codigo =
      msg.includes("already") || msg.includes("registered") || msg.includes("exists")
        ? "email_em_uso"
        : "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  const userId = criado.user.id;
  const { data: rpcData, error: rpcError } = await supabase.rpc(
    "admin_registar" as never,
    { p_user_id: userId, p_nome: nome } as never,
  );

  const resposta = (rpcData ?? null) as { ok?: boolean; codigo?: string } | null;
  if (rpcError || !resposta?.ok) {
    // Reverte o utilizador criado se o registo em app.admins falhar.
    await adminApi.auth.admin.deleteUser(userId);
    const codigo = resposta?.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  revalidatePath("/admin/administradores");
  return {
    ok: true,
    codigo: "admin_registado",
    chave: "admin.administradores.criado",
    administradorId: userId,
    senhaProvisoria,
  };
}

export async function desativarAdministrador(userId: string): Promise<ResultadoAcao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(
    "admin_desativar" as never,
    { p_user_id: userId } as never,
  );

  if (error || !data) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  const resposta = data as { ok?: boolean; codigo?: string; estado?: string };
  if (!resposta.ok) {
    const codigo = resposta.codigo ?? "erro_desconhecido";
    return { ok: false, codigo, chave: chaveDeErro(codigo) };
  }

  revalidatePath("/admin/administradores");
  return {
    ok: true,
    codigo: "admin_desativado",
    chave: "admin.administradores.desativado_msg",
    estado: resposta.estado ?? "desativado",
  };
}

export async function guardarNomeDoAdmin(nome: string): Promise<ResultadoAcao> {
  const limpo = nome.trim();
  if (!limpo) {
    return { ok: false, codigo: "nome_obrigatorio", chave: chaveDeErro("nome_obrigatorio") };
  }

  const supabase = await criarClienteServidor();
  const { data: usuarioData } = await supabase.auth.getUser();
  const estado = await estadoDoAdmin(usuarioData.user?.id);
  if (!estado.eAdmin || !estado.ativo) {
    return { ok: false, codigo: "nao_admin", chave: chaveDeErro("nao_admin") };
  }

  const { error } = await supabase.rpc(
    "perfil_atualizar" as never,
    { p_nome: limpo, p_sobrenome: null, p_telefone: null, p_idioma: null } as never,
  );

  if (error) {
    return {
      ok: false,
      codigo: "erro_desconhecido",
      chave: chaveDeErro("erro_desconhecido"),
    };
  }

  revalidatePath("/admin/perfil");
  revalidatePath("/admin");
  return {
    ok: true,
    codigo: "perfil_atualizado",
    chave: "admin.perfil.nome_guardado",
  };
}
