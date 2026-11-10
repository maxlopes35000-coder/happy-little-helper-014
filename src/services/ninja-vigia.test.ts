import { describe, expect, it } from "vitest";
import { analisarBanco, analisarFontes, finalizar, MAX_AUTO_POR_DIA, podeAssumirRisco, type VigiaSource } from "./ninja-vigia";

const base: VigiaSource = { slug: "gt", name: "Google Trends", state: "erro", collector_status: "pronto", last_error: "HTTP 500", next_run_at: null, last_ok_at: null, cadence_minutes: 60, faltaChave: false };

describe("vigia", () => {
  it("coleta com erro é leve e tenta de novo", () => {
    const [a] = analisarFontes([base], {}, "2026-11-10");
    expect(a.peso).toBe("leve");
    expect(a.acao).toBe("tentar_coleta_de_novo");
  });
  it("depois de 3 tentativas no dia vira pesado", () => {
    const [a] = analisarFontes([base], { gt: MAX_AUTO_POR_DIA }, "2026-11-10");
    expect(a.peso).toBe("pesado");
  });
  it("falta de chave é pesado e sem ação automática", () => {
    const [a] = analisarFontes([{ ...base, faltaChave: true }], {}, "2026-11-10");
    expect(a.peso).toBe("pesado");
    expect(a.acao).toBeNull();
  });
  it("fonte não pronta é ignorada", () => {
    expect(analisarFontes([{ ...base, collector_status: "planejado" }], {}, "d")).toHaveLength(0);
  });
  it("banco nunca é leve", () => {
    const r = analisarBanco([{ kind: "sem_rls", alvo: "x", severidade: "critico", motivo: "m", oQueFazer: "o" }]);
    expect(r[0].peso).toBe("pesado");
  });
  it("dinheiro fica bloqueado e não pode assumir risco", () => {
    const [a] = finalizar([{ ref: "r", area: "dinheiro", peso: "pesado", titulo: "t", explicacao: "", sugestao: "", acao: "abrir_tarefa_github", alvo: null }]);
    expect(a.peso).toBe("bloqueado");
    expect(podeAssumirRisco({ ...a, status: "aguardando" })).toBe(false);
  });
  it("no máximo 5 ações automáticas por rodada", () => {
    const fontes = Array.from({ length: 7 }, (_, i) => ({ ...base, slug: `s${i}` }));
    const r = finalizar(analisarFontes(fontes, {}, "d"));
    expect(r.filter((a) => a.peso === "leve")).toHaveLength(5);
  });
});
