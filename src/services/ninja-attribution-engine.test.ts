import { describe, expect, it } from 'vitest';
import {
  calculateAttribution,
  normalizeEventName,
  allocateRevenue,
} from './ninja-attribution-engine';

const touchpoints = [
  { id: 'a', occurredAt: '2026-01-01T10:00:00Z', source: 'google' },
  { id: 'b', occurredAt: '2026-01-02T10:00:00Z', source: 'meta' },
  { id: 'c', occurredAt: '2026-01-03T10:00:00Z', source: 'email' },
];

describe('NINJA attribution engine', () => {
  it('normalizes aliases into one canonical event taxonomy', () => {
    expect(normalizeEventName('InitiateCheckout')).toBe('checkout_start');
    expect(normalizeEventName('checkout-start')).toBe('checkout_start');
    expect(normalizeEventName('something_new')).toBe('custom_event');
  });

  it('assigns first and last click correctly', () => {
    expect(calculateAttribution(touchpoints, 'first_click').map((x) => x.credit)).toEqual([1, 0, 0]);
    expect(calculateAttribution(touchpoints, 'last_click').map((x) => x.credit)).toEqual([0, 0, 1]);
  });

  it('splits linear attribution evenly', () => {
    const credits = calculateAttribution(touchpoints, 'linear').map((x) => x.credit);
    expect(credits[0]).toBeCloseTo(1 / 3);
    expect(credits.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1);
  });

  it('uses 40/20/40 position based attribution', () => {
    expect(calculateAttribution(touchpoints, 'position_based').map((x) => x.credit)).toEqual([0.4, 0.2, 0.4]);
  });

  it('allocates the full order revenue without losing cents', () => {
    const allocation = allocateRevenue(touchpoints, 'linear', 10001);
    expect(allocation.reduce((sum, item) => sum + item.revenueCents, 0)).toBe(10001);
    expect(allocation.reduce((sum, item) => sum + item.creditBps, 0)).toBe(10000);
  });

  it('rejects invalid touchpoint ids and timestamps', () => {
    expect(() => calculateAttribution([{ id: '', occurredAt: '2026-01-01T10:00:00Z' }], 'linear')).toThrow();
    expect(() => calculateAttribution([{ id: 'bad-date', occurredAt: 'not-a-date' }], 'linear')).toThrow();
  });

  it('rejects duplicate touchpoint identities', () => {
    expect(() => calculateAttribution([
      { id: 'duplicate', occurredAt: '2026-01-01T10:00:00Z' },
      { id: 'duplicate', occurredAt: '2026-01-01T11:00:00Z' },
    ], 'linear')).toThrow('duplicate attribution touchpoint id');
  });

  it('rejects invalid time-decay configuration', () => {
    expect(() => calculateAttribution(touchpoints, 'time_decay', { halfLifeHours: 0 })).toThrow();
    expect(() => calculateAttribution(touchpoints, 'time_decay', { halfLifeHours: Number.NaN })).toThrow();
  });

  it('rejects non-canonical revenue amounts', () => {
    expect(() => allocateRevenue(touchpoints, 'linear', -1)).toThrow();
    expect(() => allocateRevenue(touchpoints, 'linear', 100.5)).toThrow();
  });
});
