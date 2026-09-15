import { describe, expect, it } from "vitest";
import { isApiKeyUsable, maskApiKey } from "./ninja-api-key-policy";

describe("API key policy", () => {
  const base = { id: "key_1", projectId: "project_1", scopes: ["events:write"] as const };
  it("accepts an active key with the required scope", () => {
    expect(isApiKeyUsable({ ...base, scopes: [...base.scopes], revokedAt: null, expiresAt: null }, "events:write")).toBe(true);
    expect(isApiKeyUsable({ ...base, scopes: [...base.scopes], revokedAt: null, expiresAt: null }, "metrics:read")).toBe(false);
  });
  it("rejects expired and revoked keys", () => {
    expect(isApiKeyUsable({ ...base, scopes: [...base.scopes], revokedAt: "2026-09-01T00:00:00Z", expiresAt: null }, "events:write", new Date("2026-09-02T00:00:00Z"))).toBe(false);
    expect(isApiKeyUsable({ ...base, scopes: [...base.scopes], revokedAt: null, expiresAt: "2026-09-01T00:00:00Z" }, "events:write", new Date("2026-09-02T00:00:00Z"))).toBe(false);
  });
  it("fails closed on malformed revocation or expiration dates", () => {
    expect(isApiKeyUsable({ ...base, scopes: [...base.scopes], revokedAt: "not-a-date", expiresAt: null }, "events:write")).toBe(false);
    expect(isApiKeyUsable({ ...base, scopes: [...base.scopes], revokedAt: null, expiresAt: "not-a-date" }, "events:write")).toBe(false);
  });
  it("masks secrets", () => expect(maskApiKey("ninja_live_123456789")).toBe("ninj••••••••6789"));
});
