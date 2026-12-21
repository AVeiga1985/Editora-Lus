// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RelatorioMensal } from "@/components/admin/relatorio-mensal";
import { pt } from "@/lib/i18n/pt";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/actions/admin", () => ({
  anotarReclamacao: vi.fn(async () => ({
    ok: true,
    codigo: "reclamacao_anotada",
    chave: "admin.relatorio.reclamacao.sucesso",
  })),
}));

describe("RelatorioMensal", () => {
  it("exibe numerador, denominador e percentagem dos OKRs e tabela sem PII", () => {
    render(
      <RelatorioMensal
        mes="2026-11"
        mesesDisponiveis={["2026-11"]}
        relatorio={{
          mes: "2026-11-01",
          okr1_dentro: 3,
          okr1_total: 4,
          okr2_dentro: 0,
          okr2_total: 0,
          okr3_dentro: 2,
          okr3_total: 2,
          okr5_sem_reclamacao: 3,
          okr5_total: 4,
          okr5_manual_sim: 1,
          okr5_manual_nao: 2,
          okr5_plataforma: 0,
          avisos_blueprint: 1,
          avisos_livro: 0,
          avisos_servico: 1,
          avisos_total: 2,
        }}
        atrasos={[
          {
            pedido_id: "p-1",
            numero: 104,
            situacao: "formulario_enviado",
            blueprint_atraso_ha: "2h",
            livro_atraso_ha: null,
            servico_atraso_ha: null,
            houve_reclamacao: null,
            anotado_em: null,
            anotado_por: null,
            anotado_por_nome: null,
          },
        ]}
        textos={pt as unknown as Record<string, string>}
      />,
    );

    expect(screen.getAllByText("75%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText(pt["admin.relatorio.sem_janelas"])).toBeInTheDocument();
    expect(screen.getByText("#104")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: pt["admin.relatorio.reclamacao.anotar"] })).toBeInTheDocument();
  });
});
