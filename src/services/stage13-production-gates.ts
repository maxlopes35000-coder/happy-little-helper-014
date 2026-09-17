export const PRODUCTION_GATES = [
  "build",
  "typescript",
  "unit",
  "lint",
  "security",
  "e2e",
] as const;

export type ProductionGateName = (typeof PRODUCTION_GATES)[number];
export type ProductionGateStatus = "pass" | "fail" | "blocked";

export type ProductionGateResult = {
  name: ProductionGateName;
  status: ProductionGateStatus;
  observedAt: string;
  detail?: string;
};

export function isProductionGateComplete(results: readonly ProductionGateResult[]): boolean {
  return PRODUCTION_GATES.every((gate) =>
    results.some((result) => result.name === gate && result.status === "pass"),
  );
}

export function summarizeProductionGates(results: readonly ProductionGateResult[]) {
  const failed = results.filter((result) => result.status === "fail").map((result) => result.name);
  const blocked = results.filter((result) => result.status === "blocked").map((result) => result.name);
  const passed = PRODUCTION_GATES.filter((gate) =>
    results.some((result) => result.name === gate && result.status === "pass"),
  );

  return {
    passed,
    failed,
    blocked,
    eligible: isProductionGateComplete(results),
  };
}

export function productionDecision(results: readonly ProductionGateResult[]) {
  const summary = summarizeProductionGates(results);
  if (summary.failed.length > 0) return "blocked_by_failure" as const;
  if (summary.blocked.length > 0) return "blocked_by_dependency" as const;
  return summary.eligible ? "ready_for_release" as const : "incomplete_evidence" as const;
}
