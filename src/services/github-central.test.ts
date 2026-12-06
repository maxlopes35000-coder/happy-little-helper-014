import { describe, expect, it } from "vitest";
import { branchDrift, prMergeState, runStatus, sectionFailure, summarizeCentral } from "./github-central";

describe("Central GitHub — Actions", () => {
  it("só fica verde quando o workflow terminou com sucesso", () => {
    expect(runStatus({ status: "completed", conclusion: "success" }).status).toBe("verde");
    expect(runStatus({ status: "completed", conclusion: "failure" }).status).toBe("vermelho");
    expect(runStatus({ status: "in_progress", conclusion: null }).status).toBe("amarelo");
    expect(runStatus({ status: "completed", conclusion: null }).status).toBe("cinza");
    expect(runStatus({ status: null, conclusion: "success" }).status).toBe("cinza");
    expect(runStatus({ status: null, conclusion: "success" }).label).toBe("Estado não informado");
  });
});

describe("Central GitHub — pull requests", () => {
  it("conflito vence qualquer outro estado", () => {
    expect(prMergeState({ draft: true, mergeable: false, mergeableState: "dirty" }).state).toBe("conflito");
  });
  it("PR em cálculo nunca aparece como pronto", () => {
    const r = prMergeState({ draft: false, mergeable: null, mergeableState: "unknown" });
    expect(r.state).toBe("desconhecido");
    expect(r.status).toBe("cinza");
  });
  it("não afirma que checks passaram sem ler os checks explicitamente", () => {
    const result = prMergeState({ draft: false, mergeable: true, mergeableState: "clean" });
    expect(result.status).toBe("verde");
    expect(result.label).toBe("Sem conflito; GitHub informa estado limpo");
  });

  it("checks falhando ficam amarelos mesmo sem conflito", () => {
    expect(prMergeState({ draft: false, mergeable: true, mergeableState: "unstable" }).status).toBe("amarelo");
    expect(prMergeState({ draft: false, mergeable: true, mergeableState: "clean" }).status).toBe("verde");
  });
});

describe("Central GitHub — branches", () => {
  it("branch muito atrás da principal fica vermelha; sem comparação fica cinza", () => {
    expect(branchDrift({ aheadBy: 3, behindBy: 120 }).status).toBe("vermelho");
    expect(branchDrift({ aheadBy: 3, behindBy: 4 }).status).toBe("amarelo");
    expect(branchDrift({ aheadBy: 0, behindBy: 9 }).label).toContain("incorporada");
    expect(branchDrift(null).status).toBe("cinza");
  });
  it("falhas viram explicação sem detalhes do provedor", () => {
    expect(sectionFailure(403)).toContain("permissão");
    expect(sectionFailure(0)).toContain("não respondeu");
  });
  it("resumo conta só o que foi observado", () => {
    expect(summarizeCentral({
      prs: [{ state: "conflito" }, { state: "pronto" }, { state: "desconhecido" }],
      runs: [{ status: "verde" }, { status: "vermelho" }, { status: "cinza" }],
      branches: [{ status: "vermelho" }, { status: "cinza" }],
    })).toEqual({ prsConflict: 1, prsReady: 1, runsFailed: 1, runsOk: 1, branchesStale: 1 });
  });
});
