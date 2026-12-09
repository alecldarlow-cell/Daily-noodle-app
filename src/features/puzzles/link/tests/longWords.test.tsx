import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as RN from 'react-native';

import { LinkBoard } from '../components/LinkBoard';
import { allTiles, apply, init, type LinkData, type LinkState } from '../model';
import {
  boardFont,
  emWidth,
  lineWidth,
  MAX_LINES,
  textScale,
  TILE_EDGE,
  TILE_MIN,
  TILE_PAD,
  TILE_SPACING,
  tileFace,
  tileSize,
  toPixels,
  WIDEST,
} from '../tileFit';

/** The bytes of a file, as Node's Buffer reads them. */
interface Bytes {
  readUInt16BE(at: number): number;
  readInt16BE(at: number): number;
  readUInt32BE(at: number): number;
  toString(encoding: 'ascii', start: number, end: number): string;
}
// Node's fs and path, typed here: the app's tsconfig has no Node types.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as { readFileSync(file: string): Bytes };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path') as { join(...parts: string[]): string };
declare const __dirname: string;

/**
 * The widest tile words in the stock: every Link on the website up to Link 347 (21 Jul
 * 2027), 4,254 words, read 3 Dec 2026. None is longer than 10 letters. PINCUSHION,
 * HURRICANE and BEETROOT are the #254 review's (Link 112, 28 Nov 2026); EN PASSANT has the
 * widest part of any word with a space.
 */
const STOCK_WIDEST = [
  'WORDSWORTH',
  'BACKGAMMON',
  'MONOTONOUS',
  'GORGONZOLA',
  'COMPREHEND',
  'PINCUSHION',
  'HURRICANE',
  'BEETROOT',
  "D'ARTAGNAN",
  'BIG-HEADED',
  'EN PASSANT',
];

/** Link 112 (28 Nov 2026), the board the #254 screenshots showed. */
const link112: LinkData = {
  type: 'link',
  id: 'DP·LINK·0112',
  band: 'medium',
  groups: [
    { rank: 1, name: 'Grown underground', members: ['CARROT', 'PARSNIP', 'TURNIP', 'BEETROOT'] },
    { rank: 2, name: 'Walk off in a huff', members: ['FLOUNCE', 'STOMP', 'STALK', 'SWEEP'] },
    { rank: 3, name: 'In the sewing box', members: ['THREAD', 'THIMBLE', 'BUTTON', 'PINCUSHION'] },
    { rank: 4, name: 'Things with an eye', members: ['NEEDLE', 'POTATO', 'HURRICANE', 'LONDON'] },
  ],
  traps: [
    { tile: 'NEEDLE', not: 'In the sewing box' },
    { tile: 'POTATO', not: 'Grown underground' },
  ],
};
const WORDS_112 = link112.groups.flatMap((g) => g.members);
const WORDS_78 = [
  ...['APPLES', 'BANANAS', 'ORANGES', 'PLUMS', 'SWORD', 'AXE', 'BOW', 'DAGGER'],
  ...['STRIKE', 'GUTTER', 'ALLEY', 'SPLIT', 'PEARS', 'SPEAR', 'SPARE', 'REAPS'],
];

/** A tile on a phone `w` pt wide: 12 pt screen padding a side, three 8 pt gaps. */
const tileOn = (w: number) => (w - 24 - 24) / 4;

/**
 * The emulator's checks (#202): `screens-small` is 720 × 1280 at 360 dpi (320 pt, 2.25 px
 * a pt); `screens-text2` is a Pixel 6 (1080 px at 2.625 a pt) at font scale 2.0.
 */
const SMALL = { phone: 320, fontScale: 1, density: 2.25 };
const TEXT2 = { phone: 1080 / 2.625, fontScale: 2, density: 2.625 };
const SMALL_TEXT2 = { phone: 320, fontScale: 2, density: 2.25 };

/** Every line of a face fits inside its tile's padding, and no letter is lost. */
function expectFits(word: string, size: number, tileW: number, spacing: number) {
  const f = tileFace(word, size, tileW, spacing);
  expect(f.pad).toBeGreaterThanOrEqual(TILE_EDGE);
  for (const line of f.text.split('\n'))
    expect(lineWidth(line, size, f.spacing)).toBeLessThanOrEqual(tileW - 2 * f.pad);
  expect(f.text.replace(/\s+/g, '')).toBe(word.replace(/\s+/g, ''));
  expect(f.lines).toBe(f.text.split('\n').length);
  return f;
}

