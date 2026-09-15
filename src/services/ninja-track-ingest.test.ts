import { describe, expect, it } from "vitest";
import { createMemoryTrackingStore, ingestNinjaTrackingEvent } from "./ninja-track-ingest";

describe("ninja track ingest", () => {
  it("accepts a valid event once and rejects its replay", async () => {
    const store = createMemoryTrackingStore();
    const event = {
      id: "evt-1",
      type: "purchase" as const,
      occurredAt: "2026-09-11T12:00:00.000Z",
      projectId: "project-1",
      source: "google",
      campaignId: "campaign-1",
      sessionId: "session-1",
    };

    const first = await ingestNinjaTrackingEvent(event, store);
    const replay = await ingestNinjaTrackingEvent(event, store);

    expect(first.accepted).toBe(true);
    expect(first.duplicate).toBe(false);
    expect(replay.accepted).toBe(false);
    expect(replay.duplicate).toBe(true);
    expect(replay.key).toBe(first.key);
  });

  it("deduplicates the same project event id even when transport metadata changes", async () => {
    const store = createMemoryTrackingStore();
    const first = await ingestNinjaTrackingEvent({
      id: "evt-2",
      type: "lead",
      occurredAt: "2026-09-11T12:00:00.000Z",
      projectId: "project-1",
    }, store);
    const replay = await ingestNinjaTrackingEvent({
      id: "evt-2",
      type: "lead",
      occurredAt: "2026-09-11T12:00:05.000Z",
      projectId: "project-1",
    }, store);

    expect(first.accepted).toBe(true);
    expect(replay.duplicate).toBe(true);
    expect(replay.key).toBe(first.key);
  });

  it("does not persist invalid events", async () => {
    const store = createMemoryTrackingStore();
    await expect(
      ingestNinjaTrackingEvent(
        { id: "", type: "lead", occurredAt: "not-a-date" },
        store,
      ),
    ).rejects.toThrow("Invalid tracking event");
  });
});
