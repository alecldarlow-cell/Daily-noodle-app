/** Today's list (`puzzles-today.json`) and the rule for trusting it. */
import { londonDay } from './london';
import { isPuzzleType, type PuzzleType } from './ids';

export interface TodayItem {
  type: PuzzleType;
  id: string;
  name: string;
  path: string;
}

export interface TodayList {
  today: string;
  items: TodayItem[];
}

const isItem = (it: unknown): it is TodayItem =>
  !!it &&
  typeof it === 'object' &&
  isPuzzleType((it as TodayItem).type) &&
  typeof (it as TodayItem).id === 'string' &&
  typeof (it as TodayItem).path === 'string';

/**
 * Today's list as the app uses it, or undefined when it isn't today's or has nothing to play.
 * The site keeps the first nine dailies in `items` and any daily added since (Tumbler, from
 * 21 Dec 2026) in `added`, which builds up to 0.6.0 ignore; both are read here. A puzzle of a
 * type this build doesn't know is left out rather than the whole day refused: refusing it is
 * what kept those builds on "Nearly ready" on Tumbler's first day.
 */
export function readToday(list: unknown, now?: Date | number): TodayList | undefined {
  if (!list || typeof list !== 'object') return undefined;
  const l = list as { today?: unknown; items?: unknown; added?: unknown };
  if (l.today !== londonDay(now) || !Array.isArray(l.items)) return undefined;
  const items = [...l.items, ...(Array.isArray(l.added) ? l.added : [])].filter(isItem);
  return items.length ? { today: l.today, items } : undefined;
}

/**
 * A list is today's only if it is dated the current London day and has items (the
 * finish sheet's rule). Otherwise the app says "Nearly ready" rather than show
 * yesterday's puzzles as today's.
 */
export function acceptToday(list: unknown, now?: Date | number): list is TodayList {
  if (!list || typeof list !== 'object') return false;
  const l = list as { today?: unknown; items?: unknown };
  return (
    l.today === londonDay(now) &&
    Array.isArray(l.items) &&
    l.items.length > 0 &&
    l.items.every(isItem)
  );
}
