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
const sessionKey = "ninja-track-session-id";
const utmKey = "ninja-track-utm";

function safeId(prefix: string) {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function getTrackingIdentifiers() {
  if (typeof window === "undefined") return { visitorId: undefined, sessionId: undefined };

  try {
    const raw = window.localStorage.getItem(storageKey);
    const existing = raw ? JSON.parse(raw) as { visitorId?: string } : {};
    const visitorId = existing.visitorId ?? safeId("visitor");
    window.localStorage.setItem(storageKey, JSON.stringify({ visitorId }));

    const storedSessionId = window.sessionStorage.getItem(sessionKey);
    const sessionId = storedSessionId ?? safeId("session");
    if (!storedSessionId) window.sessionStorage.setItem(sessionKey, sessionId);

    return { visitorId, sessionId };
  } catch (error) {
    console.error("[NinjaTrack] identifier storage failed", error);
    return { visitorId: safeId("visitor"), sessionId: safeId("session") };
  }
}

export function getUtmContext(): NinjaUtmContext {
  if (typeof window === "undefined") return {};

  try {
    const storedRaw = window.localStorage.getItem(utmKey);
    const stored = storedRaw ? JSON.parse(storedRaw) as NinjaUtmContext : {};
    const params = new URLSearchParams(window.location.search);
    const incoming: NinjaUtmContext = {};
    const source = params.get("utm_source");
    const medium = params.get("utm_medium");
    const campaign = params.get("utm_campaign");
    const term = params.get("utm_term");
    const content = params.get("utm_content");
    if (source) incoming.utmSource = source;
    if (medium) incoming.utmMedium = medium;
    if (campaign) incoming.utmCampaign = campaign;
    if (term) incoming.utmTerm = term;
    if (content) incoming.utmContent = content;

    const merged: NinjaUtmContext = { ...stored, ...incoming };
    if (Object.keys(merged).length > 0) {
      window.localStorage.setItem(utmKey, JSON.stringify(merged));
    }
    return merged;
  } catch (error) {
    console.error("[NinjaTrack] UTM collection failed", error);
    return {};
  }
}

export async function captureTrackingEvent(input: NinjaTrackEventInput) {
  const identifiers = getTrackingIdentifiers();
  const utm = getUtmContext();
  const eventId = input.eventId ?? safeId("event");
  const rawEventName = input.eventName.trim();
  const canonicalEventNames: Record<string, string> = {
    PageView: "page_view",
    ViewContent: "landing_view",
    Lead: "lead",
    InitiateCheckout: "checkout_start",
    Purchase: "purchase",
    page_view: "page_view",
    landing_view: "landing_view",
    button_click: "button_click",
    lead: "lead",
    checkout_start: "checkout_start",
    purchase: "purchase",
    refund: "refund",
    subscription: "subscription",
    download: "download",
    login: "login",
    lesson_started: "lesson_started",
    lesson_completed: "lesson_completed",
    custom_event: "custom_event",
  };

  const canonicalEventName = canonicalEventNames[rawEventName] ?? "custom_event";
  PageView: "page_view",
  ViewContent: "landing_view",
  Lead: "lead",
  InitiateCheckout: "checkout_start",
  Purchase: "purchase",
  page_view: "page_view",
  landing_view: "landing_view",
  button_click: "button_click",
  lead: "lead",
  checkout_start: "checkout_start",
  purchase: "purchase",
  refund: "refund",
  subscription: "subscription",
  download: "download",
  login: "login",
  lesson_started: "lesson_started",
  lesson_completed: "lesson_completed",
  custom_event: "custom_event",
};

export function normalizeTrackingEventName(eventName: string): string {
  const normalized = eventName.trim();
  return canonicalEventNames[normalized] ?? "custom_event";
}
  const canonicalEventName = canonicalEventNames[rawEventName] ?? "custom_event";
  const inputProperties = input.properties ?? {};
  const properties: Record<string, unknown> = {
    ...inputProperties,
    ...(rawEventName !== canonicalEventName ? { original_event_name: rawEventName } : {}),
    utm,
  };
  const rawCurrency = typeof properties.currency === "string" ? properties.currency.trim().toUpperCase() : null;
  const supportedCurrencies = new Set(["BRL", "USD", "EUR", "GBP", "CAD", "MXN"]);
  const currency = rawCurrency && supportedCurrencies.has(rawCurrency) ? rawCurrency : null;
  const valueCents = input.valueCents ?? null;
  if (valueCents !== null && (!Number.isInteger(valueCents) || valueCents < 0)) {
    throw new Error("valueCents must be a non-negative integer");
  }

  const payload = {
    project_id: input.projectId,
    event_name: canonicalEventName,
    event_id: eventId,
    visitor_id: input.visitorId ?? identifiers.visitorId ?? null,
    session_id: input.sessionId ?? identifiers.sessionId ?? null,
    url: input.url ?? (typeof window !== "undefined" ? window.location.href : null),
    utm_source: utm.utmSource ?? null,
    utm_medium: utm.utmMedium ?? null,
    utm_campaign: utm.utmCampaign ?? null,
    utm_term: utm.utmTerm ?? null,
    utm_content: utm.utmContent ?? null,
    value_cents: valueCents,
    properties,
    data_kind: "OBSERVED" as const,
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
  return captureTrackingEvent(properties ? { projectId, eventName, properties } : { projectId, eventName });
}
