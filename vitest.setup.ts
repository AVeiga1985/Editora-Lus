/**
 * Os matchers de DOM do Testing Library.
 *
 * O Vitest usa o Chai e não o Jest, por isso `toBeRequired`, `toHaveFocus`,
 * `toHaveAttribute`, `toHaveValue` e `toBeInTheDocument` não existem até
 * alguém os registar. `@testing-library/jest-dom/vitest` faz esse registo no
 * `expect` do Vitest, que é o que os testes deste projeto usam.
 */
import "@testing-library/jest-dom/vitest";
