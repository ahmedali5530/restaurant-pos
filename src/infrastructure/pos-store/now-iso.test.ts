import { describe, expect, it } from 'vitest';
import { nowIso } from './commands.ts';

describe('nowIso', () => {
  it('returns ISO for Date and ISO strings', () => {
    const iso = '2026-12-18T06:00:00.000Z';
    expect(nowIso(iso)).toBe(iso);
    expect(nowIso(new Date(iso))).toBe(iso);
  });

  it('falls back to now for empty / invalid values instead of throwing', () => {
    expect(() => nowIso(undefined)).not.toThrow();
    expect(() => nowIso(null)).not.toThrow();
    expect(() => nowIso('')).not.toThrow();
    expect(() => nowIso('not-a-date')).not.toThrow();
    expect(() => nowIso({ toString: () => 'nope' })).not.toThrow();
    expect(Number.isFinite(Date.parse(nowIso('not-a-date')))).toBe(true);
  });

  it('accepts Surreal-like DateTime duck types with toDate()', () => {
    const when = new Date('2026-12-18T08:30:00.000Z');
    const surrealish = { toDate: () => when };
    expect(nowIso(surrealish)).toBe(when.toISOString());
  });
});
