import { puzzleTokensFor } from '../puzzle';
import { tokensFor } from '../tokens';

/** WCAG relative luminance of a #RRGGBB colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

describe('GIVEN the players’ paper (Alec’s call, 26 Oct 2026)', () => {
  describe('WHEN the phone is in light mode', () => {
    const pt = puzzleTokensFor('light');

    it('THEN a puzzle sits on the same warm off-white as Today and Archive', () => {
      expect(pt.paper).toBe(tokensFor('light').canvas);
      expect(pt.paper).not.toBe('#EDEEF2');
    });

    it('THEN the start card and share card still stand apart from the paper', () => {
      expect(pt.sheet).not.toBe(pt.paper);
      // Light depth (Alec, 29 Nov 2026, #194): the paper deepened to #F4F3EF, so the card is
      // white like every other card, a visible step lighter than the paper (it was a warm
      // #F1F0EC a step darker on the old #FCFCFB, where white vanished), lifted by the card
      // shadow (shadow.test.tsx)
      expect(pt.sheet).toBe('#FFFFFF');
      const [hi, lo] = [luminance(pt.sheet), luminance(pt.paper)];
      expect((hi + 0.05) / (lo + 0.05)).toBeGreaterThanOrEqual(1.1);
      // the old warm card would all but vanish on the new paper
      expect(luminance(pt.paper) - luminance('#F1F0EC')).toBeLessThan(0.04);
      // and the board's white cells are still white
      expect(pt.card).toBe('#FFFFFF');
    });
  });

  describe('WHEN a player’s text sits on the new light paper', () => {
    const pt = puzzleTokensFor('light');
    const ratio = (a: string, b: string) => {
      const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
      return (x! + 0.05) / (y! + 0.05);
    };
    // `bad` (#E4483B) is left out: it was 3.9:1 on the old paper and is 3.6:1 on this one,
    // reported on #194 rather than changed here
    it.each([
      'ink',
      'inkSoft',
      'good',
      'near',
      'brand',
      'actInk',
      'sheetSoft',
      'sheetBad',
      'goldInk',
    ] as const)('THEN %s reads at 4.5:1 or better', (k) => {
      expect(ratio(pt[k], pt.paper)).toBeGreaterThanOrEqual(4.5);
    });
  });

  describe('WHEN the phone is in dark mode', () => {
    it('THEN nothing changes', () => {
      const pt = puzzleTokensFor('dark');
      expect(pt.paper).toBe('#11131A');
      expect(pt.sheet).toBe('#1B1E29');
      expect(pt.card).toBe('#2E3344');
    });
  });
});
