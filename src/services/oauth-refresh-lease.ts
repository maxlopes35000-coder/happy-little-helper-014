/**
 * Regras puras da renovação OAuth com lease atômica.
 * Quem executa: src/services/integration-accounts.server.ts (refreshIntegrationConnection).
 * O banco decide quem tem a lease (ninja_claim_integration_refresh); aqui só classificamos
 * falhas, calculamos backoff e elegibilidade — nada de I/O.
 */

export const REFRESH_LEASE_SECONDS = 60;
/** Precisa ser bem menor que a lease, para a gravação acontecer antes de ela expirar. */
export const PROVIDER_TIMEOUT_MS = 15_000;
export const MAX_TRANSIENT_ATTEMPTS = 8;

export type RefreshFailureKind = "permanent" | "transient";

/** Códigos OAuth 2.0 (RFC 6749 §5.2) que não melhoram tentando de novo. */
const PERMANENT_OAUTH_CODES = new Set([
  "invalid_grant",
  "invalid_client",
  "unauthorized_client",
  "unsupported_grant_type",
  "invalid_scope",
  "access_denied",
]);

export function oauthErrorCode(message: string): string | null {
  const prefix = "oauth_refresh_failed:";
  return message.startsWith(prefix) ? message.slice(prefix.length) : null;
}

export function classifyRefreshError(message: string): RefreshFailureKind {
  const code = oauthErrorCode(message);
  if (code && PERMANENT_OAUTH_CODES.has(code)) return "permanent";
  if (message === "integration_refresh_persist_failed_after_rotation") return "permanent";
  return "transient";
}

export function refreshBackoffMs(attempt: number): number {
  return Math.min(60 * 60_000, Math.max(30_000, 2 ** Math.min(Math.max(attempt, 0), 10) * 1_000));
}

/** Mensagem segura para log/banco: só o código, nunca corpo de resposta ou token. */
export function safeRefreshError(error: unknown): string {
  const raw = error instanceof Error ? error.message : "oauth_refresh_failed";
  const cleaned = raw.replace(/[^a-z0-9_:.\-]/gi, "_").slice(0, 120);
  return cleaned || "oauth_refresh_failed";
}

export type RefreshFailurePlan = {
  status: "error" | "expired";
  sync_status: "error" | "stale";
  refresh_attempts: number;
  next_refresh_at: string | null;
  last_error: string;
  clearRefreshToken: boolean;
};

export function planRefreshFailure(input: { attempt: number; message: string; now: number }): RefreshFailurePlan {
  const kind = classifyRefreshError(input.message);
  if (kind === "permanent") {
    return {
      status: "expired",
      sync_status: "stale",
      refresh_attempts: input.attempt,
      next_refresh_at: null,
      last_error: input.message,
      // invalid_grant = refresh token revogado/consumido: nunca reutilizar.
      clearRefreshToken: oauthErrorCode(input.message) === "invalid_grant"
        || input.message === "integration_refresh_persist_failed_after_rotation",
    };
  }
  if (input.attempt >= MAX_TRANSIENT_ATTEMPTS) {
    return {
      status: "expired",
      sync_status: "stale",
      refresh_attempts: input.attempt,
      next_refresh_at: null,
      last_error: `${input.message}|max_attempts`,
      clearRefreshToken: false,
    };
  }
  return {
    status: "error",
    sync_status: "error",
    refresh_attempts: input.attempt,
    next_refresh_at: new Date(input.now + refreshBackoffMs(input.attempt)).toISOString(),
    last_error: input.message,
    clearRefreshToken: false,
  };
}

/** Quais conexões o agendador tenta. "error" volta a ser tentada quando o backoff vence. */
export function isRefreshDue(row: {
  status?: unknown;
  next_refresh_at?: unknown;
  access_token_expires_at?: unknown;
}, now: number): boolean {
  const status = String(row.status ?? "");
  const next = row.next_refresh_at ? new Date(String(row.next_refresh_at)).getTime() : 0;
  const expiry = row.access_token_expires_at ? new Date(String(row.access_token_expires_at)).getTime() : 0;
  if (status === "error") return next > 0 && next <= now;
  if (status !== "connected") return false;
  return (next > 0 && next <= now) || (expiry > 0 && expiry <= now + 5 * 60_000);
}

/** A resposta do provedor só é gravada se trouxer access_token não vazio. */
export function validateRefreshPayload(payload: Record<string, unknown>): {
  accessToken: string;
  rotatedRefreshToken: string | null;
  expiresInSeconds: number | null;
} {
  const accessToken = typeof payload.access_token === "string" ? payload.access_token.trim() : "";
  if (!accessToken) throw new Error("oauth_refresh_access_token_missing");
  const rotated = typeof payload.refresh_token === "string" && payload.refresh_token.trim()
    ? payload.refresh_token.trim()
    : null;
  const expiresIn = Number(payload.expires_in);
  return {
    accessToken,
    rotatedRefreshToken: rotated,
    expiresInSeconds: Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : null,
  };
}