/** The tile face's advance widths in em, read from the font file's cmap and hmtx tables. */
function fontAdvances(file: string, chars: string): Record<string, number> {
  const b = fs.readFileSync(file);
  const at = new Map<string, number>();
  for (let i = 0; i < b.readUInt16BE(4); i++) {
    const o = 12 + 16 * i;
    at.set(b.toString('ascii', o, o + 4), b.readUInt32BE(o + 8));
  }
  const upm = b.readUInt16BE(at.get('head')! + 18);
  const metrics = b.readUInt16BE(at.get('hhea')! + 34);
  const hmtx = at.get('hmtx')!;
  const cmap = at.get('cmap')!;
  let sub = 0; // the Windows Unicode BMP subtable (3, 1): format 4
  for (let i = 0; i < b.readUInt16BE(cmap + 2); i++) {
    const r = cmap + 4 + 8 * i;
    if (b.readUInt16BE(r) === 3 && b.readUInt16BE(r + 2) === 1) sub = cmap + b.readUInt32BE(r + 4);
  }
  expect(b.readUInt16BE(sub)).toBe(4);
  const seg2 = b.readUInt16BE(sub + 6);
  const ends = sub + 14;
  const starts = ends + seg2 + 2;
  const deltas = starts + seg2;
  const offsets = deltas + seg2;
  const glyph = (code: number) => {
    for (let i = 0; i < seg2; i += 2) {
      if (code > b.readUInt16BE(ends + i)) continue;
      const start = b.readUInt16BE(starts + i);
      if (code < start) return 0;
      const delta = b.readInt16BE(deltas + i);
      const ro = b.readUInt16BE(offsets + i);
      if (!ro) return (code + delta) & 0xffff;
      const g = b.readUInt16BE(offsets + i + ro + 2 * (code - start));
      return g ? (g + delta) & 0xffff : 0;
    }
    return 0;
  };
  const out: Record<string, number> = {};
  for (const c of chars) {
    const g = glyph(c.codePointAt(0)!);
    expect(g).toBeGreaterThan(0);
    out[c] = b.readUInt16BE(hmtx + 4 * Math.min(g, metrics - 1)) / upm;
  }
  return out;
}

describe('GIVEN the tile face as the app ships it (assets/fonts/ArchivoSemiCondensed-Bold.ttf, 9 Dec 2026)', () => {
  describe('WHEN its advance widths are read from the font file', () => {
    it('THEN the tile measure has every capital, digit and mark at the font’s own width', () => {
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 '’-&.,!?";
      const font = fontAdvances(
        path.join(__dirname, '../../../../../assets/fonts/ArchivoSemiCondensed-Bold.ttf'),
        chars,
      );
      for (const c of chars) expect(emWidth(c)).toBeCloseTo(font[c]!, 3);
      expect(WIDEST).toBeCloseTo(Math.max(...Object.values(font)), 3);
    });
  });
  describe('WHEN a word has a letter the measure doesn’t know', () => {
    it('THEN that letter counts as wide as a W, so the word is never under-measured', () => {
      expect(emWidth('É')).toBe(WIDEST);
      expect(emWidth('CAFÉ')).toBeCloseTo(emWidth('CAFW'));
    });
  });
});

