export const INFRASTRUCTURE_POLICY = {
  environments: ["development", "testing", "staging", "production"] as const,
  healthStates: ["healthy", "degraded", "down", "unknown"] as const,
  deploymentStates: ["pending", "building", "testing", "staging", "ready", "released", "rolled_back", "failed"] as const,
  dataStates: ["OBSERVED", "ESTIMATED", "DEMO", "INSUFFICIENT_DATA", "NOT_CONNECTED"] as const,
  requiredGates: ["build", "typescript", "unit", "lint", "security", "e2e"] as const,
} as const;

export type InfrastructureEnvironment = (typeof INFRASTRUCTURE_POLICY.environments)[number];
export type InfrastructureHealth = (typeof INFRASTRUCTURE_POLICY.healthStates)[number];
export type DeploymentState = (typeof INFRASTRUCTURE_POLICY.deploymentStates)[number];

export type InfrastructureCheck = {
  name: string;
  status: "pass" | "fail" | "blocked";
  observedAt: string;
  detail?: string;
};

export function isProductionReleaseEligible(checks: readonly InfrastructureCheck[]): boolean {
  const required = new Set(INFRASTRUCTURE_POLICY.requiredGates);
  const completed = new Set(checks.filter((check) => check.status === "pass").map((check) => check.name));
  return [...required].every((gate) => completed.has(gate));
}

export function classifyInfrastructureHealth(checks: readonly InfrastructureCheck[]): InfrastructureHealth {
  if (!checks.length) return "unknown";
  if (checks.some((check) => check.status === "fail")) return "down";
  if (checks.some((check) => check.status === "blocked")) return "degraded";
  return "healthy";
}

export function normalizeDeploymentState(value: string): DeploymentState {
  if ((INFRASTRUCTURE_POLICY.deploymentStates as readonly string[]).includes(value)) return value as DeploymentState;
  return "pending";
}

export function normalizeEnvironment(value: string | undefined): InfrastructureEnvironment {
  const candidate = value?.trim().toLowerCase();
  if ((INFRASTRUCTURE_POLICY.environments as readonly string[]).includes(candidate ?? "")) return candidate as InfrastructureEnvironment;
  return "development";
}

export function validateProductionConfiguration(
  environment: InfrastructureEnvironment,
  values: Record<string, string | undefined>,
  requiredKeys: readonly string[],
): { valid: boolean; missing: string[] } {
  if (environment !== "production") return { valid: true, missing: [] };
  const missing = requiredKeys.filter((key) => !values[key]?.trim());
  return { valid: missing.length === 0, missing };
}

export type ObservabilityEvent = {
  event: string;
  requestId: string;
  environment: InfrastructureEnvironment;
  observedAt: string;
  outcome: "success" | "failure" | "blocked";
  detail?: string;
};

export function createObservabilityEvent(
  input: Omit<ObservabilityEvent, "observedAt"> & { observedAt?: string },
): ObservabilityEvent {
  return { ...input, observedAt: input.observedAt ?? new Date().toISOString() };
}
