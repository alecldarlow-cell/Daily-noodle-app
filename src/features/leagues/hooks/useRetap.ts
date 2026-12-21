import { useEffect, useState } from 'react';

/** The few navigation calls the re-tap needs (the tab's own navigation object). */
export type TabNavigation = {
  addListener: (event: 'tabPress', cb: () => void) => () => void;
  isFocused: () => boolean;
};

/**
 * Counts taps on the Leagues tab made while it is already showing (Alec, 21 Dec 2026):
 * coming from another tab keeps the board where it was; a second tap goes back to the start.
 * NativeTabs sends `tabPress` before it switches tabs, so focus at that moment tells a re-tap
 * from an arrival.
 */
export function useRetap(navigation: TabNavigation): number {
  const [taps, setTaps] = useState(0);
  useEffect(
    () =>
      navigation.addListener('tabPress', () => {
        if (navigation.isFocused()) setTaps((n) => n + 1);
      }),
    [navigation],
  );
  return taps;
}
