/** Offline audit rules only: never connect, migrate, publish or change runtime configuration. */
export type QualityState = "VERDE" | "AMARELO" | "VERMELHO";
export type Evidence = {
  implemented: boolean;
  broken: boolean;
  realTest: { passed: boolean; at: string; source: string } | null;
  pending: string[];
};

export function qualityState(evidence: Evidence): QualityState {
  if (!evidence.implemented || evidence.broken) return "VERMELHO";
  const test = evidence.realTest;
  if (!test || !test.passed || !test.source.trim() || !Number.isFinite(Date.parse(test.at)) || evidence.pending.length) return "AMARELO";
  return "VERDE";
}

export type BackendDeclaration = {
  environment: "development" | "staging" | "production";
  browserTarget: string | null;
  serverTarget: string | null;
  expectedTarget: string | null;
  fallbackUsed: boolean;
};

/** Compare non-secret target labels, never credentials or environment values. */
export function backendIssues(input: BackendDeclaration): string[] {
  const issues: string[] = [];
  if (!input.expectedTarget?.trim()) issues.push("expected_target_missing");
  if (!input.browserTarget?.trim()) issues.push("browser_target_missing");
  if (!input.serverTarget?.trim()) issues.push("server_target_missing");
  if (input.browserTarget && input.serverTarget && input.browserTarget !== input.serverTarget) issues.push("browser_server_mismatch");
  if (input.expectedTarget && [input.browserTarget, input.serverTarget].some(target => target && target !== input.expectedTarget)) issues.push("unexpected_target");
  if (input.fallbackUsed) issues.push("implicit_fallback");
  return issues;
}

export type CutoverEvidence = {
  backupRestored: boolean;
  storageVerified: boolean;
  authVerified: boolean;
  schemaCompared: boolean;
  dataCompared: boolean;
  moduleTestsPassed: boolean;
  stagingTarget: string | null;
  productionTarget: string | null;
  ownerAuthorized: boolean;
};

/** Readiness is not an executor and is never authorization by itself. */
export function cutoverBlockers(input: CutoverEvidence): string[] {
  const blockers: string[] = [];
  const checks = ["backupRestored", "storageVerified", "authVerified", "schemaCompared", "dataCompared", "moduleTestsPassed", "ownerAuthorized"] as const;
  for (const check of checks) if (!input[check]) blockers.push(check);
  if (!input.stagingTarget || !input.productionTarget || input.stagingTarget === input.productionTarget) blockers.push("isolatedStagingRequired");
  return blockers;
}

export type CountComparison = { name: string; source: number | null; destination: number | null };
export function compareCounts(rows: CountComparison[]) {
  return rows.map(row => ({
    ...row,
    result: row.source === null || row.destination === null ? "NAO_VERIFICADO" : row.source === row.destination ? "CONTAGEM_IGUAL" : "DIVERGENTE",
  }));
}