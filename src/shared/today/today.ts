/**
 * Today's list as more than one screen needs it: the Today tab, and the finish
 * sheet's Next row (which the site fills from the same file, puzzles-today.json).
 */
import { readToday, type TodayList } from '@noodle/core';

import { getJson } from '@/shared/net';
import { appStorage, type CachedStorage } from '@/shared/storage';

/** App-only key: the last list accepted for its day, so today works offline. */
export const TODAY_CACHE_KEY = 'noodle-app-today';

/** The kept list, if it is `day`'s. */
export function cachedToday(day: string, store: CachedStorage = appStorage): TodayList | undefined {
  try {
    const list = readToday(JSON.parse(store.getItem(TODAY_CACHE_KEY) ?? 'null'));
    return list && list.today === day ? list : undefined;
  } catch {
    return undefined;
  }
}

/** The site's list as it comes (read it with `readToday`: Tumbler and later dailies are in `added`). */
export function fetchToday(): Promise<unknown> {
  return getJson<unknown>('puzzles-today.json');
}
