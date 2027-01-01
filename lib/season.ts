const DAY = 864e5;

/**
 * The moment everyone counts down to, in Manila time. That is the start of the party's
 * day, except on December 31, when it is midnight.
 */
export const isNewYear = (date: string) => date.endsWith('-12-31');
export const bigMoment = (date: string) => Date.parse(`${date}T00:00:00+08:00`) + (isNewYear(date) ? DAY : 0);

/** The site closes a full day after the party's day, so New Year greetings get January 1. */
export const seasonOver = (date: string | null, now: number) =>
  !!date && now >= Date.parse(`${date}T00:00:00+08:00`) + 2 * DAY;

/** The same day in the next year that is still to come. */
export function nextParty(date: string, now: number) {
  const [year, month, day] = date.split('-').map(Number);
  let next = date;
  // February 29 becomes March 1 in most years.
  for (let y = year + 1; seasonOver(next, now); y++) next = new Date(Date.UTC(y, month - 1, day)).toISOString().slice(0, 10);
  return next;
}

/** Counts part of a day as a whole one, so the last day says 1 and not 0. */
export const daysLeft = (date: string, now: number) => Math.max(0, Math.ceil((bigMoment(date) - now) / DAY));

/** What month it is in Manila, from 0 for January. */
export const manilaMonth = (now: number) => new Date(now + 8 * 36e5).getUTCMonth();
