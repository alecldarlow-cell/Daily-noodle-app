import { puzzleTokensFor } from '../puzzle';
import { tokensFor } from '../tokens';

describe('GIVEN the house colour tokens', () => {
  describe('WHEN the phone is in dark mode', () => {
    it('THEN the canvas is the players’ own dark', () => {
      expect(tokensFor('dark').canvas).toBe('#11131A');
    });
  });

  describe('WHEN the phone is in light mode', () => {
    it('THEN the canvas is the deeper warm off-white of the light-depth pick (#194)', () => {
      // was the site's #FCFCFB until Alec's pick on 29 Nov 2026; the website follows separately
      expect(tokensFor('light').canvas).toBe('#F4F3EF');
      expect(tokensFor('light').hair).toBe('#DCDBD5');
      expect(tokensFor('light').faint).toBe('#63686F');
      // cards and sheets stay white
      expect(tokensFor('light').paper).toBe('#FFFFFF');
    });
  });

  describe('WHEN the scheme is unknown', () => {
    it.each([null, undefined, 'unspecified'])('THEN %p falls back to light', (scheme) => {
      expect(tokensFor(scheme)).toBe(tokensFor('light'));
    });
  });

  describe('WHEN comparing the two sets', () => {
    it('THEN both define every token', () => {
      expect(Object.keys(tokensFor('dark')).sort()).toEqual(Object.keys(tokensFor('light')).sort());
    });
  });
});

describe('GIVEN the players’ palette', () => {
  it('THEN the cursor is marigold in both schemes and dark falls back to light otherwise', () => {
    expect(puzzleTokensFor('light').active).toBe('#FFD54A');
    expect(puzzleTokensFor('dark').active).toBe('#FFD54A');
    expect(puzzleTokensFor('dark').activeWord).toBe('#4A4220');
    expect(puzzleTokensFor(null)).toBe(puzzleTokensFor('light'));
    expect(Object.keys(puzzleTokensFor('dark')).sort()).toEqual(
      Object.keys(puzzleTokensFor('light')).sort(),
    );
  });
});

describe('GIVEN the Lab’s colours (11 Nov 2026)', () => {
  /** WCAG contrast of two #RRGGBB colours. */
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x! + 0.05) / (y! + 0.05);
  };
  it.each(['light', 'dark'] as const)('THEN in %s the panel’s small text reads at 4.5:1', (s) => {
    const t = tokensFor(s);
    expect(ratio(t.labInk, t.labSoft)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t.ink, t.labSoft)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t.accent, t.labSoft)).toBeGreaterThanOrEqual(4.5);
    expect(ratio(t.muted, t.labSoft)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('GIVEN the light-depth canvas (Alec, 29 Nov 2026, #194)', () => {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const ratio = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x! + 0.05) / (y! + 0.05);
  };
  const t = tokensFor('light');
  // every house token that is drawn as text on the canvas or on a white card
  const TEXT = ['ink', 'muted', 'faint', 'accent', 'bad', 'startedInk', 'brand', 'labInk'] as const;

  describe('WHEN text sits on the canvas or on a card', () => {
    it.each(TEXT)('THEN %s reads at 4.5:1 or better on both', (k) => {
      expect(ratio(t[k], t.canvas)).toBeGreaterThanOrEqual(4.5);
      expect(ratio(t[k], t.paper)).toBeGreaterThanOrEqual(4.5);
    });

    it('THEN the old faint would not have passed on the new canvas', () => {
      expect(ratio('#6E737B', t.canvas)).toBeLessThan(4.5);
    });
  });

  describe('WHEN a white card sits on the canvas', () => {
    it('THEN the step is the proposal’s 1.11, up from 1.03', () => {
      expect(ratio(t.paper, t.canvas)).toBeGreaterThanOrEqual(1.1);
      expect(ratio('#FFFFFF', '#FCFCFB')).toBeLessThan(1.05);
    });

    it('THEN the hairline is firmer against the canvas than the old one was', () => {
      expect(ratio(t.hair, t.canvas)).toBeGreaterThan(ratio('#E6E6E2', t.canvas));
    });
  });

  describe('WHEN the phone is in dark mode', () => {
    it('THEN nothing changes', () => {
      const d = tokensFor('dark');
      expect([d.canvas, d.paper, d.hair, d.faint]).toEqual([
        '#11131A',
        '#1B1E29',
        '#2E3344',
        '#80869A',
      ]);
    });
  });
});
