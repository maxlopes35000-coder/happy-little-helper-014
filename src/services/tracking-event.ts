export type TrackingEventType = "page_view" | "lead" | "checkout_started" | "purchase";
export type TrackingEvent = { id: string; type: TrackingEventType; occurredAt: string; projectId?: string; source?: string; campaignId?: string; sessionId?: string };

export function validateTrackingEvent(event: TrackingEvent): boolean {
  return Boolean(
    event.id.trim() &&
      event.type &&
      !Number.isNaN(Date.parse(event.occurredAt)) &&
      (!event.source || event.source.trim().length > 0) &&
      (!event.campaignId || event.campaignId.trim().length > 0),
  );
}

/**
 * Canonical replay key: an event id is unique inside a project.
 * The legacy event type/time remain only as a fallback when no project is supplied.
 */
export function trackingEventKey(event: TrackingEvent): string {
  return event.projectId?.trim()
    ? `${event.projectId.trim()}:${event.id.trim()}`
    : [event.id.trim(), event.type, event.occurredAt].join(":");
}

export type TrackingAttribution = { source?: string; campaignId?: string; sessionId?: string; attributed: boolean; reason?: string };

export function resolveTrackingAttribution(event: TrackingEvent): TrackingAttribution {
  if (event.source || event.campaignId || event.sessionId) {
    return {
      ...(event.source ? { source: event.source } : {}),
      ...(event.campaignId ? { campaignId: event.campaignId } : {}),
      ...(event.sessionId ? { sessionId: event.sessionId } : {}),
      attributed: true,
    };
  }
  return { attributed: false, reason: "No attribution fields present" };
}
