#!/usr/bin/env node
// Arranque do ESLint com o side-by-side de TypeScript 6.
//
// O typescript-eslint que vem dentro do eslint-config-next ainda não suporta
// TypeScript 7.0 e falha ao carregar. O caminho documentado pelo próprio
// typescript-eslint é correr lado a lado com o TypeScript 6.0, e é isso que
// este script faz: troca a resolução do pacote `typescript` para o
// side-by-side oficial (@typescript/typescript6) apenas dentro do processo do
// ESLint. O `tsc` do projeto continua a ser o nativo 7 (typescript@7.0.2).
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);

const ts6Module = createRequire(import.meta.resolve("@typescript/typescript6/package.json")).resolve(
  "@typescript/typescript6",
);
const Module = require("node:module");
const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  if (request === "typescript") return ts6Module;
  return resolveFilename.call(this, request, ...rest);
};

const eslintEntry = path.join(path.dirname(require.resolve("eslint/package.json")), "bin", "eslint.js");
await import(pathToFileURL(eslintEntry).href);
