import { validateTrackingEvent, type TrackingEvent, type TrackingEventType } from "./tracking-event";

export type NinjaUtm = { source?: string; medium?: string; campaign?: string; content?: string; term?: string };
export type NinjaTrackSignal = TrackingEvent & { utm: NinjaUtm };

export function extractNinjaUtm(url: string): NinjaUtm {
  const parsed = new URL(url);
  const value = (key: string) => parsed.searchParams.get(`utm_${key}`) || undefined;
  const result: NinjaUtm = {};
  const pairs = [["source", value("source")], ["medium", value("medium")], ["campaign", value("campaign")], ["content", value("content")], ["term", value("term")]] as const;
  for (const [key, val] of pairs) if (val) result[key] = val;
  return result;
}

export function createNinjaTrackSignal(input: { id: string; type: TrackingEventType; occurredAt?: string; projectId?: string; sessionId?: string; landingUrl: string }): NinjaTrackSignal {
  const utm = extractNinjaUtm(input.landingUrl);
  const event: TrackingEvent = {
    id: input.id,
    type: input.type,
    occurredAt: input.occurredAt ?? new Date().toISOString(),
    ...(input.projectId ? { projectId: input.projectId } : {}),
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
    ...(utm.source ? { source: utm.source } : {}),
    ...(utm.campaign ? { campaignId: utm.campaign } : {}),
  };
  if (!validateTrackingEvent(event)) throw new Error("Invalid Ninja tracking signal");
  return { ...event, utm };
}

export function isTrackableSignal(signal: NinjaTrackSignal): boolean { return validateTrackingEvent(signal) && Boolean(signal.id && signal.occurredAt); }
