import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { AccountScreen } from '@/features/account';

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
  return <AccountScreen focused={focused} />;
}
