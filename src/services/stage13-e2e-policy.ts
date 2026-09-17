export const E2E_CRITICAL_FLOWS = [
  "authentication",
  "tenant-isolation",
  "tracking",
  "attribution-commerce",
  "checkout-payment",
  "api-v1-security",
  "creator-persistence",
  "error-observability",
] as const;

export type E2ECriticalFlow = (typeof E2E_CRITICAL_FLOWS)[number];
export type E2EStatus = "pass" | "fail" | "blocked";

export type E2EResult = {
  flow: E2ECriticalFlow;
  status: E2EStatus;
  observedAt: string;
  detail?: string;
};

export function hasCompleteE2EEvidence(results: readonly E2EResult[]): boolean {
  return E2E_CRITICAL_FLOWS.every((flow) =>
    results.some((result) => result.flow === flow && result.status === "pass"),
  );
}

export function summarizeE2E(results: readonly E2EResult[]) {
  return {
    passed: E2E_CRITICAL_FLOWS.filter((flow) => results.some((r) => r.flow === flow && r.status === "pass")),
    failed: results.filter((r) => r.status === "fail").map((r) => r.flow),
    blocked: results.filter((r) => r.status === "blocked").map((r) => r.flow),
    complete: hasCompleteE2EEvidence(results),
  };
}
