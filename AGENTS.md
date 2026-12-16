# Regras do Projeto — Editora-Lus

## Modern Web Guidance & Baseline

- Sempre consulte a skill `.agents/skills/modern-web-guidance/SKILL.md` para orientar a construção do projeto (HTML, CSS, JavaScript client-side, APIs modernas da web e compatibilidade).
- O objetivo de referência deste projeto é "Referência recém disponível".

## Design de Interface & Princípios de Design

- Consulte a skill `.agents/skills/design-principles/SKILL.md` ao projetar ou construir dashboards, interfaces administrativas, aplicações web ou qualquer UI que exija um design system preciso e minimalista.
- Consulte a skill `.agents/skills/interface-design/SKILL.md` ao projetar ou construir interfaces interativas (dashboards, painéis administrativos, apps, ferramentas, páginas de configuração e interfaces de dados). Não utilize esta skill para design de marketing (landing pages, sites institucionais/marketing ou campanhas).

<!-- bmad:context -->
<!-- Verified 2026-12-13 against 4e7030e. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## Convenções que diferem do padrão

- `.env.local` é a fonte única dos factos de ambiente: lê-lo com `Get-Content .env.local` antes de nomear ou citar qualquer chave — está fora do índice do git, portanto nenhuma busca o encontra, e a memória preenche a lacuna com chaves inventadas.
- O lint não pode ser `npx eslint`: o typescript-eslint do `eslint-config-next` recusa TypeScript 7. Use `npm run lint`, que arranca por `scripts/lint.mjs` e troca o processo para o side-by-side oficial `@typescript/typescript6`. O `tsc` do projeto continua a ser o nativo 7.
- `npm install` corre com `--legacy-peer-deps`: o `eslint-config-next@16.5.1` declara `typescript` como peer `>=4.8.4 <6.1.0` enquanto o projeto usa 7.0.2.
- A pasta-mãe (`C:\Dados\Marketi9\Projetos\EditoraLus`) tem um `package-lock.json` vazio que o Turbopack tentava usar como raiz; `next.config.ts` fixa `turbopack.root`. Não apagar esse lockfile: pode ser de outra ferramenta.

## Armadilhas conhecidas

- Nunca cites uma chave de ambiente de memória num ticket, spec ou documento de desenho (2026-12-13: `N8N_HEADER_AUTH` foi reportada ausente estando presente; só se corrigiu ao reler o ficheiro). Lê o ficheiro e só depois escreve.

<!-- /bmad:context -->

## Worktrees de história — ciclo e regra inegociável

- Cada história nasce num worktree próprio **dentro deste projeto**, em `worktrees/<story>` (ex.: `worktrees/story-1-5-e01`), num branch próprio a partir do `main`. A pasta fica invisível ao git do checkout principal pela linha `/worktrees/` no `.git/info/exclude` dele.
- Ciclo de fechamento de história: construir e verificar no worktree → merge do branch no `main` (passo explícito, nunca automático) → revisão externa (os harnesses do utilizador leem a pasta dentro do projeto) → só depois, e só com confirmação, remover a pasta.
- **É extremamente proibido remover um worktree sem a confirmação explícita do utilizador** — nem após o merge, nem por hook (`post-merge` ou similar), nem por limpeza de espaço, nem por decisão de agente. O merge não apaga worktree nenhum e o git não remove nada sozinho: a remoção (`git worktree remove`) é sempre manual e depende de um «sim» do utilizador.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
