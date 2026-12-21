import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

/** The few navigation calls the re-tap needs (the tab's own navigation object). */
export type TabNavigation = {
  addListener: (event: 'tabPress', cb: () => void) => () => void;
  isFocused: () => boolean;
};

/**
 * Counts taps on a tab made while it is already showing (Alec, 21 Dec 2026): on Leagues,
 * coming from another tab keeps the board where it was; a second tap goes back to the start.
 * Every tab scrolls its page back to the top (`useOnRetap`).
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

/** `useRetap` for the tab route calling it. */
export function useTabRetap(): number {
  return useRetap(useNavigation() as unknown as TabNavigation);
}
