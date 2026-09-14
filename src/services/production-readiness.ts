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


export type ReadinessSummary = {
  requiredPassed: number;
  requiredTotal: number;
  optionalPassed: number;
  optionalTotal: number;
  completionPercent: number;
};

export function summarizeProductionReadiness(
  report: ProductionReadinessReport,
): ReadinessSummary {
  const required = report.checks.filter((check) => check.required);
  const optional = report.checks.filter((check) => !check.required);
  const requiredPassed = required.filter((check) => check.passed).length;
  const optionalPassed = optional.filter((check) => check.passed).length;
  const total = report.checks.length;
  const passed = report.checks.filter((check) => check.passed).length;
  return {
    requiredPassed,
    requiredTotal: required.length,
    optionalPassed,
    optionalTotal: optional.length,
    completionPercent: total === 0 ? 0 : Math.round((passed / total) * 100),
  };
}


/**
 * A release gate requires at least one required check and no required failures.
 * This prevents an empty checklist from accidentally being treated as production-ready.
 */
export function passesProductionReleaseGate(
  report: ProductionReadinessReport,
): boolean {
  const requiredChecks = report.checks.filter((check) => check.required);
  return requiredChecks.length > 0 && report.ready && requiredChecks.every((check) => check.passed);
}


export type ReleaseGateResult = {
  allowed: boolean;
  blockers: string[];
};

/** Produces an explicit release decision that can be surfaced to operators. */
export function evaluateProductionReleaseGate(
  report: ProductionReadinessReport,
): ReleaseGateResult {
  const blockers = [...report.blockingFailures];
  const requiredChecks = report.checks.filter((check) => check.required);
  if (requiredChecks.length === 0) blockers.push("no required production checks configured");
  return { allowed: blockers.length === 0 && requiredChecks.every((check) => check.passed), blockers };
}


export type SystemValidationResult = {
  passed: boolean;
  failures: string[];
  checked: number;
  passedChecks: number;
};

/**
 * Final validation helper for the release checklist.
 * Every supplied check must pass; empty validations never count as success.
 */
export function validateSystemChecks(
  checks: Array<{ name: string; passed: boolean }>,
): SystemValidationResult {
  const failures = checks.filter((check) => !check.passed).map((check) => check.name);
  return {
    passed: checks.length > 0 && failures.length === 0,
    failures,
    checked: checks.length,
    passedChecks: checks.length - failures.length,
  };
}


export type FinalValidationChecklist = {
  payments: boolean;
  tracking: boolean;
  integrations: boolean;
  authentication: boolean;
  productionReadiness: boolean;
};

export function buildFinalValidationChecks(
  checklist: FinalValidationChecklist,
): Array<{ name: string; passed: boolean }> {
  return [
    { name: "payments", passed: checklist.payments },
    { name: "tracking", passed: checklist.tracking },
    { name: "integrations", passed: checklist.integrations },
    { name: "authentication", passed: checklist.authentication },
    { name: "production-readiness", passed: checklist.productionReadiness },
  ];
}


export type FinalReleaseReport = {
  validation: SystemValidationResult;
  release: ReleaseGateResult;
  readyForRelease: boolean;
};

/** Combines cross-system validation with the production release gate. */
export function evaluateFinalRelease(
  checklist: FinalValidationChecklist,
  readiness: ProductionReadinessReport,
): FinalReleaseReport {
  const validation = validateSystemChecks(buildFinalValidationChecks(checklist));
  const release = evaluateProductionReleaseGate(readiness);
  return {
    validation,
    release,
    readyForRelease: validation.passed && release.allowed,
  };
}


export type OperationalBlocker = {
  area: "authentication" | "payments" | "tracking" | "integrations" | "production";
  message: string;
  required: boolean;
};

/** Converts final validation failures into actionable operator-facing blockers. */
export function summarizeOperationalBlockers(
  finalReport: FinalReleaseReport,
): OperationalBlocker[] {
  const blockers: OperationalBlocker[] = finalReport.validation.failures.map((name) => ({
    area: name === "production-readiness" ? "production" : name as OperationalBlocker["area"],
    message: `${name} validation has not passed`,
    required: true,
  }));
  finalReport.release.blockers.forEach((message) => {
    if (!blockers.some((item) => item.message === message)) {
      blockers.push({ area: "production", message, required: true });
    }
  });
  return blockers;
}
