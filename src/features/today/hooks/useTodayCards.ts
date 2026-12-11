import { useEffect, useMemo, useRef } from 'react';

import { useFeedLite, type FeedItem } from '@/shared/feed';

/**
 * The site's cards (headline, standfirst, preview tile) for today's puzzles, by puzzle id.
 *
 * feed-lite is kept for half an hour and isn't tied to the day, so a copy fetched before the
 * site's nightly build has no cards for the puzzles today's list brings in later (#308). When
 * the list holds an id the cards lack, feed-lite is asked once more, so the standfirsts, the
 * tiles and the Lab panel fill in without a restart. Once per list: if the site's copy still
 * lacks them, the names stay until feed-lite's own next refresh, with no loop. A fetch already
 * on its way (a cold start) is waited for, not doubled.
 */
export function useTodayCards(items: readonly { id: string }[]): Record<string, FeedItem> {
  const feed = useFeedLite();
  const cards = useMemo(() => {
    const m: Record<string, FeedItem> = {};
    for (const it of feed.data?.items ?? []) m[it.id] = it;
    return m;
  }, [feed.data]);
  const list = items.map((it) => it.id).join('\n');
  const lacking = items.some((it) => !cards[it.id]);
  const asked = useRef<string | null>(null);
  const { isFetching, refetch } = feed;
  useEffect(() => {
    if (!lacking || isFetching || asked.current === list) return;
    asked.current = list;
    void refetch();
  }, [lacking, isFetching, list, refetch]);
  return cards;
}
