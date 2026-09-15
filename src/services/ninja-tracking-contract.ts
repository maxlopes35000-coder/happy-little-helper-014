export const NINJA_EVENT_NAMES = [
  "page_view", "landing_view", "button_click", "lead", "checkout_start",
  "purchase", "refund", "subscription", "download", "login",
  "lesson_started", "lesson_completed", "custom_event",
] as const;

export type NinjaEventName = (typeof NINJA_EVENT_NAMES)[number];

export const NINJA_CURRENCIES = ["BRL", "USD", "EUR", "GBP", "CAD", "MXN"] as const;
export type NinjaCurrency = (typeof NINJA_CURRENCIES)[number];

export type NinjaTrackingEvent = {
  projectId: string;
  eventId: string;
  event: NinjaEventName;
  visitorId: string;
  sessionId: string;
  clickId?: string | null;
  conversionId?: string | null;
  occurredAt: string;
  source?: string | null;
  valueCents?: number | null;
  currency?: string | null;
  utm?: {
    source?: string | null;
    medium?: string | null;
    campaign?: string | null;
    term?: string | null;
    content?: string | null;
  };
  metadata?: Record<string, unknown>;
};

export function isNinjaEventName(value: string): value is NinjaEventName {
  return (NINJA_EVENT_NAMES as readonly string[]).includes(value);
}

/** Returns the canonical uppercase currency, or null for unsupported input. */
export function normalizeNinjaCurrency(value: string | null | undefined): NinjaCurrency | null {
  const normalized = value?.trim().toUpperCase() ?? "";
  return (NINJA_CURRENCIES as readonly string[]).includes(normalized)
    ? (normalized as NinjaCurrency)
    : null;
}

export function isNinjaCurrency(value: string): value is NinjaCurrency {
  return normalizeNinjaCurrency(value) !== null;
}

/** Canonical ingestion boundary: rejects malformed identity, time and money before persistence. */
export function validateTrackingEvent(event: NinjaTrackingEvent): string[] {
  const errors: string[] = [];
  if (!event.projectId.trim()) errors.push("projectId is required");
  if (!event.eventId.trim()) errors.push("eventId is required");
  if (!isNinjaEventName(event.event)) errors.push("event is not canonical");
  if (!event.visitorId.trim()) errors.push("visitorId is required");
  if (!event.sessionId.trim()) errors.push("sessionId is required");
  if (!Number.isFinite(Date.parse(event.occurredAt))) errors.push("occurredAt must be a valid ISO timestamp");
  if (event.valueCents != null && (!Number.isInteger(event.valueCents) || event.valueCents < 0)) {
    errors.push("valueCents must be a non-negative integer");
  }
  if (event.currency != null && event.currency.trim() && !isNinjaCurrency(event.currency)) {
    errors.push("currency is not supported");
  }
  if (event.valueCents != null && event.valueCents > 0 && !event.currency?.trim()) {
    errors.push("currency is required when valueCents is provided");
  }
  if (event.utm) {
    for (const [key, value] of Object.entries(event.utm)) {
      if (value != null && value.length > 512) errors.push(`utm.${key} exceeds 512 characters`);
    }
  }
  return errors;
}
