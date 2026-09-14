export type ProductionReadinessCheck = {
  name: string;
  passed: boolean;
  required: boolean;
  detail?: string;
};

export type ProductionReadinessReport = {
  ready: boolean;
  blockingFailures: string[];
  checks: ProductionReadinessCheck[];
};

/**
 * Production is ready only when every required check passes.
 * Optional checks are reported without silently becoming blockers.
 */
export function assessProductionReadiness(
  checks: ProductionReadinessCheck[],
): ProductionReadinessReport {
  const failedRequired = checks.filter((check) => check.required && !check.passed);
  return {
    ready: failedRequired.length === 0,
    blockingFailures: failedRequired.map((check) => check.name),
    checks,
  };
}
