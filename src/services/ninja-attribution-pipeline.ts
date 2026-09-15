import {
  calculateAttribution,
  allocateRevenue,
  normalizeEventName,
  type AttributionModel,
  type TrackingTouchpoint,
} from './ninja-attribution-engine';
import { normalizeNinjaCurrency, type NinjaCurrency } from './ninja-tracking-contract';

export type TrackingEventForAttribution = {
  id: string;
  projectId: string;
  eventId: string | null;
  eventName: string;
  createdAt: string;
  visitorId: string | null;
  sessionId: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
  properties?: Record<string, unknown> | null;
};

export type AttributionOrderContext = {
  orderId: string;
  projectId: string;
  revenueCents: number;
  currency: string;
  visitorId: string;
  sessionId?: string | null;
};

export type PersistedAttributionTouchpoint = {
  projectId: string;
  orderId: string;
  visitorId: string;
  sessionId: string | null;
  eventId: string | null;
  eventName: string;
  occurredAt: string;
  source: string | null;
  medium: string | null;
  campaign: string | null;
  term: string | null;
  content: string | null;
  clickId: string | null;
  valueCents: number | null;
  currency: NinjaCurrency | null;
  metadata: Record<string, unknown>;
};

export type AttributionResultRow = {
  projectId: string;
  orderId: string;
  model: AttributionModel;
  touchpointId: string;
  creditBps: number;
  revenueCents: number;
  currency: NinjaCurrency;
};

const ATTRIBUTABLE_EVENTS = new Set([
  'page_view',
  'landing_view',
  'button_click',
  'lead',
  'checkout_start',
  'purchase',
  'subscription',
]);

function readClickId(properties: Record<string, unknown> | null | undefined): string | null {
  const value = properties?.click_id ?? properties?.clickId;
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function buildAttributionTouchpoints(
  events: TrackingEventForAttribution[],
  order: AttributionOrderContext,
): PersistedAttributionTouchpoint[] {
  if (!order.projectId.trim() || !order.orderId.trim() || !order.visitorId.trim()) {
    throw new Error('attribution order identity is required');
  }
  const currency = normalizeNinjaCurrency(order.currency);
  if (!currency) throw new Error('attribution order currency is not supported');
  if (!Number.isInteger(order.revenueCents) || order.revenueCents < 0) {
    throw new Error('attribution order revenue must be a non-negative integer');
  }

  const seen = new Set<string>();
  return events
    .filter((event) => event.projectId === order.projectId)
    .filter((event) => event.visitorId === order.visitorId)
    .filter((event) => !order.sessionId || event.sessionId === order.sessionId)
    .filter((event) => ATTRIBUTABLE_EVENTS.has(normalizeEventName(event.eventName)))
    .filter((event) => {
      const key = event.eventId?.trim() || event.id.trim();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((event) => ({
      projectId: order.projectId,
      orderId: order.orderId,
      visitorId: order.visitorId,
      sessionId: event.sessionId,
      eventId: event.eventId,
      eventName: normalizeEventName(event.eventName),
      occurredAt: event.createdAt,
      source: event.utmSource,
      medium: event.utmMedium,
      campaign: event.utmCampaign,
      term: event.utmTerm,
      content: event.utmContent,
      clickId: readClickId(event.properties),
      valueCents: event.eventName === 'purchase' ? order.revenueCents : null,
      currency,
      metadata: event.properties ?? {},
    }));
}

export function buildAttributionResults(
  touchpoints: PersistedAttributionTouchpoint[],
  order: AttributionOrderContext,
  model: AttributionModel,
  options: { halfLifeHours?: number } = {},
): AttributionResultRow[] {
  if (touchpoints.some((item) => item.projectId !== order.projectId || item.orderId !== order.orderId)) {
    throw new Error('attribution project/order boundary mismatch');
  }
  const currency = normalizeNinjaCurrency(order.currency);
  if (!currency) throw new Error('attribution order currency is not supported');
  if (!touchpoints.length) return [];

  const engineTouchpoints: TrackingTouchpoint[] = touchpoints.map((item) => ({
    id: item.eventId ?? `${item.orderId}:${item.occurredAt}:${item.eventName}`,
    occurredAt: item.occurredAt,
    source: item.source,
    medium: item.medium,
    campaign: item.campaign,
    term: item.term,
    content: item.content,
    clickId: item.clickId,
  }));

  return allocateRevenue(engineTouchpoints, model, order.revenueCents, options).map((row) => ({
    projectId: order.projectId,
    orderId: order.orderId,
    model,
    touchpointId: row.id,
    creditBps: row.creditBps,
    revenueCents: row.revenueCents,
    currency,
  }));
}

export function buildAttributionBundle(
  events: TrackingEventForAttribution[],
  order: AttributionOrderContext,
  model: AttributionModel,
  options: { halfLifeHours?: number } = {},
) {
  const touchpoints = buildAttributionTouchpoints(events, order);
  const results = buildAttributionResults(touchpoints, order, model, options);
  return {
    evidenceStatus: 'OBSERVED' as const,
    source: 'tracking_events + orders',
    generatedAt: new Date().toISOString(),
    touchpoints,
    results,
  };
}

export function validateAttributionBundle(
  bundle: ReturnType<typeof buildAttributionBundle>,
  order: AttributionOrderContext,
): string[] {
  const errors: string[] = [];
  const revenue = bundle.results.reduce((sum, row) => sum + row.revenueCents, 0);
  const bps = bundle.results.reduce((sum, row) => sum + row.creditBps, 0);
  if (bundle.results.length > 0 && revenue !== order.revenueCents) errors.push('attribution revenue does not reconcile');
  if (bundle.results.length > 0 && bps !== 10_000) errors.push('attribution credit does not reconcile');
  if (bundle.results.some((row) => row.projectId !== order.projectId || row.orderId !== order.orderId)) {
    errors.push('attribution result crosses project or order boundary');
  }
  return errors;
}
