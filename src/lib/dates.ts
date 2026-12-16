// Dates from the API are 'YYYY-MM-DD' days in Nigeria time. They are handled as UTC midnight
// so the phone's own time zone can never shift them to the day before or after.

function toDate(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

function format(date: string, options: Intl.DateTimeFormatOptions) {
  return toDate(date).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
}

export function addDays(date: string, days: number): string {
  const d = toDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Nigeria is always UTC+1 (no daylight saving), so adding an hour to UTC gives the Nigeria date.
// The same answer as Intl with timeZone 'Africa/Lagos', without relying on the phone's Intl data.
const NIGERIA_OFFSET_MS = 60 * 60 * 1000;

/** The Nigeria date ('YYYY-MM-DD') at a moment (default: now). The phone's own time zone doesn't matter. */
export function nigeriaDate(time: number | Date = Date.now()): string {
  const ms = typeof time === 'number' ? time : time.getTime();
  return new Date(ms + NIGERIA_OFFSET_MS).toISOString().slice(0, 10);
}

/** Whole days from one 'YYYY-MM-DD' to another (negative if to is earlier). */
export function daysBetween(from: string, to: string) {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
}

export function isSunday(date: string) {
  return toDate(date).getUTCDay() === 0;
}

/** The Monday on or before a date. */
export function mondayOf(date: string) {
  return addDays(date, -((toDate(date).getUTCDay() + 6) % 7));
}

/** 'Monday' */
export function formatWeekday(date: string) {
  return format(date, { weekday: 'long' });
}

/** 'Monday 2 November' */
export function formatLongDay(date: string) {
  return format(date, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** '2 Nov' */
export function formatShortDate(date: string) {
  return format(date, { day: 'numeric', month: 'short' });
}

/** '26 – 31 Oct 2026', or '27 Oct – 1 Nov 2026' across months */
export function formatWeekRange(start: string, end: string) {
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const from = sameMonth ? format(start, { day: 'numeric' }) : formatShortDate(start);
  return `${from} – ${format(end, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

/** '2 Nov 2026' for a full timestamp from the API, in Nigeria time. */
export function formatTimestampDate(timestamp: string) {
  return new Date(timestamp).toLocaleDateString('en-GB', {
    timeZone: 'Africa/Lagos',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** '2 November 2026' for a full timestamp from the API, in Nigeria time. */
export function formatTimestampLongDate(timestamp: string) {
  return new Date(timestamp).toLocaleDateString('en-GB', {
    timeZone: 'Africa/Lagos',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/** Whole days from now until a timestamp, rounded up (0 once it has passed). */
export function daysUntil(timestamp: string) {
  const ms = new Date(timestamp).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86_400_000));
}
