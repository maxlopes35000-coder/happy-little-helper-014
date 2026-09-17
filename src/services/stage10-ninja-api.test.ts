import { describe, expect, it } from "vitest";
import { eventInputSchema, fail, ok } from "./ninja-public-api-contract";
import { apiKeysMatch, hashApiKey, isApiKeyUsable, isNinjaLiveApiKey, maskApiKey } from "./ninja-api-key-policy";
import { checkNinjaApiRateLimit } from "./ninja-api-rate-limit";
import { originAllowed, requestBodyWithinLimit } from "./ninja-request-security";

describe("Stage 10 NINJA API integrity", () => {
  const canonicalEvent = {
    projectId: "project-1",
    eventId: "evt-1",
    eventName: "purchase" as const,
    occurredAt: "2026-09-17T12:00:00Z",
    visitorId: "visitor-1",
    sessionId: "session-1",
    valueCents: 1990,
    currency: "BRL" as const,
    utm: { source: "meta", medium: "paid", campaign: "camp-1" },
  };

  it("accepts a canonical observed event contract", () => {
    expect(eventInputSchema.safeParse(canonicalEvent).success).toBe(true);
  });

  it("requires the canonical event identity and rejects malformed input", () => {
    expect(eventInputSchema.safeParse({ ...canonicalEvent, visitorId: undefined }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...canonicalEvent, sessionId: undefined }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...canonicalEvent, eventName: "fake_event" }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...canonicalEvent, occurredAt: "invalid" }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...canonicalEvent, valueCents: -1 }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...canonicalEvent, currency: "JPY" }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...canonicalEvent, unexpected: true }).success).toBe(false);
  });

  it("bounds UTM values and rejects oversized request fields", () => {
    const oversized = "x".repeat(513);
    expect(eventInputSchema.safeParse({ ...canonicalEvent, utm: { source: oversized } }).success).toBe(false);
    expect(requestBodyWithinLimit("x".repeat(10), 10)).toBe(true);
    expect(requestBodyWithinLimit("x".repeat(11), 10)).toBe(false);
    expect(requestBodyWithinLimit("x", 0)).toBe(false);
  });

  it("keeps the API envelope versioned and traceable", () => {
    const success = ok({ accepted: true }, "req-1", "2026-09-17T12:00:00Z");
    const error = fail("UNAUTHORIZED", "Bearer API key required", "req-2", "2026-09-17T12:00:01Z");
    expect(success.meta).toEqual({ requestId: "req-1", version: "v1", observedAt: "2026-09-17T12:00:00Z" });
    expect(success.requestId).toBe("req-1");
    expect(error.error?.code).toBe("UNAUTHORIZED");
    expect(error.meta.version).toBe("v1");
    expect(error.requestId).toBe("req-2");
  });

  it("fails closed on API key lifecycle, scope, and malformed dates", () => {
    const active = { id: "key-1", projectId: "project-1", scopes: ["events:write"] as const, revokedAt: null, expiresAt: null };
    expect(isApiKeyUsable({ ...active, scopes: [...active.scopes] }, "events:write")).toBe(true);
    expect(isApiKeyUsable({ ...active, scopes: [...active.scopes] }, "metrics:read")).toBe(false);
    expect(isApiKeyUsable({ ...active, scopes: [...active.scopes], expiresAt: "2026-09-01T00:00:00Z" }, "events:write", new Date("2026-09-02T00:00:00Z"))).toBe(false);
    expect(isApiKeyUsable({ ...active, scopes: [...active.scopes], revokedAt: "2026-09-01T00:00:00Z" }, "events:write", new Date("2026-09-02T00:00:00Z"))).toBe(false);
    expect(isApiKeyUsable({ ...active, scopes: [...active.scopes], revokedAt: "malformed" }, "events:write")).toBe(false);
    expect(isApiKeyUsable({ ...active, scopes: [...active.scopes], expiresAt: "malformed" }, "events:write")).toBe(false);
  });

  it("enforces the live API key format and hashes only the presented secret", async () => {
    const raw = "ninja_live_0123456789abcdef";
    expect(isNinjaLiveApiKey(raw)).toBe(true);
    expect(isNinjaLiveApiKey("ninja_test_0123456789abcdef")).toBe(false);
    const hash = await hashApiKey(raw);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toContain(raw);
    expect(await apiKeysMatch(hash, raw)).toBe(true);
    expect(await apiKeysMatch(hash, `${raw}x`)).toBe(false);
  });

  it("never exposes the raw API key when masking", () => {
    const raw = "ninja_live_0123456789abcdef";
    const masked = maskApiKey(raw);
    expect(masked).not.toContain(raw);
    expect(masked.endsWith(raw.slice(-4))).toBe(true);
  });

  it("enforces a deterministic per-key rate-limit boundary", () => {
    const now = 1_000_000;
    const first = checkNinjaApiRateLimit("stage10-key-a", 2, now);
    const second = checkNinjaApiRateLimit("stage10-key-a", 2, now + 1);
    const third = checkNinjaApiRateLimit("stage10-key-a", 2, now + 2);
    const reset = checkNinjaApiRateLimit("stage10-key-a", 2, now + 60_001);
    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    expect(reset.allowed).toBe(true);
  });

  it("fails closed on cross-origin browser requests unless explicitly allowed", () => {
    expect(originAllowed(null, [])).toBe(true);
    expect(originAllowed("https://trusted.example", [])).toBe(false);
    expect(originAllowed("https://trusted.example", ["https://trusted.example"])).toBe(true);
    expect(originAllowed("https://evil.example", ["https://trusted.example"])).toBe(false);
  });
});
