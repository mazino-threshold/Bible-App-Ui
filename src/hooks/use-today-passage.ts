import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/api/client';
import { getTodayPassage } from '@/api/passages';
import { findSavedPassage } from '@/offline/week-passages';

/**
 * Today's Bible text: from the week saved on the phone if it has today's reading, otherwise from the server.
 * Keyed by the day and its passage (from the week), so it's looked up again on a new day or if the admin
 * changes today's reading. The text itself never changes, so it isn't refetched otherwise.
 */
export function useTodayPassage(today: string | undefined, passage: string | null | undefined) {
  return useQuery({
    queryKey: ['today-passage', today, passage],
    queryFn: async () => (await findSavedPassage(today!, passage!)) ?? getTodayPassage(),
    enabled: Boolean(today && passage),
    staleTime: Infinity,
    // Run even when offline, so the saved copy is found; only the server fallback needs a connection
    networkMode: 'offlineFirst',
    // 404/422 won't fix themselves; a 503 (YouVersion busy) or lost connection is worth one more try
    retry: (failures, err) => failures < 1 && !(err instanceof ApiError && err.status >= 400 && err.status < 500),
  });
}
