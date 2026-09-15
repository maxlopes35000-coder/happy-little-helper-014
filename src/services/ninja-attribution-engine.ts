export const CANONICAL_EVENTS = [
  'page_view',
  'landing_view',
  'button_click',
  'lead',
  'checkout_start',
  'purchase',
  'refund',
  'subscription',
  'download',
  'login',
  'lesson_started',
  'lesson_completed',
  'custom_event',
] as const;

export type CanonicalEventName = (typeof CANONICAL_EVENTS)[number];

export type TrackingTouchpoint = {
  id: string;
  occurredAt: string | Date;
  source?: string | null;
  medium?: string | null;
  campaign?: string | null;
  term?: string | null;
  content?: string | null;
  clickId?: string | null;
};

export type AttributionModel =
  | 'first_click'
  | 'last_click'
  | 'linear'
  | 'position_based'
  | 'time_decay';

export type AttributionCredit = TrackingTouchpoint & { credit: number };

export function normalizeEventName(input: string): CanonicalEventName {
  const value = input.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const aliases: Record<string, CanonicalEventName> = {
    view: 'page_view',
    pageview: 'page_view',
    landingview: 'landing_view',
    lead_generated: 'lead',
    initiatecheckout: 'checkout_start',
    initiate_checkout: 'checkout_start',
    checkout_started: 'checkout_start',
    purchase_completed: 'purchase',
  };

  const normalized = aliases[value] ?? value;
  return (CANONICAL_EVENTS as readonly string[]).includes(normalized)
    ? (normalized as CanonicalEventName)
    : 'custom_event';
}

function toTimestamp(value: string | Date): number {
  const timestamp = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function normalizeCredits(items: Array<{ item: TrackingTouchpoint; weight: number }>): AttributionCredit[] {
  const total = items.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
  if (total <= 0) return items.map(({ item }) => ({ ...item, credit: 0 }));
  return items.map(({ item, weight }) => ({ ...item, credit: Math.max(0, weight) / total }));
}

export function calculateAttribution(
  touchpoints: TrackingTouchpoint[],
  model: AttributionModel,
  options: { halfLifeHours?: number } = {},
): AttributionCredit[] {
  const items = [...touchpoints].sort((a, b) => toTimestamp(a.occurredAt) - toTimestamp(b.occurredAt));
  if (!items.length) return [];

  if (model === 'first_click') {
    return items.map((item, index) => ({ ...item, credit: index === 0 ? 1 : 0 }));
  }

  if (model === 'last_click') {
    const last = items.length - 1;
    return items.map((item, index) => ({ ...item, credit: index === last ? 1 : 0 }));
  }

  if (model === 'linear') {
    const credit = 1 / items.length;
    return items.map((item) => ({ ...item, credit }));
  }

  if (model === 'position_based') {
    if (items.length === 1) return [{ ...items[0], credit: 1 }];
    const middleCount = items.length - 2;
    const middleCredit = middleCount > 0 ? 0.2 / middleCount : 0;
    return items.map((item, index) => ({
      ...item,
      credit: index === 0 ? 0.4 : index === items.length - 1 ? 0.4 : middleCredit,
    }));
  }

  const halfLife = Math.max(1, options.halfLifeHours ?? 168);
  const lastTimestamp = toTimestamp(items[items.length - 1].occurredAt);
  const weights = items.map((item) => ({
    item,
    weight: Math.pow(0.5, Math.max(0, lastTimestamp - toTimestamp(item.occurredAt)) / (halfLife * 60 * 60 * 1000)),
  }));
  return normalizeCredits(weights);
}

export function allocateRevenue(
  touchpoints: TrackingTouchpoint[],
  model: AttributionModel,
  revenueCents: number,
  options: { halfLifeHours?: number } = {},
) {
  const credits = calculateAttribution(touchpoints, model, options);
  const total = Math.max(0, Math.round(revenueCents));
  return credits.map((item) => ({
    ...item,
    revenueCents: Math.round(total * item.credit),
    creditBps: Math.round(item.credit * 10_000),
  }));
}
