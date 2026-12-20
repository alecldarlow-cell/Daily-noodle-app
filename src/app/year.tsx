import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { appRecorder } from '@/shared/track';
import { YearStory } from '@/shared/year';

/**
 * Your year in Noodle, card by card (13 Dec 2026): opened from the Leagues banner or the
 * Account row (`?from=leagues|account`). Each opening records the anonymous year_open, as
 * the website's dn-year.js does, and the story's Share its share_click on the same page.
 */
export default function YearRoute() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const where = from === 'account' ? 'account' : 'leagues';
  const page = where === 'account' ? 'account.html' : 'board.html';
  useEffect(() => {
    appRecorder.event('year_open', { from: where }, page);
  }, [where, page]);
  return (
    <YearStory
      page={page}
      onClose={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}
