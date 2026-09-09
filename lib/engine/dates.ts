/**
 * Date arithmetic for DOSSIER.
 *
 * Every date in the system is an ISO calendar date (YYYY-MM-DD) with no time
 * component. Certificates expire on a calendar day, not at an instant, so all
 * arithmetic is done on UTC midnight to keep results identical whether the
 * export desk in Ankleshwar or a reviewer travelling in another timezone opens
 * the app.
 */

export const MS_PER_DAY = 86_400_000;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parses an ISO calendar date into a UTC-midnight timestamp. */
export function parseIsoDate(iso: string): number {
  const match = ISO_DATE.exec(iso);
  if (!match) {
    throw new Error(`Not an ISO calendar date: ${iso}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ts = Date.UTC(year, month - 1, day);
  const round = new Date(ts);
  if (
    round.getUTCFullYear() !== year ||
    round.getUTCMonth() !== month - 1 ||
    round.getUTCDate() !== day
  ) {
    throw new Error(`Not a real calendar date: ${iso}`);
  }
  return ts;
}

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  try {
    parseIsoDate(value);
    return true;
  } catch {
    return false;
  }
}

/** Formats a UTC-midnight timestamp back to an ISO calendar date. */
export function toIsoDate(ts: number): string {
  const d = new Date(ts);
  const y = String(d.getUTCFullYear()).padStart(4, '0');
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Whole calendar days from `from` to `to`. Positive when `to` is later.
 * Timezone-independent because both sides are UTC midnight.
 */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseIsoDate(to) - parseIsoDate(from)) / MS_PER_DAY);
}

/** Shifts an ISO date by a whole number of days. */
export function addDays(iso: string, days: number): string {
  return toIsoDate(parseIsoDate(iso) + days * MS_PER_DAY);
}

/** Shifts an ISO date by whole months, clamping to the end of a short month. */
export function addMonths(iso: string, months: number): string {
  const ts = parseIsoDate(iso);
  const d = new Date(ts);
  const targetMonth = d.getUTCMonth() + months;
  const first = Date.UTC(d.getUTCFullYear(), targetMonth, 1);
  const lastDay = new Date(
    Date.UTC(new Date(first).getUTCFullYear(), new Date(first).getUTCMonth() + 1, 0),
  ).getUTCDate();
  return toIsoDate(
    Date.UTC(
      new Date(first).getUTCFullYear(),
      new Date(first).getUTCMonth(),
      Math.min(d.getUTCDate(), lastDay),
    ),
  );
}

/**
 * Today as an ISO calendar date, read from the local calendar of whoever is
 * looking. The desk in Ankleshwar and a reviewer in Nairobi each see their own
 * date; all arithmetic on the resulting string is still done at UTC midnight,
 * so the answers stay consistent.
 */
export function todayIso(now: Date = new Date()): string {
  return toIsoDate(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** 2026-09-07 becomes "07 Sep 2026" — the form used on Kalyx paperwork. */
export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const ts = parseIsoDate(iso);
  const d = new Date(ts);
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Human phrase for a day count relative to now, e.g. "in 22 d", "14 d ago". */
export function relativeDays(days: number): string {
  if (days === 0) return 'today';
  if (days > 0) return `in ${days} d`;
  return `${Math.abs(days)} d ago`;
}
