import { describe, expect, it } from 'vitest';
import { buildAttributionBundle, validateAttributionBundle, type AttributionOrderContext, type TrackingEventForAttribution } from './ninja-attribution-pipeline';

const order: AttributionOrderContext = { orderId: 'order-e2e', projectId: 'project-e2e', revenueCents: 25000, currency: 'BRL', visitorId: 'visitor-e2e', sessionId: 'session-e2e' };
const event = (eventId: string, eventName: string, occurredAt: string): TrackingEventForAttribution => ({ id: eventId, projectId: order.projectId, eventId, eventName, createdAt: occurredAt, visitorId: order.visitorId, sessionId: order.sessionId ?? null, utmSource: 'google', utmMedium: 'cpc', utmCampaign: 'launch', utmTerm: null, utmContent: null, properties: { click_id: `click-${eventId}` } });

describe('attribution production contract', () => {
  it('keeps observed revenue and credits fully reconciled', () => {
    const bundle = buildAttributionBundle([
      event('touch-1', 'landing_view', '2026-09-15T12:00:00.000Z'),
      event('touch-2', 'lead', '2026-09-15T12:03:00.000Z'),
      event('touch-3', 'checkout_start', '2026-09-15T12:08:00.000Z'),
    ], order, 'linear');
    expect(bundle.evidenceStatus).toBe('OBSERVED');
    expect(validateAttributionBundle(bundle, order)).toEqual([]);
    expect(bundle.results.reduce((sum, row) => sum + row.revenueCents, 0)).toBe(order.revenueCents);
    expect(bundle.results.reduce((sum, row) => sum + row.creditBps, 0)).toBe(10000);
  });
});