describe('GIVEN the widest words in the stock (#254)', () => {
  describe('WHEN the board is on a 320 pt phone (emulator screens-small)', () => {
    it('THEN every word is at least 12 pt, on one or two lines that fit, never shrunk', () => {
      const tileW = tileOn(SMALL.phone);
      const size = tileSize(STOCK_WIDEST, tileW, 1, SMALL.density);
      expect(size).toBeGreaterThanOrEqual(TILE_MIN - 0.01);
      for (const w of STOCK_WIDEST)
        expect(expectFits(w, size, tileW, TILE_SPACING).lines).toBeLessThanOrEqual(2);
      // The review's words: before #254 they shrank to about 7 pt on one line.
      expect(tileFace('PINCUSHION', size, tileW, TILE_SPACING).text).toBe('PINCU\nSHION');
      expect(tileFace('HURRICANE', size, tileW, TILE_SPACING).text).toBe('HURR\nICANE');
      expect(tileFace('BEETROOT', size, tileW, TILE_SPACING).text).toBe('BEET\nROOT');
    });
  });
  describe('WHEN the phone’s text size is 2.0 (emulator screens-text2, a Pixel 6)', () => {
    it('THEN every word is at least 12 pt times 1.3, on one or two lines that fit', () => {
      const tileW = tileOn(TEXT2.phone);
      const size = tileSize(STOCK_WIDEST, tileW, TEXT2.fontScale, TEXT2.density);
      expect(size).toBeGreaterThanOrEqual(TILE_MIN * 1.3 - 0.5 / TEXT2.density);
      for (const w of STOCK_WIDEST)
        expect(expectFits(w, size, tileW, TILE_SPACING * 1.3).lines).toBeLessThanOrEqual(2);
    });
  });
  describe('WHEN both: a 320 pt phone at text size 2.0', () => {
    it('THEN every word is still at least 12 pt times 1.3, on at most three lines that fit', () => {
      const tileW = tileOn(SMALL_TEXT2.phone);
      const size = tileSize(STOCK_WIDEST, tileW, 2, SMALL_TEXT2.density);
      expect(size).toBeGreaterThanOrEqual(TILE_MIN * 1.3 - 0.5 / SMALL_TEXT2.density);
      for (const w of STOCK_WIDEST)
        expect(expectFits(w, size, tileW, TILE_SPACING * 1.3).lines).toBeLessThanOrEqual(MAX_LINES);
    });
  });
});

describe('GIVEN a board and the phone’s text size', () => {
  const phones = [SMALL, { phone: 360, density: 3 }, TEXT2].map((p) => p);
  describe('WHEN the text size goes up from normal to double', () => {
    it('THEN the tile words get bigger (or stay as big), never smaller', () => {
      for (const words of [WORDS_112, WORDS_78, ['AXE', 'BOW', 'JIB', 'OAR']])
        for (const { phone, density } of phones) {
          const tileW = tileOn(phone);
          let last = 0;
          for (const fs of [0.85, 1, 1.15, 1.3, 1.5, 2]) {
            const size = tileSize(words, tileW, fs, density);
            expect(size).toBeGreaterThanOrEqual(last);
            expect(size).toBeGreaterThanOrEqual(TILE_MIN * textScale(fs) - 0.5 / density);
            last = size;
          }
          // A board at its floor grows with the floor (#254); one above it (more of them since
          // the semi-condensed face, 9 Dec 2026) grows until its widest word fills the tile.
          const normal = tileSize(words, tileW, 1, density);
          if (normal <= TILE_MIN + 0.5)
            expect(tileSize(words, tileW, 2, density)).toBeGreaterThan(normal * 1.2 - 1);
          else expect(tileSize(words, tileW, 2, density)).toBeGreaterThanOrEqual(normal);
        }
    });
    it('THEN a long-word board at its floor is drawn 1.3 times as big (#254: it was the same size)', () => {
      // At its floor on a 320 pt phone (on the Pixel 6 it has sat above it since 9 Dec 2026).
      const tileW = tileOn(SMALL.phone);
      const normal = tileSize(WORDS_112, tileW, 1);
      expect(normal).toBeCloseTo(12);
      expect(tileSize(WORDS_112, tileW, 2)).toBeCloseTo(normal * 1.3);
      expect(boardFont(WORDS_112, tileW, 2) * 1.3).toBeCloseTo(tileSize(WORDS_112, tileW, 2));
    });
  });
  describe('WHEN the board is not measured yet, or has no words', () => {
    it('THEN it is 15 pt times the text size', () => {
      expect(tileSize(WORDS_112, 0, 1)).toBe(15);
      expect(tileSize([], 80, 2)).toBeCloseTo(19.5);
      expect(tileSize(WORDS_112, Number.NaN, 1.15)).toBeCloseTo(17.25);
    });
  });
  describe('WHEN every word fits well above the floor', () => {
    it('THEN the board is at most 18 pt times the text size, and nothing breaks', () => {
      expect(tileSize(['AXE', 'BOW'], 90, 1)).toBe(18);
      expect(tileSize(['AXE', 'BOW'], 90, 2)).toBeCloseTo(23.4);
      const size = tileSize(WORDS_78, tileOn(TEXT2.phone), 1, TEXT2.density);
      expect(size).toBeGreaterThan(TILE_MIN);
      for (const w of WORDS_78)
        expect(tileFace(w, size, tileOn(TEXT2.phone), TILE_SPACING)).toEqual({
          text: w,
          lines: 1,
          spacing: TILE_SPACING,
          pad: TILE_PAD,
        });
    });
  });
});

