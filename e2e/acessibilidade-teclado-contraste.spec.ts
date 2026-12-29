import { expect, test, type Page } from "@playwright/test";

/**
 * Auditoria de UX (2026-12-28) — Validação pendente:
 * «Inspecionar teclado, foco e contraste em ecrãs renderizados»
 *
 * Cobre em navegador real (desktop 1280×800 e mobile 390×844, temas claro e escuro):
 * 1. Navegação sequencial por teclado (`Tab`), skip-link para `#conteudo` e ausência de focus traps.
 * 2. Indicador de foco visível (`:focus-visible` com outline >= 2px ou box-shadow visível).
 * 3. Contraste WCAG 2.1 AA de texto (4.5:1 normal, 3.0:1 grande) e de indicador de foco (3.0:1).
 */

type FocoInspecionado = {
  indice: number;
  seletor: string;
  texto: string;
  outlineStyle: string;
  outlineWidth: number;
  boxShadow: string;
  width: number;
  height: number;
};

type FalhaContraste = {
  seletor: string;
  texto: string;
  ratio: number;
  minimo: number;
  fg: string;
  bg: string;
  fontSize: number;
  fontWeight: number;
};

async function definirIdiomaPt(page: Page, baseURL: string | undefined) {
  const origem = baseURL ?? "http://127.0.0.1:3100";
  await page.context().addCookies([{ name: "lang", value: "pt", url: origem }]);
}

async function inspecionarTecladoEFoco(page: Page, verificarSkipLink = true, maxPassos = 40) {
  // 1. Verificar skip-link no primeiro Tab, quando existir
  const temSkipLink = verificarSkipLink && (await page.locator('a[href="#conteudo"]').count()) > 0;
  if (temSkipLink) {
    await page.keyboard.press("Tab");
    const primeiroFoco = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      return el ? { tag: el.tagName.toLowerCase(), href: el.getAttribute("href") } : null;
    });
    expect(primeiroFoco?.tag, "Primeiro Tab deve focar o skip-link").toBe("a");
    expect(primeiroFoco?.href).toBe("#conteudo");

    await page.keyboard.press("Enter");
    const focoAposSkip = await page.evaluate(() => document.activeElement?.id ?? "");
    expect(focoAposSkip, "Enter no skip-link deve mover foco para #conteudo").toBe("conteudo");

    // Voltar ao início do documento para percorrer os controlos interativos
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur?.();
      window.scrollTo(0, 0);
    });
  }

  // 2. Percorrer os elementos focáveis com Tab e verificar foco visível
  const visitados = new Set<string>();
  const falhasFoco: FocoInspecionado[] = [];
  let ultimoSeletor = "";
  let repeticoesSeguidas = 0;

  for (let i = 0; i < maxPassos; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body || el === document.documentElement) {
        return null;
      }
      const tag = el.tagName.toLowerCase();
      if (tag === "nextjs-portal") {
        return null;
      }
      const id = el.id ? `#${el.id}` : "";
      const cls =
        el.className && typeof el.className === "string"
          ? `.${el.className.trim().split(/\s+/).slice(0, 3).join(".")}`
          : "";
      const seletor = `${el.tagName.toLowerCase()}${id}${cls}`;
      const texto = (el.getAttribute("aria-label") || el.textContent || "")
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 50);
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return {
        seletor,
        texto,
        outlineStyle: style.outlineStyle,
        outlineWidth: parseFloat(style.outlineWidth) || 0,
        boxShadow: style.boxShadow,
        width: rect.width,
        height: rect.height,
        key: `${seletor}::${texto}::${Math.round(rect.top)}:${Math.round(rect.left)}`,
      };
    });

    if (!info) continue;

    if (info.key === ultimoSeletor) {
      repeticoesSeguidas += 1;
      expect(
        repeticoesSeguidas,
        `Possível armadilha de foco (focus trap) em ${info.seletor} (${info.texto})`,
      ).toBeLessThan(3);
    } else {
      repeticoesSeguidas = 0;
      ultimoSeletor = info.key;
    }

    // Se já demos a volta completa aos elementos da página, terminamos
    if (visitados.has(info.key) && visitados.size > 2) {
      break;
    }
    visitados.add(info.key);

    const temOutlineVisivel = info.outlineStyle !== "none" && info.outlineWidth >= 2;
    const temShadowVisivel = info.boxShadow !== "none" && info.boxShadow !== "";
    if ((!temOutlineVisivel && !temShadowVisivel) || info.width <= 0 || info.height <= 0) {
      falhasFoco.push({
        indice: i,
        seletor: info.seletor,
        texto: info.texto,
        outlineStyle: info.outlineStyle,
        outlineWidth: info.outlineWidth,
        boxShadow: info.boxShadow,
        width: info.width,
        height: info.height,
      });
    }
  }

  expect(visitados.size, "Deve haver elementos focáveis alcançáveis por Tab").toBeGreaterThan(0);
  expect(
    falhasFoco,
    `Elementos sem foco visível ou com caixa nula: ${JSON.stringify(falhasFoco, null, 2)}`,
  ).toEqual([]);
}

