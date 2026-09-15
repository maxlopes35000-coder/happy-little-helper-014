import { describe, expect, it } from "vitest";
import { validateTrackingEvent } from "./ninja-tracking-contract";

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
});
