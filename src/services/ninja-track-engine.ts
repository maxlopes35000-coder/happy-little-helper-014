import { validateTrackingEvent, type TrackingEvent, type TrackingEventType } from "./tracking-event";

export type NinjaUtm = {
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  term?: string;
};

export type NinjaTrackSignal = TrackingEvent & {
  utm: NinjaUtm;
};

export function extractNinjaUtm(url: string): NinjaUtm {
  const parsed = new URL(url);
  const value = (key: string) => parsed.searchParams.get(`utm_${key}`) || undefined;
  return {
    source: value("source"),
    medium: value("medium"),
    campaign: value("campaign"),
    content: value("content"),
    term: value("term"),
  };
}

export function createNinjaTrackSignal(input: {
  id: string;
  type: TrackingEventType;
  occurredAt?: string;
  projectId?: string;
  sessionId?: string;
  landingUrl: string;
}): NinjaTrackSignal {
  const event: TrackingEvent = {
    id: input.id,
    type: input.type,
    occurredAt: input.occurredAt ?? new Date().toISOString(),
    projectId: input.projectId,
    sessionId: input.sessionId,
    source: extractNinjaUtm(input.landingUrl).source,
    campaignId: extractNinjaUtm(input.landingUrl).campaign,
  };
  if (!validateTrackingEvent(event)) throw new Error("Invalid Ninja tracking signal");
  return { ...event, utm: extractNinjaUtm(input.landingUrl) };
}

export function isTrackableSignal(signal: NinjaTrackSignal): boolean {
  return validateTrackingEvent(signal) && Boolean(signal.id && signal.occurredAt);
}