async function inspecionarContrasteWCAG(page: Page, scheme: "light" | "dark") {
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
  const esperadoBody = scheme === "dark" ? "rgb(20, 22, 26)" : "rgb(247, 244, 237)";
  await expect(page.locator("body")).toHaveCSS("background-color", esperadoBody);

  const resultado = await page.evaluate((esperado) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas 2D indisponível");

    function toRgba(cssColor: string): [number, number, number, number] {
      ctx!.clearRect(0, 0, 1, 1);
      ctx!.fillStyle = "rgba(0, 0, 0, 0)";
      ctx!.fillStyle = cssColor;
      ctx!.fillRect(0, 0, 1, 1);
      const data = ctx!.getImageData(0, 0, 1, 1).data;
      return [data[0], data[1], data[2], data[3] / 255];
    }

    function blend(
      fg: [number, number, number, number],
      bg: [number, number, number],
    ): [number, number, number] {
      const a = fg[3];
      return [
        Math.round(fg[0] * a + bg[0] * (1 - a)),
        Math.round(fg[1] * a + bg[1] * (1 - a)),
        Math.round(fg[2] * a + bg[2] * (1 - a)),
      ];
    }

    function luminancia([r, g, b]: [number, number, number]): number {
      const canal = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
    }

    function ratioContraste(
      c1: [number, number, number],
      c2: [number, number, number],
    ): number {
      const l1 = luminancia(c1);
      const l2 = luminancia(c2);
      const maior = Math.max(l1, l2);
      const menor = Math.min(l1, l2);
      return (maior + 0.05) / (menor + 0.05);
    }

    function fundoEfetivo(el: HTMLElement): [number, number, number] {
      const camadas: [number, number, number, number][] = [];
      let atual: HTMLElement | null = el;
      while (atual) {
        const bg = toRgba(window.getComputedStyle(atual).backgroundColor);
        if (bg[3] > 0) {
          camadas.push(bg);
          if (bg[3] >= 0.999) break;
        }
        atual = atual.parentElement;
      }
      const fallback: [number, number, number] =
        esperado === "dark" ? [20, 22, 26] : [247, 244, 237];
      let acumulado = fallback;
      for (let i = camadas.length - 1; i >= 0; i--) {
        acumulado = blend(camadas[i], acumulado);
      }
      return acumulado;
    }

    const bodyBg = fundoEfetivo(document.body);
    const rootStyle = window.getComputedStyle(document.documentElement);
    const signalRgba = toRgba(rootStyle.getPropertyValue("--signal").trim() || "#d7261e");
    const signalRgb = blend(signalRgba, bodyBg);
    const focoRatio = ratioContraste(signalRgb, bodyBg);

    const falhas: FalhaContraste[] = [];
    const todos = Array.from(document.querySelectorAll<HTMLElement>("body *"));

    for (const el of todos) {
      const tag = el.tagName.toLowerCase();
      if (["script", "style", "noscript", "svg", "path", "br", "hr"].includes(tag)) continue;
      if (el.closest('[aria-hidden="true"], .visually-hidden, .sr-only')) continue;
      if (el.hasAttribute("disabled")) continue;

      const temTextoDireto = Array.from(el.childNodes).some(
        (n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim().length > 0,
      );
      if (!temTextoDireto) continue;

      const style = window.getComputedStyle(el);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        parseFloat(style.opacity) === 0
      ) {
        continue;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;

      const bg = fundoEfetivo(el);
      const fgRgba = toRgba(style.color);
      const fg = blend(fgRgba, bg);
      const ratio = ratioContraste(fg, bg);

      const fontSize = parseFloat(style.fontSize) || 16;
      const fontWeight = parseInt(style.fontWeight, 10) || 400;
      const textoGrande = fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
      const minimo = textoGrande ? 3.0 : 4.5;

      if (ratio < minimo - 0.05) {
        const tag = el.tagName.toLowerCase();
      if (tag === "nextjs-portal") {
        return null;
      }
      const id = el.id ? `#${el.id}` : "";
        const cls =
          el.className && typeof el.className === "string"
            ? `.${el.className.trim().split(/\s+/).slice(0, 3).join(".")}`
            : "";
        falhas.push({
          seletor: `${tag}${id}${cls}`,
          texto: (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 50),
          ratio: Math.round(ratio * 100) / 100,
          minimo,
          fg: `rgb(${fg.join(",")})`,
          bg: `rgb(${bg.join(",")})`,
          fontSize: Math.round(fontSize * 10) / 10,
          fontWeight,
        });
      }
    }

    return {
      bodyBg: `rgb(${bodyBg.join(",")})`,
      focoRatio: Math.round(focoRatio * 100) / 100,
      falhas,
    };
  }, scheme);

  expect(resultado, "Resultado da inspeção de contraste não deve ser nulo").not.toBeNull();
  if (!resultado) return;

  if (scheme === "dark") {
    expect(resultado.bodyBg, "Tema escuro deve aplicar --paper escuro").toBe("rgb(20,22,26)");
  } else {
    expect(resultado.bodyBg, "Tema claro deve aplicar --paper claro").toBe("rgb(247,244,237)");
  }

  expect(
    resultado.focoRatio,
    `Contraste do anel de foco (--signal sobre --paper) em ${scheme}`,
  ).toBeGreaterThanOrEqual(3.0);

  expect(
    resultado.falhas,
    `Falhas de contraste WCAG AA em ${scheme}: ${JSON.stringify(resultado.falhas, null, 2)}`,
  ).toEqual([]);
}

