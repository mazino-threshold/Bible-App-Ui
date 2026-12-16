import { api } from './client';
import type { DayPassage, WeekPassages } from './types';

/**
 * Today's reading in full (every chapter). Today is decided by the server.
 * 404: Sunday or nothing scheduled. 422: the reading couldn't be understood. 503: YouVersion is down.
 */
export async function getTodayPassage() {
  return (await api<{ passage: DayPassage }>('/passages/today')).passage;
}

/** The whole reading week's text, saved on the phone for offline reading. On Sunday this is the coming week. */
export function getWeekPassages() {
  return api<WeekPassages>('/passages/week', { timeoutMs: 60_000 });
}
