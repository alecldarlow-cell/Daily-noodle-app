/* The tab bar's noodle-line icons (#199, Alec, 27 Nov 2026). */
declare const __dirname: string;
/* eslint-disable @typescript-eslint/no-require-imports */
const { readFileSync } = require('fs') as { readFileSync: (p: string, e: 'utf8') => string };
const tabs = require('../make-tab-icons') as {
  TAB_ICONS: string[];
  VARIANTS: Record<string, { line: string; dot: string }>;
  stale: () => string[];
  render: () => { file: string; size: number; variant: string; px: Float32Array }[];
};
/* eslint-enable @typescript-eslint/no-require-imports */

const root = `${__dirname}/../..`;

describe('GIVEN the tab icons in assets/images/tabs', () => {
  it('THEN there is one for each tab, plain and chosen (light, dark), at @1x, @2x and @3x', () => {
    expect(tabs.TAB_ICONS).toEqual(['today', 'leagues', 'archive', 'account']);
    expect(tabs.render().map((r) => `${r.file}:${r.size}`)).toEqual(
      tabs.TAB_ICONS.flatMap((n) =>
        ['', '-on-light', '-on-dark'].flatMap((v) => [
          `${n}${v}.png:24`,
          `${n}${v}@2x.png:48`,
          `${n}${v}@3x.png:72`,
        ]),
      ),
    );
  });

  it('THEN the chosen icons use the theme accents and the marigold dot (#206, Option A)', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { tokensFor } = require('@/shared/theme') as {
      tokensFor: (s: 'light' | 'dark') => { accent: string };
    };
    expect(tabs.VARIANTS['-on-light']).toEqual({ line: tokensFor('light').accent, dot: '#E8A800' });
    expect(tabs.VARIANTS['-on-dark']).toEqual({ line: tokensFor('dark').accent, dot: '#FFD54A' });
  });

  it('THEN a chosen icon has marigold where the dot is and accent along the line', () => {
    const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    for (const { px, size, variant } of tabs.render().filter((r) => r.variant !== '')) {
      const { line, dot } = tabs.VARIANTS[variant]!;
      let dots = 0;
      let lines = 0;
      for (let i = 0; i < size * size; i++) {
        if (px[i * 4 + 3]! < 1) continue;
        const c = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
        if (c.join() === hex(dot).join()) dots++;
        else if (c.join() === hex(line).join()) lines++;
      }
      expect(dots).toBeGreaterThan(0);
      expect(lines).toBeGreaterThan(dots);
    }
  });

  it('THEN every PNG is what make-tab-icons.js draws, so a change to the drawing needs a fresh run', () => {
    expect(tabs.stale()).toEqual([]);
  });

  it('THEN each plain one is white on clear with a dot and a line, for the tab bar to tint', () => {
    for (const { px, size } of tabs.render().filter((r) => r.variant === '')) {
      let ink = 0;
      let clear = 0;
      for (let i = 0; i < size * size; i++) {
        const a = px[i * 4 + 3]!;
        if (a > 0.5) {
          ink++;
          expect([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]).toEqual([255, 255, 255]);
        } else if (a === 0) clear++;
      }
      // Enough line to read, and mostly clear around it.
      expect(ink / (size * size)).toBeGreaterThan(0.08);
      expect(clear / (size * size)).toBeGreaterThan(0.5);
    }
  });

  it('THEN the tab bar uses them for Today, Leagues, Archive and Account, not the stock icons', () => {
    const src = readFileSync(`${root}/src/app/(tabs)/_layout.tsx`, 'utf8');
    for (const n of tabs.TAB_ICONS) {
      for (const v of ['', '-on-light', '-on-dark'])
        expect(src).toContain(`assets/images/tabs/${n}${v}.png`);
      expect(src).toContain(`src={tabIcon('${n}', scheme)} renderingMode={RENDERING}`);
    }
    expect(src).toContain("{ default: 'template', selected: 'original' }");
    for (const stock of ['grid_view', 'trophy', 'calendar_month', 'account_circle'])
      expect(src).not.toContain(`md="${stock}"`);
  });
});

describe('GIVEN tabIcon', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { tabIcon } = require('@/app/(tabs)/_layout') as {
    tabIcon: (n: string, s: string | null) => { default: number; selected: number };
  };
  it('WHEN dark THEN chosen is the dark drawing; otherwise the light one; unchosen is plain', () => {
    const dark = tabIcon('today', 'dark');
    const light = tabIcon('today', 'light');
    const none = tabIcon('today', null);
    expect(dark.default).toBe(light.default);
    expect(dark.selected).not.toBe(light.selected);
    expect(none.selected).toBe(light.selected);
  });
});
