import { describe, expect, it } from "vitest";
import {
  isAllowedMutationOrigin,
  isJsonRequest,
  isLiveApiKey,
  isRequestWithinSecurityLimits,
  isSupportedApiScope,
  redactSensitive,
  safeRequestId,
  sanitizePublicRecord,
  SECURITY_LIMITS,
} from "./stage11-security";

describe("Stage 11 security primitives", () => {
  it("accepts only explicit mutation origins", () => {
    const request = new Request("https://app.example.test/api/v1/orders", { method: "POST", headers: { Origin: "https://app.example.test" } });
    expect(isAllowedMutationOrigin(request, ["https://app.example.test"])).toBe(true);
    expect(isAllowedMutationOrigin(request, ["https://evil.example"])).toBe(false);
  });

  it("fails closed for malformed origins", () => {
    const request = new Request("https://app.example.test/api", { headers: { Origin: "not a url" } });
    expect(isAllowedMutationOrigin(request, ["https://app.example.test"])).toBe(false);
  });

  it("enforces URL and body-size limits", () => {
    const small = new Request("https://app.example.test/api/v1/events", { headers: { "content-length": String(SECURITY_LIMITS.maxBodyBytes) } });
    const large = new Request("https://app.example.test/api/v1/events", { headers: { "content-length": String(SECURITY_LIMITS.maxBodyBytes + 1) } });
    expect(isRequestWithinSecurityLimits(small)).toBe(true);
    expect(isRequestWithinSecurityLimits(large)).toBe(false);
  });

  it("recognizes only the documented API scopes", () => {
    expect(isSupportedApiScope("events:write")).toBe(true);
    expect(isSupportedApiScope("admin:write")).toBe(false);
  });

  it("validates the live API key format without accepting malformed credentials", () => {
    expect(isLiveApiKey("ninja_live_valid_token-123")).toBe(true);
    expect(isLiveApiKey("ninja_test_valid_token-123")).toBe(false);
    expect(isLiveApiKey("ninja_live_bad token")).toBe(false);
  });

  it("requires JSON for JSON API requests", () => {
    expect(isJsonRequest(new Request("https://app.example.test/api", { headers: { "content-type": "application/json" } }))).toBe(true);
    expect(isJsonRequest(new Request("https://app.example.test/api", { headers: { "content-type": "text/plain" } }))).toBe(false);
  });

  it("redacts nested secrets without leaking sensitive values", () => {
    const source = { user: { email: "user@example.test", password: "do-not-log" }, authorization: "Bearer secret", nested: [{ apiKey: "ninja_live_secret" }] };
    expect(redactSensitive(source)).toEqual({ user: { email: "user@example.test", password: "[REDACTED]" }, authorization: "[REDACTED]", nested: [{ apiKey: "[REDACTED]" }] });
  });

  it("sanitizes public records by default", () => {
    expect(sanitizePublicRecord({ id: "1", status: "paid", token: "secret", checkout_idempotency_key: "hidden" })).toEqual({ id: "1", status: "paid" });
  });

  it("accepts safe request ids and replaces unsafe values", () => {
    expect(safeRequestId("req_123-abc")).toBe("req_123-abc");
    expect(safeRequestId("<script>alert(1)</script>")).not.toContain("script");
  });
});
