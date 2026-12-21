import { useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useState } from 'react';

import { LeaguesScreen, useRetap, type TabNavigation } from '@/features/leagues';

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
  const retap = useRetap(useNavigation() as unknown as TabNavigation);
  return <LeaguesScreen focused={focused} retap={retap} />;
}
