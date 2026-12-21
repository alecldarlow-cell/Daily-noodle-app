import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { AccountScreen } from '@/features/account';
import { RetapContext, useTabRetap } from '@/shared/retap';

/**
 * The Account tab. The screen is told when the tab is in view, so Android Back on its delete
 * pages returns to Account only while you are looking at them (29 Nov 2026).
 */
export default function AccountRoute() {
  const [focused, setFocused] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  // A tap on the tab while it shows scrolls back to the top (Alec, 21 Dec 2026).
  const retap = useTabRetap();
  return (
    <RetapContext value={retap}>
      <AccountScreen focused={focused} />
    </RetapContext>
  );
}
