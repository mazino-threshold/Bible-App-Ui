import { api } from './client';
import type { MyWeek, TodayCheckIn } from './types';

/** The current week, or the week starting on the given Monday ('YYYY-MM-DD'). */
export async function getMyWeek(weekStart?: string) {
  const path = weekStart ? `/check-ins/weeks/${weekStart}` : '/check-ins/week';
  return (await api<{ week: MyWeek }>(path)).week;
}

/**
 * Sets a day's tick (a state, not a toggle, so sending it twice is harmless). Used by the offline queue.
 * date is the Nigeria date when the user tapped. The server accepts today, or yesterday until midnight.
 * 400: bad/future date, Sunday or no reading. 409: the day is locked (too late).
 */
export function setCheckIn(date: string, checkedIn: boolean) {
  return api<TodayCheckIn>(`/check-ins/${date}`, { method: 'PUT', body: { checkedIn }, timeoutMs: 15_000 });
}
