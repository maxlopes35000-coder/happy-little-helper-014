export type NinjaTrackAttribution = {
  source?: string;
  medium?: string;
  campaign?: string;
  term?: string;
  content?: string;
};

export type NinjaTrackEventEnvelope = {
  eventId: string;
  projectId: string;
  eventName: string;
  visitorId?: string;
  sessionId?: string;
  occurredAt: string;
  url?: string;
  valueCents?: number;
  attribution: NinjaTrackAttribution;
  dataKind: "OBSERVED";
  properties: Record<string, unknown>;
};

const MAX_EVENT_NAME = 100;
const MAX_PROPERTY_KEYS = 50;

export function validateNinjaTrackEnvelope(input: NinjaTrackEventEnvelope) {
  if (!input.eventId.trim()) throw new Error("eventId is required");
  if (!input.projectId.trim()) throw new Error("projectId is required");
  if (!input.eventName.trim() || input.eventName.length > MAX_EVENT_NAME) throw new Error("eventName is invalid");
  if (input.dataKind !== "OBSERVED") throw new Error("tracking data must be OBSERVED");
  if (!Number.isFinite(Date.parse(input.occurredAt))) throw new Error("occurredAt is invalid");
  if (input.valueCents !== undefined && (!Number.isInteger(input.valueCents) || input.valueCents < 0)) throw new Error("valueCents is invalid");
  if (Object.keys(input.properties).length > MAX_PROPERTY_KEYS) throw new Error("too many properties");
  return true;
}

export function getNinjaTrackDedupeKey(event: Pick<NinjaTrackEventEnvelope, "projectId" | "eventId">) {
  return `${event.projectId}:${event.eventId}`;
}
