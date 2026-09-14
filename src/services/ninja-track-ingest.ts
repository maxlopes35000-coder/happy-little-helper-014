import {
  trackingEventKey,
  validateTrackingEvent,
  type TrackingEvent,
} from "./tracking-event";

export type TrackingEventStore = {
  has: (key: string) => Promise<boolean>;
  append: (event: TrackingEvent) => Promise<void>;
};

export type NinjaTrackIngestResult = {
  accepted: boolean;
  duplicate: boolean;
  key: string;
  event: TrackingEvent;
};

/** Validates and deduplicates tracking events before persistence. */
export async function ingestNinjaTrackingEvent(
  event: TrackingEvent,
  store: TrackingEventStore,
): Promise<NinjaTrackIngestResult> {
  if (!validateTrackingEvent(event)) {
    throw new Error("Invalid tracking event");
  }

  const key = trackingEventKey(event);
  if (await store.has(key)) {
    return { accepted: false, duplicate: true, key, event };
  }

  await store.append(event);
  return { accepted: true, duplicate: false, key, event };
}

/** Small deterministic store useful for local/demo operation and tests. */
export function createMemoryTrackingStore(initial: TrackingEvent[] = []): TrackingEventStore {
  const events = new Map<string, TrackingEvent>();
  for (const event of initial) {
    if (validateTrackingEvent(event)) events.set(trackingEventKey(event), event);
  }
  return {
    has: async (key) => events.has(key),
    append: async (event) => {
      events.set(trackingEventKey(event), event);
    },
  };
}
