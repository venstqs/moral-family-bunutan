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
