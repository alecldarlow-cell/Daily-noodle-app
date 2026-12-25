import { puzzleTokensFor } from '@/shared/theme';

const LIGHT = puzzleTokensFor('light');

/**
 * Tumbler's own clue colours (engines/tumbler.css --good, --amber, --miss), light and dark. The
 * light green and the ink on amber are the house ones (design system 3, #332).
 */
export function tumblerColors(dark: boolean) {
  return {
    good: dark ? '#2FA874' : LIGHT.good,
    amber: '#E0A92E',
    miss: dark ? '#4A5066' : '#B9BECB',
    onClue: '#FFFFFF',
    onAmber: LIGHT.onActive,
  };
}
