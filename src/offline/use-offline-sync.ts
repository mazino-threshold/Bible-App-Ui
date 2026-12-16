import { onlineManager } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { queryClient } from '@/api/query-client';
import type { MyWeek } from '@/api/types';
import { flushQueue, loadQueue, stopQueue } from './checkin-queue';
import { refreshWeekPassages } from './week-passages';

function syncNow() {
  flushQueue();
  refreshWeekPassages(queryClient.getQueryData<MyWeek>(['my-week', 'current']));
}

/**
 * While signed in: sends queued ticks and downloads the week's passages when the app starts,
 * comes back to the foreground, or gets its connection back.
 */
export function useOfflineSync(userId: string) {
  useEffect(() => {
    let active = true;
    loadQueue(userId).then(() => {
      if (active) syncNow();
    });
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncNow();
    });
    const unsubscribe = onlineManager.subscribe((online) => {
      if (online) syncNow();
    });
    return () => {
      active = false;
      appState.remove();
      unsubscribe();
      stopQueue();
    };
  }, [userId]);
}
