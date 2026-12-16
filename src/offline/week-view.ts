import type { MyDay, MyWeek } from '@/api/types';
import { addDays, daysBetween, nigeriaDate } from '@/lib/dates';

/** A day as shown: unsent is true while a tick is waiting in the offline queue. */
export interface DayView extends MyDay {
  unsent: boolean;
}

export interface WeekView extends Omit<MyWeek, 'days'> {
  days: DayView[];
}

/** A tick still waiting to be sent, keyed by date. */
export interface QueuedTick {
  checkedIn: boolean;
  /** ISO timestamp of the tap */
  tappedAt: string;
}

export type TickQueue = Readonly<Record<string, QueuedTick>>;

/** The week with one day ticked or unticked, and daysRead to match. Returns the same object if nothing changed. */
export function applyTick<W extends MyWeek>(week: W, date: string, checkedIn: boolean): W {
  const index = week.days.findIndex((day) => day.date === date && day.passage);
  if (index === -1) return week;
  const day = week.days[index];
  const wasRead = day.status === 'read';
  if (wasRead === checkedIn) return week;

  const status = checkedIn ? 'read' : date === week.today ? 'pending' : 'missed';
  const days = week.days.map((d, i) => (i === index ? { ...day, status } : d));
  return { ...week, days, daysRead: week.daysRead + (checkedIn ? 1 : -1) };
}

/**
 * A saved week fetched on an earlier day (e.g. yesterday, before going offline) still says it's that day.
 * This moves "today" on by the days passed since it was fetched, so today's box can be ticked offline.
 * Counting days since the fetch (rather than trusting the phone's date) keeps a wrong phone clock from mattering.
 */
function moveToday(week: MyWeek, fetchedAt: number): MyWeek {
  const passed = daysBetween(nigeriaDate(fetchedAt), nigeriaDate());
  if (passed <= 0) return week;
  const today = addDays(week.today, passed);

  const days = week.days.map((day): MyDay => {
    if (day.date > today) return day;
    if (day.date === today) {
      const status = day.status === 'read' ? 'read' : day.passage ? 'pending' : 'no_reading';
      return { ...day, status, canToggle: Boolean(day.passage) };
    }
    // Past days: anything not read is now missed
    const status = day.status === 'read' ? 'read' : day.passage ? 'missed' : 'no_reading';
    return { ...day, status, canToggle: false };
  });
  return { ...week, today, days };
}

/** The week as the screen should show it: today moved on if needed, and unsent ticks laid over the server's data. */
export function toWeekView(week: MyWeek, fetchedAt: number, queue: TickQueue): WeekView {
  let shown = moveToday(week, fetchedAt);
  for (const [date, tick] of Object.entries(queue)) shown = applyTick(shown, date, tick.checkedIn);
  return { ...shown, days: shown.days.map((day) => ({ ...day, unsent: day.date in queue })) };
}
