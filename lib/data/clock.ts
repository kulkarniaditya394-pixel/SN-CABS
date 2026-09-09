import { addDays, todayIso } from '@/lib/engine/dates';

/**
 * The library is seeded relative to the day the process starts, so a
 * certificate described as "expires in three weeks" is always genuinely three
 * weeks out whenever the desk is opened.
 *
 * Every engine function takes the reference date as an argument, so tests pin
 * their own date and never depend on this value.
 */
export const SEED_TODAY = todayIso();

/** An ISO date `offset` days from the seed reference date. */
export function seedDate(offset: number): string {
  return addDays(SEED_TODAY, offset);
}