describe('GIVEN the phone’s text size', () => {
  it('THEN the board takes it from 1 up to 1.3, as everywhere on the board', () => {
    expect(textScale(0)).toBe(1);
    expect(textScale(Number.NaN)).toBe(1);
    expect(textScale(0.85)).toBe(1);
    expect(textScale(1.15)).toBe(1.15);
    expect(textScale(2)).toBe(1.3);
  });
});

describe('GIVEN a size in pt and the screen’s pixels a pt', () => {
  it('THEN it is whole pixels, a hair under, so Android’s own rounding up draws that pixel', () => {
    const down = toPixels(15.6, 2.625);
    expect(Math.ceil(down * 2.625)).toBe(40);
    expect(Math.ceil(toPixels(15.6, 2.625, Math.round) * 2.625)).toBe(41);
    expect(Math.ceil(toPixels(12, 2.25, Math.round) * 2.25)).toBe(27);
    expect(toPixels(12, 2.25, Math.round)).toBeGreaterThan(12 - 0.01);
    expect(toPixels(13.37, 0)).toBe(13.37);
  });
});

describe('GIVEN a word too wide for its tile at the board’s size', () => {
  const size = 12;
  describe('WHEN it fits once its letter spacing goes', () => {
    it('THEN it stays on one line, unspaced, before anything else', () => {
      const w = 'ABCDEF';
      const tileW = 2 * TILE_PAD + (lineWidth(w, size, 0) + lineWidth(w, size, TILE_SPACING)) / 2;
      expect(tileFace(w, size, tileW, TILE_SPACING)).toEqual({
        text: w,
        lines: 1,
        spacing: 0,
        pad: TILE_PAD,
      });
    });
  });
  describe('WHEN it fits only as near the edge as the website’s tiles go', () => {
    it('THEN it stays on one line with that edge (5 pt), unspaced', () => {
      const w = 'ABCDEF';
      const tileW = 2 * TILE_EDGE + lineWidth(w, size, 0) + 0.5;
      expect(tileW - 2 * TILE_PAD).toBeLessThan(lineWidth(w, size, 0));
      expect(tileFace(w, size, tileW, TILE_SPACING)).toEqual({
        text: w,
        lines: 1,
        spacing: 0,
        pad: TILE_EDGE,
      });
    });
  });
  describe('WHEN it can’t fit on one line at all', () => {
    it('THEN it breaks onto two even lines, keeping its spacing and edge where they fit', () => {
      expect(tileFace('PINCUSHION', size, 68, TILE_SPACING)).toEqual({
        text: 'PINCU\nSHION',
        lines: 2,
        spacing: TILE_SPACING,
        pad: TILE_PAD,
      });
    });
    it('THEN a hyphen or a space is where it breaks, before the middle of a word', () => {
      expect(tileFace('BIG-HEADED', size, 68, TILE_SPACING).text).toBe('BIG-\nHEADED');
      expect(tileFace('EN PASSANT', size, 78, TILE_SPACING).text).toBe('EN\nPASSANT');
      expect(tileFace('ICE CREAM', size, 120, TILE_SPACING).text).toBe('ICE CREAM');
      expect(tileFace(' ICE   CREAM ', size, 60, TILE_SPACING).text).toBe('ICE\nCREAM');
    });
  });
  describe('WHEN it can’t fit on two lines either', () => {
    it('THEN it takes three', () => {
      const f = expectFits('WORDSWORTH', 15.6, 60, 0.39); // 68 until the semi-condensed face
      expect(f.lines).toBe(3);
    });
  });
  describe('WHEN it can’t fit even on three (no word in the stock does that)', () => {
    it('THEN it takes the three most even lines at the website’s edge, unspaced', () => {
      const f = tileFace('SUPERCALIFRAGILISTIC', size, 40, TILE_SPACING);
      expect(f).toMatchObject({ lines: 3, spacing: 0, pad: TILE_EDGE });
      expect(f.text.replace(/\n/g, '')).toBe('SUPERCALIFRAGILISTIC');
      expect(tileFace('AB', size, 5, TILE_SPACING)).toEqual({
        text: 'AB',
        lines: 1,
        spacing: 0,
        pad: TILE_EDGE,
      });
    });
  });
});

