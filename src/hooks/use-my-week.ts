import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { getMyWeek } from '@/api/checkins';
import { useTickQueue } from '@/offline/checkin-queue';
import { toWeekView } from '@/offline/week-view';

const CURRENT = 'current';

/**
 * null = the current week (the server decides which that is). The data includes ticks still waiting
 * in the offline queue, so a background refresh can never wipe out an unsent tick.
 */
export function useMyWeek(weekStart: string | null) {
  const query = useQuery({
    queryKey: ['my-week', weekStart ?? CURRENT],
    queryFn: () => getMyWeek(weekStart ?? undefined),
    placeholderData: (previous) => previous,
  });
  const queue = useTickQueue();
  const { data: week, dataUpdatedAt } = query;
  const data = useMemo(() => week && toWeekView(week, dataUpdatedAt, queue), [week, dataUpdatedAt, queue]);
  return { ...query, data };
}
