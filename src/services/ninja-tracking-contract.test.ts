import { describe, expect, it } from "vitest";
import { isNinjaCurrency, normalizeNinjaCurrency, validateTrackingEvent } from "./ninja-tracking-contract";

describe("NINJA tracking contract", () => {
  const base = {
    projectId: "p1", eventId: "e1", event: "purchase" as const,
    visitorId: "v1", sessionId: "s1", occurredAt: "2026-09-15T04:00:00Z",
  };

  it("accepts a canonical event", () => expect(validateTrackingEvent(base)).toEqual([]));
  it("rejects missing identity and invalid values", () => {
    expect(validateTrackingEvent({ ...base, visitorId: "", valueCents: -1 })).toEqual([
      "visitorId is required", "valueCents must be a non-negative integer",
    ]);
  });
  it("canonicalizes supported currency case-insensitively", () => {
    expect(isNinjaCurrency(" brl ")).toBe(true);
    expect(normalizeNinjaCurrency(" eur ")).toBe("EUR");
    expect(normalizeNinjaCurrency("XYZ")).toBeNull();
  });
  it("requires currency for monetized events", () => {
    expect(validateTrackingEvent({ ...base, valueCents: 100 })).toContain("currency is required when valueCents is provided");
  });
  it("rejects unsupported currency and oversized UTM values", () => {
    expect(validateTrackingEvent({ ...base, currency: "XYZ" })).toContain("currency is not supported");
    expect(validateTrackingEvent({ ...base, utm: { source: "x".repeat(513) } })).toContain("utm.source exceeds 512 characters");
  });
});
