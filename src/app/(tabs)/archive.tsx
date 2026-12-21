import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { ArchiveScreen } from '@/features/archive';
import { RetapContext, useTabRetap } from '@/shared/retap';
import { appRecorder } from '@/shared/track';

/** The Archive tab; each visit records archive_open, as the website's archive.html does. */
export default function Archive() {
  useFocusEffect(
    useCallback(() => appRecorder.event('archive_open', { from: 'tab' }, 'archive.html'), []),
  );
  // A tap on the tab while it shows scrolls back to the top, keeping the filters (21 Dec 2026).
  const retap = useTabRetap();
  return (
    <RetapContext value={retap}>
      <ArchiveScreen />
    </RetapContext>
  );
}
