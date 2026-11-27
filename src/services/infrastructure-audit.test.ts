import { describe, expect, it } from "vitest";
import { backendIssues, compareCounts, cutoverBlockers, qualityState, type CutoverEvidence } from "./infrastructure-audit";

const complete: CutoverEvidence = {
  backupRestored: true, storageVerified: true, authVerified: true, schemaCompared: true,
  dataCompared: true, moduleTestsPassed: true, stagingTarget: "isolated", productionTarget: "live", ownerAuthorized: true,
};

describe("Operação Elite: evidence before readiness", () => {
  it("code without a real test cannot be green", () => {
    expect(qualityState({ implemented: true, broken: false, realTest: null, pending: [] })).toBe("AMARELO");
  });
  it("a failed real test cannot be green", () => {
    expect(qualityState({ implemented: true, broken: false, realTest: { passed: false, at: "2026-11-27T03:00:00Z", source: "browser" }, pending: [] })).toBe("AMARELO");
  });
  it("pending dependencies cannot be green", () => {
    expect(qualityState({ implemented: true, broken: false, realTest: { passed: true, at: "2026-11-27T03:00:00Z", source: "browser" }, pending: ["external account"] })).toBe("AMARELO");
  });
  it("working real evidence can be green", () => {
    expect(qualityState({ implemented: true, broken: false, realTest: { passed: true, at: "2026-11-27T03:00:00Z", source: "browser" }, pending: [] })).toBe("VERDE");
  });
  it("missing implementation is red", () => {
    expect(qualityState({ implemented: false, broken: false, realTest: null, pending: [] })).toBe("VERMELHO");
  });
  it("missing destination is unverified, not zero or equivalent", () => {
    expect(compareCounts([{ name: "tables", source: 131, destination: null }])[0]?.result).toBe("NAO_VERIFICADO");
  });
  it("historical 131 versus 82 tables is divergent", () => {
    expect(compareCounts([{ name: "tables", source: 131, destination: 82 }])[0]?.result).toBe("DIVERGENTE");
  });
  it("matching counts alone never claim data integrity", () => {
    expect(compareCounts([{ name: "tables", source: 131, destination: 131 }])[0]?.result).toBe("CONTAGEM_IGUAL");
  });
  it("flags silent fallback", () => {
    expect(backendIssues({ environment: "production", browserTarget: "origin", serverTarget: "origin", expectedTarget: "origin", fallbackUsed: true })).toEqual(["implicit_fallback"]);
  });
  it("flags mixed browser and server targets", () => {
    expect(backendIssues({ environment: "staging", browserTarget: "destination", serverTarget: "origin", expectedTarget: "destination", fallbackUsed: false })).toEqual(["browser_server_mismatch", "unexpected_target"]);
  });
  it("requires explicit expected target", () => {
    expect(backendIssues({ environment: "development", browserTarget: "origin", serverTarget: "origin", expectedTarget: null, fallbackUsed: false })).toContain("expected_target_missing");
  });
  it("requires a restored backup, not just a snapshot", () => {
    expect(cutoverBlockers({ ...complete, backupRestored: false })).toEqual(["backupRestored"]);
  });
  it("requires storage separately", () => {
    expect(cutoverBlockers({ ...complete, storageVerified: false })).toEqual(["storageVerified"]);
  });
  it("requires specific owner authorization", () => {
    expect(cutoverBlockers({ ...complete, ownerAuthorized: false })).toEqual(["ownerAuthorized"]);
  });
  it("never treats production as isolated staging", () => {
    expect(cutoverBlockers({ ...complete, stagingTarget: "live" })).toEqual(["isolatedStagingRequired"]);
  });
  it("all gates individually block cutover", () => {
    for (const check of ["authVerified", "schemaCompared", "dataCompared", "moduleTestsPassed"] as const) {
      expect(cutoverBlockers({ ...complete, [check]: false })).toEqual([check]);
    }
    expect(cutoverBlockers(complete)).toEqual([]);
  });
});