import path from "node:path";

import { defineConfig } from "vitest/config";

/**
 * O ambiente é o de cada ficheiro: os testes de módulos puros (telefone,
 * destino, catálogo) correm em `node`, e os de componentes pedem `jsdom` no
 * topo do próprio ficheiro (`// @vitest-environment jsdom`) — a forma que o
 * Vitest 5 mantém, depois de `environmentMatchGlobs` sair da configuração.
 *
 * O alias `@/` é o do `tsconfig.json`, para os testes importarem o que a
 * aplicação importa. O JSX fica no formato automático do esbuild (o `jsx` do
 * Vite é o do `oxc`/esbuild do próprio Vitest, que já trata `.tsx`), e os
 * matchers de DOM chegam pelo `vitest.setup.ts`.
 */
export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname) },
  },
  test: {
    include: [
      "app/**/*.test.{ts,tsx}",
      "actions/**/*.test.{ts,tsx}",
      "lib/**/*.test.{ts,tsx}",
      "components/**/*.test.{ts,tsx}",
    ],
    environment: "node",
    setupFiles: ["vitest.setup.ts"],
  },
});
