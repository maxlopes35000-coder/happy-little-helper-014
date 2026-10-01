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

function latestResultByArea(
  results: readonly FinalAuditResult[],
): Map<FinalAuditArea, FinalAuditResult> {
  const latest = new Map<FinalAuditArea, FinalAuditResult>();

  for (const result of results) {
    const current = latest.get(result.area);
    if (!current || result.observedAt >= current.observedAt) {
      latest.set(result.area, result);
    }
  }

  return latest;
}

export function isFinalAuditComplete(results: readonly FinalAuditResult[]): boolean {
  const latest = latestResultByArea(results);
  return FINAL_AUDIT_AREAS.every((area) => latest.get(area)?.status === "pass");
}

export function summarizeFinalAudit(results: readonly FinalAuditResult[]) {
  const latest = latestResultByArea(results);
  const currentResults = Array.from(latest.values());

  return {
    passed: FINAL_AUDIT_AREAS.filter((area) => latest.get(area)?.status === "pass"),
    failed: currentResults.filter((result) => result.status === "fail").map((result) => result.area),
    blocked: currentResults.filter((result) => result.status === "blocked").map((result) => result.area),
    missing: FINAL_AUDIT_AREAS.filter((area) => !latest.has(area)),
    complete: isFinalAuditComplete(results),
  };
}

export function finalAuditDecision(results: readonly FinalAuditResult[]) {
  const summary = summarizeFinalAudit(results);
  if (summary.failed.length > 0) return "blocked_by_failure" as const;
  if (summary.blocked.length > 0) return "blocked_by_dependency" as const;
  return summary.complete ? "ready_for_operational_review" as const : "incomplete_evidence" as const;
}
