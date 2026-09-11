import { supabase } from "@/integrations/supabase/client";

export const NINJA_STANDARD_EVENTS = [
  "PageView",
  "ViewContent",
  "Lead",
  "InitiateCheckout",
  "Purchase",
] as const;

export type NinjaStandardEvent = (typeof NINJA_STANDARD_EVENTS)[number];

export type NinjaUtmContext = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
};

export type NinjaTrackEventInput = {
  projectId: string;
  eventName: NinjaStandardEvent | string;
  eventId?: string;
  visitorId?: string;
  sessionId?: string;
  url?: string;
  valueCents?: number;
  properties?: Record<string, unknown>;
};

const storageKey = "ninja-track-identifiers";
const utmKey = "ninja-track-utm";

function safeId(prefix: string) {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function getTrackingIdentifiers() {
  if (typeof window === "undefined") return { visitorId: undefined, sessionId: undefined };

  try {
    const raw = window.localStorage.getItem(storageKey);
    const existing = raw ? JSON.parse(raw) as { visitorId?: string } : {};
    const identifiers = { visitorId: existing.visitorId ?? safeId("visitor"), sessionId: safeId("session") };
    window.localStorage.setItem(storageKey, JSON.stringify({ visitorId: identifiers.visitorId }));
    return identifiers;
  } catch (error) {
    console.error("[NinjaTrack] identifier storage failed", error);
    return { visitorId: safeId("visitor"), sessionId: safeId("session") };
  }
}

export function getUtmContext(): NinjaUtmContext {
  if (typeof window === "undefined") return {};

  try {
    const params = new URLSearchParams(window.location.search);
    const incoming: NinjaUtmContext = {
      utmSource: params.get("utm_source") ?? undefined,
      utmMedium: params.get("utm_medium") ?? undefined,
      utmCampaign: params.get("utm_campaign") ?? undefined,
      utmTerm: params.get("utm_term") ?? undefined,
      utmContent: params.get("utm_content") ?? undefined,
    };

    const hasIncoming = Object.values(incoming).some(Boolean);
    if (hasIncoming) {
      window.localStorage.setItem(utmKey, JSON.stringify(incoming));
      return incoming;
    }

    const stored = window.localStorage.getItem(utmKey);
    return stored ? JSON.parse(stored) as NinjaUtmContext : {};
  } catch (error) {
    console.error("[NinjaTrack] UTM collection failed", error);
    return {};
  }
}

export async function captureTrackingEvent(input: NinjaTrackEventInput) {
  const identifiers = getTrackingIdentifiers();
  const utm = getUtmContext();
  const eventId = input.eventId ?? safeId("event");

  const payload = {
    project_id: input.projectId,
    event_name: input.eventName,
    event_id: eventId,
    visitor_id: input.visitorId ?? identifiers.visitorId ?? null,
    session_id: input.sessionId ?? identifiers.sessionId ?? null,
    url: input.url ?? (typeof window !== "undefined" ? window.location.href : null),
    value_cents: input.valueCents ?? null,
    properties: { ...input.properties, utm },
    data_kind: "OBSERVED",
  };

  console.log("[NinjaTrack] capture", { eventName: payload.event_name, eventId });

  const { error } = await supabase.from("tracking_events").insert(payload);
  if (error) {
    console.error("[NinjaTrack] capture failed", { eventName: payload.event_name, code: error.code });
    throw error;
  }

  return { eventId, utm };
}

export async function captureStandardEvent(projectId: string, eventName: NinjaStandardEvent, properties?: Record<string, unknown>) {
  return captureTrackingEvent({ projectId, eventName, properties });
}
