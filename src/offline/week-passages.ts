import AsyncStorage from '@react-native-async-storage/async-storage';
import { onlineManager } from '@tanstack/react-query';
import { getWeekPassages } from '@/api/passages';
import type { DayPassage, MyWeek, WeekPassages } from '@/api/types';
import { addDays, isSunday, mondayOf, nigeriaDate } from '@/lib/dates';

/*
 * The whole reading week's Bible text, saved on the phone so the reading screen works offline.
 * Each week is saved under its own key (not in the query cache) to keep any one stored value small.
 */

const PREFIX = 'passages.week.';

/** The week /passages/week returns: this week, or on Sunday the coming week. */
function readingWeekStart(today: string) {
  return isSunday(today) ? addDays(today, 1) : mondayOf(today);
}

async function getSavedWeek(weekStart: string): Promise<WeekPassages | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + weekStart);
    return raw ? (JSON.parse(raw) as WeekPassages) : null;
  } catch {
    return null;
  }
}

/**
 * The saved text for a day, if it's for the same reading the week shows now.
 * null if it's missing or the admin has changed that day's reading since it was saved.
 */
export async function findSavedPassage(date: string, passage: string): Promise<DayPassage | null> {
  const saved = await getSavedWeek(mondayOf(date));
  return saved?.passages.find((p) => p.date === date && p.passage === passage) ?? null;
}

/** Whether the saved copy has every day's text, for the readings the member's week shows now. */
function isComplete(saved: WeekPassages, week: MyWeek | undefined) {
  if (saved.unavailable.length > 0) return false;
  if (!week || week.weekStart !== saved.weekStart) return true;
  // A reading added or changed by the admin since this was saved
  return week.days.every((day) => !day.passage || saved.passages.some((p) => p.date === day.date && p.passage === day.passage));
}

let refreshing: Promise<void> | null = null;

/**
 * Downloads the week's text unless an up-to-date copy is already saved, then deletes older weeks.
 * week (the member's current week, if known) is used to notice readings the admin has changed.
 * Never throws: on failure the saved copy (if any) is kept, and the reading screen falls back to /passages/today.
 */
export function refreshWeekPassages(week?: MyWeek): Promise<void> {
  refreshing ??= download(week)
    .catch(() => {})
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function download(week: MyWeek | undefined) {
  if (!onlineManager.isOnline()) return;
  const saved = await getSavedWeek(readingWeekStart(nigeriaDate()));
  if (saved && isComplete(saved, week)) return;

  const fresh = await getWeekPassages();
  const key = PREFIX + fresh.weekStart;
  await AsyncStorage.setItem(key, JSON.stringify(fresh));
  const old = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX) && k !== key);
  if (old.length > 0) await AsyncStorage.multiRemove(old);
}
