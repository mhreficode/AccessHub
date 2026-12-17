import { describe, expect, it } from 'vitest';
import { ACCESS_TTL_DAYS, addDays, daysBetween, notionalExpiry } from '../utils/dates';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('addDays', () => {
  it('adds exactly N * 24h across the US/EU spring-forward transitions', () => {
    // Crosses US 2026-03-08 07:00Z and EU 2026-03-29 01:00Z clock changes.
    const start = new Date('2026-03-01T12:00:00.000Z');
    const result = addDays(start, 30);
    expect(result.getTime() - start.getTime()).toBe(30 * DAY_MS);
    expect(result.toISOString()).toBe('2026-03-31T12:00:00.000Z');
  });

  it('adds exactly 24h for one day in a tight window around the US transition', () => {
    const start = new Date('2026-03-08T06:30:00.000Z');
    expect(addDays(start, 1).getTime() - start.getTime()).toBe(DAY_MS);
  });

  it('adds exactly N * 24h across the autumn fall-back transitions', () => {
    const start = new Date('2026-10-20T12:00:00.000Z');
    const result = addDays(start, 30);
    expect(result.getTime() - start.getTime()).toBe(30 * DAY_MS);
    expect(daysBetween(start, result)).toBe(30);
  });

  it('subtracts exactly N * 24h for negative days', () => {
    const end = new Date('2026-03-31T12:00:00.000Z');
    const result = addDays(end, -30);
    expect(result.toISOString()).toBe('2026-03-01T12:00:00.000Z');
    expect(end.getTime() - result.getTime()).toBe(30 * DAY_MS);
    expect(daysBetween(result, end)).toBe(30);
  });

  it('returns a distinct object with the same instant for zero days', () => {
    const d = new Date('2026-03-08T06:30:00.000Z');
    const result = addDays(d, 0);
    expect(result).not.toBe(d);
    expect(result.getTime()).toBe(d.getTime());
  });

  it('does not mutate the input date', () => {
    const d = new Date('2026-03-01T12:00:00.000Z');
    const before = d.getTime();
    addDays(d, 30);
    addDays(d, -5);
    expect(d.getTime()).toBe(before);
  });
});

describe('daysBetween', () => {
  it('round-trips with addDays across the spring-forward transitions', () => {
    const start = new Date('2026-03-01T12:00:00.000Z');
    expect(daysBetween(start, addDays(start, 30))).toBe(30);
    for (const n of [1, 7, 29, 30, 31, 365]) {
      expect(daysBetween(start, addDays(start, n))).toBe(n);
    }
  });

  it('floors partial days and counts exactly 24h as one day', () => {
    const start = new Date('2026-03-01T12:00:00.000Z');
    expect(daysBetween(start, new Date(start.getTime() + DAY_MS - 60 * 1000))).toBe(0);
    expect(daysBetween(start, new Date(start.getTime() + DAY_MS))).toBe(1);
  });
});

describe('notionalExpiry', () => {
  it('expires exactly ACCESS_TTL_DAYS * 24h after createdAt when not reviewed', () => {
    const createdAt = new Date('2026-03-01T12:00:00.000Z');
    const expiry = notionalExpiry(null, createdAt);
    expect(expiry.getTime() - createdAt.getTime()).toBe(ACCESS_TTL_DAYS * DAY_MS);
  });

  it('is based on reviewedAt rather than createdAt when reviewed', () => {
    const createdAt = new Date('2026-02-01T12:00:00.000Z');
    const reviewedAt = new Date('2026-03-01T12:00:00.000Z');
    const expiry = notionalExpiry(reviewedAt, createdAt);
    expect(expiry.getTime() - reviewedAt.getTime()).toBe(ACCESS_TTL_DAYS * DAY_MS);
    expect(expiry.toISOString()).toBe('2026-03-31T12:00:00.000Z');
  });
});
