import { describe, expect, it } from "vitest";
import { eventInputSchema, fail, ok } from "./ninja-public-api-contract";

describe("public API contract", () => {
  const canonical = {
    projectId: "p1", eventId: "e1", eventName: "purchase" as const,
    occurredAt: "2026-09-14T00:00:00.000Z", visitorId: "visitor-1", sessionId: "session-1",
    valueCents: 1990, currency: "BRL" as const,
  };

  it("validates canonical event input", () => {
    expect(eventInputSchema.safeParse(canonical).success).toBe(true);
  });

  it("rejects incomplete identity, unsupported currency and unknown fields", () => {
    expect(eventInputSchema.safeParse({ ...canonical, visitorId: undefined }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...canonical, currency: "JPY" }).success).toBe(false);
    expect(eventInputSchema.safeParse({ ...canonical, unexpected: true }).success).toBe(false);
  });

  it("provides stable versioned envelopes", () => {
    expect(ok({ value: 1 }, "req_1", "2026-09-14T00:00:00.000Z").meta).toEqual({
      requestId: "req_1", version: "v1", observedAt: "2026-09-14T00:00:00.000Z",
    });
    expect(fail("UNAUTHORIZED", "No", "req_2", "2026-09-14T00:00:00.000Z").error?.code).toBe("UNAUTHORIZED");
  });
});
