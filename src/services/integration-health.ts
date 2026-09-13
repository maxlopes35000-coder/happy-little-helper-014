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


export function integrationHealthFromReadiness(input: {
  provider: string;
  configured: boolean;
  connected: boolean;
  error?: string;
}): IntegrationHealthSnapshot {
  const status: IntegrationHealth = input.connected ? "healthy" : input.configured ? "connecting" : input.error ? "failed" : "disconnected";
  return {
    provider: input.provider,
    status,
    checkedAt: new Date().toISOString(),
    message: input.error ?? (input.connected ? "Provider connected and ready" : input.configured ? "Provider configured but not connected" : "Provider configuration required"),
    retryable: !input.connected,
  };
}
