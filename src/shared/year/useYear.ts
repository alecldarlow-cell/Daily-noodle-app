import {
  readStats,
  RUN_RESULT_KEYS,
  RUN_STREAK_KEYS,
  statsYearCard,
  type KV,
  type YearCard,
} from '@noodle/core';
import { useMemo } from 'react';

import { appStorage, useStoredRaw, useStoredDocs, type CachedStorage } from '@/shared/storage';
import { useLondonDay } from '@/shared/time';

const KEYS = [...RUN_RESULT_KEYS, ...RUN_STREAK_KEYS];

/**
 * Where a dismissed Leagues banner is remembered: the year it was hidden for, so next
 * December's shows again. Not synced, as the website's `dn-year-banner`; losing it only
 * brings the banner back.
 */
export const YEAR_BANNER_KEY = 'noodle-year-banner';

/**
 * "Your 2026 in Noodle" (13 Dec 2026, Alec): the year's figures from this phone's saves, or
 * null outside 1 Dec to 31 Jan and under 10 results, by the same rule as the website
 * (@noodle/core's port of dn-stats.js `yearCard`). Read-only: nothing is stored or sent.
 */
export function useYear(store: CachedStorage = appStorage, day?: string): YearCard | null {
  const london = useLondonDay();
  const today = day ?? london;
  const docs = useStoredDocs(KEYS, store);
  return useMemo(() => {
    const kv: KV = {
      getItem: (k) => (docs[k] == null ? null : JSON.stringify(docs[k])),
      setItem: () => undefined,
    };
    return statsYearCard(readStats(kv), { today });
  }, [docs, today]);
}

/** Whether the Leagues banner was dismissed for this year, and the way to dismiss it. */
export function useYearBanner(
  year: number | undefined,
  store: CachedStorage = appStorage,
): { hidden: boolean; hide: () => void } {
  const raw = useStoredRaw(YEAR_BANNER_KEY, store);
  return {
    hidden: year == null || raw === String(year),
    hide: () => {
      if (year != null) store.setItem(YEAR_BANNER_KEY, String(year));
    },
  };
}

/**
 * Where an opening of the story came from (`?from=` on the year route) and the site page its
 * events stand for: Account's row is account.html; the Leagues banner, or anything else, is
 * board.html. year_open and the story's Share both use it (#309), as dn-year.js records both
 * on the page it was opened from.
 */
export function yearOpening(from?: string): { from: 'account' | 'leagues'; page: string } {
  return from === 'account'
    ? { from: 'account', page: 'account.html' }
    : { from: 'leagues', page: 'board.html' };
}
