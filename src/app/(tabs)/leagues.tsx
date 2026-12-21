import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { LeaguesScreen } from '@/features/leagues';
import { RetapContext, useTabRetap } from '@/shared/retap';

/**
 * The Leagues tab. Alec, 7 Nov 2026: no pull-to-refresh (it fired when he swiped the pager);
 * the boards refresh themselves while the tab is in view, so the screen is told when it is.
 */
export default function LeaguesRoute() {
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  // A second tap: the board scrolls up, then starts over; other Leagues pages scroll up.
  const retap = useTabRetap();
  return (
    <RetapContext value={retap}>
      <LeaguesScreen focused={focused} retap={retap} />
    </RetapContext>
  );
}
