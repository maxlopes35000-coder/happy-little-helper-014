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

export type AttributionModel = 'first_click' | 'last_click' | 'linear' | 'position_based' | 'time_decay';
export type AttributionCredit = TrackingTouchpoint & { credit: number };

export function normalizeEventName(input: string): CanonicalEventName {
  const value = input.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const aliases: Record<string, CanonicalEventName> = {
    view: 'page_view', pageview: 'page_view', landingview: 'landing_view',
    lead_generated: 'lead', initiatecheckout: 'checkout_start',
    initiate_checkout: 'checkout_start', checkout_started: 'checkout_start',
    purchase_completed: 'purchase',
  };
  const normalized = aliases[value] ?? value;
  return (CANONICAL_EVENTS as readonly string[]).includes(normalized)
    ? (normalized as CanonicalEventName) : 'custom_event';
}

function toTimestamp(value: string | Date): number {
  const timestamp = value instanceof Date ? value.getTime() : Date.parse(value);
  if (!Number.isFinite(timestamp)) throw new Error('invalid attribution touchpoint timestamp');
  return timestamp;
}

function validateTouchpoints(touchpoints: TrackingTouchpoint[]): void {
  const ids = new Set<string>();
  for (const item of touchpoints) {
    const id = item.id.trim();
    if (!id) throw new Error('attribution touchpoint id is required');
    if (ids.has(id)) throw new Error('duplicate attribution touchpoint id');
    ids.add(id);
    toTimestamp(item.occurredAt);
  }
}

function normalizeCredits(items: Array<{ item: TrackingTouchpoint; weight: number }>): AttributionCredit[] {
  const total = items.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
  if (total <= 0) return items.map(({ item }) => ({ ...item, credit: 0 }));
  return items.map(({ item, weight }) => ({ ...item, credit: Math.max(0, weight) / total }));
}

export function calculateAttribution(
  touchpoints: TrackingTouchpoint[], model: AttributionModel,
  options: { halfLifeHours?: number } = {},
): AttributionCredit[] {
  validateTouchpoints(touchpoints);
  const items = [...touchpoints].sort((a, b) => toTimestamp(a.occurredAt) - toTimestamp(b.occurredAt));
  if (!items.length) return [];
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return [];
  if (model === 'first_click') return items.map((item, i) => ({ ...item, credit: i === 0 ? 1 : 0 }));
  if (model === 'last_click') return items.map((item, i) => ({ ...item, credit: i === items.length - 1 ? 1 : 0 }));
  if (model === 'linear') return items.map((item) => ({ ...item, credit: 1 / items.length }));
  if (model === 'position_based') {
    if (items.length === 1) return [{ ...first, credit: 1 }];
    const middleCount = items.length - 2;
    const middleCredit = middleCount > 0 ? 0.2 / middleCount : 0;
    return items.map((item, i) => ({ ...item, credit: i === 0 ? 0.4 : i === items.length - 1 ? 0.4 : middleCredit }));
  }
  const halfLife = options.halfLifeHours ?? 168;
  if (!Number.isFinite(halfLife) || halfLife <= 0) throw new Error('halfLifeHours must be greater than zero');
  const lastTimestamp = toTimestamp(last.occurredAt);
  return normalizeCredits(items.map((item) => ({
    item,
    weight: Math.pow(0.5, Math.max(0, lastTimestamp - toTimestamp(item.occurredAt)) / (halfLife * 60 * 60 * 1000)),
  })));
}

export function allocateRevenue(
  touchpoints: TrackingTouchpoint[], model: AttributionModel, revenueCents: number,
  options: { halfLifeHours?: number } = {},
) {
  if (!Number.isInteger(revenueCents) || revenueCents < 0) {
    throw new Error('revenueCents must be a non-negative integer');
  }
  const credits = calculateAttribution(touchpoints, model, options);
  const total = revenueCents;
  const rows = credits.map((item) => ({ ...item, revenueCents: Math.floor(total * item.credit), creditBps: Math.floor(item.credit * 10_000) }));
  const centsAssigned = rows.reduce((sum, row) => sum + row.revenueCents, 0);
  const bpsAssigned = rows.reduce((sum, row) => sum + row.creditBps, 0);
  const lastRow = rows[rows.length - 1];
  if (lastRow) {
    lastRow.revenueCents += total - centsAssigned;
    lastRow.creditBps += 10_000 - bpsAssigned;
  }
  return rows;
}
