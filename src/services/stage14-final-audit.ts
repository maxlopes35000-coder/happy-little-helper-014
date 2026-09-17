export const FINAL_AUDIT_AREAS = [
  "tracking",
  "attribution",
  "commerce-checkout",
  "ninja-pay",
  "ninja-ai",
  "market-radar-globe",
  "ads",
  "crm-funnels-automations",
  "creator-studio",
  "ninja-api",
  "security",
  "infrastructure",
  "e2e-production-gates",
  "ninja-seo-auto",
  "ninja-demand-finder",
  "ninja-media-amplifier",
] as const;

export type FinalAuditArea = (typeof FINAL_AUDIT_AREAS)[number];
export type FinalAuditStatus = "pass" | "fail" | "blocked" | "missing";

export type FinalAuditResult = {
  area: FinalAuditArea;
  status: FinalAuditStatus;
  observedAt: string;
  detail?: string;
};

export function isFinalAuditComplete(results: readonly FinalAuditResult[]): boolean {
  return FINAL_AUDIT_AREAS.every((area) =>
    results.some((result) => result.area === area && result.status === "pass"),
  );
}

export function summarizeFinalAudit(results: readonly FinalAuditResult[]) {
  return {
    passed: FINAL_AUDIT_AREAS.filter((area) => results.some((r) => r.area === area && r.status === "pass")),
    failed: results.filter((r) => r.status === "fail").map((r) => r.area),
    blocked: results.filter((r) => r.status === "blocked").map((r) => r.area),
    missing: FINAL_AUDIT_AREAS.filter((area) => !results.some((r) => r.area === area)),
    complete: isFinalAuditComplete(results),
  };
}

export function finalAuditDecision(results: readonly FinalAuditResult[]) {
  const summary = summarizeFinalAudit(results);
  if (summary.failed.length > 0) return "blocked_by_failure" as const;
  if (summary.blocked.length > 0) return "blocked_by_dependency" as const;
  return summary.complete ? "ready_for_operational_review" as const : "incomplete_evidence" as const;
}
