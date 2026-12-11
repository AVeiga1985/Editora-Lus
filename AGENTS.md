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

## Armadilhas conhecidas

- Nunca cites uma chave de ambiente de memória num ticket, spec ou documento de desenho (2026-12-13: `N8N_HEADER_AUTH` foi reportada ausente estando presente; só se corrigiu ao reler o ficheiro). Lê o ficheiro e só depois escreve.

<!-- /bmad:context -->
