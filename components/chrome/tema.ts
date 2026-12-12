/**
 * Tema: o `<meta name="color-scheme">` é a única fonte de verdade.
 *
 * `light dark` segue o sistema; `light`/`dark` fixam um tema. A decisão é
 * lida do `<meta>` (e não do `localStorage`) porque o script inline já
 * escreveu nele antes da primeira pintura; o armazenamento é só memória.
 */
export const CHAVE_DO_TEMA = "color-scheme";

export const SCRIPT_DO_TEMA = `(function(){try{var v=localStorage.getItem("${CHAVE_DO_TEMA}");var m=document.querySelector('meta[name="color-scheme"]');if(m&&(v==="light"||v==="dark"))m.content=v}catch(e){}})()`;

export function metaTema(): HTMLMetaElement | null {
  return document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
}

/** O que está pintado agora: o tema guardado ou, sem ele, o do sistema. */
export function temaPintado(): "light" | "dark" {
  const atual = metaTema()?.content;
  if (atual === "light" || atual === "dark") return atual;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function guardarTema(valor: "light" | "dark" | null) {
  const elemento = metaTema();
  if (elemento) elemento.content = valor ?? "light dark";
  try {
    if (valor) localStorage.setItem(CHAVE_DO_TEMA, valor);
    else localStorage.removeItem(CHAVE_DO_TEMA);
  } catch {
    // Sem armazenamento: o tema muda à mesma, só não fica guardado.
  }
}
