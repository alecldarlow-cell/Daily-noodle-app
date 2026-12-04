import { useCallback, useEffect, useState, type ReactNode } from 'react';

import { appStorage } from '@/shared/storage';

import { markWelcomeSeen, needsWelcome, type WelcomeStore } from '../../welcome';
import { WelcomeScreen } from '../WelcomeScreen/WelcomeScreen';

/**
 * Shows the first-run welcome in place of the app's screens (so before Today) to a new
 * player, once. Decided when the saves have loaded: a phone that has seen it, or holds any
 * result, streak or round in progress, goes straight to `children`. "Seen" is written as
 * soon as it shows, so a player who closes the app on it isn't shown it again. Start
 * playing, Skip and Android Back all go on to `children`, which open at Today.
 */
export function WelcomeGate({
  children,
  store = appStorage,
}: {
  children: ReactNode;
  store?: WelcomeStore;
}) {
  const [show, setShow] = useState(() => needsWelcome(store));
  useEffect(() => {
    if (show) markWelcomeSeen(store);
  }, [show, store]);
  const done = useCallback(() => {
    markWelcomeSeen(store);
    setShow(false);
  }, [store]);
  if (show) return <WelcomeScreen onStart={done} onSkip={done} />;
  return <>{children}</>;
}