const VIEWPORTS = [
  { nome: "desktop", width: 1280, height: 800 },
  { nome: "mobile", width: 390, height: 844 },
] as const;

const ROTAS_PUBLICAS = [
  { nome: "landing", path: "/" },
  { nome: "entrar", path: "/entrar" },
  { nome: "consultar", path: "/consultar" },
] as const;

for (const vp of VIEWPORTS) {
  for (const rota of ROTAS_PUBLICAS) {
    test(`${rota.nome} (${vp.nome} ${vp.width}px): teclado e foco visível`, async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await definirIdiomaPt(page, baseURL);
      await page.goto(rota.path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      await inspecionarTecladoEFoco(page);
    });

    for (const scheme of ["light", "dark"] as const) {
      test(`${rota.nome} (${vp.nome} ${vp.width}px, tema ${scheme}): contraste WCAG AA`, async ({
        page,
        baseURL,
      }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await definirIdiomaPt(page, baseURL);
        await page.goto(rota.path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

        await inspecionarContrasteWCAG(page, scheme);
      });
    }
  }
}

test("/entrar (estados secundários): teclado, foco e contraste em claro e escuro", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await definirIdiomaPt(page, baseURL);
  await page.goto("/entrar");

  // Abrir «Esqueci minha senha»
  await page.getByRole("button", { name: /Esqueci minha senha/i }).click();
  await expect(page.locator("#esqueci-painel")).toBeVisible();
  await inspecionarContrasteWCAG(page, "light");
  await inspecionarContrasteWCAG(page, "dark");

  // Alternar para «Já tenho conta»
  await page.getByRole("button", { name: /Já tenho conta/i }).click();
  await expect(page.getByRole("button", { name: /^Entrar$/i })).toBeVisible();
  await inspecionarTecladoEFoco(page, false);
  await inspecionarContrasteWCAG(page, "light");
  await inspecionarContrasteWCAG(page, "dark");
});
