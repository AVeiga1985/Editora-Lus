// ESLint 10 flat config. Arranca por scripts/lint.mjs, que troca o `typescript`
// do processo pelo side-by-side TS 6 que o typescript-eslint exige; o tsc do
// projeto é o nativo 7.
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    // Cópias locais de trabalho e backups.
    "worktrees/**",
    ".claude/worktrees/**",
    ".tickets-folder-migration-backup-*/**",
    // Planeamento e provas do UX: documentos e scripts de mockup, não código do produto.
    "_bmad-output/**",
  ]),
]);

export default eslintConfig;
