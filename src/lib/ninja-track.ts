import { supabase } from "@/integrations/supabase/client";

export type NinjaTrackEventInput = {
  projectId: string;
  eventName: string;
  eventId?: string;
  visitorId?: string;
  sessionId?: string;
  url?: string;
  valueCents?: number;
  properties?: Record<string, unknown>;
};

const storageKey = "ninja-track-identifiers";

function safeId(prefix: string) {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function getTrackingIdentifiers() {
  if (typeof window === "undefined") return { visitorId: undefined, sessionId: undefined };

  try {
    const raw = window.localStorage.getItem(storageKey);
    const existing = raw ? JSON.parse(raw) as { visitorId?: string; sessionId?: string } : {};
    const identifiers = {
      visitorId: existing.visitorId ?? safeId("visitor"),
      sessionId: safeId("session"),
    };
    window.localStorage.setItem(storageKey, JSON.stringify({ visitorId: identifiers.visitorId }));
    return identifiers;
  } catch (error) {
    console.error("[NinjaTrack] identifier storage failed", error);
    return { visitorId: safeId("visitor"), sessionId: safeId("session") };
  }
}

export async function captureTrackingEvent(input: NinjaTrackEventInput) {
  const identifiers = getTrackingIdentifiers();
  const eventId = input.eventId ?? safeId("event");

  const payload = {
    project_id: input.projectId,
    event_name: input.eventName,
    event_id: eventId,
    visitor_id: input.visitorId ?? identifiers.visitorId ?? null,
    session_id: input.sessionId ?? identifiers.sessionId ?? null,
    url: input.url ?? (typeof window !== "undefined" ? window.location.href : null),
    value_cents: input.valueCents ?? null,
    properties: input.properties ?? {},
    data_kind: "OBSERVED",
  };

  console.log("[NinjaTrack] capture", { eventName: payload.event_name, eventId });

  const { error } = await supabase.from("tracking_events").insert(payload);
  if (error) {
    console.error("[NinjaTrack] capture failed", { eventName: payload.event_name, code: error.code });
    throw error;
  }

  return { eventId };
}
