import { redactSensitive } from "./stage11-security";
import {
  classifyInfrastructureHealth,
  type InfrastructureCheck,
  type InfrastructureEnvironment,
  type InfrastructureHealth,
} from "./stage12-infrastructure";

export type RuntimeEnvironment = InfrastructureEnvironment;

export type RuntimeObservabilityEvent = {
  event: string;
  requestId: string;
  observedAt: string;
  environment: RuntimeEnvironment;
  outcome: "success" | "failure" | "blocked";
  detail?: Record<string, unknown>;
};

export type RuntimeHealthReport = {
  environment: RuntimeEnvironment;
  health: InfrastructureHealth;
  observedAt: string;
  checks: readonly InfrastructureCheck[];
};

const ENVIRONMENTS = ["development", "testing", "staging", "production"] as const;

export function normalizeRuntimeEnvironment(value: string | undefined): RuntimeEnvironment {
  const normalized = value?.trim().toLowerCase();
  return (ENVIRONMENTS as readonly string[]).includes(normalized ?? "")
    ? (normalized as RuntimeEnvironment)
    : "development";
}

export function createRuntimeHealthReport(
  environment: RuntimeEnvironment,
  checks: readonly InfrastructureCheck[],
  observedAt = new Date().toISOString(),
): RuntimeHealthReport {
  return {
    environment,
    health: classifyInfrastructureHealth(checks),
    observedAt,
    checks: checks.map((check) => ({ ...check })),
  };
}

export function validateRequiredEnvironment(
  environment: RuntimeEnvironment,
  values: Record<string, string | undefined>,
  requiredKeys: readonly string[],
): { valid: boolean; missing: string[] } {
  if (environment !== "production") return { valid: true, missing: [] };
  const missing = requiredKeys.filter((key) => {
    const value = values[key];
    return typeof value !== "string" || value.trim().length === 0;
  });
  return { valid: missing.length === 0, missing };
}

export function toSafeObservabilityEvent(event: RuntimeObservabilityEvent): RuntimeObservabilityEvent {
  const safeEvent: RuntimeObservabilityEvent = {
    event: event.event,
    requestId: event.requestId,
    observedAt: event.observedAt,
    environment: event.environment,
    outcome: event.outcome,
  };

  if (event.detail !== undefined) {
    safeEvent.detail = redactSensitive(event.detail);
  }

  return safeEvent;
}