describe('GIVEN Link 112 on the board (the #254 screenshots)', () => {
  let fontScale: jest.SpyInstance;
  let density: jest.SpyInstance;
  beforeEach(() => {
    fontScale = jest.spyOn(RN.PixelRatio, 'getFontScale').mockReturnValue(1);
    density = jest.spyOn(RN.PixelRatio, 'get').mockReturnValue(SMALL.density);
  });
  afterEach(() => {
    fontScale.mockRestore();
    density.mockRestore();
  });
  const fresh = () => init(link112, allTiles(link112), { ranked: true, rec: null });
  async function board(state: LinkState, phone: number) {
    const r = await render(<LinkBoard state={state} dispatch={jest.fn()} />);
    await fireEvent(screen.getByTestId('link-row-0'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: phone - 24, height: 80 } },
    });
    return r;
  }
  /** The text drawn on a tile, its props and its face's padding. */
  function tile(w: string) {
    const face = screen
      .getByTestId(`tile-${w}`)
      .queryAll((n) => n.type === 'View' && !!n.props.style)[0]!;
    const text = screen.getByTestId(`tile-${w}`).queryAll((n) => n.type === 'Text')[0]!;
    const style = RN.StyleSheet.flatten(text.props.style) as {
      fontSize: number;
      letterSpacing: number;
    };
    const pad = (RN.StyleSheet.flatten(face.props.style) as { paddingHorizontal: number })
      .paddingHorizontal;
    return { text: text.props.children as string, props: text.props, style, pad };
  }

  describe('WHEN it is laid out on a 320 pt phone', () => {
    it('THEN PINCUSHION, HURRICANE and BEETROOT break onto two lines at 12 pt, the rest on one', async () => {
      await board(fresh(), SMALL.phone);
      const sizes = new Set(WORDS_112.map((w) => tile(w).style.fontSize));
      expect(sizes.size).toBe(1);
      expect([...sizes][0]).toBeGreaterThanOrEqual(TILE_MIN - 0.01);
      expect(tile('PINCUSHION').text).toBe('PINCU\nSHION');
      expect(tile('PINCUSHION').props.numberOfLines).toBe(2);
      expect(tile('HURRICANE').props.numberOfLines).toBe(2);
      expect(tile('BEETROOT').props.numberOfLines).toBe(2);
      expect(tile('THREAD').text).toBe('THREAD');
      expect(tile('THREAD').props.numberOfLines).toBe(1);
      // The board sizes the words itself; the phone doesn't scale them again.
      expect(tile('THREAD').props.allowFontScaling).toBe(false);
      // A screen reader still hears the whole word.
      expect(screen.getByTestId('tile-PINCUSHION').props.accessibilityLabel).toBe('PINCUSHION');
    });
  });
  describe('WHEN the phone’s text size is 2.0', () => {
    it('THEN every word is bigger than at normal size, none smaller', async () => {
      // On a 320 pt phone, where Link 112 is at its floor (on the Pixel 6 it has sat above it,
      // and so grows less, since the semi-condensed face of 9 Dec 2026).
      const r = await board(fresh(), SMALL.phone);
      const normal = tile('THREAD').style.fontSize;
      await r.unmount();
      fontScale.mockReturnValue(2);
      await board(fresh(), SMALL.phone);
      for (const w of WORDS_112) expect(tile(w).style.fontSize).toBeGreaterThan(normal * 1.25);
      expect(tile('THREAD').style.letterSpacing).toBeCloseTo(TILE_SPACING * 1.3);
    });
  });
  describe('WHEN a tile is chosen (its ring is drawn inside it)', () => {
    it('THEN its word keeps the same room and lines, so nothing reflows', async () => {
      const r = await board(fresh(), SMALL.phone);
      const plain = tile('PINCUSHION');
      await r.unmount();
      await board(apply(fresh(), { t: 'tile', w: 'PINCUSHION' }), SMALL.phone);
      const chosen = tile('PINCUSHION');
      expect(chosen.text).toBe(plain.text);
      expect(chosen.pad).toBeCloseTo(plain.pad - 2.5);
    });
  });
  describe('WHEN it hasn’t been laid out yet', () => {
    it('THEN each word is drawn whole, a single word on one line', async () => {
      await render(<LinkBoard state={fresh()} dispatch={jest.fn()} />);
      await act(async () => undefined);
      expect(tile('PINCUSHION').text).toBe('PINCUSHION');
      expect(tile('PINCUSHION').props.numberOfLines).toBe(1);
      expect(tile('PINCUSHION').style.fontSize).toBe(15);
    });
  });
});
