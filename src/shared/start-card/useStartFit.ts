import { useCallback, useRef, useState } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';

/**
 * Below this window height (dp) the start card starts compact. An iPhone SE (667) and every
 * taller phone keep the full card; a 568 one (the #202 emulator's small screen) doesn't.
 */
export const SHORT_SCREEN = 640;

/**
 * Whether the start card draws compact, so Play stays on screen on a short phone (#253: at
 * 320 × 568 in the #202 emulator pass, Play fell off the bottom of every start card).
 *
 * A window under SHORT_SCREEN starts compact. Otherwise, as useBoardFit does for a board, the
 * card is measured: if its bottom (Play is its last row) runs past the scroll view, it goes
 * compact for that height. It stays compact while the height holds: the compact card is
 * shorter, so measuring it again must not flip it back. A new height (the phone turned, a
 * split screen) measures afresh.
 *
 * Put `onRoom` on the scroll view and `onCard` on the card, a direct child of its content.
 */
export function useStartFit() {
  const { height } = useWindowDimensions();
  const [room, setRoom] = useState(0);
  // The scroll view's height at which the full card was seen to run past it.
  const [tightFor, setTightFor] = useState(-1);
  const compact = height < SHORT_SCREEN || (room > 0 && tightFor === room);
  // The latest measurements, compared as each one comes in (either may arrive first).
  const seen = useRef({ room: 0, cardEnd: 0 });
  const check = useCallback(() => {
    const { room: r, cardEnd } = seen.current;
    if (r > 0 && cardEnd > r) setTightFor(r);
  }, []);
  const onRoom = useCallback(
    (e: LayoutChangeEvent) => {
      const r = Math.round(e.nativeEvent.layout.height);
      seen.current.room = r;
      setRoom(r);
      check();
    },
    [check],
  );
  const onCard = useCallback(
    (e: LayoutChangeEvent) => {
      const { y, height: h } = e.nativeEvent.layout;
      seen.current.cardEnd = Math.round(y + h);
      check();
    },
    [check],
  );
  return { compact, onRoom, onCard };
}
