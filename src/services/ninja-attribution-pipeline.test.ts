import { describe, expect, it } from 'vitest';
import {
  buildAttributionBundle,
  buildAttributionResults,
  buildAttributionTouchpoints,
  validateAttributionBundle,
} from './ninja-attribution-pipeline';

const order = {
  orderId: 'order-1',
  projectId: 'project-1',
  revenueCents: 10001,
  currency: ' brl ',
  visitorId: 'visitor-1',
  sessionId: 'session-1',
};

const events = [
  {
    id: 'row-a', projectId: 'project-1', eventId: 'event-a', eventName: 'landing_view',
    createdAt: '2026-01-01T10:00:00Z', visitorId: 'visitor-1', sessionId: 'session-1',
    utmSource: 'google', utmMedium: 'cpc', utmCampaign: 'launch', utmTerm: null, utmContent: null,
  },
  {
    id: 'row-b', projectId: 'project-1', eventId: 'event-b', eventName: 'InitiateCheckout',
    createdAt: '2026-01-01T10:05:00Z', visitorId: 'visitor-1', sessionId: 'session-1',
    utmSource: 'meta', utmMedium: 'paid_social', utmCampaign: 'launch', utmTerm: null, utmContent: 'video',
  },
  {
    id: 'row-c', projectId: 'project-1', eventId: 'event-c', eventName: 'purchase',
    createdAt: '2026-01-01T10:10:00Z', visitorId: 'visitor-1', sessionId: 'session-1',
    utmSource: 'meta', utmMedium: 'paid_social', utmCampaign: 'launch', utmTerm: null, utmContent: 'video',
    properties: { click_id: 'clk-1' },
  },
  {
    id: 'other-project', projectId: 'project-2', eventId: 'event-x', eventName: 'purchase',
    createdAt: '2026-01-01T10:11:00Z', visitorId: 'visitor-1', sessionId: 'session-1',
    utmSource: 'bad', utmMedium: null, utmCampaign: null, utmTerm: null, utmContent: null,
  },
];

describe('NINJA attribution pipeline', () => {
  it('filters to the order project, visitor and session and normalizes events', () => {
    const touchpoints = buildAttributionTouchpoints(events, order);
    expect(touchpoints).toHaveLength(3);
    expect(touchpoints.map((item) => item.eventName)).toEqual(['landing_view', 'checkout_start', 'purchase']);
    expect(touchpoints[2]?.currency).toBe('BRL');
    expect(touchpoints[2]?.clickId).toBe('clk-1');
  });

  it('produces auditable results that reconcile exactly', () => {
    const touchpoints = buildAttributionTouchpoints(events, order);
    const results = buildAttributionResults(touchpoints, order, 'linear');
    expect(results.reduce((sum, row) => sum + row.revenueCents, 0)).toBe(order.revenueCents);
    expect(results.reduce((sum, row) => sum + row.creditBps, 0)).toBe(10000);
    expect(results.every((row) => row.projectId === order.projectId && row.orderId === order.orderId)).toBe(true);
  });

  it('rejects cross-tenant touchpoints before calculation', () => {
    const touchpoints = buildAttributionTouchpoints(events, order);
    expect(() => buildAttributionResults([
      ...touchpoints,
      { ...touchpoints[0]!, projectId: 'project-2' },
    ], order, 'last_click')).toThrow('boundary mismatch');
  });

  it('marks the bundle as observed and validates reconciliation', () => {
    const bundle = buildAttributionBundle(events, order, 'last_click');
    expect(bundle.evidenceStatus).toBe('OBSERVED');
    expect(bundle.source).toBe('tracking_events + orders');
    expect(validateAttributionBundle(bundle, order)).toEqual([]);
  });

  it('rejects unsupported order currency and invalid revenue', () => {
    expect(() => buildAttributionTouchpoints(events, { ...order, currency: 'JPY' })).toThrow('currency');
    expect(() => buildAttributionTouchpoints(events, { ...order, revenueCents: 10.5 })).toThrow('revenue');
  });
});
