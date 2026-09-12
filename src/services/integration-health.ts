export type IntegrationHealth = "disconnected" | "connecting" | "healthy" | "degraded" | "failed";

export type IntegrationHealthSnapshot = {
  provider: string;
  status: IntegrationHealth;
  checkedAt: string;
  message: string;
  retryable: boolean;
};

/**
 * Shared resilience policy for external integrations.
 * Failures are represented explicitly so one provider outage does not
 * make the platform pretend that data is current or healthy.
 */
export function normalizeIntegrationFailure(
  provider: string,
  error: unknown,
  retryable = true,
): IntegrationHealthSnapshot {
  const message = error instanceof Error ? error.message : "Unknown integration failure";
  return {
    provider,
    status: "failed",
    checkedAt: new Date().toISOString(),
    message,
    retryable,
  };
}

export function isUsable(snapshot: IntegrationHealthSnapshot) {
  return snapshot.status === "healthy" || snapshot.status === "degraded";
}
