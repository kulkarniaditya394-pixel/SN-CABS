import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  daysBetween,
  formatDate,
  isIsoDate,
  parseIsoDate,
  relativeDays,
  toIsoDate,
  todayIso,
} from '@/lib/engine/dates';

describe('parseIsoDate', () => {
  it('parses a calendar date to UTC midnight', () => {
    expect(parseIsoDate('2026-06-15')).toBe(Date.UTC(2026, 5, 15));
  });

  it('rejects a malformed string', () => {
    expect(() => parseIsoDate('15/06/2026')).toThrow();
  });

  it('rejects a date that does not exist', () => {
    expect(() => parseIsoDate('2026-02-30')).toThrow();
  });

  it('accepts 29 February in a leap year', () => {
    expect(() => parseIsoDate('2028-02-29')).not.toThrow();
  });

  it('rejects 29 February in a common year', () => {
    expect(() => parseIsoDate('2027-02-29')).toThrow();
  });
});

describe('isIsoDate', () => {
  it('accepts a well-formed calendar date', () => {
    expect(isIsoDate('2026-12-31')).toBe(true);
  });

  it('rejects an impossible month', () => {
    expect(isIsoDate('2026-13-01')).toBe(false);
  });

  it('rejects an empty string', () => {
    expect(isIsoDate('')).toBe(false);
  });
});

describe('daysBetween', () => {
  it('counts forward days as positive', () => {
    expect(daysBetween('2026-06-15', '2026-06-25')).toBe(10);
  });

  it('counts backward days as negative', () => {
    expect(daysBetween('2026-06-15', '2026-06-05')).toBe(-10);
  });

  it('returns zero for the same day', () => {
    expect(daysBetween('2026-06-15', '2026-06-15')).toBe(0);
  });

  it('crosses a leap day correctly', () => {
    expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
  });

  it('crosses a non-leap February correctly', () => {
    expect(daysBetween('2027-02-28', '2027-03-01')).toBe(1);
  });

  it('crosses a year boundary correctly', () => {
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  });

  it('is unaffected by daylight saving transitions', () => {
    // Northern-hemisphere DST changes fall inside this range; a local-time
    // implementation would return 30 or 32 rather than 31.
    expect(daysBetween('2026-03-15', '2026-04-15')).toBe(31);
    expect(daysBetween('2026-10-15', '2026-11-15')).toBe(31);
  });

  it('gives the same answer regardless of the host timezone offset', () => {
    const original = process.env.TZ;
    const answers: number[] = [];
    for (const tz of ['UTC', 'Asia/Kolkata', 'Pacific/Kiritimati', 'Pacific/Midway']) {
      process.env.TZ = tz;
      answers.push(daysBetween('2026-06-15', '2026-09-15'));
    }
    process.env.TZ = original;
    expect(new Set(answers).size).toBe(1);
    expect(answers[0]).toBe(92);
  });
});

describe('addDays', () => {
  it('moves forward across a month boundary', () => {
    expect(addDays('2026-01-30', 5)).toBe('2026-02-04');
  });

  it('moves backward across a year boundary', () => {
    expect(addDays('2027-01-02', -5)).toBe('2026-12-28');
  });

  it('round-trips with daysBetween', () => {
    expect(daysBetween('2026-06-15', addDays('2026-06-15', 274))).toBe(274);
  });
});

describe('addMonths', () => {
  it('adds whole months', () => {
    expect(addMonths('2026-06-15', 3)).toBe('2026-09-15');
  });

  it('clamps to the last day of a shorter month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
  });

  it('handles a negative span across a year boundary', () => {
    expect(addMonths('2026-02-15', -3)).toBe('2025-11-15');
  });
});

describe('toIsoDate and todayIso', () => {
  it('formats a UTC timestamp back to a calendar date', () => {
    expect(toIsoDate(Date.UTC(2026, 8, 7))).toBe('2026-09-07');
  });

  it('reads today from the local calendar of whoever is looking', () => {
    expect(todayIso(new Date(2026, 8, 7, 23, 59, 59))).toBe('2026-09-07');
  });

  it('does not roll the date backwards just after local midnight', () => {
    // An evening in India is already the next UTC day; the desk should still
    // see its own date rather than yesterday's.
    expect(todayIso(new Date(2026, 8, 8, 0, 30, 0))).toBe('2026-09-08');
  });
});

describe('presentation helpers', () => {
  it('formats a date the way it appears on Kalyx paperwork', () => {
    expect(formatDate('2026-09-07')).toBe('07 Sep 2026');
  });

  it('renders a missing date as an em dash', () => {
    expect(formatDate(null)).toBe('—');
  });

  it('phrases future, past and present day counts', () => {
    expect(relativeDays(22)).toBe('in 22 d');
    expect(relativeDays(-14)).toBe('14 d ago');
    expect(relativeDays(0)).toBe('today');
  });
});
