import { describe, expect, it } from "vitest";
import { eventInputSchema, fail, ok } from "./ninja-public-api-contract";
import { isApiKeyUsable } from "./ninja-api-key-policy";

describe("Stage 10 NINJA API integrity", () => {
  it("accepts a canonical observed event contract", () => {
    const parsed = eventInputSchema.safeParse({
      projectId: "project-1",
      eventId: "evt-1",
      eventName: "purchase",
      occurredAt: "2026-09-17T12:00:00Z",
      visitorId: "visitor-1",
      sessionId: "session-1",
      valueCents: 1990,
      currency: "BRL",
      utm: { source: "meta", medium: "paid", campaign: "camp-1" },
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects malformed or non-canonical events", () => {
    expect(eventInputSchema.safeParse({ projectId: "p", eventId: "e", eventName: "fake_event", occurredAt: "2026-09-17T12:00:00Z" }).success).toBe(false);
    expect(eventInputSchema.safeParse({ projectId: "p", eventId: "e", eventName: "purchase", occurredAt: "invalid" }).success).toBe(false);
    expect(eventInputSchema.safeParse({ projectId: "p", eventId: "e", eventName: "purchase", occurredAt: "2026-09-17T12:00:00Z", valueCents: -1 }).success).toBe(false);
  });

  it("keeps the API envelope versioned and traceable", () => {
    const success = ok({ accepted: true }, "req-1", "2026-09-17T12:00:00Z");
    const error = fail("UNAUTHORIZED", "Bearer API key required", "req-2", "2026-09-17T12:00:01Z");
    expect(success.meta).toEqual({ requestId: "req-1", version: "v1", observedAt: "2026-09-17T12:00:00Z" });
    expect(error.error?.code).toBe("UNAUTHORIZED");
    expect(error.meta.version).toBe("v1");
  });

  it("fails closed on API key lifecycle and scope", () => {
    const active = { id: "key-1", projectId: "project-1", scopes: ["events:write"] as const, revokedAt: null, expiresAt: null };
    expect(isApiKeyUsable({ ...active, scopes: [...active.scopes] }, "events:write")).toBe(true);
    expect(isApiKeyUsable({ ...active, scopes: [...active.scopes] }, "metrics:read")).toBe(false);
    expect(isApiKeyUsable({ ...active, scopes: [...active.scopes], expiresAt: "2026-09-01T00:00:00Z" }, "events:write", new Date("2026-09-02T00:00:00Z"))).toBe(false);
    expect(isApiKeyUsable({ ...active, scopes: [...active.scopes], revokedAt: "malformed" }, "events:write")).toBe(false);
  });
});
