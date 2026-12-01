import { describe, expect, it } from "vitest";
import {
  classifyRefreshError,
  isRefreshDue,
  MAX_TRANSIENT_ATTEMPTS,
  planRefreshFailure,
  safeRefreshError,
  validateRefreshPayload,
} from "./oauth-refresh-lease";

const NOW = Date.parse("2026-12-01T00:00:00Z");

describe("regras puras da renovação OAuth", () => {
  it("token revogado (invalid_grant) é permanente e apaga o refresh token", () => {
    expect(classifyRefreshError("oauth_refresh_failed:invalid_grant")).toBe("permanent");
    const plan = planRefreshFailure({ attempt: 1, message: "oauth_refresh_failed:invalid_grant", now: NOW });
    expect(plan).toMatchObject({ status: "expired", next_refresh_at: null, clearRefreshToken: true });
  });

  it("credencial do app errada é permanente mas não apaga o token do usuário", () => {
    const plan = planRefreshFailure({ attempt: 1, message: "oauth_refresh_failed:invalid_client", now: NOW });
    expect(plan).toMatchObject({ status: "expired", clearRefreshToken: false });
  });

  it("erro temporário volta com backoff e continua elegível depois dele", () => {
    const plan = planRefreshFailure({ attempt: 2, message: "oauth_refresh_network_or_timeout", now: NOW });
    expect(plan.status).toBe("error");
    expect(plan.next_refresh_at).not.toBeNull();
    const next = Date.parse(plan.next_refresh_at!);
    expect(isRefreshDue({ status: "error", next_refresh_at: plan.next_refresh_at }, next - 1)).toBe(false);
    expect(isRefreshDue({ status: "error", next_refresh_at: plan.next_refresh_at }, next)).toBe(true);
  });

  it("erro temporário para de tentar após o limite", () => {
    const plan = planRefreshFailure({ attempt: MAX_TRANSIENT_ATTEMPTS, message: "oauth_refresh_failed:http_503", now: NOW });
    expect(plan).toMatchObject({ status: "expired", next_refresh_at: null });
  });

  it("revogada e expirada nunca entram na fila do agendador", () => {
    const past = new Date(NOW - 1000).toISOString();
    expect(isRefreshDue({ status: "revoked", next_refresh_at: past }, NOW)).toBe(false);
    expect(isRefreshDue({ status: "expired", next_refresh_at: past }, NOW)).toBe(false);
    expect(isRefreshDue({ status: "connected", access_token_expires_at: new Date(NOW + 60_000).toISOString() }, NOW)).toBe(true);
  });

  it("resposta sem access_token não é aceita", () => {
    expect(() => validateRefreshPayload({ refresh_token: "r" })).toThrow("oauth_refresh_access_token_missing");
    expect(validateRefreshPayload({ access_token: "a", expires_in: 3600 }).rotatedRefreshToken).toBeNull();
  });

  it("mensagem de erro gravada não carrega conteúdo livre", () => {
    expect(safeRefreshError(new Error("oauth_refresh_failed:bad token=abc def"))).not.toContain(" ");
  });
});
