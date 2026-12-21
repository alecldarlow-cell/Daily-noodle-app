import { londonDay, readToday } from '@noodle/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { isConnectionError } from '@/shared/net';
import { useManualRefresh } from '@/shared/query';
import { appStorage, type CachedStorage } from '@/shared/storage';
import { useLondonDay } from '@/shared/time';
import { TODAY_CACHE_KEY, cachedToday, fetchToday } from '@/shared/today';

import type { TodayStatus } from '../types';

/** App-only key: the last list accepted for its day, so today works offline (shared with the finish sheet). */
export const LAST_TODAY_KEY = TODAY_CACHE_KEY;
export { cachedToday };

/** The site's list exists but is dated another day (its nightly build hasn't run yet). */
class NotTodayYet extends Error {
  constructor(readonly listDay: unknown) {
    super(`Today's list is still dated ${String(listDay)}`);
  }
}

/** Retry gaps while the list is yesterday's: 1, 5, then 15 minutes. */
const NEARLY_RETRY_MS = [60_000, 300_000, 900_000] as const;

/**
 * Today's puzzles. A list is used only when it is dated today in London (the finish
 * sheet's rule), so yesterday's puzzles are never shown as today's.
 */
export function useToday(
  store: CachedStorage = appStorage,
): TodayStatus & { refresh: () => void; refreshing: boolean } {
  const day = useLondonDay();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['today', day],
    queryFn: async () => {
      const raw = await fetchToday();
      const list = readToday(raw);
      if (!list || list.today !== londonDay())
        throw new NotTodayYet((raw as { today?: unknown })?.today);
      store.setItem(LAST_TODAY_KEY, JSON.stringify(list));
      return list;
    },
    initialData: () => cachedToday(day, store),
    initialDataUpdatedAt: 0, // always check the site once, even with a cached list
    retry: (n, e) => (e instanceof NotTodayYet ? n < NEARLY_RETRY_MS.length : n < 2),
    retryDelay: (n, e) =>
      e instanceof NotTodayYet ? NEARLY_RETRY_MS[Math.min(n, 2)]! : 2_000 * 2 ** n,
  });
  // Try again asks the site now. With no list yet, React Query would sit out a pending
  // retry's wait, so cancel that attempt first.
  // Pull-to-refresh spins until this fetch's first answer, not through its retries.
  const { refresh, refreshing } = useManualRefresh(q, () =>
    qc.cancelQueries({ queryKey: ['today', day] }).then(() => q.refetch()),
  );
  const out = { refresh, refreshing };
  // Say what's wrong at the first failure; retries carry on quietly behind it.
  const why = q.error ?? q.failureReason;
  if (q.data)
    return { kind: 'ready', list: q.data, stale: !!why, offline: isConnectionError(why), ...out };
  if (why instanceof NotTodayYet) return { kind: 'nearly', ...out };
  // "No connection" only when the phone looks offline; a bad answer from the site isn't that.
  if (why) return { kind: isConnectionError(why) ? 'offline' : 'failed', ...out };
  return { kind: 'loading', ...out };
}
