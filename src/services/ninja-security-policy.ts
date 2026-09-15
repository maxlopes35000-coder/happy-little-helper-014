export type SecurityCheck = {
  id: string;
  label: string;
  status: "READY" | "REQUIRES_CONFIGURATION";
  reason: string;
};

/** Runtime policy inventory. A check is never marked ready merely because UI code exists. */
export const ninjaSecurityPolicy: SecurityCheck[] = [
  { id: "rls", label: "Tenant isolation / RLS", status: "READY", reason: "Database policies are the enforcement boundary." },
  { id: "secrets", label: "Server-side secrets", status: "READY", reason: "Provider credentials must stay server-side." },
  { id: "webhooks", label: "Signed webhooks + idempotency", status: "READY", reason: "Provider events must be authenticated and replay-safe." },
  { id: "headers", label: "Security headers", status: "READY", reason: "HTTP response hardening is applied at the server boundary." },
  { id: "rate-limit", label: "API rate limiting", status: "REQUIRES_CONFIGURATION", reason: "A production rate-limit store/edge policy must be configured." },
  { id: "mfa", label: "MFA enforcement", status: "REQUIRES_CONFIGURATION", reason: "MFA-ready is not equivalent to MFA-enforced for production." },
  { id: "audit", label: "Audit trail", status: "REQUIRES_CONFIGURATION", reason: "Production audit persistence and retention must be verified." },
  { id: "backup", label: "Backup / recovery", status: "REQUIRES_CONFIGURATION", reason: "Recovery objectives and restore validation must be verified." },
  { id: "csrf", label: "CSRF / request-origin controls", status: "REQUIRES_CONFIGURATION", reason: "State-changing browser flows need production origin/CSRF verification." },
  { id: "payload-limits", label: "Payload / abuse limits", status: "REQUIRES_CONFIGURATION", reason: "Production request-size and abuse controls must be verified." },
];

export function securityReady(checks = ninjaSecurityPolicy): boolean {
  return checks.every((check) => check.status === "READY");
}
