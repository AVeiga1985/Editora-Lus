/**
 * Destino guardado nas rotas protegidas (REQ-05, REQ-07).
 *
 * Quando uma rota exige sessão e não a há, o endereço vai para `/entrar` com
 * `?destino=<rota>`; depois do login a pessoa volve ao mesmo ponto. O
 * `destino` é **só um caminho interno**: nada de `https://`, nada de `//host`,
 * nada de esquema — um parâmetro de endereço nunca decide para onde o browser
 * vai a não ser dentro deste sítio (REQ-07 e a nota do EXPERIENCE: "a URL nunca
 * carrega credencial").
 */

/** Só caminhos internos relativos: `/pedido/…`, nunca `/entrar` nem `/admin`. */
const CAMINHO_INTERNO = /^\/[A-Za-z0-9\-._~!$&'()*+,;=:@%/?]*$/;

const PROIBIDOS = ["/entrar", "/completar-cadastro"];

export const DESTINO_OMISSAO = "/entrar";

/** Um destino aceitável ou `null`. Puro, para ser testado sem browser. */
export function destinoValido(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const destino = valor.trim();
  if (destino.length === 0 || destino.length > 512) return null;
  // `//host`, `/\host` e semelhantes: o browser os lê como outro sítio.
  if (!CAMINHO_INTERNO.test(destino) || destino.startsWith("//")) return null;
  if (destino.includes("://") || destino.includes("\\")) return null;
  if (
    destino === "/api" ||
    destino.startsWith("/api/") ||
    destino.startsWith("/api?")
  ) {
    return null;
  }
  if (PROIBIDOS.some((p) => destino === p || destino.startsWith(`${p}/`) || destino.startsWith(`${p}?`))) {
    return null;
  }
  return destino;
}

/** `/entrar?destino=%2Fpedido%2F…` — a forma que o guarda usa para levar. */
export function enderecoDeEntrada(destino: string | null | undefined): string {
  const limpo = destinoValido(destino);
  if (!limpo) return DESTINO_OMISSAO;
  return `/entrar?destino=${encodeURIComponent(limpo)}`;
}

/** Rotas que exigem sessão neste épico. */
export function exigeSessao(caminho: string): boolean {
  return (
    caminho === "/perfil" ||
    caminho.startsWith("/perfil/") ||
    caminho === "/pedidos" ||
    caminho.startsWith("/pedidos/") ||
    caminho === "/pedido" ||
    caminho.startsWith("/pedido/") ||
    caminho === "/completar-cadastro" ||
    caminho === "/admin" ||
    caminho.startsWith("/admin/")
  );
}

/** Rotas do painel: exigem linha ativa em `app.admins` (REQ-28). */
export function exigeAdmin(caminho: string): boolean {
  return caminho === "/admin" || caminho.startsWith("/admin/");
}

/**
 * Rotas que não pedem sessão: a montra, a entrada, a consulta (opcional para
 * ler, obrigatória para enviar — a tela leva a `/entrar` com o destino), o
 * perfil (a própria página pede a conta), o completar-cadastro (a página
 * decide) e o painel (que nega e registra por si).
 *
 * A guarda (`lib/auth/guarda.ts`) parte daqui **e** de `exigeSessao`: uma
 * rota que não é isenta nem protegida — a composição, o Pix, a lista — é a
 * entrada com a composição em baixo (E01: "a entrada é uma coluna"), e uma
 * sessão aberta que a pede chega lá com o pedido pendente reaberto.
 */
export function isentaDeEntrada(caminho: string): boolean {
  return (
    caminho === "/" ||
    caminho === "/entrar" ||
    caminho.startsWith("/entrar/") ||
    caminho === "/consultar" ||
    caminho === "/perfil" ||
    caminho === "/completar-cadastro" ||
    caminho.startsWith("/api/") ||
    exigeAdmin(caminho)
  );
}
