import AsyncStorage from '@react-native-async-storage/async-storage';
import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { setCheckIn } from '@/api/checkins';
import { ApiError, errorMessage } from '@/api/client';
import { queryClient } from '@/api/query-client';
import type { MyWeek, TodayCheckIn } from '@/api/types';
import { formatWeekday } from '@/lib/dates';
import { showToast } from '@/lib/toast';
import { applyTick, type TickQueue } from './week-view';

/*
 * Ticks wait here until the server accepts them, so ticking works offline (like WhatsApp's clock icon).
 * One entry per date: a later tap for the same date replaces the earlier one, so tick-then-untick
 * offline sends only the final state. Saved on the phone, so it survives the app being closed.
 */

const STORAGE_KEY = 'checkins.queue.v1';
const RETRY_DELAYS_MS = [2_000, 5_000, 15_000, 30_000, 60_000];

/** The user the queue belongs to. null until loadQueue has run. */
let owner: string | null = null;
let queue: TickQueue = {};
const listeners = new Set<() => void>();
let saving: Promise<unknown> = Promise.resolve();

let flushing: Promise<void> | null = null;
/** Set when something changes during a flush, so it goes round again. */
let dirty = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let failures = 0;

function setQueue(next: TickQueue) {
  queue = next;
  listeners.forEach((listener) => listener());
  if (!owner) return;
  const data = JSON.stringify({ userId: owner, entries: next });
  // One write at a time, in order, so an older state can never overwrite a newer one
  saving = saving.then(() => AsyncStorage.setItem(STORAGE_KEY, data)).catch(() => {});
}

/**
 * Loads the saved queue for this user (dropping one left by a different user) and merges in any taps
 * made before it finished loading.
 */
export async function loadQueue(userId: string) {
  if (owner !== userId) {
    if (owner !== null) queue = {};
    owner = userId;
  }
  let saved: TickQueue = {};
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed?.userId === userId && parsed.entries) saved = parsed.entries;
  } catch {
    // Unreadable: start empty
  }
  if (owner === userId) setQueue({ ...saved, ...queue });
}

/** Records a tap (date = the Nigeria date of the tap) and tries to send it straight away. */
export function enqueueTick(date: string, checkedIn: boolean) {
  setQueue({ ...queue, [date]: { checkedIn, tappedAt: new Date().toISOString() } });
  flushQueue();
}

/** Sends everything waiting, oldest first. Only one flush runs at a time; calling during one makes it go round again. */
export function flushQueue(): Promise<void> {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  if (flushing) {
    dirty = true;
    return flushing;
  }
  flushing = runFlush().finally(() => {
    flushing = null;
  });
  return flushing;
}

/** Stops waiting retries, e.g. on sign-out. The queue itself is kept for when this user signs in again. */
export function stopQueue() {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
}

async function runFlush() {
  do {
    dirty = false;
    const outcome = await sendAll();
    if (outcome === 'retry') return scheduleRetry();
    if (outcome === 'stop') return;
  } while (dirty && Object.keys(queue).length > 0);
  failures = 0;
}

type Outcome = 'done' | 'retry' | 'stop';

async function sendAll(): Promise<Outcome> {
  // Offline: wait for the connection to come back (that triggers a flush) rather than retrying on a timer
  if (!owner || !onlineManager.isOnline()) return 'stop';

  const entries = Object.entries(queue).sort(
    ([dateA, a], [dateB, b]) => dateA.localeCompare(dateB) || a.tappedAt.localeCompare(b.tappedAt),
  );
  let accepted = false;

  for (const [date, tick] of entries) {
    try {
      const result = await setCheckIn(date, tick.checkedIn);
      saveAccepted(result);
      removeIfUnchanged(date, tick.tappedAt);
      accepted = true;
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      // Signed out: keep everything. The app goes to sign-in, and the queue is sent after signing in again
      if (status === 401) return 'stop';
      // Connection lost, timed out or server trouble: keep it and try again later (in order, so stop here)
      if (status === 0 || status === 408 || status === 429 || status >= 500) return 'retry';
      // 400/409 etc. can never succeed: drop it and show what the server really has
      removeIfUnchanged(date, tick.tappedAt);
      reportRejected(date, err);
    }
  }

  // Everything is in: refresh so the week (and streak) come straight from the server
  if (accepted && Object.keys(queue).length === 0) queryClient.invalidateQueries({ queryKey: ['my-week'] });
  return 'done';
}

/** Removes an entry once it's been dealt with, unless the user tapped that day again in the meantime. */
function removeIfUnchanged(date: string, tappedAt: string) {
  if (queue[date]?.tappedAt !== tappedAt) return;
  const { [date]: _removed, ...rest } = queue;
  setQueue(rest);
}

/** Puts the accepted tick into the cached weeks, so the screen doesn't flicker back before the refetch. */
function saveAccepted(result: TodayCheckIn) {
  queryClient.setQueriesData<MyWeek>({ queryKey: ['my-week'] }, (week) =>
    week ? applyTick(week, result.date, result.checkedIn) : week,
  );
  // The streak is as of today, so it belongs on the current week
  queryClient.setQueryData<MyWeek>(['my-week', 'current'], (week) => (week ? { ...week, streak: result.streak } : week));
}

function reportRejected(date: string, err: unknown) {
  queryClient.invalidateQueries({ queryKey: ['my-week'] });
  const day = formatWeekday(date);
  const locked = err instanceof ApiError && err.status === 409;
  showToast(locked ? `Couldn't save ${day}'s tick: the day is locked` : `Couldn't save ${day}'s tick. ${errorMessage(err)}`);
}

function scheduleRetry() {
  const delay = RETRY_DELAYS_MS[Math.min(failures, RETRY_DELAYS_MS.length - 1)];
  failures += 1;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    flushQueue();
  }, delay);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The ticks still waiting to be sent, keyed by date. */
export function useTickQueue(): TickQueue {
  return useSyncExternalStore(subscribe, () => queue);
}
