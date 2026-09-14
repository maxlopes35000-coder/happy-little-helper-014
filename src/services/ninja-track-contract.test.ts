import { describe, expect, it } from "vitest";
import { getNinjaTrackDedupeKey, validateNinjaTrackEnvelope } from "./ninja-track-contract";

const base = {
  eventId: "event_1",
  projectId: "project_1",
  eventName: "Purchase",
  occurredAt: "2026-09-14T12:00:00.000Z",
  attribution: { source: "google", campaign: "launch" },
  dataKind: "OBSERVED" as const,
  properties: {},
};

describe("ninja track contract", () => {
  it("validates an observed event", () => expect(validateNinjaTrackEnvelope(base)).toBe(true));
  it("creates a stable project-scoped dedupe key", () => expect(getNinjaTrackDedupeKey(base)).toBe("project_1:event_1"));
  it("rejects negative monetary values", () => expect(() => validateNinjaTrackEnvelope({ ...base, valueCents: -1 })).toThrow());
  it("rejects non-observed data", () => expect(() => validateNinjaTrackEnvelope({ ...base, dataKind: "PREDICTED" as "OBSERVED" })).toThrow());
});
