import { describe, expect, it } from "vitest";
import { validateTrackingEvent } from "./ninja-tracking-contract";
import { checkNinjaApiRateLimit } from "./ninja-api-rate-limit";
import { decideIdempotency } from "./ninja-api-idempotency";

describe("NINJA V1 endpoint contract E2E gates", () => {
  it("accepts a canonical observed event payload at the API boundary", () => {
    expect(validateTrackingEvent({ projectId: "p1", eventId: "e1", event: "purchase", visitorId: "v1", sessionId: "s1", occurredAt: "2026-09-15T12:00:00Z", valueCents: 19900, currency: "BRL", utm: { source: "meta", medium: "paid", campaign: "launch" } })).toEqual([]);
  });
  it("protects the mutating path with idempotency", () => {
    const record = { key: "p1:k", projectId: "p1", requestHash: "h", responseStatus: 201, responseBody: "{}", createdAt: "2026-09-15T12:00:00Z" };
    expect(decideIdempotency("p1", "k", "h", record).kind).toBe("replay");
    expect(decideIdempotency("p1", "k", "different", record).kind).toBe("conflict");
  });
  it("enforces the endpoint rate-limit gate", () => {
    expect(checkNinjaApiRateLimit("e2e-key", 1, 5_000).allowed).toBe(true);
    expect(checkNinjaApiRateLimit("e2e-key", 1, 5_001).allowed).toBe(false);
  });
});
