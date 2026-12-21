import { createContext, useContext, useEffect, useEffectEvent } from 'react';

/**
 * How many times the tab showing this page has been tapped again (Alec, 21 Dec 2026). Each
 * tab route counts with `useRetap` and provides it; 0 outside a tab, so nothing happens.
 */
export const RetapContext = createContext(0);

/** Calls `onRetap` each time the page's tab is tapped while it shows (not on first render). */
export function useOnRetap(onRetap: () => void): void {
  const taps = useContext(RetapContext);
  const run = useEffectEvent(onRetap);
  useEffect(() => {
    if (taps) run();
  }, [taps]);
}
