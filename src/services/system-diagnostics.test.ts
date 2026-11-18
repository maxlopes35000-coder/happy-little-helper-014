import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { navigationRegistry, tabStatus } from "../config/navigation-registry";
import { EVIDENCE, buildDiagnosis, diagnose, type TableReading } from "./system-diagnostics";

const ok = (table: string, count: number): TableReading => ({ table, count, latestAt: count ? "2026-10-20T10:00:00Z" : null, error: null });
const spec = { tables: [{ name: "orders", timeColumn: "created_at" }, { name: "campaigns", timeColumn: "created_at" }], tests: [] };

describe("diagnóstico do sistema", () => {
  it("tela Em breve nunca aparece como funcionando, mesmo com registros", () => {
    expect(diagnose("soon", spec, [ok("orders", 50), ok("campaigns", 3)])).toBe("em_breve");
  });

  it("tela de demonstração não aparece como funcionando", () => {
    expect(diagnose("live", { tables: [], tests: [], demo: true }, [])).toBe("demonstracao");
  });

  it("falha na leitura de qualquer tabela vira 'não verificado', nunca sucesso", () => {
    expect(diagnose("live", spec, [ok("orders", 12), { table: "campaigns", count: null, latestAt: null, error: "relation does not exist" }])).toBe("nao_verificado");
    expect(diagnose("live", spec, [ok("orders", 12)])).toBe("nao_verificado");
  });

  it("tela pronta com zero registros é 'sem registros', não 'funcionando'", () => {
    expect(diagnose("live", spec, [ok("orders", 0), ok("campaigns", 0)])).toBe("sem_registros");
    expect(diagnose("live", spec, [ok("orders", 0), ok("campaigns", 1)])).toBe("com_dados");
  });

  it("tela sem registro de evidência é 'não verificado'", () => {
    expect(diagnose("live", undefined, [])).toBe("nao_verificado");
  });

  it("AI Factory exige leitura das três fontes reais antes de confirmar registros", () => {
    const factory = EVIDENCE["creator/ai-factory"];
    expect(factory?.tables.map(table => table.name)).toEqual(["production_briefs", "factory_memory_items", "factory_image_runs"]);
    expect(diagnose("live", factory, [ok("production_briefs", 1), ok("factory_memory_items", 0)])).toBe("nao_verificado");
    expect(diagnose("live", factory, [ok("production_briefs", 1), ok("factory_memory_items", 0), ok("factory_image_runs", 0)])).toBe("com_dados");
  });

  it("toda aba ativa do menu tem evidência registrada", () => {
    for (const m of navigationRegistry) {
      for (const tab of m.tabs ?? []) {
        if (tabStatus(m, tab) !== "soon") expect(EVIDENCE[`${m.id}/${tab.id}`], `${m.id}/${tab.id}`).toBeDefined();
      }
    }
  });

  it("todo módulo ativo sem abas também tem evidência registrada", () => {
    for (const m of navigationRegistry) {
      if (!m.tabs?.length && m.status !== "soon") expect(EVIDENCE[`${m.id}/${m.id}`], `${m.id}/${m.id}`).toBeDefined();
    }
  });

  it("todo arquivo de teste citado como evidência existe", () => {
    for (const [key, sp] of Object.entries(EVIDENCE)) for (const f of sp.tests) expect(existsSync(f), `${key}: ${f}`).toBe(true);
  });

  it("total de registros só aparece quando todas as tabelas foram lidas", () => {
    const { screens } = buildDiagnosis([ok("orders", 4)]);
    const resumo = screens.find((s) => s.key === "overview/resumo")!;
    expect(resumo.verdict).toBe("nao_verificado");
    expect(resumo.totalRecords).toBeNull();
  });
});
